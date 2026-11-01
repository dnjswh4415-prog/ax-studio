package com.localfunding.project.entity;

public enum ProjectStatus {

    /*
     * 작성 중
     */
    DRAFT,

    /*
     * 관리자 심사 중
     */
    REVIEW,

    /*
     * 관리자 승인
     */
    APPROVED,

    /*
     * 관리자 반려
     */
    REJECTED,

    /*
     * 오픈 예정
     */
    PRE_OPEN,

    /*
     * 펀딩 진행 중
     */
    FUNDING,

    /*
     * 펀딩 성공
     */
    SUCCESS,

    /*
     * 펀딩 실패
     */
    FAILED,

    /*
     * 장기간 수정되지 않아
     * 만료된 임시 프로젝트
     */
    EXPIRED
}