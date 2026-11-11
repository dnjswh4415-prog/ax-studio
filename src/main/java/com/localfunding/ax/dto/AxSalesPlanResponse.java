package com.localfunding.ax.dto;

import java.time.LocalDateTime;

public record AxSalesPlanResponse(
        long projectId,
        String status,
        AxSalesPlanRequest inputs,
        AxSalesPlanCalculation calculation,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime confirmedAt
) {}
