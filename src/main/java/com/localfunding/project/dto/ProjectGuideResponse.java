package com.localfunding.project.dto;

import java.util.List;

public record ProjectGuideResponse(

        String title,
        String description,

        // 현재 플랫폼의 펀딩 방식
        String fundingMethod,

        // 프로젝트 작성 전 확인사항
        List<String> checklist,

        // AON 방식 설명
        String fundingGuide

) {
}