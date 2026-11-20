package com.localfunding.instagram;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.util.HtmlUtils;

@RestController
public class InstagramUnifiedController {
    private final InstagramUnifiedService instagram;

    public InstagramUnifiedController(InstagramUnifiedService instagram) { this.instagram = instagram; }

    @PostMapping("/api/ax/projects/{projectId}/instagram/authorize")
    public ResponseEntity<?> authorize(@PathVariable long projectId, @AuthenticationPrincipal Long userId) {
        String launchUrl = instagram.launch(projectId, userId);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .body(Map.of("authorizationUrl", launchUrl));
    }

    @GetMapping("/api/instagram/oauth/launch")
    public ResponseEntity<Void> launch(@RequestParam(required = false) String ticket) {
        var auth = instagram.redeemLaunch(ticket);
        return ResponseEntity.status(HttpStatus.FOUND).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .header(HttpHeaders.SET_COOKIE, cookie(auth.state(), 600).toString())
                .location(java.net.URI.create(auth.authorizationUrl())).build();
    }

    @GetMapping("/api/instagram/oauth/callback")
    public ResponseEntity<?> callback(@RequestParam(required = false) String state, @RequestParam(required = false) String code,
            @RequestParam(required = false) String error, @CookieValue(name = "ax_instagram_state", required = false) String binding,
            HttpServletRequest request) {
        var connected = instagram.callback(state, binding, code, error);
        if (browser(request)) return page(HttpStatus.OK, "Instagram 계정을 연결했습니다. 원래 AX Studio 화면으로 돌아가 주세요.");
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
    public ResponseEntity<?> error(ResponseStatusException error, HttpServletRequest request) {
        if (browser(request)) return page(HttpStatus.valueOf(error.getStatusCode().value()),
                java.util.Objects.requireNonNullElse(error.getReason(), "Instagram 연결을 완료하지 못했습니다."));
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .body(Map.of("status", error.getStatusCode().value(),
                        "message", java.util.Objects.requireNonNullElse(error.getReason(), "Instagram 연결을 완료하지 못했습니다.")));
    }

    private static boolean browser(HttpServletRequest request) {
        String accept = request.getHeader(HttpHeaders.ACCEPT);
        return accept != null && accept.contains("text/html");
    }

    private static ResponseEntity<String> page(HttpStatus status, String message) {
        return ResponseEntity.status(status).contentType(MediaType.TEXT_HTML).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
                .header(HttpHeaders.SET_COOKIE, cookie("", 0).toString())
                .body("<!doctype html><html lang=\"ko\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                        + "<title>AX Studio · Instagram 연결</title><h1>Instagram 계정 연결</h1><p>"
                        + HtmlUtils.htmlEscape(message) + "</p><p>이 창을 닫고 AX Studio의 연결 상태를 확인해 주세요.</p></html>");
    }
}
