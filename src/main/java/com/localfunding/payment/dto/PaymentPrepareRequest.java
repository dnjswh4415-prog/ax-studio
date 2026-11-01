package com.localfunding.payment.dto;

import jakarta.validation.constraints.NotNull;

public record PaymentPrepareRequest(@NotNull Long pledgeId) {
}
