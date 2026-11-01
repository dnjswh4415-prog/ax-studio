package com.localfunding.payment.entity;

public enum PaymentStatus {
    READY,
    CONFIRMING,
    WAITING_FOR_DEPOSIT,
    DONE,
    FAILED,
    CANCELED
}
