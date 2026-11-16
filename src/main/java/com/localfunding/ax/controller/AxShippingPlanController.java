package com.localfunding.ax.controller;

import com.localfunding.ax.dto.AxShippingPlanCalculation;
import com.localfunding.ax.dto.AxShippingPlanRequest;
import com.localfunding.ax.dto.AxShippingPlanResponse;
import com.localfunding.ax.service.AxShippingPlanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * 제작·배송 전용 API. 상품 판매 수량과 배송비는 판매 계획 DB 값만 사용합니다.
 * GET 조회 / PUT 임시저장 / POST calculate 미리계산 / POST confirm 확정
 */
@RestController
@RequestMapping("/api/ax/projects/{projectId}/shipping-plan")
public class AxShippingPlanController {
    private final AxShippingPlanService service;

    public AxShippingPlanController(AxShippingPlanService service) {
        this.service = service;
    }

    @GetMapping
    public AxShippingPlanResponse get(@PathVariable long projectId, Authentication authentication) {
        return service.get(projectId, authenticatedUserId(authentication));
    }

    @PutMapping
    public AxShippingPlanResponse saveDraft(@PathVariable long projectId,
                                            @Valid @RequestBody AxShippingPlanRequest request,
                                            Authentication authentication) {
        return service.saveDraft(projectId, authenticatedUserId(authentication), request);
    }

    @PostMapping("/calculate")
    public AxShippingPlanCalculation calculate(@PathVariable long projectId,
                                               @Valid @RequestBody AxShippingPlanRequest request,
                                               Authentication authentication) {
        return service.calculate(projectId, authenticatedUserId(authentication), request);
    }

    @PostMapping("/confirm")
    public AxShippingPlanResponse confirm(@PathVariable long projectId, Authentication authentication) {
        return service.confirm(projectId, authenticatedUserId(authentication));
    }

    private long authenticatedUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Long id)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return id;
    }
}
