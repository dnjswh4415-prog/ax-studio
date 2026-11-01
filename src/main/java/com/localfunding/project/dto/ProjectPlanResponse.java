package com.localfunding.project.dto;

import com.localfunding.project.entity.Project;

public record ProjectPlanResponse(

        Long projectId,

        String description,
        String motivation,
        String projectValue,
        String expectedEffect,
        String planImageUrl

) {

    public static ProjectPlanResponse from(
            Project project
    ) {

        return new ProjectPlanResponse(

                project.getId(),

                project.getDescription(),
                project.getMotivation(),
                project.getProjectValue(),
                project.getExpectedEffect(),
                project.getPlanImageUrl()
        );
    }
}