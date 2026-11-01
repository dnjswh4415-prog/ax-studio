package com.localfunding.follow.repository;

import com.localfunding.follow.entity.CreatorFollow;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CreatorFollowRepository
        extends JpaRepository<CreatorFollow, Long> {

    boolean existsByUserIdAndCreatorId(
            Long userId,
            Long creatorId
    );


    Optional<CreatorFollow>
    findByUserIdAndCreatorId(
            Long userId,
            Long creatorId
    );


    List<CreatorFollow>
    findAllByUserIdOrderByCreatedAtDesc(
            Long userId
    );


    long countByCreatorId(
            Long creatorId
    );
}