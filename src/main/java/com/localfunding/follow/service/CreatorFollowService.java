package com.localfunding.follow.service;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.repository.CreatorRepository;
import com.localfunding.follow.dto.CreatorFollowResponse;
import com.localfunding.follow.dto.CreatorFollowStatusResponse;
import com.localfunding.follow.entity.CreatorFollow;
import com.localfunding.follow.repository.CreatorFollowRepository;
import com.localfunding.user.entity.User;
import com.localfunding.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CreatorFollowService {

    private final CreatorFollowRepository
            creatorFollowRepository;

    private final CreatorRepository
            creatorRepository;

    private final UserRepository
            userRepository;


    // =========================================
    // 창작자 팔로우
    // =========================================

    @Transactional
    public CreatorFollowResponse followCreator(

            Long userId,
            Long creatorId

    ) {

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "사용자를 찾을 수 없습니다."
                                )
                        );


        Creator creator =
                creatorRepository
                        .findById(creatorId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "창작자를 찾을 수 없습니다."
                                )
                        );


        /*
         * 자기 자신 팔로우 방지
         */
        if (creator
                .getUser()
                .getId()
                .equals(userId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "본인은 팔로우할 수 없습니다."
            );
        }


        CreatorFollow existing =
                creatorFollowRepository
                        .findByUserIdAndCreatorId(
                                userId,
                                creatorId
                        )
                        .orElse(null);


        /*
         * 이미 팔로우한 경우
         * 중복 저장하지 않고 기존 데이터 반환
         */
        if (existing != null) {

            return CreatorFollowResponse.from(
                    existing
            );
        }


        CreatorFollow follow =
                new CreatorFollow(
                        user,
                        creator
                );


        CreatorFollow saved =
                creatorFollowRepository
                        .save(follow);


        return CreatorFollowResponse.from(
                saved
        );
    }


    // =========================================
    // 팔로우 취소
    // =========================================

    @Transactional
    public void unfollowCreator(

            Long userId,
            Long creatorId

    ) {

        CreatorFollow follow =
                creatorFollowRepository
                        .findByUserIdAndCreatorId(
                                userId,
                                creatorId
                        )
                        .orElse(null);


        /*
         * 이미 팔로우 취소된 경우
         * 그대로 정상 종료
         */
        if (follow == null) {
            return;
        }


        creatorFollowRepository
                .delete(follow);
    }


    // =========================================
    // 내가 팔로우한 창작자 목록
    // =========================================

    @Transactional(readOnly = true)
    public List<CreatorFollowResponse>
    getMyFollows(
            Long userId
    ) {

        return creatorFollowRepository
                .findAllByUserIdOrderByCreatedAtDesc(
                        userId
                )
                .stream()
                .map(
                        CreatorFollowResponse::from
                )
                .toList();
    }


    // =========================================
    // 특정 창작자 팔로우 상태
    // =========================================

    @Transactional(readOnly = true)
    public CreatorFollowStatusResponse
    getFollowStatus(

            Long userId,
            Long creatorId

    ) {

        if (!creatorRepository.existsById(
                creatorId
        )) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "창작자를 찾을 수 없습니다."
            );
        }


        boolean followed =
                creatorFollowRepository
                        .existsByUserIdAndCreatorId(
                                userId,
                                creatorId
                        );


        long followerCount =
                creatorFollowRepository
                        .countByCreatorId(
                                creatorId
                        );


        return new CreatorFollowStatusResponse(

                creatorId,

                followed,

                followerCount
        );
    }
}