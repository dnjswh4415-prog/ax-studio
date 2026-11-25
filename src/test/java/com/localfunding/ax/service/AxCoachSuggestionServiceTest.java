package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import java.util.List;

class AxCoachSuggestionServiceTest {
    @Test
    void suggestionEndpointReturnsSpecificFailureReason() {
        var service = mock(AxCoachSuggestionService.class);
        when(service.suggest(eq(7L), eq(9L), isNull())).thenThrow(new ResponseStatusException(
                org.springframework.http.HttpStatus.UNPROCESSABLE_ENTITY, "적용할 수정안이 없습니다."));
        var controller = new com.localfunding.ax.controller.AxCoachController(null, null, null, null, service);
        var response = controller.applySuggestion(7, 9L, null);
        assertEquals(422, response.getStatusCode().value());
        assertEquals("적용할 수정안이 없습니다.", ((java.util.Map<?, ?>) response.getBody()).get("message"));
    }

    @Test
    void allowsOnlyCurrentStageFields() {
        assertTrue(AxCoachSuggestionService.allowedForScreen("product").contains("productName"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("target_edit").contains("targetCustomer"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("naming").contains("slogan"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("pricing").contains("unitPrice"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("shipping").contains("shippingDailyCapacity"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("sns_youtube").contains("youtubeTitle"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("sns_instagram").contains("instagramCaption"));
        assertFalse(AxCoachSuggestionService.allowedForScreen("sns_instagram").contains("youtubeTitle"));
        assertFalse(AxCoachSuggestionService.allowedForScreen("sns_youtube").contains("instagramCaption"));
    }

    @Test
    void extractsFullInstagramCaptionWithoutChangingOtherPlatformFields() throws Exception {
        var json = JsonMapper.builder().build();
        var db = mock(JdbcTemplate.class);
        var history = mock(AxCoachHistory.class);
        var ai = mock(AxCoachOpenAi.class);
        var context = mock(AxCoachContext.class);
        when(db.queryForList(anyString(), eq(String.class), eq(3L), eq(7L), eq(9L)))
                .thenReturn(List.of("캡션 수정안"));
        when(context.describe(eq(7L), eq(9L), eq("sns_instagram"), anyString(), any())).thenReturn("{}");
        var proposed = json.createObjectNode();
        proposed.putObject("changes").put("instagramCaption", "가".repeat(2200))
                .put("youtubeTitle", "다른 플랫폼").put("instagramTitle", "나".repeat(31));
        when(ai.generateSuggestion(anyString(), anyList(), anyString(), any())).thenReturn(
                new AxCoachOpenAi.Reply(json.writeValueAsString(proposed), "test", 1, 1));
        var service = new AxCoachSuggestionService(db, history, ai, context, json);
        var result = service.suggest(7, 9L,
                new AxCoachSuggestionService.ApplyRequest(3, "sns_instagram", json.createObjectNode()));
        var changes = (java.util.Map<?, ?>) result.get("changes");
        assertEquals(1, changes.size());
        assertEquals("가".repeat(2200), changes.get("instagramCaption"));

        when(ai.generateSuggestion(anyString(), anyList(), anyString(), any())).thenReturn(
                new AxCoachOpenAi.Reply("{\"changes\":{}}", "test", 1, 1));
        var error = assertThrows(ResponseStatusException.class, () -> service.suggest(7, 9L,
                new AxCoachSuggestionService.ApplyRequest(3, "sns_instagram", json.createObjectNode())));
        assertEquals(422, error.getStatusCode().value());
        assertTrue(error.getReason().contains("수정안"));
    }

    @Test
    void neverAllowsPasswordsOrCompletionFlags() {
        for (String screen : new String[]{"product", "target", "brand", "pricing", "shipping", "sns_youtube"}) {
            var fields = AxCoachSuggestionService.allowedForScreen(screen);
            assertFalse(fields.contains("password"));
            assertFalse(fields.contains("role"));
            assertFalse(fields.contains("p1"));
            assertFalse(fields.contains("p2"));
            assertFalse(fields.contains("p3"));
            assertFalse(fields.contains("p4"));
            assertFalse(fields.contains("p5"));
        }
        assertTrue(AxCoachSuggestionService.allowedForScreen("login").isEmpty());
        assertTrue(AxCoachSuggestionService.allowedForScreen("home").isEmpty());
    }
}
