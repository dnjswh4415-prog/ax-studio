package com.localfunding.favorite.dto;

import com.localfunding.favorite.entity.ProjectFavorite;

import java.time.LocalDateTime;

public record ProjectFavoriteResponse(

        Long favoriteId,

        Long projectId,

        String title,

        String thumbnailImageUrl,

        String status,

        LocalDateTime favoritedAt

) {

    public static ProjectFavoriteResponse from(
            ProjectFavorite favorite
    ) {

        return new ProjectFavoriteResponse(

                favorite.getId(),

                favorite
                        .getProject()
                        .getId(),

                favorite
                        .getProject()
                        .getTitle(),

                favorite
                        .getProject()
                        .getThumbnailImageUrl(),

                favorite
                        .getProject()
                        .getStatus()
                        .name(),

                favorite.getCreatedAt()
        );
    }
}