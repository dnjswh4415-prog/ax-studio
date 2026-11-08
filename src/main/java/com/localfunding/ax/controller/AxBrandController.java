package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxBrandService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/branding")
public class AxBrandController {

    private final AxBrandService service;

    public AxBrandController(AxBrandService service) {
        this.service = service;
    }

    public record BrandRequest(
            String conceptCode,
            String conceptName,
            String brandName,
            String slogan,
            String tone,
            String status
    ) {}

    @PutMapping
    public Map<String, Object> save(
            @PathVariable Long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestBody BrandRequest request
    ) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return service.save(projectId, userId, request);
    }

    @GetMapping
    public Map<String, Object> get(
            @PathVariable Long projectId,
            @AuthenticationPrincipal Long userId
    ) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return service.get(projectId, userId);
    }
}
