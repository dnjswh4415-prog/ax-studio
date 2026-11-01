package com.localfunding.project.dto;

import com.localfunding.project.entity.FundingMethod;
import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;

import java.time.LocalDateTime;

public record ProjectDraftResponse(

        Long projectId,

        ProjectStatus status,

        FundingMethod fundingMethod,

        LocalDateTime createdAt,

        LocalDateTime updatedAt

) {

    public static ProjectDraftResponse from(
            Project project
    ) {

        return new ProjectDraftResponse(

                project.getId(),

                project.getStatus(),

                project.getFundingMethod(),

                project.getCreatedAt(),

                project.getUpdatedAt()
        );
    }
}