package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageCoverageTest {
    @Test void shortPlanIsCompletedFromActuallyUndisplayedFacts() {
        List<Map<String,Object>> sections=new ArrayList<>();
        sections.add(Map.of("title","향 이야기","body","달콤한 향","module","story",
                "evidenceKeys",List.of("extra_0","extra_1")));
        Map<String,String> facts=Map.of("extra_0","아로마","extra_1","자체 제작","dimensions","15mL",
                "usage_instructions","공부 전 한 번 분사","target_customer","시트러스 향을 선호하는 분");
        Map<String,String> labels=Map.of("extra_0","향 정보","extra_1","제작","dimensions","크기·규격",
                "usage_instructions","사용·관리 방법","target_customer","추천 대상");
        var result=AxDetailPageCoverage.complete(sections,facts,labels,12,16,"fragrance");
        assertEquals(6,sections.size());
        assertEquals(5,result.get("coveredFacts"));
        assertEquals(true,result.get("shortfall"));
        assertTrue(sections.stream().anyMatch(s->"measure".equals(s.get("module"))));
        assertTrue(sections.stream().anyMatch(s->"guide".equals(s.get("module"))));
        assertTrue(sections.stream().skip(1).allMatch(s->Boolean.TRUE.equals(s.get("sourceOnly"))));
        assertEquals(6,AxDetailPageCoverage.complete(sections,facts,labels,12,16,"fragrance").get("actual"));
    }
    @Test void neverInventsInformationToMeetLength() {
        List<Map<String,Object>> sections=new ArrayList<>();
        var result=AxDetailPageCoverage.complete(sections,Map.of(),Map.of(),12,16,"fragrance");
        assertTrue(sections.isEmpty());
        assertEquals(true,result.get("shortfall"));
    }
    @Test void respectsRequestedLimit() {
        List<Map<String,Object>> sections=new ArrayList<>();
        var result=AxDetailPageCoverage.complete(sections,Map.of("dimensions","15mL","material","유리"),
                Map.of("dimensions","크기","material","소재"),1,1,"fragrance");
        assertEquals(1,result.get("actual"));
        assertEquals(false,result.get("shortfall"));
    }
}
