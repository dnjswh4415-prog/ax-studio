package com.localfunding.ax.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/target")
public class AxProductTargetController {
    private final JdbcTemplate jdbc;
    public AxProductTargetController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record TargetRequest(
        @NotBlank @Size(max=2000) String targetCustomer,
        @NotBlank @Size(max=2000) String useCase,
        @NotBlank @Size(max=2000) String differentiation
    ) {}

    private void checkOwner(long id, Long userId) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM ax_projects WHERE id = ? AND user_id = ?",
                Integer.class, id, userId);
        if (count == null || count == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "본인 프로젝트를 찾을 수 없습니다.");
    }

    @PutMapping
    @Transactional
    public Map<String, Object> save(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @Valid @RequestBody TargetRequest req) {
        checkOwner(projectId, userId);
        jdbc.update("""
                INSERT INTO ax_product_targets (ax_project_id, target_customer, use_case, differentiation)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                  target_customer=VALUES(target_customer), use_case=VALUES(use_case),
                  differentiation=VALUES(differentiation), updated_at=CURRENT_TIMESTAMP(6)
                """, projectId, req.targetCustomer().trim(), req.useCase().trim(), req.differentiation().trim());
        return Map.of("saved", true, "projectId", projectId);
    }

    @GetMapping
    public Map<String, Object> get(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        checkOwner(projectId, userId);
        var found = jdbc.queryForList("""
                SELECT target_customer, use_case, differentiation
                FROM ax_product_targets WHERE ax_project_id = ? LIMIT 1
                """, projectId);
        if (found.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "저장된 타깃 정보가 없습니다.");
        var item = found.get(0);
        return Map.of("targetCustomer", item.get("target_customer"), "useCase", item.get("use_case"),
                "differentiation", item.get("differentiation"));
    }
}
