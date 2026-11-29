package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class AxDetailPageEditorialTest {
    @Test void referenceRankingChangesEditorialProfile(){
        var journal=AxDetailPageReferenceRag.retrieve(Map.of("product_name","도자기 머그","style","warm","layoutPreference","editorial","photoCount",3,"focus",List.of("제작","이야기")));
        var catalog=AxDetailPageReferenceRag.retrieve(Map.of("product_name","도자기 머그","style","minimal","layoutPreference","photo","photoCount",1));
        assertEquals("journal",AxDetailPageEditorial.profile(journal,"warm","editorial"));
        assertEquals("catalog",AxDetailPageEditorial.profile(catalog,"minimal","photo"));
    }
    @Test void longFactsNeverBecomeNarrowGrid(){
        var section=new HashMap<String,Object>();
        section.put("module","benefits");section.put("purpose","benefit");
        section.put("evidence",List.of(Map.of("label","소재","value","도자기"),Map.of("label","구성","value","머그 1개")));
        assertEquals("feature-grid",AxDetailPageEditorial.variant(section,"guide"));
        section.put("evidence",List.of(Map.of("label","소재","value","긴 설명".repeat(40)),Map.of("label","구성","value","머그 1개")));
        assertEquals("feature-list",AxDetailPageEditorial.variant(section,"guide"));
        section.put("module","sensory");
        assertEquals("standard",AxDetailPageEditorial.variant(section,"sensory"));
    }
}
