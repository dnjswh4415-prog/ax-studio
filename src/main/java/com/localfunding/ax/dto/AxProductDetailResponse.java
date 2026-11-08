package com.localfunding.ax.dto;

public record AxProductDetailResponse(
    Long projectId, String productName, String material, String productContents,
    String dimensions, String usageInstructions, String creativeIntent
) {}
