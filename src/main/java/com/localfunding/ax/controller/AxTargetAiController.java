package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxTargetAiService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/target/ai")
public class AxTargetAiController {
    private final AxTargetAiService service;

    public AxTargetAiController(AxTargetAiService service) {
        this.service = service;
    }

    @GetMapping
    public JsonNode cached(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.cached(projectId, userId);
    }

    @PostMapping
    public JsonNode generate(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.generate(projectId, userId);
    }
}
