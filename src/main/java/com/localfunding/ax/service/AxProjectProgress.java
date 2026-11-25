package com.localfunding.ax.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.Locale;
import java.util.Set;

/**
 * Pure view-model for AX Studio's home project cards.
 *
 * The most recent draft flags are authoritative: an older COMPLETED status
 * cannot re-complete steps that the creator has reopened for editing.
 * No database mutations are performed here.
 */
public record AxProjectProgress(String lastScreen, int completedSteps, boolean fullyCompleted) {
    private static final Set<String> LEGACY_COMPLETE = Set.of("COMPLETE", "COMPLETED", "DONE");

    public static AxProjectProgress fromSnapshot(String draft, String status, JsonMapper json) {
        if (draft == null || draft.isBlank()) {
            boolean legacyCompleted = status != null &&
                    LEGACY_COMPLETE.contains(status.toUpperCase(Locale.ROOT));
            return new AxProjectProgress(null, legacyCompleted ? 5 : 0, legacyCompleted);
        }
        try {
            JsonNode snapshot = json.readTree(draft);
            JsonNode values = snapshot.path("values");
            String screen = snapshot.path("screen").asText("");

            int completed = 0;
            if (isComplete(values, "p1")) completed++;
            if (brandComplete(values)) completed++;
            if (isComplete(values, "p4")) completed++;
            if (isComplete(values, "p5")) completed++;
            if (isComplete(values, "p3")) completed++;
            return new AxProjectProgress(screen, completed, completed == 5);
        } catch (Exception ignored) {
            // An invalid draft must never be interpreted as a completed project.
            return new AxProjectProgress(null, 0, false);
        }
    }

    private static boolean isComplete(JsonNode values, String key) {
        return "완료".equals(values.path(key).asText());
    }

    private static boolean brandComplete(JsonNode values) {
        if ("YES".equals(values.path("brandingDirty").asText())) return false;
        String concept = values.path("brandingConcept").asText();
        boolean confirmedBrand = !values.path("brandName").asText().isBlank()
                && ("MANUAL".equals(concept) || (!values.path("slogan").asText().isBlank()
                && ("A".equals(concept) || "B".equals(concept))));
        return isComplete(values, "p2")
                || "YES".equals(values.path("brandingExists").asText())
                || confirmedBrand;
    }
}
