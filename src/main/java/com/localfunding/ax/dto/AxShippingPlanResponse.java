package com.localfunding.ax.dto;

import java.time.LocalDateTime;

public record AxShippingPlanResponse(
        long projectId,
        String status,
        AxShippingPlanRequest inputs,
        AxShippingPlanCalculation calculation,
        boolean salesPlanChanged,
        boolean salesPlanConfirmed,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime confirmedAt
) {}
