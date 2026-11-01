package com.localfunding.project.dto;

import com.localfunding.project.entity.FundingMethod;
import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.reward.dto.RewardResponse;

import java.time.LocalDate;
import java.util.List;

public record ProjectResponse(

        Long id,

        // 창작자 정보
        Long creatorId,
        String creatorName,

        // 기본 정보
        String title,
        String summary,
        String description,
        String category,

        // 목표금액 및 일정
        Long goalAmount,
        LocalDate preOpenDate,
        LocalDate startDate,
        LocalDate endDate,

        // 프로젝트 계획
        String executionPlan,
        String budgetPlan,

        // 신뢰와 안전
        String riskNotice,

        // 펀딩 정책 및 상태
        FundingMethod fundingMethod,
        ProjectStatus status,

        /*
         * 관리자 반려 사유
         *
         * REJECTED 상태일 때 값이 들어간다.
         *
         * DRAFT / REVIEW / APPROVED 등에서는
         * null일 수 있다.
         */
        String rejectionReason,

        // 선물 목록
        List<RewardResponse> rewards

) {

    public static ProjectResponse from(
            Project project,
            List<RewardResponse> rewards
    ) {

        return new ProjectResponse(
                project.getId(),

                project.getCreator().getId(),
                project.getCreator().getCreatorName(),

                project.getTitle(),
                project.getSummary(),
                project.getDescription(),
                project.getCategory(),

                project.getGoalAmount(),
                project.getPreOpenDate(),
                project.getStartDate(),
                project.getEndDate(),

                project.getExecutionPlan(),
                project.getBudgetPlan(),

                project.getRiskNotice(),

                project.getFundingMethod(),
                project.getStatus(),

                /*
                 * 관리자 반려 사유
                 */
                project.getRejectionReason(),

                rewards
        );
    }
}