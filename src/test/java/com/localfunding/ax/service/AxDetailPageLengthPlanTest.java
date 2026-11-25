package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageLengthPlanTest {
    private Map<String,Object> block(String title,String body,String role,String... keys){
        return Map.of("title",title,"body",body,"imageRole",role,"evidenceKeys",List.of(keys));
    }
    private final Map<String,String> facts=Map.of("project_description","시그니처 향수",
        "extra_0","아로마","extra_1","자체 제작","differentiation","공부 시작을 알리는 향",
        "use_case","책상 앞","usage_instructions","책을 펴기 전 한 번 분사",
        "material","유리","creative_intent","작은 일상의 루틴");
    private final Map<String,String> labels=Map.of("project_description","상품 소개","extra_0","향 노트",
        "extra_1","제작","differentiation","차별점","use_case","사용 상황",
        "usage_instructions","사용 방법","material","소재","creative_intent","제작 의도");
    @Test void extendedCompletesShortPlanFromDistinctConfirmedFacts(){
        var sections=new ArrayList<>(List.of(block("향의 인상","아로마","mood","extra_0"),
            block("사용하는 순간","책상 앞","story","use_case"),block("실제 용기","유리","detail","material")));
        var result=AxDetailPageLengthPlan.complete(sections,facts,labels,List.of("차별점","사용 방법","상품 구성"),7,9,true);
        assertEquals(7,result.actual());assertEquals(4,result.added().size());
        assertFalse((Boolean)result.report(7,9,6,3,facts.size()).get("shortfall"));
        assertTrue((Boolean)result.report(7,9,6,3,facts.size()).get("imageShortfall"));
        assertTrue(sections.stream().skip(3).allMatch(s->Boolean.TRUE.equals(s.get("sourceOnly"))));
        assertTrue(sections.stream().noneMatch(s->String.valueOf(s.get("body")).contains("시트러스")));
    }
    @Test void sparseFactsReportShortfallInsteadOfInventing(){
        var sections=new ArrayList<Map<String,Object>>();
        var result=AxDetailPageLengthPlan.complete(sections,Map.of("extra_0","아로마"),Map.of("extra_0","향 노트"),List.of(),7,9,true);
        assertEquals(1,result.actual());assertEquals("아로마",sections.getFirst().get("body"));
        assertTrue((Boolean)result.report(7,9,6,1,1).get("shortfall"));
    }
    @Test void separateUseAndInstructionsAreNotCollapsedAndDuplicateValuesAre(){
        var sections=new ArrayList<>(List.of(block("사용 장면","책상 앞","story","use_case"),
            block("사용법","책을 펴기 전 한 번 분사","none","usage_instructions"),
            block("다른 제목","공부하는 장소","none","use_case")));
        var result=AxDetailPageLengthPlan.complete(sections,facts,labels,List.of(),5,6,false);
        assertEquals(2,result.aiSections());assertEquals(5,result.actual());
        assertTrue(sections.stream().noneMatch(s->"다른 제목".equals(s.get("title"))));
    }
    @Test void standardNeverExceedsSixAndNeverAddsRoutine(){
        var sections=new ArrayList<Map<String,Object>>();
        var result=AxDetailPageLengthPlan.complete(sections,facts,labels,List.of("사용 방법"),5,6,false);
        assertEquals(5,result.actual());
        assertTrue(sections.stream().noneMatch(s->"routine".equals(s.get("imageRole"))));
    }
}
