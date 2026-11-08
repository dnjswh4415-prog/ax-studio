package com.localfunding.ax.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AxProductDetailRequest(
    @NotBlank @Size(max = 200) String productName,
    @Size(max = 500) String material,
    String productContents,
    @Size(max = 200) String dimensions,
    String usageInstructions,
    String creativeIntent
) {}
