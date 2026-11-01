package com.localfunding.follow.dto;

public record CreatorFollowStatusResponse(

        Long creatorId,

        boolean followed,

        long followerCount

) {
}