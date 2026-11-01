package com.localfunding.project.controller;

import com.localfunding.project.dto.ProjectImageUploadResponse;
import com.localfunding.project.service.ProjectImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping(
        "/api/projects/{projectId}/images"
)
@RequiredArgsConstructor
public class ProjectImageController {

    private final ProjectImageService
            projectImageService;


    // =========================================
    // 대표 이미지 업로드
    // =========================================

    @PostMapping(
            value = "/main",
            consumes =
                    MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ProjectImageUploadResponse
    uploadMainImage(

            Authentication authentication,

            @PathVariable Long projectId,

            @RequestPart("file")
            MultipartFile file

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectImageService
                .uploadMainImage(

                        userId,

                        projectId,

                        file
                );
    }


    // =========================================
    // 썸네일 업로드
    // =========================================

    @PostMapping(
            value = "/thumbnail",
            consumes =
                    MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ProjectImageUploadResponse
    uploadThumbnailImage(

            Authentication authentication,

            @PathVariable Long projectId,

            @RequestPart("file")
            MultipartFile file

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectImageService
                .uploadThumbnailImage(

                        userId,

                        projectId,

                        file
                );
    }


    // =========================================
    // 프로젝트 계획 이미지 업로드
    // =========================================

    @PostMapping(
            value = "/plan",
            consumes =
                    MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ProjectImageUploadResponse
    uploadPlanImage(

            Authentication authentication,

            @PathVariable Long projectId,

            @RequestPart("file")
            MultipartFile file

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectImageService
                .uploadPlanImage(

                        userId,

                        projectId,

                        file
                );
    }
}