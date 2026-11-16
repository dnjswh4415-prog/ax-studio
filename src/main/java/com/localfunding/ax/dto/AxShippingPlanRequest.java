package com.localfunding.ax.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/** 제작·배송 입력값. 수량과 배송비는 서버에서 확정된 판매 계획을 조회합니다. */
public record AxShippingPlanRequest(
        @NotBlank String productionMethod,
        @NotNull LocalDate productionStartDate,
        @NotNull @Min(1) @Max(1_000_000) Integer dailyCapacity,
        @NotNull @Min(0) @Max(3650) Integer bufferDays,
        @NotNull @Min(0) @Max(3650) Integer packingDays,
        @NotNull @Min(0) @Max(1_000_000) Integer sampleQuantity,
        @NotNull @Min(0) @Max(1_000_000) Integer defectQuantity
) {}
