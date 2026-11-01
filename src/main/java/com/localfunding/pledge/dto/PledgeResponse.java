package com.localfunding.pledge.dto;

import com.localfunding.pledge.entity.Pledge;
import com.localfunding.pledge.entity.PledgeStatus;

import java.time.LocalDateTime;

public record PledgeResponse(

        Long pledgeId,

        Long userId,

        Long projectId,
        String projectTitle,

        Long rewardId,
        String rewardName,

        Integer quantity,

        Long rewardAmount,
        Long shippingFee,
        Long totalAmount,

        PledgeStatus status,

        LocalDateTime createdAt

) {

    public static PledgeResponse from(
            Pledge pledge
    ) {

        return new PledgeResponse(

                pledge.getId(),

                pledge.getUser().getId(),

                pledge.getProject().getId(),
                pledge.getProject().getTitle(),

                pledge.getReward().getId(),
                pledge.getReward().getName(),

                pledge.getQuantity(),

                pledge.getRewardAmount(),
                pledge.getShippingFee(),
                pledge.getTotalAmount(),

                pledge.getStatus(),

                pledge.getCreatedAt()
        );
    }
}