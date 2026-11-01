package com.localfunding.project.dto;

public record ProjectImageUploadResponse(

        Long projectId,

        String imageType,

        String imageUrl

) {
}