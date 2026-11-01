package com.localfunding.project.service;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectFundingScheduler {

    private final ProjectRepository projectRepository;


    // =========================================
    // PRE_OPEN → FUNDING
    // =========================================

    /*
     * 매시간 정각 실행
     *
     * 한국시간 기준
     */
    @Scheduled(
            cron = "0 0 * * * *",
            zone = "Asia/Seoul"
    )
    @Transactional
    public void startFundingProjects() {

        LocalDate today =
                LocalDate.now(
                        ZoneId.of("Asia/Seoul")
                );


        /*
         * PRE_OPEN이면서
         *
         * startDate <= 오늘
         *
         * 인 프로젝트 조회
         */
        List<Project> projects =
                projectRepository
                        .findAllByStatusAndStartDateLessThanEqual(

                                ProjectStatus.PRE_OPEN,
                                today
                        );


        for (Project project : projects) {

            project.startFunding();
        }
    }
}