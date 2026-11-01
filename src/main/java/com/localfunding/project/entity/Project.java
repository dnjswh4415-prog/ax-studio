package com.localfunding.project.entity;

import com.localfunding.creator.entity.Creator;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "projects")
@Getter
@NoArgsConstructor
public class Project {

    // =========================================
    // ID / 관계
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    /*
     * Creator 1 : N Project
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "creator_id",
            nullable = false
    )
    private Creator creator;


    // =========================================
    // 1단계 - 기본 정보
    // =========================================

    /*
     * DRAFT에서는 아직 입력하지 않을 수 있으므로
     * NULL 허용
     */
    @Column(length = 100)
    private String category;


    @Column(length = 50)
    private String subCategory;


    /*
     * 긴 프로젝트 제목
     */
    @Column(length = 200)
    private String title;


    /*
     * 카드용 짧은 제목
     */
    @Column(length = 20)
    private String shortTitle;


    /*
     * 한 줄 소개
     */
    @Column(length = 500)
    private String summary;


    /*
     * 상세 프로젝트 소개
     */
    @Column(columnDefinition = "TEXT")
    private String description;


    /*
     * 대표 이미지
     *
     * 실제 이미지 파일 자체를 DB에 넣는 것이 아니라
     * 서버에 저장된 이미지 접근 URL을 저장한다.
     *
     * 예:
     * /uploads/projects/1/main/abc.jpg
     */
    @Column(length = 1000)
    private String mainImageUrl;


    /*
     * 카드용 썸네일
     *
     * 예:
     * /uploads/projects/1/thumbnail/abc.jpg
     */
    @Column(length = 1000)
    private String thumbnailImageUrl;


    /*
     * YouTube / Vimeo 등
     */
    @Column(length = 1000)
    private String videoUrl;


    // =========================================
    // 2단계 - 목표 금액 및 일정
    // =========================================

    /*
     * DRAFT에서는 NULL 허용
     */
    private Long goalAmount;


    /*
     * 기존 PRE_OPEN 기능 때문에 유지
     *
     * DRAFT 생성 시에는 입력되지 않을 수 있다.
     */
    private LocalDate preOpenDate;


    /*
     * 펀딩 시작일
     */
    private LocalDate startDate;


    /*
     * 펀딩 종료일
     */
    private LocalDate endDate;


    /*
     * 리워드 제작 시작 예정일
     */
    private LocalDate rewardProductionStartDate;


    /*
     * 리워드 제작 완료 예정일
     */
    private LocalDate rewardProductionEndDate;


    /*
     * 배송 시작 예정일
     */
    private LocalDate shippingStartDate;


    /*
     * 배송 완료 예정일
     */
    private LocalDate shippingEndDate;


    /*
     * 후원금 사용 계획
     */
    @Column(columnDefinition = "TEXT")
    private String budgetPlan;


    // =========================================
    // 4단계 - 프로젝트 계획
    // =========================================

    /*
     * 기존 실행 계획
     */
    @Column(columnDefinition = "TEXT")
    private String executionPlan;


    /*
     * 왜 프로젝트를 시작하는지
     */
    @Column(columnDefinition = "TEXT")
    private String motivation;


    /*
     * 프로젝트가 전달하는 가치
     */
    @Column(columnDefinition = "TEXT")
    private String projectValue;


    /*
     * 프로젝트 완료 후 기대 효과
     */
    @Column(columnDefinition = "TEXT")
    private String expectedEffect;


    /*
     * 프로젝트 계획 소개 이미지
     *
     * 예:
     * /uploads/projects/1/plan/abc.jpg
     */
    @Column(length = 1000)
    private String planImageUrl;


    // =========================================
    // 신뢰와 안전
    // =========================================

    /*
     * 6단계에서 작성 예정
     *
     * DRAFT에서는 NULL 허용
     */
    @Column(columnDefinition = "TEXT")
    private String riskNotice;


    // =========================================
    // 펀딩 정책 / 상태
    // =========================================

    /*
     * 현재 플랫폼은 AON 고정
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FundingMethod fundingMethod;


    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProjectStatus status;


    /*
     * 관리자 반려 사유
     */
    @Column(length = 500)
    private String rejectionReason;


