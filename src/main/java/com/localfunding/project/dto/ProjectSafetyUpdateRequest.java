package com.localfunding.project.dto;

import jakarta.validation.constraints.Size;

public record ProjectSafetyUpdateRequest(

        /*
         * DRAFT 단계에서는 빈 값도 허용한다.
         *
         * 최종 심사 요청 시
         * 필수 입력 여부를 별도로 검사한다.
         */
        @Size(
                max = 5000,
                message = "신뢰와 안전 안내는 5000자 이하로 작성해주세요."
        )
        String riskNotice

) {
}