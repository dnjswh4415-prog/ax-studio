package com.localfunding.ax.dto;

import java.time.LocalDate;

/** 실제 판매 계획을 기준으로 서버에서 다시 계산한 제작·출고 일정. */
public record AxShippingPlanCalculation(
        int productionQuantity,
        int expectedSales,
        long shippingCost,
        int workingDays,
        int productionDays,
        int availableQuantity,
        LocalDate productionEndDate,
        LocalDate estimatedShippingDate,
        boolean canFulfillExpectedSales
) {}
