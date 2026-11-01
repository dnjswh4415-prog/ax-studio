package com.localfunding.project.scheduler;

import com.localfunding.project.service.ProjectFundingSettlementService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ProjectFundingSettlementScheduler {

    private final ProjectFundingSettlementService
            projectFundingSettlementService;


    /*
     * 매일 한국 시간 00:10에
     * 전날 종료된 프로젝트 판정
     */
    @Scheduled(
            cron = "0 5 0 * * *",
            zone = "Asia/Seoul"
    )
    public void settleEndedProjects() {

        projectFundingSettlementService
                .settleEndedProjects();
    }
}