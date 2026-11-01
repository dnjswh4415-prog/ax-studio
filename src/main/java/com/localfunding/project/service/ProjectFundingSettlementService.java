package com.localfunding.project.service;

import com.localfunding.pledge.entity.PledgeStatus;
import com.localfunding.pledge.repository.PledgeRepository;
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
public class ProjectFundingSettlementService {

    private static final ZoneId KOREA =
            ZoneId.of("Asia/Seoul");

    private final ProjectRepository projectRepository;

    private final PledgeRepository pledgeRepository;


    /*
     * =========================================
     * 종료된 AON 프로젝트 판정
     * =========================================
     *
     * endDate 당일까지는 FUNDING 가능.
     *
     * 예:
     *
     * endDate = 2026-09-27
     *
     * 09/27 → 아직 FUNDING
     * 09/28 → 결과 판정
     */
    @Transactional
    public int settleEndedProjects() {

        LocalDate today =
                LocalDate.now(KOREA);


        /*
         * FUNDING 상태이면서
         * 종료일이 오늘보다 이전인 프로젝트만 조회한다.
         */
        List<Project> projects =
                projectRepository
                        .findAllByStatusAndEndDateBefore(
                                ProjectStatus.FUNDING,
                                today
                        );


        for (Project project : projects) {

            /*
             * 결제가 실제 완료된 PAID 후원만 합산한다.
             *
             * PENDING_PAYMENT X
             * CANCELLED      X
             * REFUNDED       X
             * PAID           O
             */
            long fundedAmount =
                    pledgeRepository
                            .sumTotalAmountByProjectIdAndStatus(
                                    project.getId(),
                                    PledgeStatus.PAID
                            );


            /*
             * fundedAmount >= goalAmount
             * → SUCCESS
             *
             * fundedAmount < goalAmount
             * → FAILED
             */
            project.finishFunding(
                    fundedAmount
            );
        }


        /*
         * JPA Dirty Checking으로
         * Project.status가 자동 UPDATE된다.
         */
        return projects.size();
    }
}