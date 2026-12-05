package com.localfunding.ax.controller;

import com.localfunding.ax.service.AxYoutubeAuthService;
import com.localfunding.ax.service.AxYoutubeUploadService;
import com.localfunding.ax.service.AxYoutubeMetadataService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.env.Environment;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
public class AxYoutubeController {
    private final AxYoutubeAuthService auth;
    private final AxYoutubeUploadService uploader;
    private final AxYoutubeMetadataService metadata;
    private final Environment environment;

    public AxYoutubeController(AxYoutubeAuthService auth,
                               AxYoutubeUploadService uploader,
                               AxYoutubeMetadataService metadata,
                               Environment environment) {
        this.auth = auth;
        this.uploader = uploader;
        this.metadata = metadata;
        this.environment = environment;
    }

    @GetMapping("/api/ax/projects/{projectId}/youtube/status")
    public Map<String, Object> status(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return auth.status(projectId, userId);
    }

    @PostMapping("/api/ax/projects/{projectId}/youtube/authorize")
    public Map<String, String> authorize(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return auth.authorize(projectId, userId);
    }

    @DeleteMapping("/api/ax/projects/{projectId}/youtube/connection")
    public Map<String, Boolean> disconnect(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        auth.disconnect(projectId, userId);
        return Map.of("disconnected", true);
    }

    /** Google Cloud OAuth에 등록할 Redirect URI. 이 콜백만 JWT 없이 허용됩니다. */
    @GetMapping("/api/ax/youtube/callback")
    public void callback(@RequestParam(required = false) String code,
                         @RequestParam(required = false) String state,
                         @RequestParam(required = false) String error,
                         HttpServletResponse response) throws IOException {
        String frontend = environment.getProperty("app.frontend-origin", "http://127.0.0.1:5173");
        if (error != null && !error.isBlank()) {
            response.sendRedirect(frontend + "/sns_youtube?youtube=cancelled");
            return;
        }
        long projectId = auth.callback(state, code);
        response.sendRedirect(frontend + "/sns_youtube?youtube=connected&projectId=" + projectId);
    }

    /** AI rewrite: generated from owned, persisted project data and the user's storyboard. */
    @PostMapping("/api/ax/projects/{projectId}/youtube/metadata/suggest")
    public Map<String, Object> metadataSuggestion(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestBody AxYoutubeMetadataService.Request input) {
        return metadata.suggest(projectId, userId, input);
    }

    /** AI recommends editable scenes; actual MP4 generation is a separate paid operation. */
    @PostMapping(value = "/api/ax/projects/{projectId}/youtube/storyboard/suggest",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> storyboardSuggestion(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestPart("brief") String brief,
            @RequestPart(value = "referencePhoto", required = false) List<MultipartFile> referencePhotos) {
        return metadata.suggestStoryboard(projectId, userId, brief, referencePhotos);
    }

    @PostMapping(value = "/api/ax/projects/{projectId}/youtube/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(@PathVariable long projectId,
            @AuthenticationPrincipal Long userId,
            @RequestPart("video") MultipartFile video,
            @RequestPart(value = "thumbnail", required = false) MultipartFile thumbnail,
            @RequestParam String title,
            @RequestParam(defaultValue = "") String description,
            @RequestParam(defaultValue = "") String tags,
            @RequestParam(defaultValue = "private") String privacy,
            @RequestParam(defaultValue = "false") boolean madeForKids,
            @RequestParam(required = false) String publishAt) {
        return uploader.upload(projectId, userId, video, thumbnail, title,
                description, tags, privacy, madeForKids, publishAt);
    }
}
