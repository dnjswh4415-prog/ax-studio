package com.localfunding.project.dto;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;

import java.util.List;

public record ProjectReviewResponse(

        Long projectId,
        ProjectStatus status,
        boolean readyToSubmit,
        List<String> missingRequirements

) {

    public static ProjectReviewResponse from(
            Project project,
            List<String> missingRequirements
    ) {

        return new ProjectReviewResponse(

                project.getId(),
                project.getStatus(),
                missingRequirements.isEmpty(),
                missingRequirements
        );
    }
}