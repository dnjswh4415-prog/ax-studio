package com.localfunding.auth.dto.kakao;

import com.fasterxml.jackson.annotation.JsonProperty;

public record KakaoUserResponse(

        /*
         * 카카오 회원 고유 ID
         *
         * 예:
         * 5087442679
         *
         * int 범위를 초과할 수 있으므로
         * 반드시 Long 사용
         */
        Long id,


        /*
         * 카카오의 properties 영역
         *
         * 현재는 nickname만 사용한다.
         */
        Properties properties,


        /*
         * 카카오 계정 정보
         */
        @JsonProperty("kakao_account")
        KakaoAccount kakaoAccount

) {

    /*
     * JSON:
     *
     * "properties": {
     *     "nickname": "홍길동"
     * }
     */
    public record Properties(

            String nickname

    ) {
    }


    /*
     * JSON:
     *
     * "kakao_account": {
     *     ...
     * }
     */
    public record KakaoAccount(

            Profile profile

    ) {
    }


    /*
     * JSON:
     *
     * "profile": {
     *     "nickname": "홍길동"
     * }
     */
    public record Profile(

            String nickname

    ) {
    }
}