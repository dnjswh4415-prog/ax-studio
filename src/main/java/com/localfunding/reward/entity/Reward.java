package com.localfunding.reward.entity;

import com.localfunding.project.entity.Project;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "rewards")
@Getter
@NoArgsConstructor
public class Reward {

    // =========================================
    // ID
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================
    // Project 관계
    // =========================================

    /*
     * 하나의 Project에는
     * 여러 개의 Reward가 들어갈 수 있다.
     *
     * Project 1 : N Reward
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "project_id",
            nullable = false
    )
    private Project project;


    // =========================================
    // 선물 기본정보
    // =========================================

    /*
     * 선물명
     *
     * 예:
     * 머그 + 접시 세트
     */
    @Column(
            nullable = false,
            length = 100
    )
    private String name;


    /*
     * 선물 소개
     */
    @Column(
            columnDefinition = "TEXT"
    )
    private String description;


    /*
     * 구성품 목록
     *
     * MVP에서는 문자열로 저장한다.
     *
     * 예:
     * 머그 1개, 접시 1개, 엽서 2장
     */
    @Column(
            columnDefinition = "TEXT"
    )
    private String components;


    /*
     * 선물 선택 금액
     */
    @Column(nullable = false)
    private Long pledgeAmount;


    // =========================================
    // 배송
    // =========================================

    /*
     * 배송비
     *
     * 무료 배송이라면 0
     */
    @Column(nullable = false)
    private Long shippingFee;


    /*
     * 선물 가격에 배송비가 포함되어 있는지
     */
    @Column(nullable = false)
    private boolean shippingIncluded;


    /*
     * 예상 발송일
     */
    @Column(nullable = false)
    private LocalDate estimatedDeliveryDate;


    // =========================================
    // 제한 / 타입
    // =========================================

    /*
     * 수량 제한
     *
     * null이면 수량 제한 없음
     */
    private Integer quantityLimit;


    /*
     * 디지털 리워드 여부
     *
     * 예:
     * PDF
     * 디지털 소식지
     * 다운로드 파일
     */
    @Column(nullable = false)
    private boolean digitalReward;


    /*
     * 추천 리워드 여부
     *
     * 상세 페이지에서
     * 추천 배지를 표시할 때 사용
     */
    @Column(nullable = false)
    private boolean recommended;


    // =========================================
    // 생성 / 수정 시간
    // =========================================

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;


    // =========================================
    // 생성자
    // =========================================

    public Reward(
            Project project,

            String name,
            String description,
            String components,

            Long pledgeAmount,

            Long shippingFee,
            boolean shippingIncluded,

            Integer quantityLimit,

            boolean digitalReward,
            boolean recommended,

            LocalDate estimatedDeliveryDate
    ) {

        this.project = project;

        this.name = name;
        this.description = description;
        this.components = components;

        this.pledgeAmount = pledgeAmount;

        /*
         * null이면 배송비 0원으로 처리
         */
        this.shippingFee =
                shippingFee == null
                        ? 0L
                        : shippingFee;

        this.shippingIncluded =
                shippingIncluded;

        this.quantityLimit =
                quantityLimit;

        this.digitalReward =
                digitalReward;

        this.recommended =
                recommended;

        this.estimatedDeliveryDate =
                estimatedDeliveryDate;
    }


    // =========================================
    // 선물 수정
    // =========================================

    public void update(

            String name,
            String description,
            String components,

            Long pledgeAmount,

            Long shippingFee,
            boolean shippingIncluded,

            Integer quantityLimit,

            boolean digitalReward,
            boolean recommended,

            LocalDate estimatedDeliveryDate

    ) {

        this.name = name;
        this.description = description;
        this.components = components;

        this.pledgeAmount = pledgeAmount;

        this.shippingFee =
                shippingFee == null
                        ? 0L
                        : shippingFee;

        this.shippingIncluded =
                shippingIncluded;

        this.quantityLimit =
                quantityLimit;

        this.digitalReward =
                digitalReward;

        this.recommended =
                recommended;

        this.estimatedDeliveryDate =
                estimatedDeliveryDate;
    }


    // =========================================
    // 추천 리워드 해제
    // =========================================

    public void removeRecommendation() {

        this.recommended = false;
    }


    // =========================================
    // 생성 / 수정 시간
    // =========================================

    @PrePersist
    public void prePersist() {

        this.createdAt =
                LocalDateTime.now();
    }


    @PreUpdate
    public void preUpdate() {

        this.updatedAt =
                LocalDateTime.now();
    }
}