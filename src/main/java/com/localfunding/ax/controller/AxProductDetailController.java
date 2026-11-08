package com.localfunding.ax.controller;

import com.localfunding.ax.dto.AxProductDetailRequest;
import com.localfunding.ax.dto.AxProductDetailResponse;
import com.localfunding.ax.service.AxProductDetailService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/ax/projects/{projectId}/product")
public class AxProductDetailController {
    private final AxProductDetailService service;

    @PutMapping
    public AxProductDetailResponse save(@PathVariable Long projectId,
                                        @Valid @RequestBody AxProductDetailRequest request,
                                        Authentication authentication) {
        return service.save(currentUserId(authentication), projectId, request);
    }

    @GetMapping
    public AxProductDetailResponse get(@PathVariable Long projectId, Authentication authentication) {
        return service.get(currentUserId(authentication), projectId);
    }

    private Long currentUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Long id))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return id;
    }
}
