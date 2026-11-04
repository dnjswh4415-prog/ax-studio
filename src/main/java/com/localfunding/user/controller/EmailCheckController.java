package com.localfunding.user.controller;

import com.localfunding.user.repository.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Validated
public class EmailCheckController {

    private final UserRepository userRepository;

    @GetMapping("/check-email")
    public Map<String, Boolean> checkEmail(
            @RequestParam @NotBlank @Email String email
    ) {
        return Map.of("available", !userRepository.existsByEmail(email.trim()));
    }
}
