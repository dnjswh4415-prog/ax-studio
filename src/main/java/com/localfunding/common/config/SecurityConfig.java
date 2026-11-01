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
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http

                /*
                 * =========================================
                 * Session 사용 안 함
                 * =========================================
                 *
                 * 우리 서비스는 최종적으로 JWT를 사용한다.
                 *
                 * 카카오 로그인도
                 * 카카오 인증 완료
                 * → 우리 JWT 발급
                 *
                 * 방식이므로 서버 Session을 사용할 필요가 없다.
                 */
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )


                /*
                 * 기본 로그인 화면 사용 안 함
                 */
                .formLogin(form ->
                        form.disable()
                )


                /*
                 * HTTP Basic 인증 사용 안 함
                 */
                .httpBasic(basic ->
                        basic.disable()
                )


                /*
                 * REST API + JWT 방식이므로 CSRF 비활성화
                 */
                .csrf(csrf ->
                        csrf.disable()
                )


                /*
                 * =========================================
                 * 401 / 403 처리
                 * =========================================
                 */
                .exceptionHandling(exception -> exception

                        /*
                         * JWT 없음 / 잘못된 인증
                         *
                         * → 401 Unauthorized
                         */
                        .authenticationEntryPoint(
                                (
                                        request,
                                        response,
                                        authException
                                ) -> {

                                    response.setStatus(
                                            HttpServletResponse.SC_UNAUTHORIZED
                                    );

                                    response.setContentType(
                                            "application/json;charset=UTF-8"
                                    );

                                    response
                                            .getWriter()
                                            .write(
                                                    """
                                                    {
                                                      "status": 401,
                                                      "message": "인증이 필요합니다."
                                                    }
                                                    """
                                            );
                                }
                        )


                        /*
                         * 로그인은 했지만 권한 부족
                         *
                         * → 403 Forbidden
                         */
                        .accessDeniedHandler(
                                (
                                        request,
                                        response,
                                        accessDeniedException
                                ) -> {

                                    response.setStatus(
                                            HttpServletResponse.SC_FORBIDDEN
                                    );

                                    response.setContentType(
                                            "application/json;charset=UTF-8"
                                    );

                                    response
                                            .getWriter()
                                            .write(
                                                    """
                                                    {
                                                      "status": 403,
                                                      "message": "접근 권한이 없습니다."
                                                    }
                                                    """
                                            );
                                }
                        )
                )


                /*
                 * =========================================
                 * URL 권한 설정
                 * =========================================
                 */
                .authorizeHttpRequests(auth -> auth



                        /*
                         * Spring 내부 Error 요청
                         */
                        .dispatcherTypeMatchers(
                                DispatcherType.ERROR
                        ).permitAll()


                        .requestMatchers(
                                "/error"
                        ).permitAll()


                        /*
                         * =========================================
                         * 일반 회원가입
                         * =========================================
                         */
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/users"
                        ).permitAll()


                        /*
                         * =========================================
                         * 일반 이메일 로그인
                         * =========================================
                         */
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login"
                        ).permitAll()


                        /*
                         * =========================================
                         * 카카오 로그인
                         * =========================================
                         *
                         * 앞으로 만들 API
                         *
                         * GET /api/auth/kakao
                         * GET /api/auth/kakao/callback
                         */
                        .requestMatchers(
                                "/api/auth/kakao",
                                "/api/auth/kakao/**"
                        ).permitAll()



                        .requestMatchers(
                                "/api/auth/naver",
                                "/api/auth/naver/**"
                        ).permitAll()

                        .requestMatchers(
                                "/payment-test.html",
                                "/payment-success.html",
                                "/payment-fail.html"
                        ).permitAll()


                        /*
                         * =========================================
                         * 공개 프로젝트 API
                         * =========================================
                         */
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/projects/guide"
                        ).permitAll()


                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/projects/pre-open"
                        ).permitAll()


                        /*
                         * =========================================
                         * 프로젝트 생성
                         * =========================================
                         *
                         * CREATOR만 프로젝트 생성 가능
                         */
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/projects"
                        ).hasRole(
                                "CREATOR"
                        )

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/projects/**"
                        ).hasRole(
                                "CREATOR"
                        )



                        /* 사진 가져오는 메소드*/
                        .requestMatchers(
                                HttpMethod.GET,
                                "/uploads/**"
                        ).permitAll()

                        /* 사진 post 메소드*/
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/projects/**"
                        ).hasRole("CREATOR")




                        /*
                         * =========================================
                         * ADMIN 권한 테스트
                         * =========================================
                         */
                        .requestMatchers(
                                "/api/test/admin"
                        ).hasRole(
                                "ADMIN"
                        )

                        /*
                         * =========================================
                         * 관리자 프로젝트 API
                         * =========================================
                         */
                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole(
                                "ADMIN"
                        )



                        /*
                         * =========================================
                         * CREATOR / ADMIN 권한 테스트
                         * =========================================
                         */
                        .requestMatchers(
                                "/api/test/creator"
                        ).hasAnyRole(
                                "CREATOR",
                                "ADMIN"
                        )





                        /*
                         * 위에 명시되지 않은 모든 API
                         *
                         * → 로그인 필요
                         */
                        .anyRequest()
                        .authenticated()
                )


                /*
                 * =========================================
                 * JWT 인증 필터
                 * =========================================
                 *
                 * UsernamePasswordAuthenticationFilter보다
                 * 먼저 실행한다.
                 */
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );


        return http.build();
    }
}