package com.localfunding.ax.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@Service
public class AxCoachContext {
    private static final Logger log = LoggerFactory.getLogger(AxCoachContext.class);
    private static final Set<String> WRITING_FIELDS = Set.of(
            "goal", "salesChannel", "projectName", "projectDescription", "salesExperience",
            "preparedMaterials", "otherMaterial", "startMonth", "setupConstraints", "productName",
            "material", "productContents", "dimensions", "usageInstructions", "creativeIntent",
            "targetCustomer", "useCase", "differentiation", "brand", "brandName", "slogan",
            "brandTone", "tone", "snsChannel", "snsFormat", "snsCount", "snsGoal",
            "youtubeTopic", "youtubeObjective", "youtubeTitle", "youtubeDescription", "youtubeTags",
            "instagramView", "instagramTitle", "instagramDescription", "instagramCaption",
            "instagramCards", "instagramImageCount",
            "unitCost", "productionQuantity", "expectedSales", "unitPrice", "shippingCost",
            "shippingCharged", "fixedCost", "salesFeePercent", "productionMethod", "productionCapacity",
            "productionSchedule", "fulfillmentSchedule", "initialInventory", "shippingPolicy",
            "shippingStartDate", "shippingDailyCapacity", "shippingBufferDays", "shippingPackingDays",
            "shippingSampleCount", "shippingDefectCount",
            "storyTitle", "storyBody", "faqDelivery", "faqContents", "faqShipping",
            "detailStep", "detailStyle", "detailLength", "detailFocus", "detailNotes", "detailExtraFacts",
            "detailPhotoCount", "detailHeadline", "detailSubheading", "detailSections", "detailImageCount",
            "detailSavedCount", "detailSavedTitles");

    private final JdbcTemplate jdbc;
    private final JsonMapper mapper;

    public AxCoachContext(JdbcTemplate jdbc, JsonMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public String describe(long projectId, long userId, String screen, String page, JsonNode currentWriting) {
        var saved = jdbc.queryForList("""
                SELECT p.title, p.description, p.category, g.goal_type, g.sales_channel, g.goal_description,
                       prep.sales_experience, prep.prepared_materials, prep.other_materials,
                       prep.desired_start_month, prep.`constraints`,
                       d.product_name, d.material, d.product_contents, d.dimensions,
                       d.usage_instructions, d.creative_intent,
                       COALESCE(t.target_customer, g.target_customer) AS target_customer, t.use_case, t.differentiation,
                       b.concept_name, b.brand_name, b.slogan, b.tone
                FROM ax_projects p
                LEFT JOIN ax_project_goals g ON g.ax_project_id = p.id
                LEFT JOIN ax_project_preparations prep ON prep.ax_project_id = p.id
                LEFT JOIN ax_product_details d ON d.ax_project_id = p.id
                LEFT JOIN ax_product_targets t ON t.ax_project_id = p.id
                LEFT JOIN ax_brand_profiles b ON b.ax_project_id = p.id
                WHERE p.id = ? AND p.user_id = ?
                ORDER BY g.id DESC, prep.id DESC, d.id DESC, t.id DESC, b.id DESC LIMIT 1
                """, projectId, userId);
        Map<String, String> project = new LinkedHashMap<>();
        if (!saved.isEmpty()) {
            saved.getFirst().forEach((key, value) -> {
                if (value instanceof String text && !text.isBlank()) project.put(key, limit(text, 900));
            });
        }
        var drafts = jdbc.queryForList("""
                SELECT content FROM ax_artifacts WHERE ax_project_id = ? AND user_id = ?
                  AND artifact_type = 'DRAFT_SNAPSHOT' ORDER BY id DESC LIMIT 1
                """, String.class, projectId, userId);
        Map<String, String> draft = Map.of();
        if (!drafts.isEmpty() && drafts.getFirst() != null) {
            try {
                draft = writing(mapper.readTree(drafts.getFirst()).path("values"));
            } catch (JacksonException ex) {
                log.warn("Ignoring unreadable AX draft for project {}", projectId);
            }
        }
        return mapper.writeValueAsString(Map.of("screen", screen, "page", page, "savedProject", project,
                "savedDraft", draft, "currentPageWriting", writing(currentWriting)));
    }

    private static Map<String, String> writing(JsonNode source) {
        Map<String, String> result = new LinkedHashMap<>();
        if (source == null || !source.isObject()) return result;
        for (String key : WRITING_FIELDS.stream().sorted().toList()) {
            JsonNode value = source.path(key);
            if (value.isString() || value.isNumber()) {
                int size = key.equals("youtubeDescription") ? 3500 : key.equals("instagramCaption") ? 2200 : key.equals("instagramCards") ? 7000 : 900;
                result.put(key, limit(value.asText(), size));
            }
        }
        return result;
    }

    static String limit(String text, int size) {
        return text.length() <= size ? text : text.substring(0, text.offsetByCodePoints(0,
                Math.min(text.codePointCount(0, text.length()), size)));
    }
}
