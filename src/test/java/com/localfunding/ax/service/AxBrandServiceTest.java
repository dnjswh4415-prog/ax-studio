package com.localfunding.ax.service;

import com.localfunding.ax.controller.AxBrandController.BrandRequest;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class AxBrandServiceTest {
    @Test void manualBrandSavesWithoutAiConceptOrSlogan() {
        var jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(),eq(Integer.class),eq(1L),eq(2L))).thenReturn(1);
        when(jdbc.queryForList(anyString(),eq(String.class),eq(1L))).thenReturn(List.of());
        var service=spy(new AxBrandService(jdbc,JsonMapper.builder().build()));
        var expected=Map.<String,Object>of("brandName","기존 브랜드","conceptCode","MANUAL","status","CONFIRMED");
        doReturn(expected).when(service).get(1L,2L);
        assertEquals(expected,service.save(1L,2L,new BrandRequest("MANUAL",null," 기존 브랜드 ","","", "CONFIRMED")));
        verify(jdbc).update(contains("INSERT INTO ax_brand_profiles"),eq(1L),eq("MANUAL"),eq("직접 등록한 브랜드"),eq("기존 브랜드"),isNull(),isNull(),eq("CONFIRMED"));
        verify(jdbc,never()).query(contains("BRANDING_AI_CONCEPTS"),any(org.springframework.jdbc.core.ResultSetExtractor.class),eq(1L),eq(2L));
        assertThrows(ResponseStatusException.class,()->service.save(1L,2L,new BrandRequest("MANUAL",null,"  ",null,null,"CONFIRMED")));
    }

    @Test void confirmedBrandUsesSavedDirectionEvenWhenAiCandidatesHaveChanged() {
        var jdbc=mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(),eq(Integer.class),eq(1L),eq(2L))).thenReturn(1);
        when(jdbc.queryForList(contains("SELECT concept_code"),eq(String.class),eq(1L))).thenReturn(List.of("B"));
        when(jdbc.queryForList(contains("SELECT concept_name"),eq(String.class),eq(1L))).thenReturn(List.of("15ml 무드 포켓"));
        var service=spy(new AxBrandService(jdbc,JsonMapper.builder().build()));
        var expected=Map.<String,Object>of("brandName","두번향","conceptCode","B","status","CONFIRMED");
        doReturn(expected).when(service).get(1L,2L);
        assertEquals(expected,service.save(1L,2L,new BrandRequest("B",null,"두번향","","","CONFIRMED")));
        verify(jdbc).update(contains("INSERT INTO ax_brand_profiles"),eq(1L),eq("B"),
                eq("15ml 무드 포켓"),eq("두번향"),isNull(),isNull(),eq("CONFIRMED"));
        verify(jdbc,never()).query(contains("BRANDING_AI_CONCEPTS"),any(org.springframework.jdbc.core.ResultSetExtractor.class),eq(1L),eq(2L));
        verify(jdbc,never()).update(contains("DELETE FROM ax_artifacts"),eq(1L),eq(2L));
    }
}
