package com.localfunding.reward.dto;

import com.localfunding.reward.entity.Reward;

import java.time.LocalDate;

public record RewardResponse(

        Long id,

        String name,
        String description,
        String components,

        Long pledgeAmount,

        Long shippingFee,
        boolean shippingIncluded,

        Integer quantityLimit,

        boolean digitalReward,
        boolean recommended,

        LocalDate estimatedDeliveryDate

) {

    public static RewardResponse from(
            Reward reward
    ) {

        return new RewardResponse(

                reward.getId(),

                reward.getName(),
                reward.getDescription(),
                reward.getComponents(),

                reward.getPledgeAmount(),

                reward.getShippingFee(),
                reward.isShippingIncluded(),

                reward.getQuantityLimit(),

                reward.isDigitalReward(),
                reward.isRecommended(),

                reward.getEstimatedDeliveryDate()
        );
    }
}