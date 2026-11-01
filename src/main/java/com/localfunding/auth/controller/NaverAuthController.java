package com.localfunding.auth.controller;

import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.service.NaverOAuthService;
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
@RequestMapping("/api/auth/naver")
@RequiredArgsConstructor
public class NaverAuthController {

    private static final String STATE_COOKIE_NAME =
            "NAVER_OAUTH_STATE";

    private final NaverOAuthService naverOAuthService;


    /*
     * =========================================
     * 1. 네이버 로그인 시작
     * =========================================
     *
     * 브라우저에서:
     *
     * http://localhost:8080/api/auth/naver
     *
     * 로 접속하면 실행된다.
     */
    @GetMapping
    public ResponseEntity<Void> naverLogin() {

        /*
         * CSRF 공격 방지를 위한 랜덤 state 생성
         */
        String state =
                UUID.randomUUID().toString();


        /*
         * 네이버 로그인 URL 생성
         */
        String authorizationUrl =
                naverOAuthService
                        .createAuthorizationUrl(
                                state
                        );


        /*
         * state를 쿠키에 잠시 저장한다.
         *
         * callback에서 네이버가 돌려준 state와
         * 비교하기 위해 필요하다.
         */
        ResponseCookie stateCookie =
                ResponseCookie
                        .from(
                                STATE_COOKIE_NAME,
                                state
                        )

                        /*
                         * JavaScript에서는 읽지 못하게 한다.
                         */
                        .httpOnly(true)

                        /*
                         * localhost 개발 환경이므로 false
                         *
                         * 실제 HTTPS 배포 환경에서는
                         * true로 변경하는 것이 좋다.
                         */
                        .secure(false)

                        /*
                         * 네이버 → 우리 사이트로 돌아오는
                         * 최상위 GET 요청에서 쿠키가 전달될 수 있도록
                         * Lax 사용
                         */
                        .sameSite("Lax")

                        /*
                         * 우리 API 전체에서 사용 가능
                         */
                        .path("/")

                        /*
                         * 5분 동안만 유지
                         */
                        .maxAge(
                                Duration.ofMinutes(5)
                        )

                        .build();


        HttpHeaders headers =
                new HttpHeaders();


        /*
         * 브라우저에 state 쿠키 저장
         */
        headers.add(
                HttpHeaders.SET_COOKIE,
                stateCookie.toString()
        );


        /*
         * 네이버 로그인 페이지로 이동
         */
        headers.setLocation(
                URI.create(
                        authorizationUrl
                )
        );


        return new ResponseEntity<>(
                headers,
                HttpStatus.FOUND
        );
    }


    /*
     * =========================================
     * 2. 네이버 로그인 Callback
     * =========================================
     *
     * 네이버 로그인 성공 후:
     *
     * /api/auth/naver/callback
     * ?code=XXXX
     * &state=XXXX
     *
     * 형태로 돌아온다.
     */
    @GetMapping("/callback")
    public ResponseEntity<LoginResponse> callback(

            @RequestParam("code")
            String code,

            @RequestParam("state")
            String state,

            @CookieValue(
                    name = STATE_COOKIE_NAME,
                    required = false
            )
            String savedState

    ) {

        /*
         * =========================================
         * state 검증
         * =========================================
         *
         * 1. 쿠키가 없는 경우
         * 2. 네이버가 돌려준 state와 다른 경우
         *
         * 로그인 요청을 신뢰하지 않는다.
         */
        if (savedState == null
                || !savedState.equals(state)) {

            throw new IllegalStateException(
                    "네이버 로그인 state 값이 올바르지 않습니다."
            );
        }


        /*
         * =========================================
         * 실제 네이버 로그인 처리
         * =========================================
         *
         * code
         * ↓
         * 네이버 Access Token
         * ↓
         * 사용자 정보
         * ↓
         * User 조회 또는 생성
         * ↓
         * 우리 JWT 발급
         */
        LoginResponse loginResponse =
                naverOAuthService.login(
                        code,
                        state
                );


        /*
         * state는 한 번만 사용할 값이므로
         * 로그인 완료 후 쿠키 삭제
         */
        ResponseCookie deleteCookie =
                ResponseCookie
                        .from(
                                STATE_COOKIE_NAME,
                                ""
                        )

                        .httpOnly(true)
                        .secure(false)
                        .sameSite("Lax")
                        .path("/")

                        /*
                         * maxAge 0
                         * → 즉시 삭제
                         */
                        .maxAge(0)

                        .build();


        return ResponseEntity
                .ok()

                .header(
                        HttpHeaders.SET_COOKIE,
                        deleteCookie.toString()
                )

                .body(
                        loginResponse
                );
    }
}