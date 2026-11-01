package com.localfunding.project.dto;

import com.localfunding.project.entity.Project;

import java.util.List;

public record ProjectBasicInfoResponse(

        Long projectId,

        String category,
        String subCategory,

        String title,
        String shortTitle,
        String summary,

        String mainImageUrl,
        String thumbnailImageUrl,
        String videoUrl,

        List<String> tags

) {

    public static ProjectBasicInfoResponse from(
            Project project,
            List<String> tags
    ) {

        return new ProjectBasicInfoResponse(

                project.getId(),

                project.getCategory(),
                project.getSubCategory(),

                project.getTitle(),
                project.getShortTitle(),
                project.getSummary(),

                project.getMainImageUrl(),
                project.getThumbnailImageUrl(),
                project.getVideoUrl(),

                tags
        );
    }
}