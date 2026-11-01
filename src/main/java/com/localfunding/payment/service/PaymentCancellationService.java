package com.localfunding.payment.service;

import com.localfunding.payment.client.TossPaymentClient.TossPaymentResult;
import com.localfunding.payment.dto.PaymentCancelRequest;
import com.localfunding.payment.dto.PaymentCancelResponse;
import com.localfunding.payment.entity.Payment;
import com.localfunding.payment.entity.PaymentStatus;
import com.localfunding.payment.repository.PaymentRepository;
import com.localfunding.pledge.entity.Pledge;
import com.localfunding.pledge.entity.PledgeStatus;
import com.localfunding.project.entity.ProjectStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class PaymentCancellationService {

    private static final ZoneId KOREA =
            ZoneId.of("Asia/Seoul");

    private final EntityManager entityManager;

    private final PaymentRepository paymentRepository;


    /*
     * =========================================
     * 14-1
     * 일반 사용자 결제 취소 시작
     * =========================================
     */
    @Transactional
    public CancelStart begin(
            Long userId,
            Long pledgeId,
            PaymentCancelRequest request
    ) {

        Pledge pledge =
                entityManager.find(
                        Pledge.class,
                        pledgeId,
                        LockModeType.PESSIMISTIC_WRITE
                );


        if (pledge == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "후원을 찾을 수 없습니다."
            );
        }


        /*
         * 본인의 후원인지 검사
         */
        if (!Objects.equals(
                pledge.getUser().getId(),
                userId
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "본인의 후원만 취소할 수 있습니다."
            );
        }


        Payment found =
                paymentRepository
                        .findByPledgeId(pledgeId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "결제 정보를 찾을 수 없습니다."
                                )
                        );


        /*
         * Payment도 Lock
         */
        Payment payment =
                entityManager.find(
                        Payment.class,
                        found.getId(),
                        LockModeType.PESSIMISTIC_WRITE
                );


        /*
         * =========================================
         * 14-2
         * 이미 취소가 끝난 경우
         *
         * Toss API를 다시 호출하지 않는다.
         * =========================================
         */
        if (payment.getStatus()
                == PaymentStatus.CANCELED
                &&
                pledge.getStatus()
                        == PledgeStatus.REFUNDED) {

            return new CancelStart(
                    null,
                    response(payment, pledge)
            );
        }


        /*
         * 실제 결제 완료된 후원만 취소 가능
         */
        if (pledge.getStatus()
                != PledgeStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 완료된 후원만 취소할 수 있습니다."
            );
        }


        /*
         * 실제 승인 완료된 Payment만 취소
         */
        if (payment.getStatus()
                != PaymentStatus.DONE) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "완료된 결제만 취소할 수 있습니다."
            );
        }


        if (payment.getPaymentKey() == null
                || payment.getPaymentKey().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 키를 찾을 수 없습니다."
            );
        }


        /*
         * =========================================
         * 일반 사용자의 직접 취소
         *
         * FUNDING 진행 중인 프로젝트에서만 허용
         * =========================================
         *
         * FAILED
         * → AON 자동 환불에서 처리
         *
         * SUCCESS
         * → 프로젝트 성공 후 직접 취소 불가
         */
        if (pledge.getProject().getStatus()
                != ProjectStatus.FUNDING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "현재 직접 취소할 수 없는 프로젝트입니다."
            );
        }


        /*
         * 종료일이 이미 지난 프로젝트라면
         * 일반 사용자가 직접 취소하지 않는다.
         */
        if (pledge.getProject().getEndDate() == null
                ||
                LocalDate.now(KOREA)
                        .isAfter(
                                pledge.getProject()
                                        .getEndDate()
                        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "펀딩이 종료되어 직접 취소할 수 없습니다."
            );
        }


        CancelInfo info =
                new CancelInfo(

                        payment.getPaymentKey(),

                        payment.getOrderId(),

                        payment.getAmount(),

                        request.cancelReason(),

                        payment.getCancelIdempotencyKey()
                );


        return new CancelStart(
                info,
                null
        );
    }


    /*
     * =========================================
     * 14-1
     * 일반 취소
     *
     * Toss 취소 성공 후
     * DB 상태 변경
     * =========================================
     */
    @Transactional
    public PaymentCancelResponse finish(
            Long userId,
            Long pledgeId,
            TossPaymentResult result
    ) {

        Pledge pledge =
                entityManager.find(
                        Pledge.class,
                        pledgeId,
                        LockModeType.PESSIMISTIC_WRITE
                );


        if (pledge == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "후원을 찾을 수 없습니다."
            );
        }


        /*
         * 다시 한 번 소유권 검사
         */
        if (!Objects.equals(
                pledge.getUser().getId(),
                userId
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "본인의 후원만 취소할 수 있습니다."
            );
        }


        Payment found =
                paymentRepository
                        .findByPledgeId(pledgeId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "결제 정보를 찾을 수 없습니다."
                                )
                        );


        Payment payment =
                entityManager.find(
                        Payment.class,
                        found.getId(),
                        LockModeType.PESSIMISTIC_WRITE
                );


        /*
         * 이미 처리된 경우
         */
        if (payment.getStatus()
                == PaymentStatus.CANCELED
                &&
                pledge.getStatus()
                        == PledgeStatus.REFUNDED) {

            return response(
                    payment,
                    pledge
            );
        }


        /*
         * DB 상태가 예상과 다른 경우
         */
        if (payment.getStatus()
                != PaymentStatus.DONE) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "완료된 결제 상태가 아닙니다."
            );
        }


        if (pledge.getStatus()
                != PledgeStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 완료된 후원 상태가 아닙니다."
            );
        }


        /*
         * =========================================
         * Toss 응답 검증
         * =========================================
         */

        if (!Objects.equals(
                payment.getPaymentKey(),
                result.paymentKey()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 키가 일치하지 않습니다."
            );
        }


        if (!Objects.equals(
                payment.getOrderId(),
                result.orderId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 주문번호가 일치하지 않습니다."
            );
        }


        if (payment.getAmount()
                != result.totalAmount()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 금액이 일치하지 않습니다."
            );
        }


        /*
         * 전액 취소 성공 시
         * Toss Payment 상태 = CANCELED
         */
        if (!"CANCELED".equals(
                result.status()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스에서 결제가 정상적으로 취소되지 않았습니다."
            );
        }


        /*
         * =========================================
         * Toss 취소 성공
         *
         * 같은 DB Transaction에서:
         *
         * Payment
         * DONE → CANCELED
         *
         * Pledge
         * PAID → REFUNDED
         * =========================================
         */
        payment.markCanceled();

        pledge.markRefunded();


        return response(
                payment,
                pledge
        );
    }


    /*
     * =========================================
     * 14-3
     * AON 실패 자동 환불 시작
     * =========================================
     *
     * Project = FAILED
     * Pledge  = PAID
     * Payment = DONE
     *
     * 인 경우에만 Toss 취소 정보를 반환한다.
     */
    @Transactional
    public CancelStart beginAonRefund(
            Long pledgeId
    ) {

        Pledge pledge =
                entityManager.find(
                        Pledge.class,
                        pledgeId,
                        LockModeType.PESSIMISTIC_WRITE
                );


        if (pledge == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "후원을 찾을 수 없습니다."
            );
        }


        Payment found =
                paymentRepository
                        .findByPledgeId(pledgeId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "결제 정보를 찾을 수 없습니다."
                                )
                        );


        Payment payment =
                entityManager.find(
                        Payment.class,
                        found.getId(),
                        LockModeType.PESSIMISTIC_WRITE
                );


        /*
         * 이미 자동 환불이 끝난 경우
         *
         * Toss API 다시 호출하지 않음
         */
        if (payment.getStatus()
                == PaymentStatus.CANCELED
                &&
                pledge.getStatus()
                        == PledgeStatus.REFUNDED) {

            return new CancelStart(
                    null,
                    response(payment, pledge)
            );
        }


        /*
         * AON 실패 프로젝트만 자동 환불 가능
         */
        if (pledge.getProject().getStatus()
                != ProjectStatus.FAILED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "실패한 프로젝트만 자동 환불할 수 있습니다."
            );
        }


        /*
         * PAID 후원만 대상
         */
        if (pledge.getStatus()
                != PledgeStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 완료된 후원이 아닙니다."
            );
        }


        /*
         * DONE 결제만 실제 취소 가능
         */
        if (payment.getStatus()
                != PaymentStatus.DONE) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "완료된 결제가 아닙니다."
            );
        }


        if (payment.getPaymentKey() == null
                || payment.getPaymentKey().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 키가 없습니다."
            );
        }


        CancelInfo info =
                new CancelInfo(

                        payment.getPaymentKey(),

                        payment.getOrderId(),

                        payment.getAmount(),

                        "AON 목표 금액 미달 자동 환불",

                        payment.getCancelIdempotencyKey()
                );


        return new CancelStart(
                info,
                null
        );
    }


    /*
     * =========================================
     * 14-3
     * AON 실패 자동 환불 완료
     * =========================================
     *
     * Toss 취소 API가 성공한 다음
     * 호출한다.
     *
     * Payment → CANCELED
     * Pledge  → REFUNDED
     */
    @Transactional
    public PaymentCancelResponse finishAonRefund(
            Long pledgeId,
            TossPaymentResult result
    ) {

        Pledge pledge =
                entityManager.find(
                        Pledge.class,
                        pledgeId,
                        LockModeType.PESSIMISTIC_WRITE
                );


        if (pledge == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "후원을 찾을 수 없습니다."
            );
        }


        Payment found =
                paymentRepository
                        .findByPledgeId(pledgeId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "결제 정보를 찾을 수 없습니다."
                                )
                        );


        Payment payment =
                entityManager.find(
                        Payment.class,
                        found.getId(),
                        LockModeType.PESSIMISTIC_WRITE
                );


        /*
         * =========================================
         * 이미 환불 처리된 경우
         * =========================================
         *
         * Scheduler가 다시 실행되어도
         * 상태를 다시 변경하지 않는다.
         */
        if (payment.getStatus()
                == PaymentStatus.CANCELED
                &&
                pledge.getStatus()
                        == PledgeStatus.REFUNDED) {

            return response(
                    payment,
                    pledge
            );
        }


        /*
         * AON 실패 프로젝트인지 다시 확인
         *
         * Toss 호출 전과 호출 후 사이에
         * 상태가 이상하게 변경되지 않았는지 검사한다.
         */
        if (pledge.getProject().getStatus()
                != ProjectStatus.FAILED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "실패한 프로젝트가 아닙니다."
            );
        }


        /*
         * DB 상태 확인
         */
        if (pledge.getStatus()
                != PledgeStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 완료된 후원 상태가 아닙니다."
            );
        }


        if (payment.getStatus()
                != PaymentStatus.DONE) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "완료된 결제 상태가 아닙니다."
            );
        }


        /*
         * =========================================
         * Toss 취소 결과 검증
         * =========================================
         */

        if (!Objects.equals(
                payment.getPaymentKey(),
                result.paymentKey()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 키가 일치하지 않습니다."
            );
        }


        if (!Objects.equals(
                payment.getOrderId(),
                result.orderId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 주문번호가 일치하지 않습니다."
            );
        }


        if (payment.getAmount()
                != result.totalAmount()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 금액이 일치하지 않습니다."
            );
        }


        /*
         * Toss 전액 취소가 완료되면
         * Payment Status = CANCELED
         */
        if (!"CANCELED".equals(
                result.status()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "토스 결제 취소가 완료되지 않았습니다."
            );
        }


        /*
         * =========================================
         * Toss 실제 취소 확인 완료
         *
         * 이제 DB 상태 변경
         * =========================================
         */
        payment.markCanceled();

        pledge.markRefunded();


        return response(
                payment,
                pledge
        );
    }


    /*
     * =========================================
     * 공통 응답 생성
     * =========================================
     */
    private PaymentCancelResponse response(
            Payment payment,
            Pledge pledge
    ) {

        return new PaymentCancelResponse(

                pledge.getId(),

                payment.getOrderId(),

                payment.getAmount(),

                payment.getStatus().name(),

                pledge.getStatus().name()
        );
    }


    /*
     * =========================================
     * 외부 Toss API 호출에 필요한 정보
     * =========================================
     */
    public record CancelInfo(

            String paymentKey,

            String orderId,

            long amount,

            String cancelReason,

            String idempotencyKey

    ) {
    }


    /*
     * =========================================
     * 취소 시작 결과
     *
     * info
     * → Toss 호출 필요
     *
     * alreadyProcessed
     * → 이미 취소/환불 완료
     * =========================================
     */
    public record CancelStart(

            CancelInfo info,

            PaymentCancelResponse alreadyProcessed

    ) {
    }
}