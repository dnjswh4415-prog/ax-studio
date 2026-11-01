package com.localfunding.project.service;

import com.localfunding.common.file.LocalFileStorageService;
import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.repository.CreatorRepository;
import com.localfunding.project.dto.ProjectImageUploadResponse;
import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class ProjectImageService {

    private final ProjectRepository projectRepository;

    private final CreatorRepository creatorRepository;

    private final LocalFileStorageService
            localFileStorageService;


    // =========================================
    // 대표 이미지
    // =========================================

    @Transactional
    public ProjectImageUploadResponse
    uploadMainImage(

            Long userId,

            Long projectId,

            MultipartFile file

    ) {

        Project project =
                findEditableProject(
                        userId,
                        projectId
                );


        String imageUrl =
                localFileStorageService
                        .storeProjectImage(

                                projectId,

                                "main",

                                file
                        );


        project.updateMainImage(
                imageUrl
        );


        return new ProjectImageUploadResponse(

                projectId,

                "MAIN",

                imageUrl
        );
    }


    // =========================================
    // 썸네일 이미지
    // =========================================

    @Transactional
    public ProjectImageUploadResponse
    uploadThumbnailImage(

            Long userId,

            Long projectId,

            MultipartFile file

    ) {

        Project project =
                findEditableProject(
                        userId,
                        projectId
                );


        String imageUrl =
                localFileStorageService
                        .storeProjectImage(

                                projectId,

                                "thumbnail",

                                file
                        );


        project.updateThumbnailImage(
                imageUrl
        );


        return new ProjectImageUploadResponse(

                projectId,

                "THUMBNAIL",

                imageUrl
        );
    }


    // =========================================
    // 프로젝트 계획 이미지
    // =========================================

    @Transactional
    public ProjectImageUploadResponse
    uploadPlanImage(

            Long userId,

            Long projectId,

            MultipartFile file

    ) {

        Project project =
                findEditableProject(
                        userId,
                        projectId
                );


        String imageUrl =
                localFileStorageService
                        .storeProjectImage(

                                projectId,

                                "plan",

                                file
                        );


        project.updatePlanImage(
                imageUrl
        );


        return new ProjectImageUploadResponse(

                projectId,

                "PLAN",

                imageUrl
        );
    }


    // =========================================
    // 수정 가능한 Project 조회
    // =========================================

    private Project findEditableProject(

            Long userId,

            Long projectId

    ) {

        Creator creator =
                creatorRepository
                        .findByUserId(
                                userId
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "창작자 정보가 없습니다."
                                )
                        );


        Project project =
                projectRepository
                        .findById(
                                projectId
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "프로젝트를 찾을 수 없습니다."
                                )
                        );


        /*
         * 본인 프로젝트인지 확인
         */
        if (!project
                .getCreator()
                .getId()
                .equals(
                        creator.getId()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "본인의 프로젝트만 수정할 수 있습니다."
            );
        }


        /*
         * 작성 중인 프로젝트만
         * 이미지 변경 가능
         */
        if (project.getStatus()
                != ProjectStatus.DRAFT) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "작성 중인 프로젝트만 이미지를 변경할 수 있습니다."
            );
        }


        return project;
    }
}