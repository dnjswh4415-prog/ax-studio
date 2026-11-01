package com.localfunding.favorite.controller;

import com.localfunding.favorite.dto.ProjectFavoriteResponse;
import com.localfunding.favorite.dto.ProjectFavoriteStatusResponse;
import com.localfunding.favorite.service.ProjectFavoriteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/project-favorites")
@RequiredArgsConstructor
public class ProjectFavoriteController {

    private final ProjectFavoriteService
            projectFavoriteService;


    // =========================================
    // 프로젝트 찜
    // =========================================

    @PostMapping("/{projectId}")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectFavoriteResponse addFavorite(

            Authentication authentication,

            @PathVariable Long projectId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectFavoriteService
                .addFavorite(
                        userId,
                        projectId
                );
    }


    // =========================================
    // 프로젝트 찜 취소
    // =========================================

    @DeleteMapping("/{projectId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(

            Authentication authentication,

            @PathVariable Long projectId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        projectFavoriteService
                .removeFavorite(
                        userId,
                        projectId
                );
    }


    // =========================================
    // 내 찜 목록
    // =========================================

    @GetMapping("/me")
    public List<ProjectFavoriteResponse>
    getMyFavorites(
            Authentication authentication
    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectFavoriteService
                .getMyFavorites(
                        userId
                );
    }


    // =========================================
    // 특정 프로젝트 찜 여부
    // =========================================

    @GetMapping("/{projectId}/status")
    public ProjectFavoriteStatusResponse
    getFavoriteStatus(

            Authentication authentication,

            @PathVariable Long projectId

    ) {

        Long userId =
                (Long) authentication
                        .getPrincipal();


        return projectFavoriteService
                .getFavoriteStatus(
                        userId,
                        projectId
                );
    }
}