package com.localfunding.project.service;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.entity.CreatorSettlementAccount;
import com.localfunding.creator.repository.CreatorSettlementAccountRepository;

import com.localfunding.project.entity.Project;

import com.localfunding.reward.entity.Reward;
import com.localfunding.reward.repository.RewardRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class ProjectSubmissionValidator {

    private final RewardRepository rewardRepository;

    private final CreatorSettlementAccountRepository
            creatorSettlementAccountRepository;


    // =========================================
    // 프로젝트 최종 제출 검증
    // =========================================

    public List<String> findMissingRequirements(
            Project project
    ) {

        List<String> missing =
                new ArrayList<>();


        // =====================================
        // 1단계 - 기본정보
        // =====================================

        if (isBlank(project.getCategory())) {

            missing.add(
                    "프로젝트 카테고리를 선택해주세요."
            );
        }


        if (isBlank(project.getTitle())) {

            missing.add(
                    "프로젝트 제목을 입력해주세요."
            );
        }


        if (isBlank(project.getSummary())) {

            missing.add(
                    "프로젝트 한 줄 소개를 입력해주세요."
            );
        }


        /*
         * mainImageUrl은 나중에
         * 실제 이미지 업로드 구현 후
         * 필수값으로 추가할 예정
         */


        // =====================================
        // 2단계 - 목표금액 / 일정
        // =====================================

        if (project.getGoalAmount() == null) {

            missing.add(
                    "목표 금액을 입력해주세요."
            );
        }


        if (isBlank(project.getBudgetPlan())) {

            missing.add(
                    "후원금 사용 계획을 입력해주세요."
            );
        }


        if (project.getStartDate() == null) {

            missing.add(
                    "펀딩 시작일을 입력해주세요."
            );
        }


        if (project.getEndDate() == null) {

            missing.add(
                    "펀딩 종료일을 입력해주세요."
            );
        }


        if (project.getRewardProductionStartDate() == null) {

            missing.add(
                    "리워드 제작 시작일을 입력해주세요."
            );
        }


        if (project.getRewardProductionEndDate() == null) {

            missing.add(
                    "리워드 제작 완료일을 입력해주세요."
            );
        }


        // =====================================
        // 3단계 - Reward
        // =====================================

        List<Reward> rewards =
                rewardRepository
                        .findAllByProjectId(
                                project.getId()
                        );


        if (rewards.isEmpty()) {

            missing.add(
                    "선물을 1개 이상 등록해주세요."
            );

        } else {

            /*
             * 실물 Reward가 하나라도 있으면
             * 배송기간도 반드시 필요하다.
             */
            boolean hasPhysicalReward =
                    rewards
                            .stream()
                            .anyMatch(
                                    reward ->
                                            !reward.isDigitalReward()
                            );


            if (hasPhysicalReward) {

                if (project.getShippingStartDate() == null) {

                    missing.add(
                            "배송 시작일을 입력해주세요."
                    );
                }


                if (project.getShippingEndDate() == null) {

                    missing.add(
                            "배송 완료일을 입력해주세요."
                    );
                }
            }
        }


        // =====================================
        // 4단계 - 프로젝트 계획
        // =====================================

        if (isBlank(project.getDescription())) {

            missing.add(
                    "프로젝트 상세 설명을 입력해주세요."
            );
        }


        if (isBlank(project.getMotivation())) {

            missing.add(
                    "프로젝트 시작 동기를 입력해주세요."
            );
        }


        if (isBlank(project.getProjectValue())) {

            missing.add(
                    "프로젝트가 전달하는 가치를 입력해주세요."
            );
        }


        if (isBlank(project.getExpectedEffect())) {

            missing.add(
                    "프로젝트 기대 효과를 입력해주세요."
            );
        }


        // =====================================
        // 5단계 - 창작자 정보
        // =====================================

        Creator creator =
                project.getCreator();


        if (isBlank(creator.getCreatorName())) {

            missing.add(
                    "창작자 이름을 입력해주세요."
            );
        }


        if (isBlank(creator.getIntroduction())) {

            missing.add(
                    "창작자 소개를 입력해주세요."
            );
        }


        if (creator.getCreatorType() == null) {

            missing.add(
                    "창작자 유형을 선택해주세요."
            );
        }


        // =====================================
        // 정산 계좌
        // =====================================

        CreatorSettlementAccount account =
                creatorSettlementAccountRepository
                        .findByCreatorId(
                                creator.getId()
                        )
                        .orElse(
                                null
                        );


        if (account == null) {

            missing.add(
                    "정산 계좌 정보를 등록해주세요."
            );

        } else {

            if (isBlank(account.getAccountHolder())) {

                missing.add(
                        "예금주를 입력해주세요."
                );
            }


            if (isBlank(account.getBankName())) {

                missing.add(
                        "은행을 선택해주세요."
                );
            }


            if (isBlank(account.getAccountNumber())) {

                missing.add(
                        "계좌번호를 입력해주세요."
                );
            }
        }


        // =====================================
        // 6단계 - 신뢰와 안전
        // =====================================

        if (isBlank(project.getRiskNotice())) {

            missing.add(
                    "신뢰와 안전 안내를 입력해주세요."
            );
        }


        return missing;
    }


    // =========================================
    // 문자열 공통 검사
    // =========================================

    private boolean isBlank(
            String value
    ) {

        return value == null
                || value.isBlank();
    }
}