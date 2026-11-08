package com.localfunding.ax.service;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class AxDraftService {
    private static final String TYPE = "DRAFT_SNAPSHOT";
    private final JdbcTemplate jdbc;
    private final JsonMapper mapper;

    public AxDraftService(JdbcTemplate jdbc, JsonMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    private void checkOwner(long projectId, long userId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM ax_projects WHERE id = ? AND user_id = ?",
                Integer.class, projectId, userId);
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트가 없거나 접근할 수 없습니다.");
        }
    }

    @Transactional
    public Map<String, Object> save(long projectId, long userId, String screen, JsonNode values) {
        checkOwner(projectId, userId);
        if (screen == null || !screen.matches("[a-z0-9_]{1,70}") || values == null || !values.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "임시저장 데이터가 올바르지 않습니다.");
        }
        String payload;
        try {
            payload = mapper.writeValueAsString(Map.of("screen", screen, "values", values));
        } catch (JacksonException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "임시저장 데이터 직렬화 실패");
        }
        // 같은 사용자의 동일 AX 프로젝트 최신 스냅샷을 갱신한다.
        // 기존 테이블에는 (project,type) 고유 인덱스가 없으므로 중복된 이전 데이터가 있어도 최신 행을 사용한다.
        var ids = jdbc.queryForList(
                "SELECT id FROM ax_artifacts WHERE ax_project_id = ? AND user_id = ? AND artifact_type = ? ORDER BY id DESC LIMIT 1",
                Long.class, projectId, userId, TYPE);
        if (ids.isEmpty()) {
            jdbc.update("INSERT INTO ax_artifacts(ax_project_id,user_id,artifact_type,title,content,status) VALUES (?,?,?,'AX 임시저장',?,'SAVED')",
                    projectId, userId, TYPE, payload);
        } else {
            jdbc.update("UPDATE ax_artifacts SET content = ?, updated_at = CURRENT_TIMESTAMP(6) WHERE id = ? AND ax_project_id = ? AND user_id = ?",
                    payload, ids.get(0), projectId, userId);
        }
        return Map.of("saved", true, "projectId", projectId, "screen", screen);
    }

    @Transactional(readOnly = true)
    public JsonNode load(long projectId, long userId) {
        checkOwner(projectId, userId);
        var rows = jdbc.queryForList(
                "SELECT content FROM ax_artifacts WHERE ax_project_id = ? AND user_id = ? AND artifact_type = ? ORDER BY id DESC LIMIT 1",
                projectId, userId, TYPE);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "저장된 임시저장이 없습니다.");
        }
        try {
            return mapper.readTree((String) rows.get(0).get("content"));
        } catch (JacksonException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "저장된 데이터 해석 실패");
        }
    }
}
