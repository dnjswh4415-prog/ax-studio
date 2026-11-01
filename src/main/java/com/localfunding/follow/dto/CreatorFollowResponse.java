package com.localfunding.follow.dto;

import com.localfunding.follow.entity.CreatorFollow;

import java.time.LocalDateTime;

public record CreatorFollowResponse(

        Long followId,

        Long creatorId,

        String creatorName,

        String region,

        String craftField,

        LocalDateTime followedAt

) {

    public static CreatorFollowResponse from(
            CreatorFollow follow
    ) {

        return new CreatorFollowResponse(

                follow.getId(),

                follow
                        .getCreator()
                        .getId(),

                follow
                        .getCreator()
                        .getCreatorName(),

                follow
                        .getCreator()
                        .getRegion(),

                follow
                        .getCreator()
                        .getCraftField(),

                follow.getCreatedAt()
        );
    }
}