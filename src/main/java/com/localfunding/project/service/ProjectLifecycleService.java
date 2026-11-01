package com.localfunding.project.service;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectLifecycleService {

    private static final ZoneId KOREA =
            ZoneId.of("Asia/Seoul");

    private final ProjectRepository projectRepository;


    /*
     * =========================================
     * 프로젝트 상태 자동 전환
     * =========================================
     */
    @Transactional
    public int updateProjectStatuses() {

        LocalDate today =
                LocalDate.now(KOREA);

        int changedCount = 0;


        /*
         * =========================================
         * 1.
         * APPROVED인데 이미 startDate가 된 프로젝트
         *
         * 바로 FUNDING
         * =========================================
         */
        List<Project> approvedFundingTargets =
                projectRepository
                        .findAllByStatusAndStartDateLessThanEqual(
                                ProjectStatus.APPROVED,
                                today
                        );


        for (Project project : approvedFundingTargets) {

            project.startFunding();

            changedCount++;
        }


        /*
         * =========================================
         * 2.
         * 아직 startDate 전이고
         * preOpenDate는 도달한 APPROVED
         *
         * APPROVED → PRE_OPEN
         * =========================================
         */
        List<Project> preOpenTargets =
                projectRepository
                        .findAllByStatusAndPreOpenDateLessThanEqual(
                                ProjectStatus.APPROVED,
                                today
                        );


        for (Project project : preOpenTargets) {

            /*
             * 앞 단계에서 startDate가 지난 프로젝트는
             * 이미 FUNDING으로 변경되었기 때문에
             * APPROVED 상태인 프로젝트만 남는다.
             */
            if (project.getStatus()
                    == ProjectStatus.APPROVED) {

                project.openPreOpen();

                changedCount++;
            }
        }


        /*
         * =========================================
         * 3.
         * PRE_OPEN 상태에서 startDate 도달
         *
         * PRE_OPEN → FUNDING
         * =========================================
         */
        List<Project> fundingTargets =
                projectRepository
                        .findAllByStatusAndStartDateLessThanEqual(
                                ProjectStatus.PRE_OPEN,
                                today
                        );


        for (Project project : fundingTargets) {

            project.startFunding();

            changedCount++;
        }


        return changedCount;
    }
}