package com.localfunding.ax.dto;

import jakarta.validation.constraints.NotNull;

public record AxGoalRequest(
        Long projectId,
        @NotNull GoalType goalType
) {
    public enum GoalType { ONLINE_FUNDING, BRANDING }
}
