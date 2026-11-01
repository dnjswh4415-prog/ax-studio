package com.localfunding.favorite.service;

import com.localfunding.favorite.dto.ProjectFavoriteResponse;
import com.localfunding.favorite.dto.ProjectFavoriteStatusResponse;
import com.localfunding.favorite.entity.ProjectFavorite;
import com.localfunding.favorite.repository.ProjectFavoriteRepository;
import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;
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
public class ProjectFavoriteService {

    private final ProjectFavoriteRepository
            projectFavoriteRepository;

    private final ProjectRepository
            projectRepository;

    private final UserRepository
            userRepository;


    // =========================================
    // 프로젝트 찜
    // =========================================

    @Transactional
    public ProjectFavoriteResponse addFavorite(

            Long userId,
            Long projectId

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


        Project project =
                projectRepository
                        .findById(projectId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "프로젝트를 찾을 수 없습니다."
                                )
                        );


        validatePublicProject(
                project
        );


        /*
         * 이미 찜한 경우
         *
         * 중복 INSERT를 하지 않고
         * 기존 값을 그대로 반환한다.
         */
        ProjectFavorite existing =
                projectFavoriteRepository
                        .findByUserIdAndProjectId(
                                userId,
                                projectId
                        )
                        .orElse(null);


        if (existing != null) {

            return ProjectFavoriteResponse.from(
                    existing
            );
        }


        ProjectFavorite favorite =
                new ProjectFavorite(
                        user,
                        project
                );


        ProjectFavorite saved =
                projectFavoriteRepository
                        .save(favorite);


        return ProjectFavoriteResponse.from(
                saved
        );
    }


    // =========================================
    // 찜 취소
    // =========================================

    @Transactional
    public void removeFavorite(

            Long userId,
            Long projectId

    ) {

        ProjectFavorite favorite =
                projectFavoriteRepository
                        .findByUserIdAndProjectId(
                                userId,
                                projectId
                        )
                        .orElse(null);


        /*
         * 이미 취소된 경우에도
         * 정상 종료한다.
         *
         * DELETE를 여러 번 요청해도
         * 결과가 동일하도록 한다.
         */
        if (favorite == null) {
            return;
        }


        projectFavoriteRepository
                .delete(favorite);
    }


    // =========================================
    // 내 찜 목록
    // =========================================

    @Transactional(readOnly = true)
    public List<ProjectFavoriteResponse>
    getMyFavorites(
            Long userId
    ) {

        return projectFavoriteRepository
                .findAllByUserIdOrderByCreatedAtDesc(
                        userId
                )
                .stream()
                .map(
                        ProjectFavoriteResponse::from
                )
                .toList();
    }


    // =========================================
    // 특정 프로젝트 찜 여부
    // =========================================

    @Transactional(readOnly = true)
    public ProjectFavoriteStatusResponse
    getFavoriteStatus(

            Long userId,
            Long projectId

    ) {

        /*
         * 존재하지 않는 프로젝트 ID를
         * 조회하는 것은 막는다.
         */
        Project project =
                projectRepository
                        .findById(projectId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "프로젝트를 찾을 수 없습니다."
                                )
                        );


        validatePublicProject(
                project
        );


        boolean favorited =
                projectFavoriteRepository
                        .existsByUserIdAndProjectId(
                                userId,
                                projectId
                        );


        long count =
                projectFavoriteRepository
                        .countByProjectId(
                                projectId
                        );


        return new ProjectFavoriteStatusResponse(

                projectId,

                favorited,

                count
        );
    }


    // =========================================
    // 공개 프로젝트 검사
    // =========================================

    private void validatePublicProject(
            Project project
    ) {

        ProjectStatus status =
                project.getStatus();


        if (status != ProjectStatus.PRE_OPEN
                && status != ProjectStatus.FUNDING
                && status != ProjectStatus.SUCCESS
                && status != ProjectStatus.FAILED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "현재 공개된 프로젝트만 찜할 수 있습니다."
            );
        }
    }
}