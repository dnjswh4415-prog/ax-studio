package com.localfunding.project.dto;

import com.localfunding.project.entity.Project;

public record ProjectSafetyResponse(

        Long projectId,
        String riskNotice

) {

    public static ProjectSafetyResponse from(
            Project project
    ) {

        return new ProjectSafetyResponse(

                project.getId(),
                project.getRiskNotice()
        );
    }
}