package com.localfunding.auth.service;

import com.localfunding.auth.dto.LoginResponse;
import com.localfunding.auth.dto.kakao.KakaoTokenResponse;
import com.localfunding.auth.dto.kakao.KakaoUserResponse;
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
public class KakaoOAuthService {

    private final UserRepository userRepository;

    private final JwtProvider jwtProvider;


    /*
     * 외부 카카오 API 호출용
     */
    private final RestClient restClient =
            RestClient.create();


    @Value("${oauth.kakao.client-id}")
    private String clientId;


    @Value("${oauth.kakao.client-secret}")
    private String clientSecret;


    @Value("${oauth.kakao.redirect-uri}")
    private String redirectUri;


    @Value("${oauth.kakao.authorization-uri}")
    private String authorizationUri;


    @Value("${oauth.kakao.token-uri}")
    private String tokenUri;


    @Value("${oauth.kakao.user-info-uri}")
    private String userInfoUri;


    /*
     * =========================================
     * 카카오 로그인 페이지 URL 생성
     * =========================================
     */
    public String createAuthorizationUrl() {

        return UriComponentsBuilder
                .fromUriString(
                        authorizationUri
                )

                .queryParam(
                        "client_id",
                        clientId
                )

                .queryParam(
                        "redirect_uri",
                        redirectUri
                )

                .queryParam(
                        "response_type",
                        "code"
                )

                /*
                 * 현재 이메일 권한이 없으므로
                 * 닉네임만 요청
                 */
                .queryParam(
                        "scope",
                        "profile_nickname"
                )

                .build()
                .encode()
                .toUriString();
    }


    /*
     * =========================================
     * 카카오 로그인 전체 처리
     * =========================================
     *
     * code
     * ↓
     * 카카오 Access Token
     * ↓
     * 카카오 사용자 정보
     * ↓
     * 우리 User 조회 또는 생성
     * ↓
     * 우리 JWT 발급
     */
    @Transactional
    public LoginResponse login(
            String authorizationCode
    ) {

        /*
         * 1.
         * 인가 코드 → 카카오 Access Token
         */
        KakaoTokenResponse tokenResponse =
                getAccessToken(
                        authorizationCode
                );


        /*
         * 2.
         * Access Token → 카카오 사용자 정보
         */
        KakaoUserResponse kakaoUser =
                getUserInfo(
                        tokenResponse.accessToken()
                );


        /*
         * 카카오 사용자 고유번호
         *
         * Long → String으로 저장
         */
        String providerId =
                String.valueOf(
                        kakaoUser.id()
                );


        /*
         * 닉네임 가져오기
         */
        String nickname = null;

        if (kakaoUser.properties() != null) {

            nickname =
                    kakaoUser
                            .properties()
                            .nickname();
        }


        /*
         * 3.
         * 우리 DB에서 카카오 회원 조회
         *
         * 이미 가입되어 있다면 기존 User 사용
         *
         * 없다면 신규 User 생성
         */
        String finalNickname = nickname;

        User user =
                userRepository
                        .findByProviderAndProviderId(
                                AuthProvider.KAKAO,
                                providerId
                        )

                        .orElseGet(() -> {

                            User newUser =
                                    User.createSocialUser(
                                            null,
                                            finalNickname,
                                            AuthProvider.KAKAO,
                                            providerId
                                    );

                            return userRepository.save(
                                    newUser
                            );
                        });


        /*
         * 4.
         * 우리 서비스 JWT 발급
         */
        String accessToken =
                jwtProvider.createAccessToken(
                        user
                );


        /*
         * 기존 일반 로그인과 동일한
         * LoginResponse 사용
         */
        return LoginResponse.from(
                user,
                accessToken
        );
    }


    /*
     * =========================================
     * 인가 코드 → 카카오 Access Token
     * =========================================
     */
    private KakaoTokenResponse getAccessToken(
            String authorizationCode
    ) {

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
                "redirect_uri",
                redirectUri
        );

        formData.add(
                "code",
                authorizationCode
        );

        formData.add(
                "client_secret",
                clientSecret
        );


        KakaoTokenResponse response =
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
                                KakaoTokenResponse.class
                        );


        if (response == null
                || response.accessToken() == null) {

            throw new IllegalStateException(
                    "카카오 Access Token 발급에 실패했습니다."
            );
        }


        return response;
    }


    /*
     * =========================================
     * Access Token → 카카오 사용자 정보
     * =========================================
     */
    private KakaoUserResponse getUserInfo(
            String accessToken
    ) {

        KakaoUserResponse response =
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
                                KakaoUserResponse.class
                        );


        if (response == null
                || response.id() == null) {

            throw new IllegalStateException(
                    "카카오 사용자 정보 조회에 실패했습니다."
            );
        }


        return response;
    }
}