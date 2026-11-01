package com.localfunding.reward.service;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.repository.CreatorRepository;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;

import com.localfunding.reward.dto.RewardCreateRequest;
import com.localfunding.reward.dto.RewardResponse;
import com.localfunding.reward.dto.RewardUpdateRequest;

import com.localfunding.reward.entity.Reward;
import com.localfunding.reward.repository.RewardRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RewardService {

    private final RewardRepository rewardRepository;
    private final ProjectRepository projectRepository;
    private final CreatorRepository creatorRepository;


    // =========================================
    // 선물 목록 조회
    // =========================================

    @Transactional(readOnly = true)
    public List<RewardResponse> getRewards(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreator(
                        userId
                );


        Project project =
                findProject(
                        projectId
                );


        validateOwner(
                creator,
                project
        );


        return rewardRepository
                .findAllByProjectIdOrderByPledgeAmountAsc(
                        projectId
                )
                .stream()
                .map(
                        RewardResponse::from
                )
                .toList();
    }


    // =========================================
    // 선물 추가
    // =========================================

    @Transactional
    public RewardResponse createReward(

            Long userId,
            Long projectId,
            RewardCreateRequest request

    ) {

        Creator creator =
                findCreator(
                        userId
                );


        Project project =
                findProject(
                        projectId
                );


        /*
         * 본인 프로젝트인지 확인
         */
        validateOwner(
                creator,
                project
        );


        /*
         * DRAFT 프로젝트에서만
         * 선물 변경 가능
         */
        validateDraft(
                project
        );


        /*
         * 예상 발송일 검사
         */
        validateDeliveryDate(

                project,
                request.estimatedDeliveryDate()
        );


        /*
         * 디지털 리워드는
         * 실제 배송비가 발생하지 않는다.
         */
        if (request.digitalReward()
                && request.shippingFee() != null
                && request.shippingFee() > 0) {

            throw new IllegalArgumentException(
                    "디지털 리워드에는 배송비를 설정할 수 없습니다."
            );
        }


        /*
         * 추천 리워드는 프로젝트당 하나만 둔다.
         *
         * 새로운 추천 리워드를 등록하면
         * 기존 추천을 해제한다.
         */
        if (request.recommended()) {

            clearRecommendedReward(
                    projectId
            );
        }


        Reward reward =
                new Reward(

                        project,

                        request.name(),
                        request.description(),
                        request.components(),

                        request.pledgeAmount(),

                        request.shippingFee(),
                        request.shippingIncluded(),

                        request.quantityLimit(),

                        request.digitalReward(),
                        request.recommended(),

                        request.estimatedDeliveryDate()
                );


        Reward savedReward =
                rewardRepository.save(
                        reward
                );


        /*
         * Reward가 추가되었으므로
         * Project의 마지막 작업 시간도 갱신한다.
         */
        project.touch();


        return RewardResponse.from(
                savedReward
        );
    }


    // =========================================
    // 선물 수정
    // =========================================

    @Transactional
    public RewardResponse updateReward(

            Long userId,
            Long projectId,
            Long rewardId,
            RewardUpdateRequest request

    ) {

        Creator creator =
                findCreator(
                        userId
                );


        Project project =
                findProject(
                        projectId
                );


        validateOwner(
                creator,
                project
        );


        validateDraft(
                project
        );


        Reward reward =
                findReward(
                        rewardId
                );


        /*
         * URL의 프로젝트와
         * Reward의 실제 프로젝트가
         * 같은지 확인한다.
         */
        validateRewardProject(

                projectId,
                reward
        );


        validateDeliveryDate(

                project,
                request.estimatedDeliveryDate()
        );


        /*
         * 디지털 리워드라면
         * 배송비를 받을 수 없다.
         */
        if (request.digitalReward()
                && request.shippingFee() != null
                && request.shippingFee() > 0) {

            throw new IllegalArgumentException(
                    "디지털 리워드에는 배송비를 설정할 수 없습니다."
            );
        }


        /*
         * 이 Reward를 추천으로 바꾸는 경우
         * 다른 추천 Reward 해제
         */
        if (request.recommended()) {

            List<Reward> rewards =
                    rewardRepository
                            .findAllByProjectId(
                                    projectId
                            );


            for (Reward otherReward : rewards) {

                if (!otherReward
                        .getId()
                        .equals(rewardId)) {

                    otherReward
                            .removeRecommendation();
                }
            }
        }


        reward.update(

                request.name(),
                request.description(),
                request.components(),

                request.pledgeAmount(),

                request.shippingFee(),
                request.shippingIncluded(),

                request.quantityLimit(),

                request.digitalReward(),
                request.recommended(),

                request.estimatedDeliveryDate()
        );


        /*
         * Reward가 수정되었으므로
         * Project의 마지막 작업 시간도 갱신한다.
         */
        project.touch();


        /*
         * Dirty Checking으로 UPDATE
         */
        return RewardResponse.from(
                reward
        );
    }


    // =========================================
    // 선물 삭제
    // =========================================

    @Transactional
    public void deleteReward(

            Long userId,
            Long projectId,
            Long rewardId

    ) {

        Creator creator =
                findCreator(
                        userId
                );


        Project project =
                findProject(
                        projectId
                );


        validateOwner(
                creator,
                project
        );


        validateDraft(
                project
        );


        Reward reward =
                findReward(
                        rewardId
                );


        validateRewardProject(

                projectId,
                reward
        );


        rewardRepository.delete(
                reward
        );


        /*
         * Reward가 삭제되었으므로
         * Project의 마지막 작업 시간도 갱신한다.
         */
        project.touch();
    }


    // =========================================
    // 기존 추천 리워드 해제
    // =========================================

    private void clearRecommendedReward(
            Long projectId
    ) {

        List<Reward> rewards =
                rewardRepository
                        .findAllByProjectId(
                                projectId
                        );


        for (Reward reward : rewards) {

            if (reward.isRecommended()) {

                reward.removeRecommendation();
            }
        }
    }


    // =========================================
    // Creator 조회
    // =========================================

    private Creator findCreator(
            Long userId
    ) {

        return creatorRepository
                .findByUserId(
                        userId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "창작자 정보를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // Project 조회
    // =========================================

    private Project findProject(
            Long projectId
    ) {

        return projectRepository
                .findById(
                        projectId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "프로젝트를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // Reward 조회
    // =========================================

    private Reward findReward(
            Long rewardId
    ) {

        return rewardRepository
                .findById(
                        rewardId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "선물을 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // 프로젝트 소유권 검사
    // =========================================

    private void validateOwner(

            Creator creator,
            Project project

    ) {

        if (!project
                .getCreator()
                .getId()
                .equals(creator.getId())) {

            throw new IllegalStateException(
                    "본인의 프로젝트 선물만 관리할 수 있습니다."
            );
        }
    }


    // =========================================
    // DRAFT 검사
    // =========================================

    private void validateDraft(
            Project project
    ) {

        if (project.getStatus()
                != ProjectStatus.DRAFT) {

            throw new IllegalStateException(
                    "작성 중인 프로젝트에서만 선물을 변경할 수 있습니다."
            );
        }
    }


    // =========================================
    // Reward 소속 Project 검사
    // =========================================

    private void validateRewardProject(

            Long projectId,
            Reward reward

    ) {

        if (!reward
                .getProject()
                .getId()
                .equals(projectId)) {

            throw new IllegalStateException(
                    "해당 프로젝트의 선물이 아닙니다."
            );
        }
    }


    // =========================================
    // 예상 발송일 검사
    // =========================================

    private void validateDeliveryDate(

            Project project,
            java.time.LocalDate estimatedDeliveryDate

    ) {

        /*
         * 최소한 펀딩 종료 이후여야 한다.
         */
        if (project.getEndDate() != null
                && estimatedDeliveryDate.isBefore(
                project.getEndDate()
        )) {

            throw new IllegalArgumentException(
                    "선물 발송 예정일은 펀딩 종료일보다 빠를 수 없습니다."
            );
        }


        /*
         * Figma 2단계에서
         * 배송 시작일을 입력했다면,
         *
         * 개별 Reward의 예상 발송일도
         * 배송 시작일보다 빠를 수 없다.
         */
        if (project.getShippingStartDate() != null
                && estimatedDeliveryDate.isBefore(
                project.getShippingStartDate()
        )) {

            throw new IllegalArgumentException(
                    "선물 발송 예정일은 프로젝트의 배송 시작일보다 빠를 수 없습니다."
            );
        }


        /*
         * 배송 완료 예정일 이후도 허용하지 않는다.
         */
        if (project.getShippingEndDate() != null
                && estimatedDeliveryDate.isAfter(
                project.getShippingEndDate()
        )) {

            throw new IllegalArgumentException(
                    "선물 발송 예정일은 프로젝트의 배송 완료 예정일보다 늦을 수 없습니다."
            );
        }
    }
}