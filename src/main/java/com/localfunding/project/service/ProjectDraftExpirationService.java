package com.localfunding.project.service;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectDraftExpirationService {

    private final ProjectRepository projectRepository;


    /*
     * DRAFT 프로젝트 자동 만료
     * 매일 새벽 3시에 실행한다.
     *
     * 마지막 수정일로부터
     * 30일 이상 지난 DRAFT 프로젝트를
     *
     * DRAFT → EXPIRED
     *
     * 상태로 변경한다.
     */
    @Scheduled(
            cron = "0 0 3 * * *",
            zone = "Asia/Seoul"
    )
    @Transactional
    public void expireOldDraftProjects() {

        /*
         * 현재 시간 기준
         * 30일 전
         */
        LocalDateTime expirationDate =
                LocalDateTime.now()
                        .minusDays(30);


        /*
         * DRAFT 상태이면서
         * 마지막 수정일이 30일보다 오래된
         * 프로젝트 조회
         */
        List<Project> expiredProjects =
                projectRepository
                        .findAllByStatusAndUpdatedAtBefore(
                                ProjectStatus.DRAFT,
                                expirationDate
                        );


        /*
         * 실제 DELETE 하지 않고
         *
         * EXPIRED 상태로 변경한다.
         */
        for (Project project : expiredProjects) {

            project.expireDraft();
        }


        /*
         * @Transactional
         *
         * 별도의 save() 없이
         * Dirty Checking으로 DB UPDATE
         */
    }
}