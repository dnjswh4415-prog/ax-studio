package com.localfunding.payment.dto;

public record PaymentPrepareResponse(
        Long pledgeId,
        String orderId,
        long amount,
        String orderName,
        String customerKey,
        String status
) {
}
