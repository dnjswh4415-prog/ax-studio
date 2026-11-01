package com.localfunding.payment.service;

import com.localfunding.payment.client.TossPaymentClient;
import com.localfunding.payment.client.TossPaymentClient.TossPaymentResult;
import com.localfunding.payment.dto.PaymentCancelRequest;
import com.localfunding.payment.dto.PaymentCancelResponse;
import com.localfunding.payment.dto.PaymentConfirmRequest;
import com.localfunding.payment.dto.PaymentConfirmResponse;
import com.localfunding.payment.dto.PaymentPrepareRequest;
import com.localfunding.payment.dto.PaymentPrepareResponse;
import com.localfunding.payment.entity.Payment;
import com.localfunding.payment.entity.PaymentStatus;
import com.localfunding.payment.repository.PaymentRepository;
import com.localfunding.payment.service.PaymentApprovalService.ApprovalInfo;
import com.localfunding.payment.service.PaymentApprovalService.ApprovalStart;
import com.localfunding.payment.service.PaymentCancellationService.CancelInfo;
import com.localfunding.payment.service.PaymentCancellationService.CancelStart;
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
public class PaymentService {

    private static final ZoneId KOREA =
            ZoneId.of("Asia/Seoul");

    private final EntityManager entityManager;

    private final PaymentRepository paymentRepository;

    private final PaymentApprovalService
            paymentApprovalService;

    private final PaymentCancellationService
            paymentCancellationService;

    private final TossPaymentClient
            tossPaymentClient;


    /*
     * =========================================
     * 결제 준비
     * =========================================
     */
    @Transactional
    public PaymentPrepareResponse prepare(
            Long userId,
            PaymentPrepareRequest request
    ) {

        Pledge pledge =
                entityManager.find(
                        Pledge.class,
                        request.pledgeId(),
                        LockModeType.PESSIMISTIC_WRITE
                );


        if (pledge == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "후원을 찾을 수 없습니다."
            );
        }


        if (!Objects.equals(
                pledge.getUser().getId(),
                userId
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "본인의 후원만 결제할 수 있습니다."
            );
        }


        if (pledge.getStatus()
                != PledgeStatus.PENDING_PAYMENT) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "결제 대기 중인 후원이 아닙니다."
            );
        }


        if (pledge.getProject().getStatus()
                != ProjectStatus.FUNDING

                || pledge.getProject()
                .getEndDate() == null

                || LocalDate.now(KOREA)
                .isAfter(
                        pledge.getProject()
                                .getEndDate()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "현재 후원할 수 없는 프로젝트입니다."
            );
        }


        Payment payment =
                paymentRepository
                        .findByPledgeId(
                                pledge.getId()
                        )
                        .orElseGet(() ->
                                paymentRepository.save(
                                        new Payment(pledge)
                                )
                        );


        if (payment.getStatus()
                != PaymentStatus.READY) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "이미 진행 중인 결제가 있습니다."
            );
        }


        return new PaymentPrepareResponse(

                pledge.getId(),

                payment.getOrderId(),

                payment.getAmount(),

                pledge.getReward().getName(),

                "ANONYMOUS",

                payment.getStatus().name()
        );
    }


    /*
     * =========================================
     * 결제 승인
     * =========================================
     */
    public PaymentConfirmResponse confirm(
            Long userId,
            PaymentConfirmRequest request
    ) {

        ApprovalStart start =
                paymentApprovalService.begin(
                        userId,
                        request
                );


        if (start.alreadyProcessed()
                != null) {

            return start.alreadyProcessed();
        }


        ApprovalInfo info =
                start.info();


        if (info.retry()) {

            var existing =
                    tossPaymentClient
                            .findByOrderId(
                                    info.orderId()
                            );


            if (existing.isPresent()
                    &&
                    !"IN_PROGRESS".equals(
                            existing.get()
                                    .status()
                    )) {

                return paymentApprovalService
                        .finish(
                                userId,
                                info.orderId(),
                                existing.get()
                        );
            }
        }


        TossPaymentResult approved =
                tossPaymentClient.confirm(

                        info.paymentKey(),

                        info.orderId(),

                        info.amount(),

                        info.idempotencyKey()
                );


        return paymentApprovalService
                .finish(
                        userId,
                        info.orderId(),
                        approved
                );
    }


    /*
     * =========================================
     * 결제 상태 동기화
     * =========================================
     */
    public PaymentConfirmResponse sync(
            Long userId,
            String orderId
    ) {

        PaymentConfirmResponse current =
                paymentApprovalService
                        .checkForSync(
                                userId,
                                orderId
                        );


        if ("DONE".equals(
                current.paymentStatus()
        )) {

            return current;
        }


        TossPaymentResult result =
                tossPaymentClient
                        .findByOrderId(orderId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "토스에서 승인된 결제를 아직 찾지 못했습니다."
                                )
                        );


        return paymentApprovalService
                .finish(
                        userId,
                        orderId,
                        result
                );
    }


    /*
     * =========================================
     * 14단계 - 일반 후원 취소
     * =========================================
     */
    public PaymentCancelResponse cancel(
            Long userId,
            Long pledgeId,
            PaymentCancelRequest request
    ) {

        /*
         * DB에서 본인 후원 / 결제 상태 먼저 검사
         */
        CancelStart start =
                paymentCancellationService
                        .begin(
                                userId,
                                pledgeId,
                                request
                        );


        /*
         * 이미 취소 완료된 요청
         */
        if (start.alreadyProcessed()
                != null) {

            return start.alreadyProcessed();
        }


        CancelInfo info =
                start.info();


        /*
         * =========================================
         * 외부 Toss API 호출
         *
         * DB Transaction 밖에서 실행
         * =========================================
         */
        TossPaymentResult canceled =
                tossPaymentClient.cancel(

                        info.paymentKey(),

                        info.cancelReason(),

                        info.idempotencyKey()
                );


        /*
         * Toss 취소 성공 후
         * DB 상태 반영
         */
        return paymentCancellationService
                .finish(
                        userId,
                        pledgeId,
                        canceled
                );
    }

}