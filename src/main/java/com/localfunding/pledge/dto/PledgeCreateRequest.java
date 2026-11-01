package com.localfunding.pledge.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PledgeCreateRequest(

        @NotNull(
                message = "프로젝트를 선택해주세요."
        )
        Long projectId,


        @NotNull(
                message = "선물을 선택해주세요."
        )
        Long rewardId,


        @NotNull(
                message = "수량을 입력해주세요."
        )
        @Min(
                value = 1,
                message = "후원 수량은 1개 이상이어야 합니다."
        )
        Integer quantity

) {
}