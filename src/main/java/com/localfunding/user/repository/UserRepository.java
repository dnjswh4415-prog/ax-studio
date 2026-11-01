package com.localfunding.user.repository;

import com.localfunding.user.entity.AuthProvider;
import com.localfunding.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository
        extends JpaRepository<User, Long> {


    /*
     * 일반 회원가입 이메일 중복 확인
     */
    boolean existsByEmail(
            String email
    );


    /*
     * 일반 이메일 로그인
     */
    Optional<User> findByEmail(
            String email
    );


    /*
     * 소셜 로그인 사용자 조회
     *
     * 예:
     *
     * provider = KAKAO
     * providerId = 5087442679
     */
    Optional<User> findByProviderAndProviderId(
            AuthProvider provider,
            String providerId
    );
}