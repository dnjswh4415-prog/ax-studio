package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxBrandAiService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/ax/projects/{projectId}/branding/ai")
public class AxBrandAiController {
    private final AxBrandAiService ai;

    public AxBrandAiController(AxBrandAiService ai) {
        this.ai = ai;
    }

    @GetMapping("/{kind}")
    public JsonNode cached(@PathVariable long projectId,
                           @AuthenticationPrincipal Long userId,
                           @PathVariable String kind) {
        return ai.cached(projectId, userId, kind);
    }

    @PostMapping("/{kind}")
    public JsonNode generate(@PathVariable long projectId,
                             @AuthenticationPrincipal Long userId,
                             @PathVariable String kind) {
        return ai.generate(projectId, userId, kind);
    }
}
