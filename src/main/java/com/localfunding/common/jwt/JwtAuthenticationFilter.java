package com.localfunding.common.jwt;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;


    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {


        /*
         * JWT 추출
         *
         * 우선순위:
         *
         * 1. Authorization Header
         * 2. HttpOnly Cookie
         */
        String token =
                resolveToken(request);


        // 임시 AI 이미지 토큰이 URL에 포함되어 있어 로그에 원문을 기록하면 안 됩니다.
        String requestUri = request.getRequestURI();
        System.out.println("요청 URI = " +
                (requestUri.startsWith("/api/ax/ai-video/reference/")
                        ? "/api/ax/ai-video/reference/[redacted]" : requestUri));


        if (token != null) {


            boolean valid =
                    jwtProvider.validateToken(
                            token
                    );


            System.out.println(
                    "JWT 유효 여부 = "
                            + valid
            );


            if (valid) {


                Long userId =
                        jwtProvider.getUserId(
                                token
                        );


                String role =
                        jwtProvider.getRole(
                                token
                        );


                SimpleGrantedAuthority authority =
                        new SimpleGrantedAuthority(
                                "ROLE_" + role
                        );


                UsernamePasswordAuthenticationToken authentication =
                        UsernamePasswordAuthenticationToken.authenticated(

                                userId,

                                null,

                                List.of(authority)
                        );


                SecurityContextHolder
                        .getContext()
                        .setAuthentication(
                                authentication
                        );
            }
        }


        filterChain.doFilter(
                request,
                response
        );
    }


    /*
     * =========================================
     * JWT 추출
     * =========================================
     */
    private String resolveToken(
            HttpServletRequest request
    ) {


        /*
         * 1. Authorization Header 확인
         */
        String authorizationHeader =
                request.getHeader(
                        "Authorization"
                );


        if (authorizationHeader != null
                && authorizationHeader.startsWith(
                "Bearer "
        )) {

            return authorizationHeader.substring(7);
        }


        /*
         * 2. Cookie 확인
         *
         * 소셜 로그인 시
         * accessToken이라는 HttpOnly Cookie 사용
         */
        Cookie[] cookies =
                request.getCookies();


        if (cookies != null) {

            for (Cookie cookie : cookies) {

                if ("accessToken".equals(
                        cookie.getName()
                )) {

                    return cookie.getValue();
                }
            }
        }


        return null;
    }
}