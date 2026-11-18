package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxOmniVideoService;
import org.springframework.http.MediaType;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

/** One 15-second 1080p video per confirmed user request. */
@RestController
public class AxOmniVideoController {
    private final AxOmniVideoService service;

    public AxOmniVideoController(AxOmniVideoService service) { this.service = service; }

    @GetMapping("/api/ax/projects/{projectId}/ai-video/config")
    public Map<String, Object> config(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.config(projectId, userId);
    }

    @GetMapping("/api/ax/projects/{projectId}/ai-video/latest")
    public Map<String, Object> latest(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return service.latest(projectId, userId);
    }

    @PostMapping(value = "/api/ax/projects/{projectId}/ai-video/generate",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> generate(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestPart("photo") MultipartFile photo,
            @RequestParam String prompt,
            @RequestParam(defaultValue = "16:9") String aspectRatio) {
        return service.start(projectId, userId, photo, prompt, aspectRatio);
    }

    @GetMapping("/api/ax/projects/{projectId}/ai-video/jobs/{jobId}")
    public Map<String, Object> job(@PathVariable long projectId,
            @PathVariable long jobId, @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "false") boolean refresh) {
        return service.status(projectId, userId, jobId, refresh);
    }

    @PostMapping("/api/ax/projects/{projectId}/ai-video/jobs/{jobId}/save")
    public Map<String, Object> save(@PathVariable long projectId,
            @PathVariable long jobId, @AuthenticationPrincipal Long userId) {
        return service.save(projectId, userId, jobId);
    }

    @GetMapping("/api/ax/projects/{projectId}/ai-video/jobs/{jobId}/download")
    public ResponseEntity<Resource> download(@PathVariable long projectId,
            @PathVariable long jobId, @AuthenticationPrincipal Long userId) {
        return service.download(projectId, userId, jobId);
    }

    /** Public HTTPS reference for the gateway, random token expires after one hour. */
    @GetMapping("/api/ax/ai-video/reference/{token}")
    public ResponseEntity<byte[]> reference(@PathVariable String token) {
        return service.reference(token);
    }
}
