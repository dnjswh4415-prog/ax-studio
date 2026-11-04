package com.localfunding.auth.controller;

import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.service.KakaoOAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.Duration;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth/kakao")
@RequiredArgsConstructor
public class KakaoAuthController {
    private static final String STATE_COOKIE_NAME = "KAKAO_OAUTH_STATE";
    private final KakaoOAuthService kakaoOAuthService;
    private final OAuthPopupResponse popupResponse;

    @GetMapping
    public ResponseEntity<Void> kakaoLogin() {
        String state = UUID.randomUUID().toString();
        String url = kakaoOAuthService.createAuthorizationUrl(state);
        ResponseCookie cookie = ResponseCookie.from(STATE_COOKIE_NAME, state)
                .httpOnly(true).secure(false).sameSite("Lax")
                .path("/").maxAge(Duration.ofMinutes(5)).build();
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(url))
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .header("Cache-Control", "no-store")
                .build();
    }

    @GetMapping("/callback")
    public ResponseEntity<String> callback(
            @RequestParam("code") String code,
            @RequestParam("state") String state,
            @CookieValue(name = STATE_COOKIE_NAME, required = false) String savedState
    ) {
        if (savedState == null || !savedState.equals(state)) {
            throw new IllegalStateException("카카오 로그인 state 값이 올바르지 않습니다.");
        }
        LoginResponse loginResponse = kakaoOAuthService.login(code);
        ResponseCookie deleted = ResponseCookie.from(STATE_COOKIE_NAME, "")
                .httpOnly(true).secure(false).sameSite("Lax")
                .path("/").maxAge(0).build();
        ResponseEntity<String> popup = popupResponse.success("kakao", loginResponse);
        return ResponseEntity.status(HttpStatus.OK)
                .headers(popup.getHeaders())
                .header(HttpHeaders.SET_COOKIE, deleted.toString())
                .body(popup.getBody());
    }
}
