package com.localfunding.reward.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record RewardCreateRequest(

        /*
         * 선물명
         */
        @NotBlank(
                message = "선물명을 입력해주세요."
        )
        @Size(
                max = 100,
                message = "선물명은 100자 이하로 입력해주세요."
        )
        String name,


        /*
         * 선물 소개
         */
        @Size(
                max = 1000,
                message = "선물 소개는 1000자 이하로 입력해주세요."
        )
        String description,


        /*
         * 구성품
         *
         * 예:
         * 머그 1개, 접시 1개
         */
        String components,


        /*
         * 선물 금액
         */
        @NotNull(
                message = "선물 금액을 입력해주세요."
        )
        @Positive(
                message = "선물 금액은 0원보다 커야 합니다."
        )
        Long pledgeAmount,


        /*
         * 배송비
         *
         * 0원 가능
         */
        @Min(
                value = 0,
                message = "배송비는 0원 이상이어야 합니다."
        )
        Long shippingFee,


        /*
         * 배송비 포함 여부
         */
        boolean shippingIncluded,


        /*
         * 수량 제한
         *
         * null이면 제한 없음
         */
        @Positive(
                message = "수량 제한은 1개 이상이어야 합니다."
        )
        Integer quantityLimit,


        /*
         * 디지털 리워드 여부
         */
        boolean digitalReward,


        /*
         * 추천 리워드 여부
         */
        boolean recommended,


        /*
         * 예상 발송일
         */
        @NotNull(
                message = "예상 발송일을 입력해주세요."
        )
        LocalDate estimatedDeliveryDate

) {
}