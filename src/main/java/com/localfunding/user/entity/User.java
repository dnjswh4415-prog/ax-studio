package com.localfunding.user.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    /*
     * LOCAL 회원은 이메일 필수
     *
     * 하지만 카카오/네이버 회원은
     * 이메일을 제공받지 못할 수 있으므로
     * DB에서는 NULL 허용
     */
    @Column(unique = true)
    private String email;


    /*
     * LOCAL 회원:
     * BCrypt 비밀번호 저장
     *
     * 소셜 회원:
     * NULL
     */
    private String password;


    @Column(nullable = false)
    private String name;


    /*
     * 소셜 로그인에서는 전화번호가 없을 수 있으므로
     * NULL 허용
     */
    private String phone;


    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;


    /*
     * LOCAL / KAKAO / NAVER
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AuthProvider provider;


    /*
     * 카카오 또는 네이버가 제공하는
     * 사용자 고유 ID
     *
     * LOCAL 회원은 NULL
     */
    @Column(name = "provider_id")
    private String providerId;


    @Column(nullable = false)
    private LocalDateTime createdAt;


    private LocalDateTime updatedAt;


    /*
     * =========================================
     * 일반 회원가입 생성자
     * =========================================
     */
    public User(
            String email,
            String password,
            String name,
            String phone,
            UserRole role
    ) {

        this.email = email;
        this.password = password;
        this.name = name;
        this.phone = phone;
        this.role = role;

        // 일반 회원가입은 LOCAL
        this.provider = AuthProvider.LOCAL;
        this.providerId = null;
    }


    /*
     * =========================================
     * 소셜 회원 생성
     * =========================================
     */
    public static User createSocialUser(
            String email,
            String name,
            AuthProvider provider,
            String providerId
    ) {

        User user = new User();

        user.email = email;

        // 소셜 회원은 우리 서비스 비밀번호 없음
        user.password = null;

        /*
         * 닉네임이 없을 경우를 대비
         */
        if (name == null || name.isBlank()) {
            user.name = "소셜 사용자";
        } else {
            user.name = name;
        }

        user.phone = null;

        // 소셜 회원도 처음에는 일반 USER
        user.role = UserRole.USER;

        user.provider = provider;
        user.providerId = providerId;

        return user;
    }


    /*
     * USER → CREATOR 등의 역할 변경
     */
    public void changeRole(
            UserRole role
    ) {

        this.role = role;
    }


    @PrePersist
    public void prePersist() {

        this.createdAt = LocalDateTime.now();
    }


    @PreUpdate
    public void preUpdate() {

        this.updatedAt = LocalDateTime.now();
    }
}