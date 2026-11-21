package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AxCoachSuggestionServiceTest {
    @Test
    void allowsOnlyCurrentStageFields() {
        assertTrue(AxCoachSuggestionService.allowedForScreen("product").contains("productName"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("target_edit").contains("targetCustomer"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("naming").contains("slogan"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("pricing").contains("unitPrice"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("shipping").contains("shippingDailyCapacity"));
        assertTrue(AxCoachSuggestionService.allowedForScreen("sns_youtube").contains("youtubeTitle"));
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
