package com.localfunding.payment.entity;

import com.localfunding.pledge.entity.Pledge;
import com.localfunding.pledge.entity.PledgeStatus;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "payments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 같은 후원에서 결제 준비 요청을 반복해도 주문번호는 하나만 사용한다.
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pledge_id", nullable = false, unique = true)
    private Pledge pledge;

    @Column(name = "order_id", nullable = false, unique = true, length = 64)
    private String orderId;

    // 후원 생성 시 서버에서 계산한 총액의 스냅샷.
    @Column(nullable = false)
    private long amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentStatus status;

    // 같은 결제 승인 요청을 재시도할 때도 사용하는 키. 클라이언트에 반환하지 않는다.
    @Column(name = "confirm_idempotency_key", nullable = false, unique = true, length = 36)
    private String confirmIdempotencyKey;

    @Column(name = "payment_key", unique = true, length = 200)
    private String paymentKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public Payment(Pledge pledge) {
        this.pledge = Objects.requireNonNull(pledge, "후원이 필요합니다.");

        if (pledge.getStatus() != PledgeStatus.PENDING_PAYMENT) {
            throw new IllegalStateException("결제 대기 중인 후원만 결제를 준비할 수 있습니다.");
        }
        if (pledge.getTotalAmount() <= 0) {
            throw new IllegalArgumentException("결제 금액은 0원보다 커야 합니다.");
        }

        this.orderId = "LF_" + UUID.randomUUID().toString().replace("-", "");
        this.amount = pledge.getTotalAmount();
        this.status = PaymentStatus.READY;
        this.confirmIdempotencyKey = UUID.randomUUID().toString();
    }

    public void beginConfirmation(String key) {
        if (key == null || key.isBlank() || key.length() > 200) {
            throw new IllegalArgumentException("올바른 결제 키가 필요합니다.");
        }
        if (status == PaymentStatus.CONFIRMING && Objects.equals(paymentKey, key)) {
            return;
        }
        if (status != PaymentStatus.READY) {
            throw new IllegalStateException("결제를 승인할 수 없는 상태입니다.");
        }
        this.paymentKey = key;
        this.status = PaymentStatus.CONFIRMING;
    }

    public void markDone(String key) {
        if (status != PaymentStatus.CONFIRMING && status != PaymentStatus.WAITING_FOR_DEPOSIT) {
            throw new IllegalStateException("결제 완료 처리할 수 없는 상태입니다.");
        }
        if (!Objects.equals(paymentKey, key)) {
            throw new IllegalStateException("결제 키가 일치하지 않습니다.");
        }
        this.status = PaymentStatus.DONE;
    }

    public void markWaitingForDeposit(String key) {
        if (status != PaymentStatus.CONFIRMING || !Objects.equals(paymentKey, key)) {
            throw new IllegalStateException("입금 대기 처리할 수 없는 상태입니다.");
        }
        this.status = PaymentStatus.WAITING_FOR_DEPOSIT;
    }

    /*
     * =========================================
     * 결제 취소 완료
     * =========================================
     */
    public void markCanceled() {

        /*
         * 같은 취소 요청이 다시 들어온 경우
         * 이미 취소 상태라면 그대로 종료한다.
         */
        if (this.status == PaymentStatus.CANCELED) {
            return;
        }

        /*
         * 실제 승인 완료된 결제만 취소할 수 있다.
         */
        if (this.status != PaymentStatus.DONE) {

            throw new IllegalStateException(
                    "완료된 결제만 취소할 수 있습니다."
            );
        }

        this.status =
                PaymentStatus.CANCELED;
    }


    /*
     * =========================================
     * 토스 결제 취소 멱등키
     * =========================================
     *
     * 같은 취소 요청이 여러 번 전달되더라도
     * 토스에서 중복 취소되지 않도록 사용한다.
     */
    public String getCancelIdempotencyKey() {

        return this.confirmIdempotencyKey
                + "-cancel";
    }

    @PrePersist
    protected void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
