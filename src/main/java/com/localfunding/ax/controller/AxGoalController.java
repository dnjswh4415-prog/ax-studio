package com.localfunding.ax.controller;

import com.localfunding.ax.dto.AxGoalRequest;
import com.localfunding.ax.dto.AxGoalResponse;
import com.localfunding.ax.service.AxGoalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/ax/projects/goal")
public class AxGoalController {
    private final AxGoalService service;

    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    public AxGoalResponse save(@Valid @RequestBody AxGoalRequest request,
                               Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Long userId)) {
            throw new org.springframework.web.server.ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return service.save(userId, request);
    }
}
