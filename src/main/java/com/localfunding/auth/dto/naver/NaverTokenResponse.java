package com.localfunding.auth.dto.naver;

import com.fasterxml.jackson.annotation.JsonProperty;

public record NaverTokenResponse(

        /*
         * 네이버 Access Token
         */
        @JsonProperty("access_token")
        String accessToken,


        /*
         * Refresh Token
         */
        @JsonProperty("refresh_token")
        String refreshToken,


        /*
         * 토큰 타입
         *
         * 보통 bearer
         */
        @JsonProperty("token_type")
        String tokenType,


        /*
         * Access Token 만료 시간
         *
         * 네이버에서는 문자열로 내려올 수 있어서
         * String으로 받는다.
         */
        @JsonProperty("expires_in")
        String expiresIn

) {
}