    // =========================================
    // 생성 / 마지막 수정 시간
    // =========================================

    @Column(nullable = false)
    private LocalDateTime createdAt;


    /*
     * DRAFT 30일 만료 기준
     */
    @Column(nullable = false)
    private LocalDateTime updatedAt;


    // =========================================
    // 빈 DRAFT 생성자
    // =========================================

    /*
     * 프로젝트 시작 버튼을 눌렀을 때 사용한다.
     *
     * 아직 프로젝트 내용을 입력하지 않아도
     * 먼저 Project ID를 생성할 수 있다.
     */
    public Project(
            Creator creator
    ) {

        this.creator = creator;


        /*
         * 현재 플랫폼은 AON 고정
         */
        this.fundingMethod =
                FundingMethod.AON;


        /*
         * 최초 상태는 DRAFT
         */
        this.status =
                ProjectStatus.DRAFT;
    }


    // =========================================
    // 기존 전체 프로젝트 생성자
    // =========================================

    public Project(
            Creator creator,

            String title,
            String summary,
            String description,
            String category,

            Long goalAmount,

            LocalDate preOpenDate,
            LocalDate startDate,
            LocalDate endDate,

            String executionPlan,
            String budgetPlan,

            String riskNotice
    ) {

        /*
         * 공통 초기값 설정
         */
        this(creator);


        this.title = title;
        this.summary = summary;
        this.description = description;
        this.category = category;

        this.goalAmount = goalAmount;

        this.preOpenDate = preOpenDate;
        this.startDate = startDate;
        this.endDate = endDate;

        this.executionPlan = executionPlan;
        this.budgetPlan = budgetPlan;

        this.riskNotice = riskNotice;
    }


    // =========================================
    // Figma 1단계
    // 기본정보 임시저장
    // =========================================

    public void updateBasicInfo(

            String category,
            String subCategory,

            String title,
            String shortTitle,
            String summary,

            String mainImageUrl,
            String thumbnailImageUrl,
            String videoUrl

    ) {

        validateDraft();


        if (category != null) {
            this.category = category;
        }

        if (subCategory != null) {
            this.subCategory = subCategory;
        }

        if (title != null) {
            this.title = title;
        }

        if (shortTitle != null) {
            this.shortTitle = shortTitle;
        }

        if (summary != null) {
            this.summary = summary;
        }

        if (mainImageUrl != null) {
            this.mainImageUrl = mainImageUrl;
        }

        if (thumbnailImageUrl != null) {
            this.thumbnailImageUrl = thumbnailImageUrl;
        }

        if (videoUrl != null) {
            this.videoUrl = videoUrl;
        }
    }


    // =========================================
    // Figma 2단계
    // 목표 금액 / 일정 임시저장
    // =========================================

    public void updateGoalAndSchedule(

            Long goalAmount,
            String budgetPlan,

            LocalDate startDate,
            LocalDate endDate,

            LocalDate rewardProductionStartDate,
            LocalDate rewardProductionEndDate,

            LocalDate shippingStartDate,
            LocalDate shippingEndDate

    ) {

        validateDraft();


        if (goalAmount != null) {
            this.goalAmount = goalAmount;
        }

        if (budgetPlan != null) {
            this.budgetPlan = budgetPlan;
        }

        if (startDate != null) {
            this.startDate = startDate;
        }

        if (endDate != null) {
            this.endDate = endDate;
        }

        if (rewardProductionStartDate != null) {

            this.rewardProductionStartDate =
                    rewardProductionStartDate;
        }

        if (rewardProductionEndDate != null) {

            this.rewardProductionEndDate =
                    rewardProductionEndDate;
        }

        if (shippingStartDate != null) {

            this.shippingStartDate =
                    shippingStartDate;
        }

        if (shippingEndDate != null) {

            this.shippingEndDate =
                    shippingEndDate;
        }
    }


    // =========================================
    // Figma 4단계
    // 프로젝트 계획 임시저장
    // =========================================

