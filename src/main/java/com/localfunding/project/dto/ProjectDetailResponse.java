package com.localfunding.project.dto;

import com.localfunding.creator.entity.CreatorType;
import com.localfunding.project.entity.FundingMethod;
import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.reward.dto.RewardResponse;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ProjectDetailResponse(

        // =========================================
        // Project
        // =========================================

        Long id,


        // =========================================
        // Creator
        // =========================================

        Long creatorId,

        String creatorName,

        String creatorProfileImageUrl,

        String creatorIntroduction,

        String creatorRegion,

        String creatorCraftField,

        String creatorWebsite,

        String creatorSnsUrl,

        CreatorType creatorType,


        // =========================================
        // 1단계 - 기본 정보
        // =========================================

        String category,

        String subCategory,

        String title,

        String shortTitle,

        String summary,

        String description,

        String mainImageUrl,

        String thumbnailImageUrl,

        String videoUrl,

        List<String> tags,


        // =========================================
        // 2단계 - 목표금액 / 일정
        // =========================================

        Long goalAmount,

        LocalDate preOpenDate,

        LocalDate startDate,

        LocalDate endDate,

        LocalDate rewardProductionStartDate,

        LocalDate rewardProductionEndDate,

        LocalDate shippingStartDate,

        LocalDate shippingEndDate,

        String budgetPlan,


        // =========================================
        // 4단계 - 프로젝트 계획
        // =========================================

        String executionPlan,

        String motivation,

        String projectValue,

        String expectedEffect,

        String planImageUrl,


        // =========================================
        // 6단계 - 신뢰와 안전
        // =========================================

        String riskNotice,


        // =========================================
        // 펀딩 정책 / 상태
        // =========================================

        FundingMethod fundingMethod,

        ProjectStatus status,

        String rejectionReason,


        // =========================================
        // Reward
        // =========================================

        List<RewardResponse> rewards,


        // =========================================
        // 시간
        // =========================================

        LocalDateTime createdAt,

        LocalDateTime updatedAt

) {

    public static ProjectDetailResponse from(

            Project project,

            List<String> tags,

            List<RewardResponse> rewards

    ) {

        return new ProjectDetailResponse(

                // Project
                project.getId(),


                // Creator
                project.getCreator().getId(),

                project.getCreator().getCreatorName(),

                project.getCreator().getProfileImageUrl(),

                project.getCreator().getIntroduction(),

                project.getCreator().getRegion(),

                project.getCreator().getCraftField(),

                project.getCreator().getWebsite(),

                project.getCreator().getSnsUrl(),

                project.getCreator().getCreatorType(),


                // 1단계
                project.getCategory(),

                project.getSubCategory(),

                project.getTitle(),

                project.getShortTitle(),

                project.getSummary(),

                project.getDescription(),

                project.getMainImageUrl(),

                project.getThumbnailImageUrl(),

                project.getVideoUrl(),

                tags,


                // 2단계
                project.getGoalAmount(),

                project.getPreOpenDate(),

                project.getStartDate(),

                project.getEndDate(),

                project.getRewardProductionStartDate(),

                project.getRewardProductionEndDate(),

                project.getShippingStartDate(),

                project.getShippingEndDate(),

                project.getBudgetPlan(),


                // 4단계
                project.getExecutionPlan(),

                project.getMotivation(),

                project.getProjectValue(),

                project.getExpectedEffect(),

                project.getPlanImageUrl(),


                // 6단계
                project.getRiskNotice(),


                // 정책 / 상태
                project.getFundingMethod(),

                project.getStatus(),

                project.getRejectionReason(),


                // Reward
                rewards,


                // 시간
                project.getCreatedAt(),

                project.getUpdatedAt()
        );
    }
}