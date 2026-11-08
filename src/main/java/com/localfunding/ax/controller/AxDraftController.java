package com.localfunding.ax.controller;

import tools.jackson.databind.JsonNode;
import com.localfunding.ax.service.AxDraftService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/draft")
public class AxDraftController {
    private final AxDraftService service;

    public AxDraftController(AxDraftService service) {
        this.service = service;
    }

    public record DraftRequest(String screen, JsonNode values) {}

    @PutMapping
    public Map<String, Object> save(@PathVariable long projectId,
                                    @AuthenticationPrincipal Long userId,
                                    @RequestBody DraftRequest request) {
        if (userId == null) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return service.save(projectId, userId, request.screen(), request.values());
    }

    @GetMapping
    public JsonNode load(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        if (userId == null) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        return service.load(projectId, userId);
    }
}
