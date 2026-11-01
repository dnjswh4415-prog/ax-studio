package com.localfunding.creator.controller;

import com.localfunding.creator.dto.ProjectCreatorInfoResponse;
import com.localfunding.creator.dto.ProjectCreatorInfoUpdateRequest;
import com.localfunding.creator.service.CreatorService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping(
        "/api/projects/{projectId}/creator-info"
)
@RequiredArgsConstructor
public class ProjectCreatorInfoController {

    private final CreatorService creatorService;


    // =========================================
    // Figma 5단계
    // 창작자 정보 조회
    // =========================================

    /*
     * GET
     *
     * /api/projects/{projectId}/creator-info
     */
    @GetMapping
    public ProjectCreatorInfoResponse getCreatorInfo(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return creatorService.getProjectCreatorInfo(

                userId,
                projectId
        );
    }


    // =========================================
    // Figma 5단계
    // 창작자 정보 임시저장
    // =========================================

    /*
     * PATCH
     *
     * /api/projects/{projectId}/creator-info
     */
    @PatchMapping
    public ProjectCreatorInfoResponse updateCreatorInfo(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectCreatorInfoUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return creatorService.updateProjectCreatorInfo(

                userId,
                projectId,
                request
        );
    }
}