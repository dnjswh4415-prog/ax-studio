package com.localfunding.auth.controller;

import com.localfunding.auth.dto.LoginRequest;
import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;


@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request
    ) {
        return authService.login(request);
    }

    // JWT 인증이 실제 동작하는지 확인하기 위한 임시 테스트 API
    @GetMapping("/check")
    public String checkAuthentication(
            Authentication authentication
    ) {

        Long userId =
                (Long) authentication.getPrincipal();

        return "JWT 인증 성공! 사용자 ID = " + userId;
    }
}