package com.localfunding.pledge.repository;

import com.localfunding.pledge.entity.Pledge;
import com.localfunding.pledge.entity.PledgeStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.localfunding.project.entity.ProjectStatus;


import java.util.List;

public interface PledgeRepository
        extends JpaRepository<Pledge, Long> {

    /*
     * =========================================
     * 내 후원 목록
     * =========================================
     */
    List<Pledge> findAllByUserIdOrderByCreatedAtDesc(
            Long userId
    );


    /*
     * =========================================
     * 특정 프로젝트의 후원 목록
     *
     * 나중에 모금액 계산 / 대시보드에서 사용
     * =========================================
     */
    List<Pledge> findAllByProjectId(
            Long projectId
    );


    /*
     * =========================================
     * 특정 프로젝트의 특정 상태 후원금 총합
     * =========================================
     *
     * 13단계 AON 성공 / 실패 판정에서 사용한다.
     *
     * 예:
     *
     * projectId = 1
     * status = PAID
     *
     * 해당 프로젝트의 PAID 상태 후원만 합산한다.
     *
     * PENDING_PAYMENT → 제외
     * CANCELLED      → 제외
     * REFUNDED       → 제외
     * PAID           → 포함
     *
     * 후원이 하나도 없으면 SUM 결과가 null이 될 수 있으므로
     * COALESCE를 이용해서 0을 반환한다.
     */
    @Query("""
            SELECT COALESCE(SUM(p.totalAmount), 0)
            FROM Pledge p
            WHERE p.project.id = :projectId
              AND p.status = :status
            """)
    long sumTotalAmountByProjectIdAndStatus(
            @Param("projectId") Long projectId,
            @Param("status") PledgeStatus status
    );

    /*
     * =========================================
     * AON 실패 자동 환불 대상 조회
     * =========================================
     *
     * Project = FAILED
     * Pledge  = PAID
     *
     * 인 Pledge ID만 가져온다.
     */
    @Query("""

            SELECT p.id
                FROM Pledge p
                JOIN Payment pay
                  ON pay.pledge.id = p.id
                WHERE p.project.status = :projectStatus
                  AND p.status = :pledgeStatus
                  AND pay.status = com.localfunding.payment.entity.PaymentStatus.DONE
                  AND pay.paymentKey IS NOT NULL
                ORDER BY p.id ASC
        """)
    List<Long> findRefundTargetIds(
            @Param("projectStatus") ProjectStatus projectStatus,
            @Param("pledgeStatus") PledgeStatus pledgeStatus
    );

}