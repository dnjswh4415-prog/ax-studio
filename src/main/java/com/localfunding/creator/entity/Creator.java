package com.localfunding.creator.entity;

import com.localfunding.user.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "creators")
@Getter
@NoArgsConstructor
public class Creator {

    // =========================================
    // ID
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================
    // User 관계
    // =========================================

    /*
     * Creator와 User는 1:1 관계
     *
     * 회원 한 명은 하나의 창작자 프로필만
     * 가질 수 있다.
     */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "user_id",
            nullable = false,
            unique = true
    )
    private User user;


    // =========================================
    // 창작자 기본 프로필
    // =========================================

    /*
     * 사이트에 표시되는
     * 창작자명 / 브랜드명 / 팀명
     */
    @Column(
            nullable = false,
            length = 100
    )
    private String creatorName;


    /*
     * 프로필 이미지
     */
    @Column(length = 1000)
    private String profileImageUrl;


    /*
     * 창작자 소개
     */
    @Column(length = 1000)
    private String introduction;


    /*
     * 활동 지역
     *
     * 예:
     * 안성
     * 수원
     * 서울
     */
    @Column(length = 100)
    private String region;


    /*
     * 공예 분야
     *
     * 예:
     * 도예
     * 목공
     * 섬유
     */
    @Column(length = 100)
    private String craftField;


    /*
     * 홈페이지
     */
    @Column(length = 1000)
    private String website;


    /*
     * 대표 SNS
     *
     * MVP에서는 하나의 URL만 저장한다.
     *
     * 나중에 Instagram / YouTube 등을
     * 별도 Entity로 분리할 수 있다.
     */
    @Column(length = 1000)
    private String snsUrl;


    /*
     * 개인 / 사업자 구분
     *
     * DRAFT 작성 단계에서는
     * 아직 선택하지 않을 수 있으므로 NULL 허용
     */
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private CreatorType creatorType;


    // =========================================
    // 생성 / 수정 시간
    // =========================================

    @Column(nullable = false)
    private LocalDateTime createdAt;


    private LocalDateTime updatedAt;


    // =========================================
    // 생성자
    // =========================================

    public Creator(

            User user,
            String creatorName,
            String introduction,
            String region,
            String craftField

    ) {

        this.user = user;
        this.creatorName = creatorName;
        this.introduction = introduction;
        this.region = region;
        this.craftField = craftField;
    }


    // =========================================
    // Figma 5단계
    // 창작자 정보 수정
    // =========================================

    public void updateProjectCreatorInfo(

            String profileImageUrl,
            String creatorName,
            String introduction,
            String website,
            String snsUrl,
            CreatorType creatorType

    ) {

        /*
         * PATCH 방식
         *
         * null이면 기존 값 유지
         */

        if (profileImageUrl != null) {

            this.profileImageUrl =
                    profileImageUrl;
        }


        if (creatorName != null) {

            this.creatorName =
                    creatorName;
        }


        if (introduction != null) {

            this.introduction =
                    introduction;
        }


        if (website != null) {

            this.website =
                    website;
        }


        if (snsUrl != null) {

            this.snsUrl =
                    snsUrl;
        }


        if (creatorType != null) {

            this.creatorType =
                    creatorType;
        }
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