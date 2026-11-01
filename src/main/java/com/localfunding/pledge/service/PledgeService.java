package com.localfunding.pledge.service;

import com.localfunding.pledge.dto.PledgeCreateRequest;
import com.localfunding.pledge.dto.PledgeResponse;

import com.localfunding.pledge.entity.Pledge;

import com.localfunding.pledge.repository.PledgeRepository;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;

import com.localfunding.reward.entity.Reward;
import com.localfunding.reward.repository.RewardRepository;

import com.localfunding.user.entity.User;
import com.localfunding.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PledgeService {

    private final PledgeRepository pledgeRepository;

    private final UserRepository userRepository;

    private final ProjectRepository projectRepository;

    private final RewardRepository rewardRepository;


    // =========================================
    // 후원 생성
    // =========================================

    @Transactional
    public PledgeResponse createPledge(

            Long userId,
            PledgeCreateRequest request

    ) {

        // =====================================
        // User
        // =====================================

        User user =
                userRepository
                        .findById(
                                userId
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "회원 정보를 찾을 수 없습니다."
                                )
                        );


        // =====================================
        // Project
        // =====================================

        Project project =
                projectRepository
                        .findById(
                                request.projectId()
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "프로젝트를 찾을 수 없습니다."
                                )
                        );


        /*
         * 실제 펀딩 진행 중일 때만
         * 후원 가능
         */
        if (project.getStatus()
                != ProjectStatus.FUNDING) {

            throw new IllegalStateException(
                    "현재 펀딩 진행 중인 프로젝트만 후원할 수 있습니다."
            );
        }


        // =====================================
        // Reward
        // =====================================

        Reward reward =
                rewardRepository
                        .findById(
                                request.rewardId()
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "선물을 찾을 수 없습니다."
                                )
                        );


        /*
         * URL/요청의 프로젝트와
         * Reward의 실제 Project가 같은지 확인
         */
        if (!reward
                .getProject()
                .getId()
                .equals(
                        project.getId()
                )) {

            throw new IllegalStateException(
                    "해당 프로젝트의 선물이 아닙니다."
            );
        }


        // =====================================
        // 수량 검증
        // =====================================

        int quantity =
                request.quantity();


        if (quantity < 1) {

            throw new IllegalArgumentException(
                    "후원 수량은 1개 이상이어야 합니다."
            );
        }


        /*
         * Reward 자체의 최대 수량보다
         * 한 번에 많이 선택할 수 없도록 1차 검사
         *
         * 전체 판매수량 검증은
         * 결제 승인 단계에서 다시 처리한다.
         */
        if (reward.getQuantityLimit() != null
                && quantity > reward.getQuantityLimit()) {

            throw new IllegalArgumentException(
                    "선택 가능한 선물 수량을 초과했습니다."
            );
        }


        // =====================================
        // 금액 계산
        // =====================================

        /*
         * Reward 금액 × 수량
         */
        long rewardAmount =
                reward.getPledgeAmount()
                        * quantity;


        /*
         * 배송비가 가격에 포함되어 있으면 0원
         *
         * 디지털 Reward도 0원
         */
        long shippingFee;

        if (reward.isDigitalReward()
                || reward.isShippingIncluded()) {

            shippingFee = 0L;

        } else {

            shippingFee =
                    reward.getShippingFee();
        }


        /*
         * 최종 결제 예정 금액
         */
        long totalAmount =
                rewardAmount
                        + shippingFee;


        // =====================================
        // Pledge 생성
        // =====================================

        Pledge pledge =
                new Pledge(

                        user,

                        project,

                        reward,

                        quantity,

                        rewardAmount,

                        shippingFee,

                        totalAmount
                );


        Pledge savedPledge =
                pledgeRepository.save(
                        pledge
                );


        return PledgeResponse.from(
                savedPledge
        );
    }


    // =========================================
    // 내 후원 목록
    // =========================================

    @Transactional(readOnly = true)
    public List<PledgeResponse> getMyPledges(
            Long userId
    ) {

        return pledgeRepository
                .findAllByUserIdOrderByCreatedAtDesc(
                        userId
                )
                .stream()

                .map(
                        PledgeResponse::from
                )

                .toList();
    }


    // =========================================
    // 내 후원 상세
    // =========================================

    @Transactional(readOnly = true)
    public PledgeResponse getMyPledge(

            Long userId,
            Long pledgeId

    ) {

        Pledge pledge =
                pledgeRepository
                        .findById(
                                pledgeId
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "후원 정보를 찾을 수 없습니다."
                                )
                        );


        /*
         * 다른 사람의 후원 내역 조회 방지
         */
        if (!pledge
                .getUser()
                .getId()
                .equals(userId)) {

            throw new IllegalStateException(
                    "본인의 후원 내역만 조회할 수 있습니다."
            );
        }


        return PledgeResponse.from(
                pledge
        );
    }
}