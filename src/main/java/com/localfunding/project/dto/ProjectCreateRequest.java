package com.localfunding.project.dto;

import com.localfunding.reward.dto.RewardCreateRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record ProjectCreateRequest(

        // =========================
        // 1. 기본 정보
        // =========================

        @NotBlank(message = "프로젝트 제목은 필수입니다.")
        @Size(
                max = 200,
                message = "프로젝트 제목은 200자 이하로 입력해주세요."
        )
        String title,

        @NotBlank(message = "프로젝트 요약은 필수입니다.")
        @Size(
                max = 500,
                message = "프로젝트 요약은 500자 이하로 입력해주세요."
        )
        String summary,

        @NotBlank(message = "프로젝트 설명은 필수입니다.")
        String description,

        @NotBlank(message = "카테고리는 필수입니다.")
        String category,


        // =========================
        // 2. 목표 금액 및 일정
        // =========================

        @NotNull(message = "목표 금액은 필수입니다.")
        @Positive(message = "목표 금액은 0원보다 커야 합니다.")
        Long goalAmount,

        @NotNull(message = "오픈 예정일은 필수입니다.")
        LocalDate preOpenDate,

        @NotNull(message = "펀딩 시작일은 필수입니다.")
        LocalDate startDate,

        @NotNull(message = "펀딩 종료일은 필수입니다.")
        LocalDate endDate,


        // =========================
        // 3. 프로젝트 계획
        // =========================

        @NotBlank(message = "프로젝트 실행 계획은 필수입니다.")
        String executionPlan,

        @NotBlank(message = "예산 사용 계획은 필수입니다.")
        String budgetPlan,


        // =========================
        // 4. 신뢰와 안전
        // =========================

        @NotBlank(message = "위험요소 안내는 필수입니다.")
        String riskNotice,


        // =========================
        // 5. 선물 구성
        // =========================

        @NotEmpty(message = "선물을 한 개 이상 등록해주세요.")
        List<@Valid RewardCreateRequest> rewards

) {
}