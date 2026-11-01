package com.localfunding.creator.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "creator_settlement_accounts")
@Getter
@NoArgsConstructor
public class CreatorSettlementAccount {

    // =========================================
    // ID
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================
    // Creator
    // =========================================

    /*
     * 창작자 한 명당
     * 기본 정산 계좌 하나
     */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "creator_id",
            nullable = false,
            unique = true
    )
    private Creator creator;


    // =========================================
    // 계좌 정보
    // =========================================

    /*
     * 예금주
     */
    @Column(length = 100)
    private String accountHolder;


    /*
     * 은행명
     */
    @Column(length = 100)
    private String bankName;


    /*
     * 계좌번호
     *
     * 실제 서비스에서는
     * 암호화 저장을 적용하는 것이 좋다.
     *
     * 현재 MVP에서는 문자열 저장
     */
    @Column(length = 100)
    private String accountNumber;


    // =========================================
    // 시간
    // =========================================

    @Column(nullable = false)
    private LocalDateTime createdAt;


    private LocalDateTime updatedAt;


    // =========================================
    // 생성자
    // =========================================

    public CreatorSettlementAccount(

            Creator creator,
            String accountHolder,
            String bankName,
            String accountNumber

    ) {

        this.creator = creator;

        this.accountHolder =
                accountHolder;

        this.bankName =
                bankName;

        this.accountNumber =
                accountNumber;
    }


    // =========================================
    // 계좌 수정
    // =========================================

    public void update(

            String accountHolder,
            String bankName,
            String accountNumber

    ) {

        /*
         * PATCH
         *
         * null이면 기존 값 유지
         */

        if (accountHolder != null) {

            this.accountHolder =
                    accountHolder;
        }


        if (bankName != null) {

            this.bankName =
                    bankName;
        }


        if (accountNumber != null) {

            this.accountNumber =
                    accountNumber;
        }
    }


    // =========================================
    // 시간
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