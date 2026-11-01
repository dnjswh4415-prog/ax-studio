package com.localfunding.creator.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreatorCreateRequest(

        @NotBlank(message = "창작자명은 필수입니다.")
        @Size(max = 30, message = "창작자명은 30자 이하로 입력해주세요.")
        String creatorName,

        @Size(max = 1000, message = "소개는 1000자 이하로 입력해주세요.")
        String introduction,

        @NotBlank(message = "활동 지역은 필수입니다.")
        String region,

        @NotBlank(message = "공예 분야는 필수입니다.")
        String craftField

) {
}