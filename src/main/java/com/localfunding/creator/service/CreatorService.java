package com.localfunding.creator.service;

import com.localfunding.creator.dto.CreatorCreateRequest;
import com.localfunding.creator.dto.CreatorResponse;
import com.localfunding.creator.dto.ProjectCreatorInfoResponse;
import com.localfunding.creator.dto.ProjectCreatorInfoUpdateRequest;

import com.localfunding.creator.entity.Creator;
import com.localfunding.creator.entity.CreatorSettlementAccount;

import com.localfunding.creator.repository.CreatorRepository;
import com.localfunding.creator.repository.CreatorSettlementAccountRepository;

import com.localfunding.project.entity.Project;
import com.localfunding.project.entity.ProjectStatus;
import com.localfunding.project.repository.ProjectRepository;

import com.localfunding.user.entity.User;
import com.localfunding.user.entity.UserRole;
import com.localfunding.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CreatorService {

    private final CreatorRepository creatorRepository;

    private final CreatorSettlementAccountRepository
            creatorSettlementAccountRepository;

    private final UserRepository userRepository;

    private final ProjectRepository projectRepository;


    // =========================================
    // 창작자 등록
    // =========================================

    @Transactional
    public CreatorResponse createCreator(

            Long userId,
            CreatorCreateRequest request

    ) {

        /*
         * JWT에서 받은 userId로
         * 실제 User 조회
         */
        User user =
                userRepository
                        .findById(
                                userId
                        )
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "존재하지 않는 회원입니다."
                                )
                        );


        /*
         * 한 회원이 여러 Creator 프로필을
         * 만드는 것을 방지
         */
        if (creatorRepository.existsByUserId(userId)) {

            throw new IllegalArgumentException(
                    "이미 창작자로 등록된 회원입니다."
            );
        }


        Creator creator =
                new Creator(

                        user,

                        request.creatorName(),
                        request.introduction(),
                        request.region(),
                        request.craftField()
                );


        Creator savedCreator =
                creatorRepository.save(
                        creator
                );


        /*
         * USER → CREATOR
         */
        user.changeRole(
                UserRole.CREATOR
        );


        return CreatorResponse.from(
                savedCreator
        );
    }


    // =========================================
    // Figma 5단계
    // 창작자 정보 조회
    // =========================================

    @Transactional(readOnly = true)
    public ProjectCreatorInfoResponse getProjectCreatorInfo(

            Long userId,
            Long projectId

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        /*
         * 자기 프로젝트인지 확인
         */
        validateProjectOwner(

                creator,
                project
        );


        CreatorSettlementAccount account =
                creatorSettlementAccountRepository
                        .findByCreatorId(
                                creator.getId()
                        )
                        .orElse(
                                null
                        );


        return ProjectCreatorInfoResponse.from(

                creator,
                account
        );
    }


    // =========================================
    // Figma 5단계
    // 창작자 정보 임시저장
    // =========================================

    @Transactional
    public ProjectCreatorInfoResponse updateProjectCreatorInfo(

            Long userId,
            Long projectId,
            ProjectCreatorInfoUpdateRequest request

    ) {

        Creator creator =
                findCreatorByUserId(
                        userId
                );


        Project project =
                findProjectById(
                        projectId
                );


        /*
         * 자기 프로젝트인지 확인
         */
        validateProjectOwner(

                creator,
                project
        );


        /*
         * DRAFT에서만 수정 가능
         */
        validateDraft(
                project
        );


        // =====================================
        // Creator 공통 프로필 수정
        // =====================================

        creator.updateProjectCreatorInfo(

                request.profileImageUrl(),
                request.creatorName(),
                request.introduction(),
                request.website(),
                request.snsUrl(),
                request.creatorType()
        );


        // =====================================
        // 정산계좌 처리
        // =====================================

        CreatorSettlementAccount account =
                creatorSettlementAccountRepository
                        .findByCreatorId(
                                creator.getId()
                        )
                        .orElse(
                                null
                        );


        /*
         * 계좌 관련 값 중 하나라도 들어온 경우에만
         * 정산계좌를 생성하거나 수정한다.
         */
        boolean hasAccountRequest =

                request.accountHolder() != null
                        || request.bankName() != null
                        || request.accountNumber() != null;


        if (hasAccountRequest) {

            /*
             * 아직 정산계좌가 없다면 생성
             */
            if (account == null) {

                account =
                        new CreatorSettlementAccount(

                                creator,

                                request.accountHolder(),
                                request.bankName(),
                                request.accountNumber()
                        );


                creatorSettlementAccountRepository.save(
                        account
                );

            } else {

                /*
                 * 기존 정산계좌 수정
                 */
                account.update(

                        request.accountHolder(),
                        request.bankName(),
                        request.accountNumber()
                );
            }
        }


        /*
         * 5단계도 프로젝트 작성 활동이므로
         * Project.updatedAt 갱신
         */
        project.touch();


        return ProjectCreatorInfoResponse.from(

                creator,
                account
        );
    }


    // =========================================
    // Creator 조회
    // =========================================

    private Creator findCreatorByUserId(
            Long userId
    ) {

        return creatorRepository
                .findByUserId(
                        userId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "창작자 정보를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // Project 조회
    // =========================================

    private Project findProjectById(
            Long projectId
    ) {

        return projectRepository
                .findById(
                        projectId
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "프로젝트를 찾을 수 없습니다."
                        )
                );
    }


    // =========================================
    // 프로젝트 소유권 검사
    // =========================================

    private void validateProjectOwner(

            Creator creator,
            Project project

    ) {

        if (!project
                .getCreator()
                .getId()
                .equals(creator.getId())) {

            throw new IllegalStateException(
                    "본인의 프로젝트만 수정할 수 있습니다."
            );
        }
    }


    // =========================================
    // DRAFT 검사
    // =========================================

    private void validateDraft(
            Project project
    ) {

        if (project.getStatus()
                != ProjectStatus.DRAFT) {

            throw new IllegalStateException(
                    "작성 중인 프로젝트에서만 창작자 정보를 수정할 수 있습니다."
            );
        }
    }
}