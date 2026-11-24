package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AxDetailPageVisualPlanTest {
    private Map<String,Object> section(String title,String module,String role,String... keys){
        return new LinkedHashMap<>(Map.of("title",title,"body","실제 상품 정보","module",module,"imageRole",role,"evidenceKeys",List.of(keys)));
    }
    @Test void combinesRepeatedUseAndSpecTopicsWithoutDroppingThePhotoBoard(){
        List<Map<String,Object>> sections=new ArrayList<>(List.of(
                section("사용법","steps","none","usage_instructions"),
                section("다시 사용할 때","story","story","usage_instructions"),
                section("어디에 쓰나요","faq","none","usage_instructions"),
                section("소재","specs","none","material"),
                section("크기","specs","none","dimensions"),
                section("향","sensory","mood","extra_0"),
                section("제작","factstory","none","creative_intent")));
        var summary=AxDetailPageVisualPlan.compact(sections,Map.of("extra_0","향 정보"),9);
        assertEquals(3,sections.size());
        assertEquals(4,summary.get("removed"));
        assertEquals("story",sections.getFirst().get("imageRole"));
        assertTrue(sections.stream().anyMatch(s->"제작".equals(s.get("title"))));
    }
    @Test void neverPadsAnEmptyPlan(){
        List<Map<String,Object>> sections=new ArrayList<>();
        assertEquals(0,AxDetailPageVisualPlan.compact(sections,Map.of(),9).get("after"));
    }
}
