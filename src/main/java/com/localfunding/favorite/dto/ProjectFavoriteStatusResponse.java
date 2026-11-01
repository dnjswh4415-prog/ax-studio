package com.localfunding.favorite.dto;

public record ProjectFavoriteStatusResponse(

        Long projectId,

        boolean favorited,

        long favoriteCount

) {
}