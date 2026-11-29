package com.localfunding.ax.service;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class AxDetailPageReferenceRagTest {
    @Test void categoryAndAssetAvailabilityFilterRetrieval(){
        var context=Map.<String,Object>of("product_name","도자기 머그","style","warm","layoutPreference","editorial","photoCount",3,"focus",List.of("브랜드 이야기","소재"));
        var matches=AxDetailPageReferenceRag.retrieve(context);
        assertEquals("CR-01",matches.getFirst().reference().id());
        assertTrue(matches.size()<=3);
        assertTrue(matches.stream().allMatch(m->List.of("craft","other").contains(m.reference().category())));
        assertEquals(matches,AxDetailPageReferenceRag.retrieve(context));
        var small=AxDetailPageReferenceRag.retrieve(Map.of("product_name","향수","photoCount",5,"photoRolesByZeroBasedIndex",List.of("hero","mood","mood","mood","mood"),"style","premium"));
        assertTrue(small.stream().allMatch(m->m.reference().minPhotos()<=1));
        assertFalse(small.stream().anyMatch(m->m.reference().id().equals("FR-05")));
    }
    @Test void styleAndLayoutChangeRanking(){
        var warm=AxDetailPageReferenceRag.retrieve(Map.of("product_name","향수","photoCount",4,"style","warm","layoutPreference","editorial","focus",List.of("브랜드 이야기")));
        var minimal=AxDetailPageReferenceRag.retrieve(Map.of("product_name","향수","photoCount",4,"style","minimal","layoutPreference","feature","focus",List.of("특징","용량")));
        assertNotEquals(warm.getFirst().reference().id(),minimal.getFirst().reference().id());
    }
    @Test void generationContextNeverReceivesSourceUrlsOrBrandSpecificFacts(){
        var matches=AxDetailPageReferenceRag.retrieve(Map.of("product_name","향수","photoCount",3));
        var prompt=AxDetailPageReferenceRag.prompt(matches);
        assertFalse(prompt.contains("https://"));assertFalse(prompt.contains("논픽션"));assertFalse(prompt.contains("KR01"));
        assertTrue(prompt.contains("상품 근거가 아닌 설계 원리"));
        assertFalse(AxDetailPageReferenceRag.provenance(matches).isEmpty());
        assertTrue(AxDetailPageReferenceRag.retrieve(Map.of("product_name","알 수 없는 상품","photoCount",1)).stream().allMatch(m->m.reference().category().equals("other")));
    }
    @Test void expandedCatalogContains104DistinctRecipesAndRanksSpecificNeeds(){
        assertEquals(104,AxDetailPageReferenceRag.catalogSize());
        var context=Map.<String,Object>of("product_name","도자기 컵","style","warm","layoutPreference","photo","photoCount",2,"focus",List.of("유약","질감","소재"));
        var matches=AxDetailPageReferenceRag.retrieveV14(context);
        assertTrue(matches.size()<=3);
        assertTrue(matches.stream().anyMatch(m->m.reference().scope().equals("original_v14")));
        assertTrue(matches.stream().allMatch(m->List.of("craft","other").contains(m.reference().category())));
        assertFalse(AxDetailPageReferenceRag.prompt(matches).contains("https://"));
    }
}
