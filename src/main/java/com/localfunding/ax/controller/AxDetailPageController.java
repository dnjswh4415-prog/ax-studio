package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxDetailPageService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

/**
 * Authenticated five-step product detail page MVP.
 * Generation is deliberately separate from saving and downloading.
 */
@RestController
@RequestMapping("/api/ax/projects/{projectId}/detail-page")
public class AxDetailPageController {
    private final AxDetailPageService service;

    public AxDetailPageController(AxDetailPageService service) {
        this.service = service;
    }

    @GetMapping("/draft")
    public Map<String, Object> draft(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.draft(projectId, userId);
    }

    @PutMapping("/draft")
    public Map<String, Object> saveDraft(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @RequestBody JsonNode body) {
        return service.saveDraft(projectId, userId, body);
    }

    @PostMapping("/generate")
    public Map<String, Object> generate(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @RequestBody AxDetailPageService.GenerateRequest request) {
        return service.generate(projectId, userId, request);
    }

    @PostMapping("/approve")
    public Map<String,Object> approve(@PathVariable long projectId,@AuthenticationPrincipal Long userId,@RequestBody AxDetailPageService.ApprovalRequest request) {
        return service.approve(projectId,userId,request);
    }

    @PostMapping("/images")
    public Map<String,Object> generateImage(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @RequestBody AxDetailPageService.ImageRequest request) {
        return service.generateImage(projectId, userId, request);
    }

    @PostMapping("/review")
    public Map<String,Object> review(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @RequestBody AxDetailPageService.ReviewRequest request) {
        return service.review(projectId,userId,request);
    }

    @GetMapping("/versions")
    public List<Map<String, Object>> versions(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.versions(projectId, userId);
    }

    @GetMapping("/versions/{versionId}")
    public Map<String, Object> version(@PathVariable long projectId,
            @PathVariable long versionId, @AuthenticationPrincipal Long userId) {
        return service.version(projectId, userId, versionId);
    }

    @PostMapping("/versions")
    public Map<String, Object> saveVersion(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId, @RequestBody JsonNode body) {
        return service.saveVersion(projectId, userId, body);
    }
}
