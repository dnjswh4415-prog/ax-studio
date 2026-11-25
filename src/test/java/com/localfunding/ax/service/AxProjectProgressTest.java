package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.*;

class AxProjectProgressTest {
    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void manualBrandWithoutSloganCountsAfterConfirmation() {
        var saved = AxProjectProgress.fromSnapshot("{\"screen\":\"pricing\",\"values\":{\"p1\":\"완료\",\"brandingConcept\":\"MANUAL\",\"brandName\":\"기존 브랜드\",\"brandingDirty\":\"NO\"}}", "DRAFT", json);
        assertEquals(2,saved.completedSteps());
        var pending = AxProjectProgress.fromSnapshot("{\"screen\":\"naming_manual\",\"values\":{\"p1\":\"완료\",\"brandingExists\":\"YES\",\"brandingDirty\":\"YES\"}}", "DRAFT", json);
        assertEquals(1,pending.completedSteps());
    }
    @Test
    void countsOnlyExplicitlyConfirmedStages() {
        String draft = """
                {"screen":"sns_youtube","values":{
                  "p1":"완료","p2":"완료","p4":"완료","p5":"","p3":""
                }}
                """;
        var result = AxProjectProgress.fromSnapshot(draft, "DRAFT", json);
        assertEquals("sns_youtube", result.lastScreen());
        assertEquals(3, result.completedSteps());
        assertFalse(result.fullyCompleted());
    }

    @Test
    void allFiveStagesAreCompletedIncludingExistingBrand() {
        String draft = """
                {"screen":"plan","values":{
                  "p1":"완료","brandingExists":"YES","p4":"완료","p5":"완료","p3":"완료"
                }}
                """;
        var result = AxProjectProgress.fromSnapshot(draft, "DRAFT", json);
        assertEquals(5, result.completedSteps());
        assertTrue(result.fullyCompleted());
    }

    @Test
    void editingBrandInvalidatesAFormerlyCompletedCard() {
        String draft = """
                {"screen":"brand","values":{
                  "p1":"완료","p2":"완료","brandingDirty":"YES",
                  "p4":"완료","p5":"완료","p3":"완료"
                }}
                """;
        var result = AxProjectProgress.fromSnapshot(draft, "COMPLETED", json);
        assertEquals(4, result.completedSteps());
        assertFalse(result.fullyCompleted());
    }

    @Test
    void confirmedBrandWithoutLegacyFlagStillCounts() {
        String draft = """
                {"screen":"pricing","values":{
                  "p1":"완료","brandName":"새 브랜드",
                  "slogan":"새로운 향","brandingConcept":"B"
                }}
                """;
        var result = AxProjectProgress.fromSnapshot(draft, "DRAFT", json);
        assertEquals(2, result.completedSteps());
        assertFalse(result.fullyCompleted());
    }

    @Test
    void legacyStatusCountsOnlyWhenNoNewerDraft() {
        assertEquals(5, AxProjectProgress.fromSnapshot(null, "COMPLETED", json).completedSteps());
        assertTrue(AxProjectProgress.fromSnapshot("", "DONE", json).fullyCompleted());
        assertEquals(0, AxProjectProgress.fromSnapshot(null, null, json).completedSteps());
    }

    @Test
    void malformedDraftNeverReusesOldCompletedStatus() {
        var result = AxProjectProgress.fromSnapshot("{bad", "COMPLETED", json);
        assertEquals(0, result.completedSteps());
        assertFalse(result.fullyCompleted());
    }
}
