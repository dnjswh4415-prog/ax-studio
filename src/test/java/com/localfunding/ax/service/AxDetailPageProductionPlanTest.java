package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageProductionPlanTest {
    private final Map<String,String> evidence = Map.ofEntries(
        Map.entry("extra_0","판매자가 설명한 산뜻하고 달콤한 향"),Map.entry("use_case","책을 펴기 전"),
        Map.entry("usage_instructions","공부를 시작하기 전 한 번 사용"),Map.entry("material","향수 원액 · 유리 용기"),
        Map.entry("dimensions","15mL"),Map.entry("product_contents","유리병 · 캡"),
        Map.entry("differentiation","공부 시작을 알리는 개인의 신호로 제안"),
        Map.entry("creative_intent","일상의 작은 루틴을 만들기 위해 제작"),Map.entry("project_description","직접 준비한 시그니처 향수"));
    private final Map<String,String> labels = Map.ofEntries(
        Map.entry("extra_0","향의 느낌"),Map.entry("use_case","사용 상황"),Map.entry("usage_instructions","사용 방법"),
        Map.entry("material","소재"),Map.entry("dimensions","용량"),Map.entry("product_contents","제품 구성"),
        Map.entry("differentiation","차별점"),Map.entry("creative_intent","제작 의도"),Map.entry("project_description","상품 소개"));
    private Map<String,Object> block(String purpose,String module,String... ids) {
        var value=new LinkedHashMap<String,Object>();
        value.put("title",labels.get(ids[0]));value.put("body",evidence.get(ids[0]));
        value.put("purpose",purpose);value.put("module",module);value.put("imageSlot",-1);value.put("imageRole","none");
        value.put("evidenceKeys",List.of(ids));value.put("sourceOnly",true);
        value.put("evidence",Arrays.stream(ids).map(id->Map.of("key",id,"label",labels.get(id),"value",evidence.get(id))).toList());
        return value;
    }
    private List<Map<String,Object>> plan(boolean extended) {
        var rows=new ArrayList<>(List.of(block("benefit","sensory","extra_0"),block("use","story","use_case"),
            block("detail","factstory","material","product_contents","dimensions")));
        AxDetailPageLengthPlan.complete(rows,evidence,labels,List.of(),extended?7:5,extended?9:6,extended);
        AxDetailPageProductionPlan.refine(rows,evidence,labels,List.of("hero"),List.of(0),0,extended,extended?9:6);
        return rows;
    }
    @Test void expandedPlanRetainsDistinctFactsAndHasMoreVisualBoardsThanStandard() {
        var extended=plan(true);var standard=plan(false);
        assertTrue(extended.size()>=7);assertTrue(extended.size()<=9);
        assertTrue(extended.size()>standard.size());assertTrue(standard.size()<=6);
        assertTrue(extended.stream().anyMatch(s->"scale".equals(s.get("imageRole"))));
        assertTrue(extended.stream().anyMatch(s->"detail".equals(s.get("imageRole"))));
        assertTrue(extended.stream().anyMatch(s->"mood".equals(s.get("imageRole"))&&"sensory".equals(s.get("module"))));
        for(var row:extended) for(Object raw:(List<?>)row.get("evidence")) {
            var item=(Map<?,?>)raw;assertEquals(evidence.get(item.get("key")),item.get("value"));
        }
        var shots=extended.stream().map(s->String.valueOf(s.get("imageRole"))).filter(s->!s.equals("none")).toList();
        assertEquals(shots.size(),new HashSet<>(shots).size());
        assertTrue(shots.size()>standard.stream().filter(s->!"none".equals(s.get("imageRole"))).count());
    }
    @Test void repeatedPurchaseQuestionIsRemovedButAUniqueSpecificationIsNot() {
        var rows=new ArrayList<>(List.of(block("detail","zoom","material"),block("detail","zoom","material"),
            block("detail","measure","dimensions","product_contents")));
        assertEquals(1,AxDetailPageProductionPlan.refine(rows,evidence,labels,List.of("hero"),List.of(0),0,true,9));
        assertEquals(2,rows.size());assertEquals(Set.of("detail","scale"),new HashSet<>(rows.stream().map(s->s.get("imageRole")).toList()));
    }
    @Test void aRealProductPhotoCanIllustrateSpecsWithoutBeingUsedForScentOrUseClaims() {
        var rows=new ArrayList<>(List.of(block("benefit","sensory","extra_0"),block("detail","zoom","material"),block("use","story","use_case")));
        AxDetailPageProductionPlan.refine(rows,evidence,labels,List.of("hero","auto","info","mood"),List.of(0,1),0,true,9);
        assertEquals(-1,rows.get(0).get("imageSlot"));
        assertEquals(1,rows.get(1).get("imageSlot"));assertEquals("none",rows.get(1).get("imageRole"));
        assertEquals(-1,rows.get(2).get("imageSlot"));
    }
    @Test void sparseInputReportsShortfallInsteadOfInventingSevenSections() {
        var rows=new ArrayList<>(List.of(block("benefit","sensory","extra_0")));
        AxDetailPageProductionPlan.refine(rows,evidence,labels,List.of("hero"),List.of(0),0,true,9);
        var report=AxDetailPageProductionPlan.report(rows,List.of("mood"),false,true,7,9);
        assertEquals(1,rows.size());assertEquals(true,report.get("informationShortfall"));
        assertEquals(true,report.get("visualShortfall"));assertEquals(2,report.get("visualActual"));
    }
    @Test void sixGeneratedShotsAreCountedSeparatelyFromOriginals(){
        var rows=plan(true);
        var roles=rows.stream().map(b->String.valueOf(b.get("imageRole"))).filter(v->!v.equals("none")).toList();
        var report=AxDetailPageProductionPlan.report(rows,roles,false,true,7,9);
        assertEquals(6,report.get("generatedTarget"));assertEquals(roles.size(),report.get("generatedActual"));
        assertEquals(roles.size()<6,report.get("generatedShortfall"));
        var sparse=new ArrayList<>(List.of(block("detail","zoom","material")));
        sparse.getFirst().put("imageSlot",1);
        AxDetailPageProductionPlan.reserveCampaignShots(sparse,labels,true);
        assertEquals(1,sparse.getFirst().get("imageSlot"));
        var rich=new ArrayList<>(List.of(block("detail","zoom","material"),block("detail","measure","dimensions"),
            block("benefit","sensory","extra_0"),block("use","story","use_case"),block("use","steps","usage_instructions"),
            block("brand","story","creative_intent")));
        AxDetailPageProductionPlan.refine(rich,evidence,labels,List.of("hero","detail"),List.of(0,1),0,true,9);
        assertEquals(1,rich.getFirst().get("imageSlot"));
        AxDetailPageProductionPlan.reserveCampaignShots(rich,labels,true);
        assertEquals(-1,rich.getFirst().get("imageSlot"));
        assertEquals(6,rich.stream().map(b->String.valueOf(b.get("imageRole"))).filter(v->!v.equals("none")).distinct().count());
    }
}
