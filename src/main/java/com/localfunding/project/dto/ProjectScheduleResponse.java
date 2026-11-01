package com.localfunding.project.dto;

import com.localfunding.project.entity.Project;

import java.time.LocalDate;

public record ProjectScheduleResponse(

        Long projectId,

        Long goalAmount,
        String budgetPlan,

        LocalDate startDate,
        LocalDate endDate,

        LocalDate rewardProductionStartDate,
        LocalDate rewardProductionEndDate,

        LocalDate shippingStartDate,
        LocalDate shippingEndDate

) {

    public static ProjectScheduleResponse from(
            Project project
    ) {

        return new ProjectScheduleResponse(

                project.getId(),

                project.getGoalAmount(),
                project.getBudgetPlan(),

                project.getStartDate(),
                project.getEndDate(),

                project.getRewardProductionStartDate(),
                project.getRewardProductionEndDate(),

                project.getShippingStartDate(),
                project.getShippingEndDate()
        );
    }
}