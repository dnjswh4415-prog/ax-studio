package com.localfunding.auth.service;

import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.dto.naver.NaverTokenResponse;
import com.localfunding.auth.dto.naver.NaverUserResponse;
import com.localfunding.common.jwt.JwtProvider;
import com.localfunding.user.entity.AuthProvider;
import com.localfunding.user.entity.User;
import com.localfunding.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

@Service
@RequiredArgsConstructor
public class NaverOAuthService {

    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;

    /*
     * 외부 네이버 API 호출용
     */
    private final RestClient restClient =
            RestClient.create();


    /*
     * ==============================
     * application.yml 값
     * ==============================
     */

    @Value("${oauth.naver.client-id}")
    private String clientId;

    @Value("${oauth.naver.client-secret}")
    private String clientSecret;

    @Value("${oauth.naver.redirect-uri}")
    private String redirectUri;

    @Value("${oauth.naver.authorization-uri}")
    private String authorizationUri;

    @Value("${oauth.naver.token-uri}")
    private String tokenUri;

    @Value("${oauth.naver.user-info-uri}")
    private String userInfoUri;


    /*
     * =========================================
     * 1. 네이버 로그인 페이지 URL 생성
     * =========================================
     *
     * state는 Controller에서 랜덤으로 생성해서
     * 이 메서드에 전달한다.
     */
    public String createAuthorizationUrl(
            String state
    ) {

        return UriComponentsBuilder
                .fromUriString(
                        authorizationUri
                )

                .queryParam(
                        "response_type",
                        "code"
                )

                .queryParam(
                        "client_id",
                        clientId
                )

                .queryParam(
                        "redirect_uri",
                        redirectUri
                )

                /*
                 * CSRF 공격 방지를 위한 값
                 */
                .queryParam(
                        "state",
                        state
                )

                .build()
                .encode()
                .toUriString();
    }


    /*
     * =========================================
     * 2. 네이버 로그인 전체 처리
     * =========================================
     *
     * code
     * ↓
     * 네이버 Access Token
     * ↓
     * 네이버 사용자 정보
     * ↓
     * 우리 User 조회 / 생성
     * ↓
     * 우리 JWT 발급
     */
    @Transactional
    public LoginResponse login(
            String authorizationCode,
            String state
    ) {

        /*
         * Step 1.
         * 인가 코드 → 네이버 Access Token
         */
        NaverTokenResponse tokenResponse =
                getAccessToken(
                        authorizationCode,
                        state
                );


        /*
         * Step 2.
         * Access Token → 네이버 사용자 정보
         */
        NaverUserResponse naverUser =
                getUserInfo(
                        tokenResponse.accessToken()
                );


        if (naverUser.response() == null
                || naverUser.response().id() == null) {

            throw new IllegalStateException(
                    "네이버 사용자 정보를 가져올 수 없습니다."
            );
        }


        /*
         * 네이버 사용자 고유 ID
         *
         * 우리 DB의 provider_id에 저장한다.
         */
        String providerId =
                naverUser
                        .response()
                        .id();


        /*
         * 네이버에서 제공하는 이메일
         *
         * 사용자가 제공하지 않은 경우
         * null일 수 있다.
         */
        String email =
                naverUser
                        .response()
                        .email();


        /*
         * 이름 우선 사용
         */
        String name =
                naverUser
                        .response()
                        .name();


        /*
         * 이름이 없으면 nickname 사용
         */
        if (name == null || name.isBlank()) {

            name =
                    naverUser
                            .response()
                            .nickname();
        }


        /*
         * 그것도 없다면 기본값 사용
         */
        if (name == null || name.isBlank()) {

            name = "네이버 사용자";
        }


        /*
         * =========================================
         * Step 3.
         * provider + providerId로 기존 회원 조회
         * =========================================
         */
        User existingSocialUser =
                userRepository
                        .findByProviderAndProviderId(
                                AuthProvider.NAVER,
                                providerId
                        )
                        .orElse(null);


        User user;


        if (existingSocialUser != null) {

            /*
             * 이미 네이버로 가입된 회원
             *
             * 새로 INSERT 하지 않고
             * 기존 User를 사용한다.
             */
            user = existingSocialUser;

        } else {

            /*
             * =========================================
             * 이메일 중복 확인
             * =========================================
             *
             * 네이버에서 이메일을 받았는데
             * 이미 LOCAL 또는 다른 소셜 계정이
             * 같은 이메일을 사용하고 있다면
             * 자동으로 계정을 합치지 않는다.
             */
            if (email != null
                    && !email.isBlank()
                    && userRepository
                    .findByEmail(email)
                    .isPresent()) {

                throw new IllegalStateException(
                        "이미 다른 로그인 방식으로 가입된 이메일입니다."
                );
            }


            /*
             * 신규 네이버 회원 생성
             *
             * password = null
             * role = USER
             * provider = NAVER
             */
            User newUser =
                    User.createSocialUser(
                            email,
                            name,
                            AuthProvider.NAVER,
                            providerId
                    );


            user =
                    userRepository.save(
                            newUser
                    );
        }


        /*
         * =========================================
         * Step 4.
         * 우리 서비스 JWT 발급
         * =========================================
         */
        String accessToken =
                jwtProvider.createAccessToken(
                        user
                );


        /*
         * 일반 로그인 / 카카오 로그인과 동일한
         * LoginResponse 반환
         */
        return LoginResponse.from(
                user,
                accessToken
        );
    }


    /*
     * =========================================
     * 3. 인가 코드 → 네이버 Access Token
     * =========================================
     */
    private NaverTokenResponse getAccessToken(
            String authorizationCode,
            String state
    ) {

        /*
         * Postman에서 사용했던
         * x-www-form-urlencoded 값과 같다.
         */
        MultiValueMap<String, String> formData =
                new LinkedMultiValueMap<>();


        formData.add(
                "grant_type",
                "authorization_code"
        );

        formData.add(
                "client_id",
                clientId
        );

        formData.add(
                "client_secret",
                clientSecret
        );

        formData.add(
                "code",
                authorizationCode
        );

        formData.add(
                "state",
                state
        );


        /*
         * POST
         * https://nid.naver.com/oauth2.0/token
         */
        NaverTokenResponse response =
                restClient
                        .post()

                        .uri(
                                tokenUri
                        )

                        .contentType(
                                MediaType.APPLICATION_FORM_URLENCODED
                        )

                        .body(
                                formData
                        )

                        .retrieve()

                        .body(
                                NaverTokenResponse.class
                        );


        if (response == null
                || response.accessToken() == null) {

            throw new IllegalStateException(
                    "네이버 Access Token 발급에 실패했습니다."
            );
        }


        return response;
    }


    /*
     * =========================================
     * 4. Access Token → 네이버 사용자 정보
     * =========================================
     */
    private NaverUserResponse getUserInfo(
            String accessToken
    ) {

        /*
         * GET
         * https://openapi.naver.com/v1/nid/me
         *
         * Authorization:
         * Bearer ACCESS_TOKEN
         */
        NaverUserResponse response =
                restClient
                        .get()

                        .uri(
                                userInfoUri
                        )

                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )

                        .retrieve()

                        .body(
                                NaverUserResponse.class
                        );


        if (response == null
                || response.response() == null
                || response.response().id() == null) {

            throw new IllegalStateException(
                    "네이버 사용자 정보 조회에 실패했습니다."
            );
        }


        return response;
    }
}