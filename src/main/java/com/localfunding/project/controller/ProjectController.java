package com.localfunding.project.controller;

import com.localfunding.project.dto.ProjectBasicInfoResponse;
import com.localfunding.project.dto.ProjectBasicInfoUpdateRequest;
import com.localfunding.project.dto.ProjectCreateRequest;
import com.localfunding.project.dto.ProjectDetailResponse;
import com.localfunding.project.dto.ProjectDraftResponse;
import com.localfunding.project.dto.ProjectGuideResponse;
import com.localfunding.project.dto.ProjectPlanResponse;
import com.localfunding.project.dto.ProjectPlanUpdateRequest;
import com.localfunding.project.dto.ProjectResponse;
import com.localfunding.project.dto.ProjectReviewResponse;
import com.localfunding.project.dto.ProjectSafetyResponse;
import com.localfunding.project.dto.ProjectSafetyUpdateRequest;
import com.localfunding.project.dto.ProjectScheduleResponse;
import com.localfunding.project.dto.ProjectScheduleUpdateRequest;
import com.localfunding.project.dto.ProjectUpdateRequest;

import com.localfunding.project.service.ProjectService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;


    // =========================================
    // 기존 프로젝트 전체 생성
    // =========================================

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse createProject(

            Authentication authentication,

            @Valid
            @RequestBody
            ProjectCreateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.createProject(

                userId,
                request
        );
    }


    // =========================================
    // 빈 DRAFT 생성
    // =========================================

    /*
     * POST
     * /api/projects/drafts
     */
    @PostMapping("/drafts")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectDraftResponse createDraftProject(

            Authentication authentication

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.createDraftProject(
                userId
        );
    }


    // =========================================
    // 작성 가이드
    // =========================================

    /*
     * GET
     * /api/projects/guide
     */
    @GetMapping("/guide")
    public ProjectGuideResponse getProjectGuide() {

        return new ProjectGuideResponse(

                "프로젝트를 시작하기 전에 준비사항을 확인해주세요.",

                "프로젝트 등록을 원활하게 진행하려면 "
                        + "아래 자료와 계획을 미리 준비해주세요.",

                "AON",

                List.of(

                        "프로젝트를 소개할 제목, 설명과 대표 자료를 준비해주세요.",

                        "목표 금액과 펀딩 진행 일정을 미리 계획해주세요.",

                        "후원자에게 제공할 선물의 구성, 금액과 제공 시기를 준비해주세요.",

                        "프로젝트 실행 계획과 후원금 사용 계획을 준비해주세요.",

                        "창작자 프로필과 활동 정보를 확인해주세요.",

                        "제작 지연이나 변경 가능성 등 "
                                + "후원자가 알아야 할 위험요소를 정리해주세요."
                ),

                "이 플랫폼은 AON(All Or Nothing) 방식으로 운영됩니다. "
                        + "정해진 펀딩 기간 동안 목표 금액을 달성해야 프로젝트가 성립하며, "
                        + "목표 금액을 달성하지 못하면 프로젝트는 최종 실패 처리됩니다."
        );
    }


    // =========================================
    // PRE_OPEN 목록
    // =========================================

    @GetMapping("/pre-open")
    public List<ProjectResponse> getPreOpenProjects() {

        return projectService
                .getPreOpenProjects();
    }


    // =========================================
    // 프로젝트 공개 상세페이지
    // =========================================

    /*
     * GET
     * /api/projects/{projectId}
     *
     * PRE_OPEN
     * FUNDING
     * SUCCESS
     * FAILED
     *
     * 상태만 공개
     */
    @GetMapping("/{projectId}")
    public ProjectDetailResponse getProjectDetail(

            @PathVariable
            Long projectId

    ) {

        return projectService.getProjectDetail(
                projectId
        );
    }


    // =========================================
    // Creator 프로젝트 미리보기
    // =========================================

    /*
     * GET
     * /api/projects/{projectId}/preview
     *
     * 자신의 프로젝트라면
     * DRAFT 상태에서도 상세 확인 가능
     */
    @GetMapping("/{projectId}/preview")
    public ProjectDetailResponse getProjectPreview(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.getProjectPreview(

                userId,
                projectId
        );
    }


    // =========================================
    // Figma 1단계
    // 기본정보
    // =========================================

    @PatchMapping("/{projectId}/basic-info")
    public ProjectBasicInfoResponse updateBasicInfo(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectBasicInfoUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.updateBasicInfo(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // Figma 2단계
    // 목표금액 / 일정
    // =========================================

    @PatchMapping("/{projectId}/schedule")
    public ProjectScheduleResponse updateSchedule(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectScheduleUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.updateSchedule(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // Figma 4단계
    // 프로젝트 계획
    // =========================================

    @PatchMapping("/{projectId}/plan")
    public ProjectPlanResponse updateProjectPlan(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectPlanUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.updateProjectPlan(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // Figma 6단계
    // 신뢰와 안전
    // =========================================

    @PatchMapping("/{projectId}/safety")
    public ProjectSafetyResponse updateSafety(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectSafetyUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.updateSafety(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // Figma 7단계
    // 최종 검토
    // =========================================

    /*
     * GET
     * /api/projects/{projectId}/review
     */
    @GetMapping("/{projectId}/review")
    public ProjectReviewResponse getProjectReview(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.getProjectReview(

                userId,
                projectId
        );
    }


    // =========================================
    // 기존 전체 수정
    // =========================================

    @PatchMapping("/{projectId}")
    public ProjectResponse updateProject(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            ProjectUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.updateProject(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // 반려 프로젝트 재수정
    // =========================================

    /*
     * REJECTED → DRAFT
     */
    @PatchMapping("/{projectId}/revise")
    public ProjectResponse startRevision(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.startRevision(

                userId,
                projectId
        );
    }


    // =========================================
    // 최종 심사 요청
    // =========================================

    /*
     * DRAFT → REVIEW
     */
    @PatchMapping("/{projectId}/submit")
    public ProjectResponse submitForReview(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return projectService.submitForReview(

                userId,
                projectId
        );
    }
}