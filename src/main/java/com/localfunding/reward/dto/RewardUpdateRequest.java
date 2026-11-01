package com.localfunding.reward.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record RewardUpdateRequest(

        @NotBlank(
                message = "선물명을 입력해주세요."
        )
        @Size(
                max = 100,
                message = "선물명은 100자 이하로 입력해주세요."
        )
        String name,


        @Size(
                max = 1000,
                message = "선물 소개는 1000자 이하로 입력해주세요."
        )
        String description,


        String components,


        @NotNull(
                message = "선물 금액을 입력해주세요."
        )
        @Positive(
                message = "선물 금액은 0원보다 커야 합니다."
        )
        Long pledgeAmount,


        @Min(
                value = 0,
                message = "배송비는 0원 이상이어야 합니다."
        )
        Long shippingFee,


        boolean shippingIncluded,


        @Positive(
                message = "수량 제한은 1개 이상이어야 합니다."
        )
        Integer quantityLimit,


        boolean digitalReward,


        boolean recommended,


        @NotNull(
                message = "예상 발송일을 입력해주세요."
        )
        LocalDate estimatedDeliveryDate

) {
}