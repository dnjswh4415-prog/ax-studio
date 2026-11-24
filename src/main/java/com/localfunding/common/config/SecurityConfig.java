package com.localfunding.common.config;

import com.localfunding.common.jwt.JwtAuthenticationFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // JWT: 서버 세션을 만들지 않음
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .csrf(csrf -> csrf.disable())

            .exceptionHandling(exception -> exception
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write("""
                        {"status":401,"message":"인증이 필요합니다."}
                        """);
                })
                .accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write("""
                        {"status":403,"message":"접근 권한이 없습니다."}
                        """);
                })
            )

            .authorizeHttpRequests(auth -> auth
                // Spring 기본 에러 경로
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers(HttpMethod.GET, "/instagram-automation.openapi.json").permitAll()

                // 가입, 이메일 중복 확인, 로그인 (인증 전 사용)
                .requestMatchers(HttpMethod.POST, "/api/users").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/users/check-email").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()

                // 비밀번호 찾기: 로그인하지 않은 회원도 링크 요청/검증/변경 가능
                // PasswordResetController API 경로와 정확히 일치
                .requestMatchers(HttpMethod.POST,
                    "/api/auth/password-reset/request",
                    "/api/auth/password-reset/confirm"
                ).permitAll()
                .requestMatchers(HttpMethod.GET,
                    "/api/auth/password-reset/verify"
                ).permitAll()

                // YouTube Google OAuth 콜백은 일회용 state로 인증하므로 JWT 없이 접근 허용
                .requestMatchers(HttpMethod.GET, "/api/ax/youtube/callback").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/instagram/oauth/callback").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/instagram/oauth/launch").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/instagram/media/**", "/api/instagram/webhook").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/instagram/webhook").permitAll()
                // AI Gateway가 HTTPS로 사진을 읽을 수 있도록 일회성 랜덤 URL만 공개
                .requestMatchers(HttpMethod.GET, "/api/ax/ai-video/reference/**").permitAll()

                // 카카오 및 네이버 OAuth 로그인 (기존 설정 유지)
                .requestMatchers("/api/auth/kakao", "/api/auth/kakao/**").permitAll()
                .requestMatchers("/api/auth/naver", "/api/auth/naver/**").permitAll()

                // 토스 결제 테스트 페이지 (기존 설정 유지)
                .requestMatchers(
                    "/payment-test.html",
                    "/payment-success.html",
                    "/payment-fail.html"
                ).permitAll()

                // 공개 프로젝트 정보 API (기존 설정 유지)
                .requestMatchers(HttpMethod.GET, "/api/projects/guide").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/projects/pre-open").permitAll()

                // 프로젝트 API 역할별 접근 (기존 설정 유지)
                .requestMatchers(HttpMethod.POST, "/api/projects").hasRole("CREATOR")
                .requestMatchers(HttpMethod.PATCH, "/api/projects/**").hasRole("CREATOR")
                .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/projects/**").hasRole("CREATOR")

                // 관리자 및 권한 테스트 (기존 설정 유지)
                .requestMatchers("/api/test/admin").hasRole("ADMIN")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/test/creator").hasAnyRole("CREATOR", "ADMIN")

                // 그 외 API는 반드시 JWT 로그인 필요
                .anyRequest().authenticated()
            )

            // JWT 유효성 검사 필터
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
