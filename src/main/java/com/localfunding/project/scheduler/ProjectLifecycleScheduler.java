package com.localfunding.project.scheduler;

import com.localfunding.project.service.ProjectLifecycleService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ProjectLifecycleScheduler {

    private final ProjectLifecycleService
            projectLifecycleService;


    /*
     * =========================================
     * 매일 00:05
     *
     * APPROVED → PRE_OPEN
     * APPROVED → FUNDING
     * PRE_OPEN → FUNDING
     * =========================================
     */
    @Scheduled(
            cron = "0 5 0 * * *",
            zone = "Asia/Seoul"
    )
    public void updateProjectStatuses() {

        projectLifecycleService
                .updateProjectStatuses();
    }
}