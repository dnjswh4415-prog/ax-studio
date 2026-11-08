package com.localfunding.ax.dto;

import java.util.List;

public record AxPreparationResponse(
        Long projectId,
        String projectName,
        String projectDescription,
        String salesExperience,
        List<String> preparedMaterials,
        String otherMaterials,
        String desiredStartMonth,
        String constraints
) {}
