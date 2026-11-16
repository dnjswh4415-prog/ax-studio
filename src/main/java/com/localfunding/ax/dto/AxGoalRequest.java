package com.localfunding.ax.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record AxGoalRequest(
        Long projectId,
        @NotNull GoalType goalType,
        @Pattern(regexp = "FUNDING|ONLINE_STORE", message = "지원하지 않는 판매 방식입니다.")
        String salesChannel
) {
    public enum GoalType { ONLINE_FUNDING, BRANDING }
}
