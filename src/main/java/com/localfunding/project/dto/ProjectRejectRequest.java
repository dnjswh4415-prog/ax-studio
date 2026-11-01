package com.localfunding.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProjectRejectRequest(

        /*
         * 관리자 프로젝트 반려 사유
         */
        @NotBlank(
                message = "반려 사유를 입력해주세요."
        )

        @Size(
                max = 500,
                message = "반려 사유는 500자 이하로 입력해주세요."
        )

        String reason

) {
}