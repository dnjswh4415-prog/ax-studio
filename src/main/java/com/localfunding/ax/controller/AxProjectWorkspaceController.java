package com.localfunding.ax.controller;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@RestController
@RequestMapping("/api/ax/projects")
public class AxProjectWorkspaceController {
    private final JdbcTemplate jdbc;
    private final com.localfunding.ax.service.AxProjectDeletionService deletionService;
    private final JsonMapper json;

    public AxProjectWorkspaceController(JdbcTemplate jdbc,
            com.localfunding.ax.service.AxProjectDeletionService deletionService,
            JsonMapper json) {
        this.jdbc = jdbc;
        this.deletionService = deletionService;
        this.json = json;
    }

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProject(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        deletionService.delete(projectId, userId);
    }

    private long authenticated(Long userId) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return userId;
    }

    // 사용자의 프로젝트만 조회. 새 프로젝트는 기존 목표 저장 API에서 projectId=null로 생성한다.
    @GetMapping
    public List<Map<String, Object>> myProjects(@AuthenticationPrincipal Long userId) {
        long uid = authenticated(userId);
        return jdbc.query("""
                SELECT p.id, p.title, p.status, p.updated_at, g.goal_type,
                       (SELECT a.content
                        FROM ax_artifacts a
                        WHERE a.ax_project_id = p.id AND a.user_id = p.user_id
                          AND a.artifact_type = 'DRAFT_SNAPSHOT'
                        ORDER BY a.id DESC LIMIT 1) AS draft_content
                FROM ax_projects p
                LEFT JOIN ax_project_goals g ON g.ax_project_id = p.id
                WHERE p.user_id = ?
                ORDER BY p.updated_at DESC, p.id DESC
                """, (rs, rowNum) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", rs.getLong("id"));
            row.put("title", rs.getString("title"));
            row.put("status", rs.getString("status"));
            row.put("goalType", rs.getString("goal_type"));
            String draft = rs.getString("draft_content");
            String lastScreen = null;
            int completedSteps = 0;
            if (draft != null && !draft.isBlank()) {
                try {
                    JsonNode snapshot = json.readTree(draft);
                    lastScreen = snapshot.path("screen").asText("");
                    JsonNode values = snapshot.path("values");
                    if ("완료".equals(values.path("p1").asText())) completedSteps++;
                    String concept = values.path("brandingConcept").asText();
                    boolean confirmedBrand = !values.path("brandName").asText().isBlank()
                            && !values.path("slogan").asText().isBlank()
                            && ("A".equals(concept) || "B".equals(concept));
                    if (!"YES".equals(values.path("brandingDirty").asText())
                            && ("완료".equals(values.path("p2").asText())
                              || "YES".equals(values.path("brandingExists").asText())
                              || confirmedBrand)) completedSteps++;
                    if ("완료".equals(values.path("p4").asText())) completedSteps++;
                    if ("완료".equals(values.path("p5").asText())) completedSteps++;
                    if ("완료".equals(values.path("p3").asText())) completedSteps++;
                } catch (Exception ignored) {
                    // Older malformed snapshots must not make the project appear complete.
                }
            }
            // A newer draft with invalidated flags takes precedence over a legacy status.
            // Never show a green 5/5 card just because status stayed COMPLETED after editing.
            boolean legacyComplete = (draft == null || draft.isBlank())
                    && List.of("COMPLETED", "COMPLETE", "DONE")
                        .contains(rs.getString("status").toUpperCase(java.util.Locale.ROOT));
            boolean complete = completedSteps == 5 || legacyComplete;
            row.put("lastScreen", lastScreen);
            row.put("completedSteps", complete ? 5 : completedSteps);
            row.put("fullyCompleted", complete);
            var updated = rs.getTimestamp("updated_at");
            row.put("updatedAt", updated == null ? null : updated.toLocalDateTime().toString());
            return row;
        }, uid);
    }

    // 정식 저장된 내용을 임시저장이 없는 경우에도 복원한다.
    @GetMapping("/{projectId}/workspace")
    public Map<String, Object> workspace(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        long uid = authenticated(userId);
        var rows = jdbc.queryForList("SELECT id, title, description FROM ax_projects WHERE id = ? AND user_id = ?", projectId, uid);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트에 접근할 수 없습니다.");
        Map<String, Object> values = new LinkedHashMap<>();
        var p = rows.get(0);
        if (p.get("title") != null) values.put("projectName", p.get("title"));
        if (p.get("description") != null) values.put("projectDescription", p.get("description"));

        // JOIN 대신 선택 조회하여 아직 작성되지 않은 단계도 허용한다.
        var details = jdbc.queryForList("""
                SELECT product_name, material, product_contents, dimensions,
                       usage_instructions, creative_intent
                FROM ax_product_details WHERE ax_project_id = ? LIMIT 1
                """, projectId);
        if (!details.isEmpty()) {
            var d = details.get(0);
            copy(d, values, "product_name", "productName");
            copy(d, values, "material", "material");
            copy(d, values, "product_contents", "productContents");
            copy(d, values, "dimensions", "dimensions");
            copy(d, values, "usage_instructions", "usageInstructions");
            copy(d, values, "creative_intent", "creativeIntent");
        }
        var targets = jdbc.queryForList("""
                SELECT target_customer, use_case, differentiation FROM ax_product_targets
                WHERE ax_project_id = ? LIMIT 1
                """, projectId);
        if (!targets.isEmpty()) {
            var d = targets.get(0);
            copy(d, values, "target_customer", "targetCustomer");
            copy(d, values, "use_case", "useCase");
            copy(d, values, "differentiation", "differentiation");
        }
        return Map.of("projectId", projectId, "values", values);
    }

    private static void copy(Map<String, Object> from, Map<String, Object> to, String db, String key) {
        if (from.get(db) != null) to.put(key, from.get(db));
    }
}
