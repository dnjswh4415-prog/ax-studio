package com.localfunding.reward.controller;

import com.localfunding.reward.dto.RewardCreateRequest;
import com.localfunding.reward.dto.RewardResponse;
import com.localfunding.reward.dto.RewardUpdateRequest;
import com.localfunding.reward.service.RewardService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping(
        "/api/projects/{projectId}/rewards"
)
@RequiredArgsConstructor
public class RewardController {

    private final RewardService rewardService;


    // =========================================
    // 선물 목록 조회
    // =========================================

    /*
     * GET
     * /api/projects/{projectId}/rewards
     */
    @GetMapping
    public List<RewardResponse> getRewards(

            Authentication authentication,

            @PathVariable
            Long projectId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return rewardService.getRewards(

                userId,
                projectId
        );
    }


    // =========================================
    // 선물 추가
    // =========================================

    /*
     * POST
     * /api/projects/{projectId}/rewards
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RewardResponse createReward(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @Valid
            @RequestBody
            RewardCreateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return rewardService.createReward(

                userId,
                projectId,
                request
        );
    }


    // =========================================
    // 선물 수정
    // =========================================

    /*
     * PATCH
     * /api/projects/{projectId}/rewards/{rewardId}
     */
    @PatchMapping("/{rewardId}")
    public RewardResponse updateReward(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @PathVariable
            Long rewardId,

            @Valid
            @RequestBody
            RewardUpdateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return rewardService.updateReward(

                userId,
                projectId,
                rewardId,
                request
        );
    }


    // =========================================
    // 선물 삭제
    // =========================================

    /*
     * DELETE
     * /api/projects/{projectId}/rewards/{rewardId}
     */
    @DeleteMapping("/{rewardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReward(

            Authentication authentication,

            @PathVariable
            Long projectId,

            @PathVariable
            Long rewardId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        rewardService.deleteReward(

                userId,
                projectId,
                rewardId
        );
    }
}