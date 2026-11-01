package com.localfunding.payment.scheduler;

import com.localfunding.payment.service.AonFailedRefundService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AonFailedRefundScheduler {

    private final AonFailedRefundService
            aonFailedRefundService;


    /*
     * =========================================
     * AON 실패 자동 환불
     * =========================================
     *
     * 매시간
     *
     * 05분
     * 15분
     * 25분
     * 35분
     * 45분
     * 55분
     *
     * 실행
     */
    @Scheduled(
            cron = "0 5/10 * * * *",
            zone = "Asia/Seoul"
    )
    public void refundFailedProjects() {

        aonFailedRefundService
                .refundFailedProjects();
    }
}