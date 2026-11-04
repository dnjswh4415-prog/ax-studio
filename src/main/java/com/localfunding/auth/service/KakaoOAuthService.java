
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

    // 외부 카카오 API 호출
    private final RestClient restClient = RestClient.create();

    // =========================================
    // application.yml 설정값
    // =========================================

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


    // =========================================
    // 1. 카카오 로그인 URL 생성
    // =========================================
    // 변경 사항:
    // CSRF 방어를 위한 state 매개변수 추가
    //
    // Controller에서 생성한 state를 전달받는다.
    // =========================================

    public String createAuthorizationUrl(String state) {

        if (state == null || state.isBlank()) {
            throw new IllegalArgumentException(
                    "카카오 OAuth state 값이 필요합니다."
            );
        }

        return UriComponentsBuilder
                .fromUriString(authorizationUri)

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

                .queryParam(
                        "scope",
                        "profile_nickname"
                )

                // 새롭게 추가한 부분
                .queryParam(
                        "state",
                        state
                )

                .build()
                .encode()
                .toUriString();
    }


    // =========================================
    // 2. 카카오 로그인 처리
    // =========================================
    //
    // 카카오 인가 코드
    //     ↓
    // 카카오 Access Token
    //     ↓
    // 카카오 사용자 정보
    //     ↓
    // MySQL 회원 조회 또는 생성
    //     ↓
    // 우리 서비스 JWT 발급
    //
    // =========================================

    @Transactional
    public LoginResponse login(String authorizationCode) {

        // 1. 카카오 Access Token 발급
        KakaoTokenResponse tokenResponse =
                getAccessToken(authorizationCode);


        // 2. 카카오 사용자 정보 조회
        KakaoUserResponse kakaoUser =
                getUserInfo(
                        tokenResponse.accessToken()
                );


        // 3. 카카오 사용자 고유 ID
        String providerId =
                String.valueOf(kakaoUser.id());


        // 4. 카카오 닉네임
        String nickname = null;

        if (kakaoUser.properties() != null) {
            nickname =
                    kakaoUser.properties().nickname();
        }

        String finalNickname = nickname;


        // 5. 기존 소셜 회원 확인
        // 없으면 자동 회원가입
        User user = userRepository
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

                    return userRepository.save(newUser);
                });


        // 6. 우리 서비스 JWT 발급
        String accessToken =
                jwtProvider.createAccessToken(user);


        // 7. 로그인 결과 반환
        return LoginResponse.from(
                user,
                accessToken
        );
    }


    // =========================================
    // 3. 카카오 Access Token 요청
    // =========================================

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

                        .uri(tokenUri)

                        .contentType(
                                MediaType.APPLICATION_FORM_URLENCODED
                        )

                        .body(formData)

                        .retrieve()

                        .body(KakaoTokenResponse.class);


        if (response == null
                || response.accessToken() == null) {

            throw new IllegalStateException(
                    "카카오 Access Token 발급에 실패했습니다."
            );
        }

        return response;
    }


    // =========================================
    // 4. 카카오 사용자 정보 조회
    // =========================================

    private KakaoUserResponse getUserInfo(
            String accessToken
    ) {

        KakaoUserResponse response =
                restClient
                        .get()

                        .uri(userInfoUri)

                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )

                        .retrieve()

                        .body(KakaoUserResponse.class);


        if (response == null
                || response.id() == null) {

            throw new IllegalStateException(
                    "카카오 사용자 정보 조회에 실패했습니다."
            );
        }

        return response;
    }
}
