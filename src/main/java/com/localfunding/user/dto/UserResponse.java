package com.localfunding.user.dto;

import com.localfunding.user.entity.User;
import com.localfunding.user.entity.UserRole;

public record UserResponse(
        Long id,
        String email,
        String name,
        String phone,
        UserRole role
) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPhone(),
                user.getRole()
        );
    }
}