    public void updateProjectPlan(

            String description,
            String motivation,
            String projectValue,
            String expectedEffect,
            String planImageUrl

    ) {

        validateDraft();


        if (description != null) {

            this.description =
                    description;
        }

        if (motivation != null) {

            this.motivation =
                    motivation;
        }

        if (projectValue != null) {

            this.projectValue =
                    projectValue;
        }

        if (expectedEffect != null) {

            this.expectedEffect =
                    expectedEffect;
        }

        if (planImageUrl != null) {

            this.planImageUrl =
                    planImageUrl;
        }
    }


    // =========================================
    // Figma 6단계
    // 신뢰와 안전 임시저장
    // =========================================

    public void updateSafety(
            String riskNotice
    ) {

        validateDraft();


        /*
         * PATCH 방식
         *
         * null이면 기존 값 유지
         */
        if (riskNotice != null) {

            this.riskNotice =
                    riskNotice;
        }
    }


    // =========================================
    // 기존 전체 프로젝트 수정
    // =========================================

    public void update(

            String title,
            String summary,
            String description,
            String category,

            Long goalAmount,

            LocalDate preOpenDate,
            LocalDate startDate,
            LocalDate endDate,

            String executionPlan,
            String budgetPlan,

            String riskNotice

    ) {

        validateDraft();


        this.title = title;
        this.summary = summary;
        this.description = description;
        this.category = category;

        this.goalAmount = goalAmount;

        this.preOpenDate = preOpenDate;
        this.startDate = startDate;
        this.endDate = endDate;

        this.executionPlan = executionPlan;
        this.budgetPlan = budgetPlan;

        this.riskNotice = riskNotice;
    }


    // =========================================
    // 마지막 작업 시간 갱신
    // =========================================

    public void touch() {

        this.updatedAt =
                LocalDateTime.now();
    }


    // =========================================
    // 프로젝트 심사 요청
    // =========================================

    public void submitForReview() {

        validateDraft();


        this.status =
                ProjectStatus.REVIEW;


        /*
         * 재심사의 경우
         * 기존 반려 사유 제거
         */
        this.rejectionReason = null;
    }


    // =========================================
    // 관리자 승인
    // REVIEW → APPROVED
    // =========================================

    public void approve() {

        if (this.status != ProjectStatus.REVIEW) {

            throw new IllegalStateException(
                    "심사 중인 프로젝트만 승인할 수 있습니다."
            );
        }


        this.status =
                ProjectStatus.APPROVED;


        this.rejectionReason = null;
    }


    // =========================================
    // 오픈 예정 상태로 전환
    // APPROVED → PRE_OPEN
    // =========================================

    public void openPreOpen() {

        if (this.status != ProjectStatus.APPROVED) {

            throw new IllegalStateException(
                    "승인된 프로젝트만 오픈 예정 상태로 전환할 수 있습니다."
            );
        }


        this.status =
                ProjectStatus.PRE_OPEN;
    }


    // =========================================
    // 펀딩 시작
    //
    // APPROVED → FUNDING
    // PRE_OPEN → FUNDING
    // =========================================

    public void startFunding() {

        /*
         * 정상적인 흐름
         *
         * APPROVED
         * ↓
         * PRE_OPEN
         * ↓
         * FUNDING
         *
         *
         * 하지만 관리자의 승인이 늦어져서
         * 이미 startDate가 지난 경우에는
         *
         * APPROVED
         * ↓
         * FUNDING
         *
         * 으로 바로 전환할 수 있도록 한다.
         */
        if (this.status != ProjectStatus.APPROVED
                && this.status != ProjectStatus.PRE_OPEN) {

            throw new IllegalStateException(
                    "승인 또는 오픈 예정 프로젝트만 펀딩을 시작할 수 있습니다."
            );
        }


        this.status =
                ProjectStatus.FUNDING;
    }


    // =========================================
    // 관리자 반려
    // =========================================

    public void reject(
            String rejectionReason
    ) {

        if (this.status != ProjectStatus.REVIEW) {

            throw new IllegalStateException(
                    "심사 중인 프로젝트만 반려할 수 있습니다."
            );
        }


        if (rejectionReason == null
                || rejectionReason.isBlank()) {

            throw new IllegalArgumentException(
                    "반려 사유를 입력해주세요."
            );
        }


        this.status =
                ProjectStatus.REJECTED;


        this.rejectionReason =
                rejectionReason;
    }


    // =========================================
    // 반려 프로젝트 재수정
    // =========================================

