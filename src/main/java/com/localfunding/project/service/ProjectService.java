package com.localfunding.project.service;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.repository.CreatorRepository;

import com.localfunding.project.dto.ProjectBasicInfoResponse;
import com.localfunding.project.dto.ProjectBasicInfoUpdateRequest;
import com.localfunding.project.dto.ProjectCreateRequest;
import com.localfunding.project.dto.ProjectDetailResponse;
import com.localfunding.project.dto.ProjectDraftResponse;
import com.localfunding.project.dto.ProjectPlanResponse;
import com.localfunding.project.dto.ProjectPlanUpdateRequest;
import com.localfunding.project.dto.ProjectResponse;
import com.localfunding.project.dto.ProjectReviewResponse;
import com.localfunding.project.dto.ProjectSafetyResponse;
import com.localfunding.project.dto.ProjectSafetyUpdateRequest;
import com.localfunding.project.dto.ProjectScheduleResponse;
import com.localfunding.project.dto.ProjectScheduleUpdateRequest;
import com.localfunding.project.dto.ProjectUpdateRequest;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.entity.ProjectTag;

import com.localfunding.project.repository.ProjectRepository;
import com.localfunding.project.repository.ProjectTagRepository;

import com.localfunding.reward.dto.RewardCreateRequest;
import com.localfunding.reward.dto.RewardResponse;
import com.localfunding.reward.entity.Reward;
import com.localfunding.reward.repository.RewardRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;

    private final CreatorRepository creatorRepository;

    private final RewardRepository rewardRepository;

    private final ProjectTagRepository projectTagRepository;

    private final ProjectSubmissionValidator
            projectSubmissionValidator;


    // =========================================
    // 기존 프로젝트 전체 생성
    // =========================================

    @Transactional
    public ProjectResponse createProject(

            Long userId,
            ProjectCreateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        /*
         * DRAFT 최대 3개
         */
        validateDraftProjectLimit(
                creator
        );


        // =====================================
        // 날짜 검증
        // =====================================

        if (request
                .preOpenDate()
                .isAfter(
                        request.startDate()
                )) {

            throw new IllegalArgumentException(
                    "오픈 예정일은 펀딩 시작일보다 늦을 수 없습니다."
            );
        }


        if (!request
                .endDate()
                .isAfter(
                        request.startDate()
                )) {

            throw new IllegalArgumentException(
                    "펀딩 종료일은 시작일보다 늦어야 합니다."
            );
        }


        // =====================================
        // Project 생성
        // =====================================

        Project project =
                new Project(

                        creator,

                        request.title(),
                        request.summary(),
                        request.description(),
                        request.category(),

                        request.goalAmount(),

                        request.preOpenDate(),
                        request.startDate(),
                        request.endDate(),

                        request.executionPlan(),
                        request.budgetPlan(),

                        request.riskNotice()
                );


        Project savedProject =
                projectRepository.save(
                        project
                );


        List<RewardResponse> rewardResponses =
                new ArrayList<>();


        // =====================================
        // 최초 Reward
        // =====================================

        for (
                RewardCreateRequest rewardRequest
                : request.rewards()
        ) {

            if (rewardRequest
                    .estimatedDeliveryDate()
                    .isBefore(
                            request.endDate()
                    )) {

                throw new IllegalArgumentException(
                        "선물 제공 예정일은 펀딩 종료일보다 빠를 수 없습니다."
                );
            }


            Reward reward =
                    new Reward(

                            savedProject,

                            rewardRequest.name(),

                            rewardRequest.description(),

                            rewardRequest.components(),

                            rewardRequest.pledgeAmount(),

                            rewardRequest.shippingFee(),

                            rewardRequest.shippingIncluded(),

                            rewardRequest.quantityLimit(),

                            rewardRequest.digitalReward(),

                            rewardRequest.recommended(),

                            rewardRequest.estimatedDeliveryDate()
                    );


            Reward savedReward =
                    rewardRepository.save(
                            reward
                    );


            rewardResponses.add(

                    RewardResponse.from(
                            savedReward
                    )
            );
        }


        return ProjectResponse.from(

                savedProject,
                rewardResponses
        );
    }


    // =========================================
    // 빈 DRAFT 생성
    // =========================================

    @Transactional
    public ProjectDraftResponse createDraftProject(
            Long userId
    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        validateDraftProjectLimit(
                creator
        );


        Project project =
                new Project(
                        creator
                );


        Project savedProject =
                projectRepository.save(
                        project
                );


        return ProjectDraftResponse.from(
                savedProject
        );
    }


    // =========================================
    // 공개 프로젝트 상세 조회
    // =========================================

    @Transactional(readOnly = true)
    public ProjectDetailResponse getProjectDetail(
            Long projectId
    ) {

        Project project =
                findProjectById(
                        projectId
                );


        /*
         * 외부 사용자가 볼 수 있는 상태인지 검사
         */
        validatePublicProject(
                project
        );


        return toProjectDetailResponse(
                project
        );
    }


    // =========================================
    // Creator 프로젝트 미리보기
    // =========================================

    @Transactional(readOnly = true)
    public ProjectDetailResponse getProjectPreview(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        /*
         * 자신의 프로젝트만 미리보기 가능
         */
        validateProjectOwner(

                creator,
                project
        );


        /*
         * DRAFT / REVIEW / REJECTED 등도
         * 자신의 프로젝트라면 미리보기 가능
         */
        return toProjectDetailResponse(
                project
        );
    }


    // =========================================
    // PRE_OPEN 조회
    // =========================================

    @Transactional(readOnly = true)
    public List<ProjectResponse> getPreOpenProjects() {

        return projectRepository
                .findAllByStatusOrderByStartDateAsc(
                        ProjectStatus.PRE_OPEN
                )
                .stream()

                .map(
                        this::toProjectResponse
                )

                .toList();
    }


    // =========================================
    // Figma 1단계
    // 기본정보
    // =========================================

    @Transactional
    public ProjectBasicInfoResponse updateBasicInfo(

            Long userId,
            Long projectId,
            ProjectBasicInfoUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        project.updateBasicInfo(

                request.category(),

                request.subCategory(),

                request.title(),

                request.shortTitle(),

                request.summary(),

                request.mainImageUrl(),

                request.thumbnailImageUrl(),

                request.videoUrl()
        );


        List<String> savedTagNames;


        /*
         * tags = null
         * → 기존 유지
         *
         * tags = []
         * → 전체 삭제
         */
        if (request.tags() != null) {

            List<ProjectTag> oldTags =
                    projectTagRepository
                            .findAllByProjectId(
                                    projectId
                            );


            projectTagRepository.deleteAll(
                    oldTags
            );


            LinkedHashSet<String> uniqueTags =
                    new LinkedHashSet<>();


            for (String tag
                    : request.tags()) {

                if (tag == null) {
                    continue;
                }


                String normalizedTag =
                        tag.trim();


                if (normalizedTag.isBlank()) {
                    continue;
                }


                uniqueTags.add(
                        normalizedTag
                );
            }


            if (uniqueTags.size() > 10) {

                throw new IllegalArgumentException(
                        "검색 태그는 최대 10개까지 등록할 수 있습니다."
                );
            }


            List<ProjectTag> newTags =
                    uniqueTags
                            .stream()

                            .map(
                                    tagName ->
                                            new ProjectTag(

                                                    project,
                                                    tagName
                                            )
                            )

                            .toList();


            projectTagRepository.saveAll(
                    newTags
            );


            savedTagNames =
                    new ArrayList<>(
                            uniqueTags
                    );

        } else {

            savedTagNames =
                    projectTagRepository
                            .findAllByProjectId(
                                    projectId
                            )
                            .stream()

                            .map(
                                    ProjectTag::getName
                            )

                            .toList();
        }


        return ProjectBasicInfoResponse.from(

                project,
                savedTagNames
        );
    }


    // =========================================
    // Figma 2단계
    // 목표금액 / 일정
    // =========================================

    @Transactional
    public ProjectScheduleResponse updateSchedule(

            Long userId,
            Long projectId,
            ProjectScheduleUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        LocalDate startDate =
                request.startDate() != null
                        ? request.startDate()
                        : project.getStartDate();


        LocalDate endDate =
                request.endDate() != null
                        ? request.endDate()
                        : project.getEndDate();


        LocalDate productionStartDate =
                request.rewardProductionStartDate() != null
                        ? request.rewardProductionStartDate()
                        : project.getRewardProductionStartDate();


        LocalDate productionEndDate =
                request.rewardProductionEndDate() != null
                        ? request.rewardProductionEndDate()
                        : project.getRewardProductionEndDate();


        LocalDate shippingStartDate =
                request.shippingStartDate() != null
                        ? request.shippingStartDate()
                        : project.getShippingStartDate();


        LocalDate shippingEndDate =
                request.shippingEndDate() != null
                        ? request.shippingEndDate()
                        : project.getShippingEndDate();


        // =====================================
        // 날짜 관계 검증
        // =====================================

        if (
                startDate != null
                        && endDate != null
                        && !endDate.isAfter(
                        startDate
                )
        ) {

            throw new IllegalArgumentException(
                    "펀딩 종료일은 시작일보다 늦어야 합니다."
            );
        }


        if (
                endDate != null
                        && productionStartDate != null
                        && productionStartDate.isBefore(
                        endDate
                )
        ) {

            throw new IllegalArgumentException(
                    "리워드 제작 시작일은 펀딩 종료일보다 빠를 수 없습니다."
            );
        }


        if (
                productionStartDate != null
                        && productionEndDate != null
                        && productionEndDate.isBefore(
                        productionStartDate
                )
        ) {

            throw new IllegalArgumentException(
                    "리워드 제작 완료일은 제작 시작일보다 빠를 수 없습니다."
            );
        }


        if (
                productionEndDate != null
                        && shippingStartDate != null
                        && shippingStartDate.isBefore(
                        productionEndDate
                )
        ) {

            throw new IllegalArgumentException(
                    "리워드 발송 시작일은 제작 완료일보다 빠를 수 없습니다."
            );
        }


        if (
                shippingStartDate != null
                        && shippingEndDate != null
                        && shippingEndDate.isBefore(
                        shippingStartDate
                )
        ) {

            throw new IllegalArgumentException(
                    "리워드 발송 완료일은 발송 시작일보다 빠를 수 없습니다."
            );
        }


        project.updateGoalAndSchedule(

                request.goalAmount(),

                request.budgetPlan(),

                request.startDate(),

                request.endDate(),

                request.rewardProductionStartDate(),

                request.rewardProductionEndDate(),

                request.shippingStartDate(),

                request.shippingEndDate()
        );


        return ProjectScheduleResponse.from(
                project
        );
    }


    // =========================================
    // Figma 4단계
    // 프로젝트 계획
    // =========================================

    @Transactional
    public ProjectPlanResponse updateProjectPlan(

            Long userId,
            Long projectId,
            ProjectPlanUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        project.updateProjectPlan(

                request.description(),

                request.motivation(),

                request.projectValue(),

                request.expectedEffect(),

                request.planImageUrl()
        );


        return ProjectPlanResponse.from(
                project
        );
    }


    // =========================================
    // Figma 6단계
    // 신뢰와 안전
    // =========================================

    @Transactional
    public ProjectSafetyResponse updateSafety(

            Long userId,
            Long projectId,
            ProjectSafetyUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        project.updateSafety(
                request.riskNotice()
        );


        return ProjectSafetyResponse.from(
                project
        );
    }


    // =========================================
    // Figma 7단계
    // 프로젝트 최종 검토
    // =========================================

    @Transactional(readOnly = true)
    public ProjectReviewResponse getProjectReview(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        List<String> missingRequirements =
                projectSubmissionValidator
                        .findMissingRequirements(
                                project
                        );


        return ProjectReviewResponse.from(

                project,
                missingRequirements
        );
    }


    // =========================================
    // 기존 프로젝트 전체 수정
    // =========================================

    @Transactional
    public ProjectResponse updateProject(

            Long userId,
            Long projectId,
            ProjectUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        if (request
                .preOpenDate()
                .isAfter(
                        request.startDate()
                )) {

            throw new IllegalArgumentException(
                    "오픈 예정일은 펀딩 시작일보다 늦을 수 없습니다."
            );
        }


        if (!request
                .endDate()
                .isAfter(
                        request.startDate()
                )) {

            throw new IllegalArgumentException(
                    "펀딩 종료일은 시작일보다 늦어야 합니다."
            );
        }


        project.update(

                request.title(),

                request.summary(),

                request.description(),

                request.category(),

                request.goalAmount(),

                request.preOpenDate(),

                request.startDate(),

                request.endDate(),

                request.executionPlan(),

                request.budgetPlan(),

                request.riskNotice()
        );


        return toProjectResponse(
                project
        );
    }


    // =========================================
    // 반려 프로젝트 수정 시작
    // =========================================

    @Transactional
    public ProjectResponse startRevision(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        if (project.getStatus()
                != ProjectStatus.REJECTED) {

            throw new IllegalStateException(
                    "반려된 프로젝트만 다시 수정할 수 있습니다."
            );
        }


        /*
         * REJECTED → DRAFT이므로
         * DRAFT 개수 제한 검사
         */
        validateDraftProjectLimit(
                creator
        );


        project.startRevision();


        return toProjectResponse(
                project
        );
    }


    // =========================================
    // 프로젝트 심사 요청
    // =========================================

    @Transactional
    public ProjectResponse submitForReview(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        validateProjectOwner(

                creator,
                project
        );


        /*
         * DRAFT에서만 제출 가능
         */
        if (project.getStatus()
                != ProjectStatus.DRAFT) {

            throw new IllegalStateException(
                    "작성 중인 프로젝트만 심사를 요청할 수 있습니다."
            );
        }


        List<String> missingRequirements =
                projectSubmissionValidator
                        .findMissingRequirements(
                                project
                        );


        if (!missingRequirements.isEmpty()) {

            throw new IllegalStateException(

                    "프로젝트 제출 조건을 충족하지 못했습니다. "
                            + String.join(
                            " / ",
                            missingRequirements
                    )
            );
        }


        project.submitForReview();


        return toProjectResponse(
                project
        );
    }


    // =========================================
    // ADMIN - REVIEW 목록
    // =========================================

    @Transactional(readOnly = true)
    public List<ProjectResponse> getReviewProjects() {

        return projectRepository
                .findAllByStatusOrderByStartDateAsc(
                        ProjectStatus.REVIEW
                )
                .stream()

                .map(
                        this::toProjectResponse
                )

                .toList();
    }


    // =========================================
    // ADMIN - 승인
    // =========================================

    // =========================================
    // ADMIN - 프로젝트 승인
    // =========================================

    @Transactional
    public ProjectResponse approveProject(
            Long projectId
    ) {

        Project project =
                findProjectById(
                        projectId
                );


        /*
         * REVIEW → APPROVED
         */
        project.approve();


        /*
         * 승인된 프로젝트는
         * 바로 오픈 예정 페이지에 노출
         *
         * APPROVED → PRE_OPEN
         */
        project.openPreOpen();


        return toProjectResponse(
                project
        );
    }

    // =========================================
    // ADMIN - 반려
    // =========================================

    @Transactional
    public ProjectResponse rejectProject(

            Long projectId,
            String rejectionReason

    ) {

        Project project =
                findProjectById(
                        projectId
                );


        project.reject(
                rejectionReason
        );


        return toProjectResponse(
                project
        );
    }


    // =========================================
    // DRAFT 최대 3개
    // =========================================

    private void validateDraftProjectLimit(
            Creator creator
    ) {

        long draftCount =
                projectRepository
                        .countByCreatorIdAndStatus(

                                creator.getId(),
                                ProjectStatus.DRAFT
                        );


        if (draftCount >= 3) {

            throw new IllegalStateException(
                    "임시 프로젝트는 최대 3개까지 보관할 수 있습니다."
            );
        }
    }


    // =========================================
    // 공개 가능한 프로젝트 검사
    // =========================================

    private void validatePublicProject(
            Project project
    ) {

        ProjectStatus status =
                project.getStatus();


        boolean publicStatus =
                status == ProjectStatus.PRE_OPEN
                        || status == ProjectStatus.FUNDING
                        || status == ProjectStatus.SUCCESS
                        || status == ProjectStatus.FAILED;


        if (!publicStatus) {

            throw new IllegalStateException(
                    "현재 공개되지 않은 프로젝트입니다."
            );
        }
    }


    // =========================================
    // Creator 조회
    // =========================================

    private Creator findCreatorByUserId(
            Long userId
    ) {

        return creatorRepository
                .findByUserId(
                        userId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "창작자 정보를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // Project 조회
    // =========================================

    private Project findProjectById(
            Long projectId
    ) {

        return projectRepository
                .findById(
                        projectId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "프로젝트를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // 소유권 검사
    // =========================================

    private void validateProjectOwner(

            Creator creator,
            Project project

    ) {

        if (!project
                .getCreator()
                .getId()
                .equals(
                        creator.getId()
                )) {

            throw new IllegalStateException(
                    "본인의 프로젝트만 수정할 수 있습니다."
            );
        }
    }


    // =========================================
    // 기존 ProjectResponse 변환
    // =========================================

    private ProjectResponse toProjectResponse(
            Project project
    ) {

        List<RewardResponse> rewards =
                rewardRepository
                        .findAllByProjectId(
                                project.getId()
                        )
                        .stream()

                        .map(
                                RewardResponse::from
                        )

                        .toList();


        return ProjectResponse.from(

                project,
                rewards
        );
    }


    // =========================================
    // 상세 페이지 Response 변환
    // =========================================

    private ProjectDetailResponse toProjectDetailResponse(
            Project project
    ) {

        /*
         * Tag
         */
        List<String> tags =
                projectTagRepository
                        .findAllByProjectId(
                                project.getId()
                        )
                        .stream()

                        .map(
                                ProjectTag::getName
                        )

                        .toList();


        /*
         * Reward
         *
         * 상세 페이지에서는
         * 후원금이 낮은 순서대로 보여준다.
         */
        List<RewardResponse> rewards =
                rewardRepository
                        .findAllByProjectIdOrderByPledgeAmountAsc(
                                project.getId()
                        )
                        .stream()

                        .map(
                                RewardResponse::from
                        )

                        .toList();


        return ProjectDetailResponse.from(

                project,
                tags,
                rewards
        );
    }
}