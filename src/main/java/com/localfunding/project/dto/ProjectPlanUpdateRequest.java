package com.localfunding.project.dto;

import jakarta.validation.constraints.Size;

public record ProjectPlanUpdateRequest(

        /*
         * 무엇을 만드는 프로젝트인가요?
         */
        @Size(
                max = 5000,
                message = "프로젝트 소개는 5000자 이하로 입력해주세요."
        )
        String description,


        /*
         * 왜 이 프로젝트를 시작하나요?
         */
        @Size(
                max = 3000,
                message = "프로젝트 시작 배경은 3000자 이하로 입력해주세요."
        )
        String motivation,


        /*
         * 프로젝트가 전달하는 가치
         */
        @Size(
                max = 3000,
                message = "프로젝트 가치는 3000자 이하로 입력해주세요."
        )
        String projectValue,


        /*
         * 프로젝트 완료 후 기대 효과
         */
        @Size(
                max = 3000,
                message = "기대 효과는 3000자 이하로 입력해주세요."
        )
        String expectedEffect,


        /*
         * 프로젝트 소개 이미지 URL
         */
        String planImageUrl

) {
}