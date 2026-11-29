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
}
