package com.localfunding.ax.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Deletes an owned AX Studio workspace and its AX-specific child rows in one transaction.
 * FK metadata is used instead of a hard-coded table list so future AX stage tables cannot
 * leave rows behind. Funding projects and the user's account are never deleted.
 */
@Service
public class AxProjectDeletionService {
    private static final Logger log = LoggerFactory.getLogger(AxProjectDeletionService.class);
    private final JdbcTemplate jdbc;
    private final Environment env;

    public AxProjectDeletionService(JdbcTemplate jdbc, Environment env) {
        this.jdbc = jdbc;
        this.env = env;
    }

    private record ForeignKey(String child, String childColumn, String parent, String parentColumn) {}

    @Transactional
    public void delete(long projectId, Long userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        // A different owner's ID deliberately returns 404, without exposing its existence.
        List<Long> owned = jdbc.query(
                "SELECT id FROM ax_projects WHERE id = ? AND user_id = ? FOR UPDATE",
                (rs, row) -> rs.getLong(1), projectId, userId);
        if (owned.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다.");
        }

        Integer active = jdbc.queryForObject("SELECT COUNT(*) FROM ax_video_productions WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')",Integer.class,projectId,userId);
        if (active != null && active > 0) throw new ResponseStatusException(HttpStatus.CONFLICT,"영상 제작이 끝난 뒤 프로젝트를 삭제해주세요.");
        List<String> productionPrefixes=jdbc.queryForList("SELECT storage_prefix FROM ax_video_productions WHERE ax_project_id=? AND user_id=?",String.class,projectId,userId);
        // MP4s and temporary reference photos are private files, not database BLOBs.
        List<String> videos = jdbc.queryForList("""
                SELECT r.storage_name
                FROM ax_ai_video_job_results r
                JOIN ax_ai_video_jobs j ON j.id = r.job_id
                WHERE j.ax_project_id = ? AND j.user_id = ? AND r.storage_name IS NOT NULL
                """, String.class, projectId, userId);
        List<String> photos = jdbc.queryForList("""
                SELECT storage_name FROM ax_ai_video_references
                WHERE ax_project_id = ? AND user_id = ?
                """, String.class, projectId, userId);

        // All tables here are discovered from the current database's actual foreign keys.
        List<String> instagramImages = jdbc.queryForList("SELECT storage_name FROM ax_instagram_assets WHERE ax_project_id=? AND user_id=?", String.class, projectId,userId);
        // Only AX-prefixed descendants can be deleted; a linked funding project is not a child.
        List<ForeignKey> references = jdbc.query("""
                SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
                FROM information_schema.KEY_COLUMN_USAGE
                WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_SCHEMA = DATABASE()
                  AND REFERENCED_TABLE_NAME IS NOT NULL
                """, (rs, row) -> new ForeignKey(
                rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)));
        List<List<ForeignKey>> descendantPaths = new ArrayList<>();
        collectPaths("ax_projects", references, List.of(), Set.of("ax_projects"), descendantPaths);
        descendantPaths.sort(Comparator.comparingInt((List<ForeignKey> p) -> p.size()).reversed());
        for (List<ForeignKey> path : descendantPaths) {
            jdbc.update(deleteChildSql(path), projectId, userId);
        }
        if (jdbc.update("DELETE FROM ax_projects WHERE id = ? AND user_id = ?", projectId, userId) != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "프로젝트 삭제를 완료하지 못했습니다.");
        }

        // Files are removed only after the database transaction has committed.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    List<String> productionFiles=new ArrayList<>();
                    for (String prefix:productionPrefixes) { productionFiles.add(prefix+"-ref.jpg"); for(int i=2;i<=5;i++) productionFiles.add(prefix+"-ref-"+i+".jpg"); productionFiles.add(prefix+"-final.mp4"); }
                    deletePrivateFiles(env.getProperty("school-ai.video-storage-dir", "./private-ai-videos"), productionFiles);
                    deletePrivateFiles(env.getProperty("school-ai.video-storage-dir", "./private-ai-videos"), videos);
                    deletePrivateFiles(env.getProperty("school-ai.private-upload-dir", "./private-ai-images"), photos);
                    deletePrivateFiles(env.getProperty("instagram.storage-dir", "instagram-private"), instagramImages);
                }
            });
        }
    }

    private static void collectPaths(String parent, List<ForeignKey> references,
            List<ForeignKey> path, Set<String> visited, List<List<ForeignKey>> output) {
        for (ForeignKey fk : references) {
            if (!fk.parent().equals(parent) || !fk.child().startsWith("ax_")
                    || visited.contains(fk.child())) continue;
            List<ForeignKey> next = new ArrayList<>(path);
            next.add(fk);
            output.add(next);
            Set<String> nextVisited = new HashSet<>(visited);
            nextVisited.add(fk.child());
            collectPaths(fk.child(), references, next, nextVisited, output);
        }
    }

    /** DELETE only the child alias, anchored through every FK to this user's AX project. */
    private static String deleteChildSql(List<ForeignKey> path) {
        int last = path.size() - 1;
        StringBuilder sql = new StringBuilder("DELETE c0 FROM ")
                .append(ident(path.get(last).child())).append(" c0");
        for (int index = last; index >= 0; index--) {
            ForeignKey fk = path.get(index);
            int childIndex = last - index;
            sql.append(" JOIN ").append(ident(fk.parent())).append(" c").append(childIndex + 1)
                    .append(" ON c").append(childIndex).append(".").append(ident(fk.childColumn()))
                    .append(" = c").append(childIndex + 1).append(".").append(ident(fk.parentColumn()));
        }
        sql.append(" WHERE c").append(path.size()).append(".id = ? AND c")
                .append(path.size()).append(".user_id = ?");
        return sql.toString();
    }

    private static String ident(String identifier) {
        // All identifiers originate from information_schema, never an HTTP parameter.
        return "`" + identifier.replace("`", "``") + "`";
    }

    private static void deletePrivateFiles(String directory, List<String> names) {
        Path root = Path.of(directory).toAbsolutePath().normalize();
        for (String name : names) {
            if (name == null || !name.matches("[a-zA-Z0-9_-]+\\.(mp4|jpg|jpeg|png)")) continue;
            Path path = root.resolve(name).normalize();
            if (!path.startsWith(root)) continue;
            try { Files.deleteIfExists(path); }
            catch (IOException ex) { log.warn("AX 프로젝트 파일 정리 실패: {}", path, ex); }
        }
    }
}
