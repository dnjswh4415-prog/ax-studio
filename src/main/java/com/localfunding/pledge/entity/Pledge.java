package com.localfunding.pledge.entity;

import com.localfunding.project.entity.Project;
import com.localfunding.reward.entity.Reward;
import com.localfunding.user.entity.User;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "pledges")
@Getter
@NoArgsConstructor
public class Pledge {

    // =========================================
    // ID
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================
    // 후원자
    // =========================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;


    // =========================================
    // 프로젝트
    // =========================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "project_id",
            nullable = false
    )
    private Project project;


    // =========================================
    // 선택 Reward
    // =========================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "reward_id",
            nullable = false
    )
    private Reward reward;


    // =========================================
    // 후원 수량
    // =========================================

    @Column(nullable = false)
    private Integer quantity;


    // =========================================
    // Reward 금액
    // =========================================

    /*
     * Reward 가격 × 수량
     */
    @Column(nullable = false)
    private Long rewardAmount;


    // =========================================
    // 배송비
    // =========================================

    /*
     * 배송비 포함 Reward거나
     * 디지털 Reward이면 0원
     */
    @Column(nullable = false)
    private Long shippingFee;


    // =========================================
    // 최종 결제 예정 금액
    // =========================================

    /*
     * rewardAmount + shippingFee
     *
     * 클라이언트가 보내는 금액을 믿지 않고
     * 백엔드가 계산한다.
     */
    @Column(nullable = false)
    private Long totalAmount;


    // =========================================
    // 상태
    // =========================================

    @Enumerated(EnumType.STRING)
    @Column(
            nullable = false,
            length = 30
    )
    private PledgeStatus status;


    // =========================================
    // 시간
    // =========================================

    @Column(nullable = false)
    private LocalDateTime createdAt;


    private LocalDateTime updatedAt;


    // =========================================
    // 생성자
    // =========================================

    public Pledge(

            User user,
            Project project,
            Reward reward,

            Integer quantity,

            Long rewardAmount,
            Long shippingFee,
            Long totalAmount

    ) {

        this.user = user;
        this.project = project;
        this.reward = reward;

        this.quantity = quantity;

        this.rewardAmount = rewardAmount;
        this.shippingFee = shippingFee;
        this.totalAmount = totalAmount;

        /*
         * 생성 시에는 아직 결제 전
         */
        this.status =
                PledgeStatus.PENDING_PAYMENT;
    }


    public void markPaid() {
        if (this.status != PledgeStatus.PENDING_PAYMENT) {
            throw new IllegalStateException("결제 대기 중인 후원만 결제 완료 처리할 수 있습니다.");
        }
        this.status = PledgeStatus.PAID;
    }

    /*
     * =========================================
     * 결제 환불 완료
     * =========================================
     */
    public void markRefunded() {

        /*
         * 재요청되어도 안전하게 처리
         */
        if (this.status == PledgeStatus.REFUNDED) {
            return;
        }

        /*
         * 실제 결제가 완료된 후원만 환불 가능
         */
        if (this.status != PledgeStatus.PAID) {

            throw new IllegalStateException(
                    "결제 완료된 후원만 환불할 수 있습니다."
            );
        }

        this.status =
                PledgeStatus.REFUNDED;
    }


    // =========================================
    // 결제 성공
    // =========================================

    public void completePayment() {

        if (this.status
                != PledgeStatus.PENDING_PAYMENT) {

            throw new IllegalStateException(
                    "결제 대기 중인 후원만 결제를 완료할 수 있습니다."
            );
        }

        this.status =
                PledgeStatus.PAID;
    }


    // =========================================
    // 후원 취소
    // =========================================

    public void cancel() {

        if (this.status
                != PledgeStatus.PENDING_PAYMENT) {

            throw new IllegalStateException(
                    "결제 전 후원만 취소할 수 있습니다."
            );
        }

        this.status =
                PledgeStatus.CANCELLED;
    }


    // =========================================
    // 환불
    // =========================================

    public void refund() {

        if (this.status
                != PledgeStatus.PAID) {

            throw new IllegalStateException(
                    "결제 완료된 후원만 환불할 수 있습니다."
            );
        }

        this.status =
                PledgeStatus.REFUNDED;
    }


    // =========================================
    // 시간
    // =========================================

    @PrePersist
    public void prePersist() {

        LocalDateTime now =
                LocalDateTime.now();

        this.createdAt = now;
        this.updatedAt = now;
    }


    @PreUpdate
    public void preUpdate() {

        this.updatedAt =
                LocalDateTime.now();
    }
}