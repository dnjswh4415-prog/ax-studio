package com.localfunding.instagram;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class InstagramUnifiedController {
    private final InstagramUnifiedService instagram;

    public InstagramUnifiedController(InstagramUnifiedService instagram) { this.instagram = instagram; }

    @PostMapping("/api/ax/projects/{projectId}/instagram/authorize")
    public ResponseEntity<?> authorize(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        var auth = instagram.authorize(projectId, userId);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookie(auth.state(), 600).toString())
                .body(Map.of("authorizationUrl", auth.authorizationUrl()));
    }

    @GetMapping("/api/instagram/oauth/callback")
    public ResponseEntity<?> callback(@RequestParam(required = false) String state, @RequestParam(required = false) String code,
            @RequestParam(required = false) String error, @CookieValue(name = "ax_instagram_state", required = false) String binding) {
        var connected = instagram.callback(state, binding, code, error);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Referrer-Policy", "no-referrer")
                .header(HttpHeaders.SET_COOKIE, cookie("", 0).toString())
                .body(Map.of("projectId", connected.projectId(), "accountIds", connected.accountIds(), "status", "CONNECTED"));
    }

    @GetMapping("/api/ax/projects/{projectId}/instagram/status")
    public Map<String, Object> status(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        return instagram.capabilities(projectId, userId);
    }

    @DeleteMapping("/api/ax/projects/{projectId}/instagram/connection")
    public Map<String, Boolean> disconnect(@PathVariable long projectId, @AuthenticationPrincipal Long userId,
            @RequestParam(required = false) Long accountId) {
        instagram.disconnect(projectId, userId, accountId);
        return Map.of("disconnected", true);
    }

    private static ResponseCookie cookie(String value, long seconds) {
        return ResponseCookie.from("ax_instagram_state", value).httpOnly(true).secure(true).sameSite("Lax")
                .path("/api/instagram/oauth/callback").maxAge(seconds).build();
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .body(Map.of("status", error.getStatusCode().value(),
                        "message", java.util.Objects.requireNonNullElse(error.getReason(), "Instagram 연결을 완료하지 못했습니다.")));
    }
}
