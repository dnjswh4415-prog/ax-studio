package com.localfunding.pledge.entity;

public enum PledgeStatus {

    /*
     * 후원 생성은 했지만
     * 아직 결제가 완료되지 않은 상태
     */
    PENDING_PAYMENT,

    /*
     * 결제 완료
     */
    PAID,

    /*
     * 사용자가 취소
     */
    CANCELLED,

    /*
     * 결제 후 환불
     */
    REFUNDED
}