package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AxCoachContextTest {
    @Test
    void instagramWritingReachesModelContextWithoutCredentialsOrTruncatingCaption() {
        var db = mock(JdbcTemplate.class);
        when(db.queryForList(anyString(), eq(7L), eq(9L))).thenReturn(List.of());
        when(db.queryForList(anyString(), eq(String.class), eq(7L), eq(9L))).thenReturn(List.of());
        var mapper = JsonMapper.builder().build();
        var writing = mapper.createObjectNode();
        writing.put("instagramCaption", "가".repeat(2200));
        writing.put("instagramCards", "나".repeat(7100));
        writing.put("instagramView", "review");
        writing.put("password", "must-not-reach-model");
        var result = mapper.readTree(new AxCoachContext(db, mapper).describe(7, 9, "sns_instagram", "결과 확인", writing))
                .path("currentPageWriting");
        assertEquals(2200, result.path("instagramCaption").asText().length());
        assertEquals(7000, result.path("instagramCards").asText().length());
        assertEquals("review", result.path("instagramView").asText());
        assertFalse(result.has("password"));
    }
}
