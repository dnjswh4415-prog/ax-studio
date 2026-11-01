package com.localfunding.auth.service;

import com.localfunding.auth.dto.LoginRequest;
import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.common.exception.InvalidLoginException;
import com.localfunding.common.jwt.JwtProvider;
import com.localfunding.user.entity.AuthProvider;
import com.localfunding.user.entity.User;
import com.localfunding.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;


    /*
     * 일반 이메일 / 비밀번호 로그인
     */
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        // 이메일로 회원 조회
        User user = userRepository
                .findByEmail(request.email())
                .orElseThrow(() ->
                        new InvalidLoginException(
                                "이메일 또는 비밀번호가 올바르지 않습니다."
                        )
                );


        /*
         * 이메일 로그인은 LOCAL 회원만 사용할 수 있다.
         *
         * 카카오로 가입한 회원이
         * 일반 로그인 API를 사용하는 것을 막는다.
         */
        if (user.getProvider() != AuthProvider.LOCAL) {

            throw new InvalidLoginException(
                    "소셜 로그인으로 가입된 계정입니다."
            );
        }


        /*
         * LOCAL 회원인데 비밀번호가 없는 비정상적인 경우도 방어한다.
         */
        if (user.getPassword() == null) {

            throw new InvalidLoginException(
                    "이메일 또는 비밀번호가 올바르지 않습니다."
            );
        }


        // BCrypt 비밀번호 비교
        if (!passwordEncoder.matches(
                request.password(),
                user.getPassword()
        )) {

            throw new InvalidLoginException(
                    "이메일 또는 비밀번호가 올바르지 않습니다."
            );
        }


        /*
         * 로그인 성공
         *
         * 기존과 동일하게
         * 우리 서비스 JWT를 발급한다.
         */
        String accessToken =
                jwtProvider.createAccessToken(user);

        return LoginResponse.from(
                user,
                accessToken
        );
    }
}