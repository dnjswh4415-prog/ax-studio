package com.localfunding.user.service;

import com.localfunding.user.dto.UserCreateRequest;
import com.localfunding.user.dto.UserResponse;
import com.localfunding.user.entity.User;
import com.localfunding.user.entity.UserRole;
import com.localfunding.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.localfunding.common.exception.UserAlreadyExistsException;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public UserResponse createUser(UserCreateRequest request) {

        if (userRepository.existsByEmail(request.email())) {
            throw new UserAlreadyExistsException("이미 사용 중인 이메일입니다.");
        }

        String encodedPassword =
                passwordEncoder.encode(request.password());

        User user = new User(
                request.email(),
                encodedPassword,
                request.name(),
                request.phone(),
                UserRole.USER
        );

        User savedUser = userRepository.save(user);

        return UserResponse.from(savedUser);
    }
}