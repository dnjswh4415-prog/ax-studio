package com.localfunding.pledge.controller;

import com.localfunding.pledge.dto.PledgeCreateRequest;
import com.localfunding.pledge.dto.PledgeResponse;

import com.localfunding.pledge.service.PledgeService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pledges")
@RequiredArgsConstructor
public class PledgeController {

    private final PledgeService pledgeService;


    // =========================================
    // 후원 생성
    // =========================================

    /*
     * POST
     * /api/pledges
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PledgeResponse createPledge(

            Authentication authentication,

            @Valid
            @RequestBody
            PledgeCreateRequest request

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return pledgeService.createPledge(

                userId,
                request
        );
    }


    // =========================================
    // 내 후원 목록
    // =========================================

    /*
     * GET
     * /api/pledges/me
     */
    @GetMapping("/me")
    public List<PledgeResponse> getMyPledges(

            Authentication authentication

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return pledgeService.getMyPledges(
                userId
        );
    }


    // =========================================
    // 내 후원 상세
    // =========================================

    /*
     * GET
     * /api/pledges/{pledgeId}
     */
    @GetMapping("/{pledgeId}")
    public PledgeResponse getMyPledge(

            Authentication authentication,

            @PathVariable
            Long pledgeId

    ) {

        Long userId =
                (Long) authentication.getPrincipal();


        return pledgeService.getMyPledge(

                userId,
                pledgeId
        );
    }
}