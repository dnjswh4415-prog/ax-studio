package com.localfunding.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ProjectUpdateRequest(

        @NotBlank(message = "프로젝트 제목을 입력해주세요.")
        @Size(max = 100, message = "프로젝트 제목은 100자 이하로 입력해주세요.")
        String title,

        @NotBlank(message = "프로젝트 요약을 입력해주세요.")
        @Size(max = 300, message = "프로젝트 요약은 300자 이하로 입력해주세요.")
        String summary,

        @NotBlank(message = "프로젝트 상세 설명을 입력해주세요.")
        String description,

        @NotBlank(message = "카테고리를 입력해주세요.")
        String category,

        @NotNull(message = "목표 금액을 입력해주세요.")
        @Positive(message = "목표 금액은 0원보다 커야 합니다.")
        Long goalAmount,

        @NotNull(message = "오픈 예정일을 입력해주세요.")
        LocalDate preOpenDate,

        @NotNull(message = "펀딩 시작일을 입력해주세요.")
        LocalDate startDate,

        @NotNull(message = "펀딩 종료일을 입력해주세요.")
        LocalDate endDate,

        @NotBlank(message = "프로젝트 실행 계획을 입력해주세요.")
        String executionPlan,

        @NotBlank(message = "예산 계획을 입력해주세요.")
        String budgetPlan,

        @NotBlank(message = "위험 및 주의사항을 입력해주세요.")
        String riskNotice

) {
}