package com.localfunding.ax.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record AxPreparationRequest(
        @NotBlank @Size(max = 200) String projectName,
        @NotBlank @Size(max = 300) String projectDescription,
        @NotBlank @Size(max = 50) String salesExperience,
        @NotNull List<@NotBlank String> preparedMaterials,
        @Size(max = 100) String otherMaterials,
        @Pattern(regexp = "^$|^\\d{4}-(0[1-9]|1[0-2])(-([0-2][0-9]|3[01]))?$", message = "시작 시기는 YYYY-MM-DD 형식이어야 합니다.")
        String desiredStartMonth,
        @Size(max = 200) String constraints
) {}
