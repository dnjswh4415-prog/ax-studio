package com.localfunding.favorite.repository;

import com.localfunding.favorite.entity.ProjectFavorite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectFavoriteRepository
        extends JpaRepository<ProjectFavorite, Long> {

    boolean existsByUserIdAndProjectId(
            Long userId,
            Long projectId
    );


    Optional<ProjectFavorite>
    findByUserIdAndProjectId(
            Long userId,
            Long projectId
    );


    List<ProjectFavorite>
    findAllByUserIdOrderByCreatedAtDesc(
            Long userId
    );


    long countByProjectId(
            Long projectId
    );
}