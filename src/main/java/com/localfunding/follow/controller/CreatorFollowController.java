package com.localfunding.follow.controller;

import com.localfunding.follow.dto.CreatorFollowResponse;
import com.localfunding.follow.dto.CreatorFollowStatusResponse;
import com.localfunding.follow.service.CreatorFollowService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/creator-follows")
@RequiredArgsConstructor
public class CreatorFollowController {

    private final CreatorFollowService
            creatorFollowService;


    // =========================================
    // 창작자 팔로우
    // =========================================

    @PostMapping("/{creatorId}")
    @ResponseStatus(HttpStatus.CREATED)
    public CreatorFollowResponse followCreator(

            Authentication authentication,

            @PathVariable Long creatorId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return creatorFollowService
                .followCreator(
                        userId,
                        creatorId
                );
    }


    // =========================================
    // 팔로우 취소
    // =========================================

    @DeleteMapping("/{creatorId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unfollowCreator(

            Authentication authentication,

            @PathVariable Long creatorId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        creatorFollowService
                .unfollowCreator(
                        userId,
                        creatorId
                );
    }


    // =========================================
    // 내 팔로우 목록
    // =========================================

    @GetMapping("/me")
    public List<CreatorFollowResponse>
    getMyFollows(
            Authentication authentication
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return creatorFollowService
                .getMyFollows(
                        userId
                );
    }


    // =========================================
    // 팔로우 여부
    // =========================================

    @GetMapping("/{creatorId}/status")
    public CreatorFollowStatusResponse
    getFollowStatus(

            Authentication authentication,

            @PathVariable Long creatorId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return creatorFollowService
                .getFollowStatus(
                        userId,
                        creatorId
                );
    }
}