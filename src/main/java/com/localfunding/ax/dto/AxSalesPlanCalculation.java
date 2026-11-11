package com.localfunding.ax.dto;

import java.math.BigDecimal;

/** 서버에서 재계산한 결과. 'breakeven'이 null이면 판매 1개당 기여이익이 0 이하. */
public record AxSalesPlanCalculation(
        long revenue,
        long expenses,
        long profit,
        Long breakeven,
        long production,
        long delivery,
        long commission,
        long fixed,
        int quantity,
        int sold,
        BigDecimal salesRatio,
        BigDecimal breakRatio,
        BigDecimal contributionPerUnit,
        boolean breaksEvenWithinProduction,
        boolean profitableAtExpectedSales
) {}
