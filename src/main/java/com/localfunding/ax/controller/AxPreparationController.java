package com.localfunding.ax.controller;

import com.localfunding.ax.dto.AxPreparationRequest;
import com.localfunding.ax.dto.AxPreparationResponse;
import com.localfunding.ax.service.AxPreparationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/ax/projects/{projectId}/preparation")
public class AxPreparationController {
    private final AxPreparationService service;

    @PutMapping
    public AxPreparationResponse save(@PathVariable Long projectId,
                                      @Valid @RequestBody AxPreparationRequest request,
                                      Authentication authentication) {
        return service.save(userId(authentication), projectId, request);
    }

    @GetMapping
    public ResponseEntity<AxPreparationResponse> get(@PathVariable Long projectId,
                                                     Authentication authentication) {
        AxPreparationResponse saved = service.get(userId(authentication), projectId);
        return saved == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(saved);
    }

    private Long userId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Long id)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return id;
    }
}
