package com.localfunding.ax.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AxProductDetailRequest(
    @NotBlank @Size(max = 200) String productName,
    @NotBlank @Size(max = 500) String material,
    @NotBlank String productContents,
    @NotBlank @Size(max = 200) String dimensions,
    @NotBlank String usageInstructions,
    @NotBlank String creativeIntent
) {}
