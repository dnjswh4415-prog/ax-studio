package com.localfunding.payment.dto;

public record PaymentCancelResponse(

        Long pledgeId,

        String orderId,

        long amount,

        String paymentStatus,

        String pledgeStatus

) {
}