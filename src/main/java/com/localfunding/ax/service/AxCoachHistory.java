package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class AxCoachHistory {
    public record Message(long id, String role, String content, String model, Integer inputTokens,
                          Integer outputTokens, String createdAt) {}
    public record Page(List<Message> messages, Long before) {}

    private final JdbcTemplate jdbc;

    public AxCoachHistory(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void requireOwner(long projectId, long userId) {
        if (jdbc.queryForList("SELECT id FROM ax_projects WHERE id = ? AND user_id = ?",
                Long.class, projectId, userId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다.");
        }
    }

    public Page page(long projectId, long userId, Long before, int limit) {
        var rows = new ArrayList<>(jdbc.query("""
                SELECT m.id, m.role, m.content, m.model_name, m.input_tokens, m.output_tokens, m.created_at
                FROM ax_messages m
                JOIN ax_conversations c ON c.id = m.conversation_id
                WHERE c.ax_project_id = ? AND c.user_id = ? AND m.id < ?
                  AND m.role IN ('user', 'assistant')
                ORDER BY m.id DESC LIMIT ?
                """, (rs, i) -> new Message(rs.getLong("id"), rs.getString("role"),
                rs.getString("content"), rs.getString("model_name"),
                rs.getObject("input_tokens", Integer.class), rs.getObject("output_tokens", Integer.class),
                rs.getTimestamp("created_at").toLocalDateTime().toString()),
                projectId, userId, before == null ? Long.MAX_VALUE : before, limit + 1));
        boolean hasOlder = rows.size() > limit;
        if (hasOlder) rows.removeLast();
        Collections.reverse(rows);
        return new Page(rows, hasOlder ? rows.getFirst().id() : null);
    }

    public void requireCurrent(List<Message> messages, long after) {
        long latest = messages.isEmpty() ? 0 : messages.getLast().id();
        if (after != latest) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "새 대화가 저장됐어요. 대화를 갱신한 뒤 다시 보내주세요.");
        }
    }

    @Transactional
    public List<Message> append(long projectId, long userId, long after, String question, AxCoachOpenAi.Reply reply) {
        // Serialize commits across backend instances without holding a DB lock during generation.
        if (jdbc.queryForList("SELECT id FROM ax_projects WHERE id = ? AND user_id = ? FOR UPDATE",
                Long.class, projectId, userId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트를 찾을 수 없습니다.");
        }
        requireCurrent(page(projectId, userId, null, 1).messages(), after);
        jdbc.update("""
                INSERT INTO ax_conversations (ax_project_id, user_id, title)
                SELECT ?, ?, 'AX 코치' WHERE NOT EXISTS (
                    SELECT id FROM ax_conversations WHERE ax_project_id = ? AND user_id = ?
                )
                """, projectId, userId, projectId, userId);
        Long conversation = jdbc.queryForObject("""
                SELECT id FROM ax_conversations WHERE ax_project_id = ? AND user_id = ?
                ORDER BY id DESC LIMIT 1
                """, Long.class, projectId, userId);
        jdbc.update("""
                INSERT INTO ax_messages (conversation_id, role, content, model_name, input_tokens, output_tokens)
                VALUES (?, 'user', ?, NULL, NULL, NULL), (?, 'assistant', ?, ?, ?, ?)
                """, conversation, question, conversation, reply.text(), reply.model(), reply.inputTokens(), reply.outputTokens());
        jdbc.update("UPDATE ax_conversations SET updated_at = CURRENT_TIMESTAMP(6) WHERE id = ?", conversation);
        return page(projectId, userId, null, 2).messages();
    }
}
