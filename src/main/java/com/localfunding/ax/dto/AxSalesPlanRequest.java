package com.localfunding.ax.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** 4단계 판매 계획 입력값. 가격은 원, 수량은 개, 수수료는 퍼센트(예: 5.00). */
public record AxSalesPlanRequest(
        @NotNull @Min(0) @Max(1_000_000_000L) Long unitCost,
        @NotNull @Min(0) @Max(1_000_000) Integer productionQuantity,
        @NotNull @Min(0) @Max(1_000_000) Integer expectedSales,
        @NotNull @Min(0) @Max(1_000_000_000L) Long unitPrice,
        @NotNull @Min(0) @Max(1_000_000_000L) Long shippingCost,
        @NotNull @Min(0) @Max(1_000_000_000L) Long shippingCharged,
        @NotNull @Min(0) @Max(1_000_000_000L) Long fixedCost,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00")
        @Digits(integer = 3, fraction = 2) BigDecimal salesFeePercent
) {}