    public void startRevision() {

        if (this.status != ProjectStatus.REJECTED) {

            throw new IllegalStateException(
                    "반려된 프로젝트만 다시 수정할 수 있습니다."
            );
        }


        this.status =
                ProjectStatus.DRAFT;
    }


    // =========================================
    // DRAFT 프로젝트 만료
    // =========================================

    public void expireDraft() {

        if (this.status != ProjectStatus.DRAFT) {

            throw new IllegalStateException(
                    "작성 중인 프로젝트만 만료 처리할 수 있습니다."
            );
        }


        this.status =
                ProjectStatus.EXPIRED;
    }


    // =========================================
    // 펀딩 종료 후 AON 결과 판정
    // =========================================

    public void finishFunding(
            long fundedAmount
    ) {

        /*
         * FUNDING 프로젝트만
         * SUCCESS / FAILED 판정 가능
         */
        if (this.status
                != ProjectStatus.FUNDING) {

            throw new IllegalStateException(
                    "펀딩 진행 중인 프로젝트만 종료할 수 있습니다."
            );
        }


        /*
         * 목표 금액 검증
         */
        if (this.goalAmount == null
                || this.goalAmount <= 0) {

            throw new IllegalStateException(
                    "올바른 목표 금액이 필요합니다."
            );
        }


        /*
         * 모금액 검증
         */
        if (fundedAmount < 0) {

            throw new IllegalArgumentException(
                    "모금액은 0원 이상이어야 합니다."
            );
        }


        /*
         * =========================================
         * AON 판정
         * =========================================
         *
         * 목표 금액 이상
         * → SUCCESS
         *
         * 목표 금액 미달
         * → FAILED
         */
        if (fundedAmount
                >= this.goalAmount) {

            this.status =
                    ProjectStatus.SUCCESS;

        } else {

            this.status =
                    ProjectStatus.FAILED;
        }
    }


    // =========================================
    // 9단계
    // 프로젝트 대표 이미지 변경
    // =========================================

    public void updateMainImage(
            String mainImageUrl
    ) {

        /*
         * 작성 중인 프로젝트만
         * 이미지를 변경할 수 있다.
         */
        validateDraft();


        if (mainImageUrl == null
                || mainImageUrl.isBlank()) {

            throw new IllegalArgumentException(
                    "대표 이미지 URL이 필요합니다."
            );
        }


        this.mainImageUrl =
                mainImageUrl;
    }


    // =========================================
    // 9단계
    // 프로젝트 썸네일 이미지 변경
    // =========================================

    public void updateThumbnailImage(
            String thumbnailImageUrl
    ) {

        /*
         * 작성 중인 프로젝트만
         * 이미지를 변경할 수 있다.
         */
        validateDraft();


        if (thumbnailImageUrl == null
                || thumbnailImageUrl.isBlank()) {

            throw new IllegalArgumentException(
                    "썸네일 이미지 URL이 필요합니다."
            );
        }


        this.thumbnailImageUrl =
                thumbnailImageUrl;
    }


    // =========================================
    // 9단계
    // 프로젝트 계획 이미지 변경
    // =========================================

    public void updatePlanImage(
            String planImageUrl
    ) {

        /*
         * 작성 중인 프로젝트만
         * 이미지를 변경할 수 있다.
         */
        validateDraft();


        if (planImageUrl == null
                || planImageUrl.isBlank()) {

            throw new IllegalArgumentException(
                    "프로젝트 계획 이미지 URL이 필요합니다."
            );
        }


        this.planImageUrl =
                planImageUrl;
    }


    // =========================================
    // 공통 - DRAFT 검사
    // =========================================

    private void validateDraft() {

        if (this.status
                != ProjectStatus.DRAFT) {

            throw new IllegalStateException(
                    "작성 중인 프로젝트만 수정할 수 있습니다."
            );
        }
    }


    // =========================================
    // 생성 / 수정 시간 자동 관리
    // =========================================

    @PrePersist
    public void prePersist() {

        LocalDateTime now =
                LocalDateTime.now();


        this.createdAt = now;

        this.updatedAt = now;
    }


    @PreUpdate
    public void preUpdate() {

        this.updatedAt =
                LocalDateTime.now();
    }
}