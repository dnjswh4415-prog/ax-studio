package com.localfunding.project.dto;

import jakarta.validation.constraints.Size;

import java.util.List;

public record ProjectBasicInfoUpdateRequest(

        /*
         * 프로젝트 카테고리
         *
         * 임시저장이므로
         * 아직 @NotBlank는 사용하지 않는다.
         */
        String category,


        /*
         * 세부 카테고리
         */
        String subCategory,


        /*
         * 긴 프로젝트 제목
         *
         * Figma 기준 최대 50자
         */
        @Size(
                max = 50,
                message = "프로젝트 제목은 50자 이하로 입력해주세요."
        )
        String title,


        /*
         * 카드용 짧은 제목
         *
         * Figma 기준 최대 20자
         */
        @Size(
                max = 20,
                message = "짧은 제목은 20자 이하로 입력해주세요."
        )
        String shortTitle,


        /*
         * 한 줄 소개
         *
         * Figma 기준 최대 80자
         */
        @Size(
                max = 80,
                message = "한 줄 소개는 80자 이하로 입력해주세요."
        )
        String summary,


        /*
         * 대표 이미지 URL
         */
        String mainImageUrl,


        /*
         * 썸네일 URL
         */
        String thumbnailImageUrl,


        /*
         * 소개 영상 URL
         */
        String videoUrl,


        /*
         * 검색 태그
         *
         * 최대 10개
         */
        @Size(
                max = 10,
                message = "검색 태그는 최대 10개까지 등록할 수 있습니다."
        )
        List<String> tags

) {
}