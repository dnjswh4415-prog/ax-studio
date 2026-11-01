package com.localfunding.auth.controller;

import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.service.KakaoOAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/auth/kakao")
@RequiredArgsConstructor
public class KakaoAuthController {

    private final KakaoOAuthService kakaoOAuthService;


    /*
     * =========================================
     * 카카오 로그인 시작
     * =========================================
     */
    @GetMapping
    public ResponseEntity<Void> kakaoLogin() {

        String authorizationUrl =
                kakaoOAuthService
                        .createAuthorizationUrl();


        HttpHeaders headers =
                new HttpHeaders();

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
     * 카카오 로그인 Callback
     * =========================================
     */
    @GetMapping("/callback")
    public LoginResponse callback(

            @RequestParam("code")
            String code

    ) {

        /*
         * 카카오 인증부터
         * 우리 JWT 발급까지
         * Service에서 처리
         */
        return kakaoOAuthService.login(
                code
        );
    }
}