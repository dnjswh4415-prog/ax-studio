package com.localfunding.auth.dto;

import com.localfunding.user.entity.User;
import com.localfunding.user.entity.UserRole;

public record LoginResponse(
        Long id,
        String email,
        String name,
        UserRole role,

        // 로그인 성공 후 발급되는 JWT
        String accessToken,

        // HTTP Authorization 헤더에서 사용할 토큰 종류
        String tokenType
) {

    public static LoginResponse from(
            User user,
            String accessToken
    ) {
        return new LoginResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getRole(),
                accessToken,
                "Bearer"
        );
    }
}