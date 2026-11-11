package com.localfunding.auth.controller;

import com.localfunding.auth.service.PasswordResetService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/password-reset")
public class PasswordResetController {
    private final PasswordResetService service;

    public PasswordResetController(PasswordResetService service) {
        this.service = service;
    }

    public record RequestEmail(
            @NotBlank @Email @Size(max = 255) String email
    ) {}

    public record VerifyToken(
            @NotBlank String token
    ) {}

    public record ResetPassword(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 72) String newPassword
    ) {}

    @PostMapping("/request")
    public Map<String, String> request(@Valid @RequestBody RequestEmail request) {
        service.requestReset(request.email());
        return Map.of("message", "가입된 일반 회원 이메일이라면 재설정 링크를 발송했습니다.");
    }

    @GetMapping("/verify")
    public Map<String, Boolean> verify(@RequestParam String token) {
        return Map.of("valid", service.isValid(token));
    }

    @PostMapping("/confirm")
    public ResponseEntity<Map<String, String>> confirm(@Valid @RequestBody ResetPassword request) {
        service.confirm(request.token(), request.newPassword());
        return ResponseEntity.ok(Map.of("message", "비밀번호가 변경되었습니다. 다시 로그인해주세요."));
    }
}
