package com.localfunding.ax.controller;

import com.localfunding.ax.dto.AxSalesPlanCalculation;
import com.localfunding.ax.dto.AxSalesPlanRequest;
import com.localfunding.ax.dto.AxSalesPlanResponse;
import com.localfunding.ax.service.AxSalesPlanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * 4단계 판매 계획 API.
 * PUT: 입력 저장 / GET: 복원 / POST calculate: 저장 없이 미리 계산 / POST confirm: 확정.
 */
@RestController
@RequestMapping("/api/ax/projects/{projectId}/sales-plan")
public class AxSalesPlanController {
    private final AxSalesPlanService service;

    public AxSalesPlanController(AxSalesPlanService service) {
        this.service = service;
    }

    @PutMapping
    public AxSalesPlanResponse saveDraft(
            @PathVariable long projectId,
            @Valid @RequestBody AxSalesPlanRequest request,
            Authentication authentication) {
        return service.saveDraft(projectId, userId(authentication), request);
    }

    @GetMapping
    public ResponseEntity<AxSalesPlanResponse> get(
            @PathVariable long projectId,
            Authentication authentication) {
        AxSalesPlanResponse saved = service.get(projectId, userId(authentication));
        return saved == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(saved);
    }

    @PostMapping("/calculate")
    public AxSalesPlanCalculation calculate(
            @PathVariable long projectId,
            @Valid @RequestBody AxSalesPlanRequest request,
            Authentication authentication) {
        return service.calculate(projectId, userId(authentication), request);
    }

    @PostMapping("/confirm")
    public AxSalesPlanResponse confirm(
            @PathVariable long projectId,
            Authentication authentication) {
        return service.confirm(projectId, userId(authentication));
    }

    private long userId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Long id)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return id;
    }
}
