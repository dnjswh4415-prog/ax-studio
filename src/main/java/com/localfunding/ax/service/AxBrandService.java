package com.localfunding.ax.service;

import com.localfunding.ax.controller.AxBrandController.BrandRequest;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class AxBrandService {
    private final JdbcTemplate jdbc;
    private final JsonMapper mapper;

    public AxBrandService(JdbcTemplate jdbc, JsonMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    private void checkOwner(Long projectId, Long userId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM ax_projects WHERE id = ? AND user_id = ? AND status IN ('DRAFT','IN_PROGRESS')",
                Integer.class, projectId, userId);
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "프로젝트가 없거나 편집할 수 없습니다.");
        }
    }

    private static String optional(String value, int max) {
        if (value == null || value.trim().isEmpty()) return null;
        String cleaned = value.trim();
        if (cleaned.length() > max) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "입력 글자 수를 초과했습니다.");
        }
        return cleaned;
    }

    @Transactional
    public Map<String, Object> save(Long projectId, Long userId, BrandRequest req) {
        checkOwner(projectId, userId);
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "요청이 없습니다.");
        String code = optional(req.conceptCode(), 10);
        boolean manual = "MANUAL".equals(code);
        if (!manual && !"A".equals(code) && !"B".equals(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "브랜딩 콘셉트를 선택해주세요.");
        }
        String name = optional(req.brandName(), 200);
        String slogan = optional(req.slogan(), 300);
        String tone = optional(req.tone(), 150);
        String status = optional(req.status(), 30);
        if (!"CONCEPT_SELECTED".equals(status) && !"CONFIRMED".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "브랜딩 상태가 잘못되었습니다.");
        }
        if (manual && (!"CONFIRMED".equals(status) || name == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "브랜드명을 입력하고 확정해주세요.");
        }
        if (!manual && "CONFIRMED".equals(status) && name == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "브랜드명을 입력해주세요.");
        }
        // Confirm the actual saved selection, not a later regenerated A/B candidate.
        var existingConcept = jdbc.queryForList("""
                SELECT concept_code FROM ax_brand_profiles WHERE ax_project_id = ?
                """, String.class, projectId);
        boolean sameCode = !existingConcept.isEmpty() && code.equals(existingConcept.getFirst());
        var existingNames = sameCode && !manual ? jdbc.queryForList("""
                SELECT concept_name FROM ax_brand_profiles WHERE ax_project_id = ?
                """, String.class, projectId) : java.util.List.<String>of();
        String existingName = existingNames.isEmpty() ? null : existingNames.getFirst();
        String conceptName = manual ? "직접 등록한 브랜드" :
                "CONFIRMED".equals(status) && existingName != null ? existingName : jdbc.query("""
                SELECT content FROM ax_artifacts
                WHERE ax_project_id = ? AND user_id = ?
                  AND artifact_type = 'BRANDING_AI_CONCEPTS'
                ORDER BY id DESC LIMIT 1
                """, rs -> {
                    if (!rs.next()) return null;
                    try {
                        var tree = mapper.readTree(rs.getString("content"));
                        for (var concept : tree.path("items")) {
                            if (code.equals(concept.path("code").asText())) {
                                return concept.path("title").asText(null);
                            }
                        }
                        return null;
                    } catch (Exception e) { return null; }
                }, projectId, userId);
        if (conceptName == null || conceptName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "AI 브랜딩 콘셉트를 먼저 생성하고 선택해주세요.");
        }
        // An explicitly selected regenerated candidate can have the same letter
        // but a different title. Only a real direction change invalidates names.
        boolean changedConcept = !existingConcept.isEmpty() && (!sameCode ||
                (existingName != null && !conceptName.equals(existingName)));
        // Clicking the already selected concept must not erase a confirmed name/slogan.
        // Only a genuinely different concept requires a new naming review.
        if ("CONCEPT_SELECTED".equals(status) && sameCode && !changedConcept) {
            return get(projectId, userId);
        }
        // 기존 프로젝트와 연결된 단일 행을 갱신합니다. 다른 프로젝트의 데이터에는 영향을 주지 않습니다.
        jdbc.update("""
            INSERT INTO ax_brand_profiles
                (ax_project_id, concept_code, concept_name, brand_name, slogan, tone, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                concept_code = VALUES(concept_code),
                concept_name = VALUES(concept_name),
                brand_name = VALUES(brand_name),
                slogan = VALUES(slogan),
                tone = VALUES(tone),
                status = VALUES(status),
                updated_at = CURRENT_TIMESTAMP(6)
            """, projectId, code, conceptName, name, slogan, tone, status);
        if (changedConcept) {
            jdbc.update("""
                    DELETE FROM ax_artifacts
                    WHERE ax_project_id = ? AND user_id = ? AND artifact_type = 'BRANDING_AI_NAMES'
                    """, projectId, userId);
        }
        return get(projectId, userId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> get(Long projectId, Long userId) {
        checkOwner(projectId, userId);
        return jdbc.query("""
            SELECT ax_project_id, concept_code, concept_name, brand_name, slogan, tone, status
            FROM ax_brand_profiles WHERE ax_project_id = ?
            """, rs -> {
            if (!rs.next()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "브랜딩 정보가 없습니다.");
            var result = new java.util.HashMap<String, Object>();
            result.put("projectId", rs.getLong("ax_project_id"));
            result.put("conceptCode", rs.getString("concept_code"));
            result.put("conceptName", rs.getString("concept_name"));
            result.put("brandName", rs.getString("brand_name"));
            result.put("slogan", rs.getString("slogan"));
            result.put("tone", rs.getString("tone"));
            result.put("status", rs.getString("status"));
            return result;
        }, projectId);
    }
}
