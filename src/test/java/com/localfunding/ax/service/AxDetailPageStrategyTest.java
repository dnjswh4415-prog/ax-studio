package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class AxDetailPageStrategyTest {
    @Test void categoryPatternsAreSelectedFromProductContext(){
        assertEquals("craft",AxDetailPageStrategy.category(Map.of("product_name","도자기 머그")));
        assertEquals("fragrance",AxDetailPageStrategy.category(Map.of("product_name","아로마 향수")));
        assertEquals("other",AxDetailPageStrategy.category(Map.of("product_name","기타")));
        assertTrue(AxDetailPageStrategy.brief(Map.of("product_name","도자기")).contains("표면과 재질 확대"));
    }
    @Test void assignsDistinctExplicitOriginalsAndNeverMood(){
        var detail=new HashMap<String,Object>(Map.of("purpose","detail","imageSlot",0));
        var usage=new HashMap<String,Object>(Map.of("purpose","use","imageSlot",0));
        var benefit=new HashMap<String,Object>(Map.of("purpose","benefit","imageSlot",0));
        AxDetailPageStrategy.assignOriginals(List.of(detail,usage,benefit),List.of("mood","hero","detail","usage"),List.of(1,2,3),1);
        assertEquals(2,detail.get("imageSlot"));assertEquals(3,usage.get("imageSlot"));assertEquals(-1,benefit.get("imageSlot"));
    }
    @Test void campaignAllocationKeepsBoardsAndAvoidsOriginalConflicts() {
        var original=new HashMap<String,Object>(Map.of("purpose","detail","imageSlot",2,"imageRole","detail"));
        var texture=new HashMap<String,Object>(Map.of("purpose","detail","imageSlot",-1,"imageRole","none"));
        var scale=new HashMap<String,Object>(Map.of("purpose","detail","imageSlot",-1,"imageRole","none"));
        var use=new HashMap<String,Object>(Map.of("purpose","use","imageSlot",-1,"imageRole","none"));
        var routine=new HashMap<String,Object>(Map.of("purpose","use","imageSlot",-1,"imageRole","none"));
        List<Map<String,Object>> sections=new ArrayList<>(List.of(original,texture,scale,use,routine));
        AxDetailPageStrategy.allocateCampaign(sections,true);
        assertEquals(5,sections.size());
        assertEquals(2,original.get("imageSlot"));
        assertEquals("none",original.get("imageRole"));
        assertEquals("detail",texture.get("imageRole"));
        assertEquals("scale",scale.get("imageRole"));
        assertEquals("story",use.get("imageRole"));
        assertEquals("routine",routine.get("imageRole"));
    }
    @Test void standardDoesNotInventExtraRoles() {
        var a=new HashMap<String,Object>(Map.of("purpose","use","imageSlot",-1,"imageRole","routine"));
        var b=new HashMap<String,Object>(Map.of("purpose","use","imageSlot",-1,"imageRole","routine"));
        AxDetailPageStrategy.allocateCampaign(List.of(a,b),false);
        assertEquals("story",a.get("imageRole"));
        assertEquals("none",b.get("imageRole"));
    }
}
