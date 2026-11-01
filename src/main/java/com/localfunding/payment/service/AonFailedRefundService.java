package com.localfunding.payment.service;

import com.localfunding.payment.client.TossPaymentClient;
import com.localfunding.payment.client.TossPaymentClient.TossPaymentResult;
import com.localfunding.payment.service.PaymentCancellationService.CancelInfo;
import com.localfunding.payment.service.PaymentCancellationService.CancelStart;
import com.localfunding.pledge.entity.PledgeStatus;
import com.localfunding.pledge.repository.PledgeRepository;
import com.localfunding.project.entity.ProjectStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AonFailedRefundService {

    private final PledgeRepository pledgeRepository;

    private final PaymentCancellationService
            paymentCancellationService;

    private final TossPaymentClient
            tossPaymentClient;


    /*
     * =========================================
     * FAILED 프로젝트 자동 환불
     * =========================================
     */
    public int refundFailedProjects() {

        /*
         * FAILED 프로젝트 +
         * PAID 후원만 조회
         */
        List<Long> pledgeIds =
                pledgeRepository
                        .findRefundTargetIds(
                                ProjectStatus.FAILED,
                                PledgeStatus.PAID
                        );


        int refundedCount = 0;


        /*
         * 한 건씩 처리한다.
         *
         * 하나가 실패해도
         * 다른 후원의 환불은 계속 진행한다.
         */
        for (Long pledgeId : pledgeIds) {

            try {

                CancelStart start =
                        paymentCancellationService
                                .beginAonRefund(
                                        pledgeId
                                );


                /*
                 * 이미 환불 완료된 경우
                 */
                if (start.alreadyProcessed()
                        != null) {

                    refundedCount++;

                    continue;
                }


                CancelInfo info =
                        start.info();


                /*
                 * DB Transaction 밖에서
                 * Toss API 호출
                 */
                TossPaymentResult canceled =
                        tossPaymentClient.cancel(

                                info.paymentKey(),

                                info.cancelReason(),

                                info.idempotencyKey()
                        );



                /*
                 * Toss 성공 후 DB 반영
                 */
                paymentCancellationService
                        .finishAonRefund(
                                pledgeId,
                                canceled
                        );


                refundedCount++;


            } catch (Exception e) {

                /*
                 * 한 후원 환불에 실패해도
                 * 다음 후원은 계속 처리한다.
                 *
                 * Scheduler가 다음에 다시 실행되면
                 * 실패 건은 재시도된다.
                 */
                log.error(
                        "AON 자동 환불 실패. pledgeId={}",
                        pledgeId,
                        e
                );
            }
        }


        return refundedCount;
    }
}