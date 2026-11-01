package com.localfunding.creator.dto;

import com.localfunding.creator.entity.Creator;

public record CreatorResponse(
        Long id,
        Long userId,
        String creatorName,
        String introduction,
        String region,
        String craftField
) {

    public static CreatorResponse from(Creator creator) {
        return new CreatorResponse(
                creator.getId(),
                creator.getUser().getId(),
                creator.getCreatorName(),
                creator.getIntroduction(),
                creator.getRegion(),
                creator.getCraftField()
        );
    }
}