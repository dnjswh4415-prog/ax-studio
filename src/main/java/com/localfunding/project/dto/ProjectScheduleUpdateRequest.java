package com.localfunding.project.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ProjectScheduleUpdateRequest(

        /*
         * 목표 금액
         *
         * Figma 기준 최소 100,000원
         *
         * 임시저장이기 때문에
         * null 자체는 허용한다.
         */
        @Min(
                value = 100000,
                message = "목표 금액은 최소 100,000원 이상이어야 합니다."
        )
        Long goalAmount,


        /*
         * 목표 금액 사용 계획
         */
        @Size(
                max = 2000,
                message = "목표 금액 사용 계획은 2000자 이하로 입력해주세요."
        )
        String budgetPlan,


        /*
         * 펀딩 시작 / 종료
         */
        LocalDate startDate,
        LocalDate endDate,


        /*
         * 리워드 제작 시작 / 완료
         */
        LocalDate rewardProductionStartDate,
        LocalDate rewardProductionEndDate,


        /*
         * 배송 시작 / 완료
         */
        LocalDate shippingStartDate,
        LocalDate shippingEndDate

) {
}