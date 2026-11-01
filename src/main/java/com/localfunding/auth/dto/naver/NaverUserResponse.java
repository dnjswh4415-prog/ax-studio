package com.localfunding.auth.dto.naver;

public record NaverUserResponse(

        /*
         * API 처리 결과 코드
         *
         * 정상:
         * "00"
         */
        String resultcode,


        /*
         * 처리 결과 메시지
         *
         * 정상:
         * "success"
         */
        String message,


        /*
         * 실제 네이버 회원 정보
         */
        Response response

) {

    /*
     * 네이버 응답의
     *
     * "response": {
     *     ...
     * }
     *
     * 부분을 받는다.
     */
    public record Response(

            /*
             * 네이버 사용자 고유 ID
             *
             * 우리 DB의 providerId에 저장할 값
             */
            String id,


            /*
             * 네이버 이메일
             *
             * 사용자가 제공하지 않으면
             * null일 수 있다.
             */
            String email,


            /*
             * 네이버 이름
             */
            String name,


            /*
             * 네이버 별명
             */
            String nickname

    ) {
    }
}