package com.localfunding.common.jwt;

import com.localfunding.user.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtProvider {

    private final SecretKey secretKey;
    private final long accessTokenExpirationMs;

    public JwtProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.access-token-expiration-ms}") long accessTokenExpirationMs
    ) {

        // application.yml의 문자열 비밀키를
        // 실제 JWT 서명에 사용할 SecretKey로 변환
        this.secretKey = Keys.hmacShaKeyFor(
                secret.getBytes(StandardCharsets.UTF_8)
        );

        this.accessTokenExpirationMs = accessTokenExpirationMs;
    }

    // 로그인 성공 시 Access Token 생성
    public String createAccessToken(User user) {

        Date now = new Date();

        Date expiration = new Date(
                now.getTime()
                        + accessTokenExpirationMs
        );


        var jwtBuilder =
                Jwts.builder()

                        // 사용자 고유번호
                        .subject(
                                user.getId().toString()
                        )

                        // 권한
                        .claim(
                                "role",
                                user.getRole().name()
                        )

                        .issuedAt(
                                now
                        )

                        .expiration(
                                expiration
                        );


        /*
         * LOCAL 회원처럼 이메일이 있는 경우에만
         * JWT email claim 추가
         */
        if (user.getEmail() != null) {

            jwtBuilder.claim(
                    "email",
                    user.getEmail()
            );
        }


        return jwtBuilder
                .signWith(
                        secretKey
                )

                .compact();
    }

    // JWT가 정상적인 토큰인지 검사
    public boolean validateToken(String token) {
        try {
            parseClaims(token);

            // 여기까지 예외 없이 왔다면 정상 JWT
            return true;

        } catch (JwtException | IllegalArgumentException e) {

            // 만료, 위조, 잘못된 형식 등의 JWT면 false
            return false;
        }
    }

    // JWT에서 사용자 ID 추출
    public Long getUserId(String token) {

        String userId = parseClaims(token).getSubject();

        return Long.valueOf(userId);
    }

    // JWT에서 회원 권한(USER, CREATOR, ADMIN) 추출
    public String getRole(String token) {

        return parseClaims(token)
                .get("role", String.class);
    }

    // JWT를 실제로 해석하는 공통 메서드
    private Claims parseClaims(String token) {

        return Jwts.parser()

                // JWT를 만들 때 사용한 것과 같은 secretKey로
                // 서명이 정상인지 검증
                .verifyWith(secretKey)

                .build()

                // 우리가 만든 JWT는 "서명된 Claims JWT"이므로
                // parseSignedClaims 사용
                .parseSignedClaims(token)

                // JWT 내부 Payload 데이터 가져오기
                .getPayload();
    }
}