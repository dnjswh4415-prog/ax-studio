package com.localfunding.payment.dto;

public record PaymentConfirmResponse(
        Long pledgeId,
        String orderId,
        long amount,
        String paymentStatus,
        String pledgeStatus
) {
}
