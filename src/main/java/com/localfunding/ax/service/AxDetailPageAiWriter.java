package com.localfunding.ax.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Dedicated structured-response writer. The AX coach chat streaming instructions
 * should not be reused for strict JSON generation: they ask for prose.
 */
@Service
public class AxDetailPageAiWriter {
    private static final Logger log = LoggerFactory.getLogger(AxDetailPageAiWriter.class);
    private final JsonMapper json;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10)).build();
    private final String apiKey;
    private final String model;
    private final URI endpoint;

    public AxDetailPageAiWriter(JsonMapper json,
            @Value("${ax.coach.openai-api-key:}") String apiKey,
            @Value("${ax.coach.model:gpt-6.2-sol}") String model,
            @Value("${ax.coach.responses-url:https://factchat-cloud.mindlogic.ai/v1/gateway/responses/}") URI endpoint) {
        this.json = json;
        this.apiKey = apiKey;
        this.model = model;
        this.endpoint = endpoint;
    }

    public void requireConfigured() {
        if (apiKey == null || apiKey.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SCHOOL_AI_API_KEY가 설정되지 않았어요. 기본 구성으로 미리볼 수 있어요.");
    }

    public String write(Map<String, Object> context, String instructions, List<String> photos) {
        requireConfigured();
        Map<String, Object> section = Map.of(
                "type", "object",
                "properties", Map.of(
                        "title", Map.of("type", "string"),
                        "body", Map.of("type", "string"),
                        "imageSlot", Map.of("type", "integer"),
                        "presentation", Map.of("type", "string", "enum", List.of("full", "split", "quote", "point"))),
                "required", List.of("title", "body", "imageSlot", "presentation"),
                "additionalProperties", false);
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("headline", Map.of("type", "string"));
        properties.put("subheading", Map.of("type", "string"));
        properties.put("layout", Map.of("type", "string", "enum", List.of("photo", "editorial", "feature", "gallery")));
        properties.put("design", Map.of("type", "object", "additionalProperties", false,
                "properties", Map.of(
                        "heroSlot", Map.of("type", "integer"),
                        "heroMode", Map.of("type", "string", "enum", List.of("wide", "split", "poster")),
                        "accent", Map.of("type", "string"),
                        "paper", Map.of("type", "string"),
                        "ink", Map.of("type", "string"),
                        "rationale", Map.of("type", "string"),
                        "heroPrompt", Map.of("type", "string"),
                        "storyPrompt", Map.of("type", "string")),
                "required", List.of("heroSlot", "heroMode", "accent", "paper", "ink", "rationale", "heroPrompt", "storyPrompt")));
        properties.put("sections", Map.of("type", "array", "items", section));
        Map<String, Object> schema = Map.of(
                "type", "object",
                "properties", properties,
                "required", List.of("headline", "subheading", "layout", "design", "sections"),
                "additionalProperties", false);

        try {
            List<Map<String, Object>> inputs = new ArrayList<>();
            inputs.add(Map.of("type", "input_text", "text", json.writeValueAsString(context)));
            for (int i = 0; i < photos.size(); i++) {
                inputs.add(Map.of("type", "input_text", "text", "상품 사진 번호: " + i));
                inputs.add(Map.of("type", "input_image", "image_url", photos.get(i), "detail", "low"));
            }
            Map<String, Object> payload = Map.of(
                    "model", model,
                    "instructions", instructions,
                    "input", List.of(Map.of("role", "user",
                            "content", inputs)),
                    "text", Map.of("format", Map.of(
                            "type", "json_schema",
                            "name", "ax_detail_page_copy",
                            "strict", true,
                            "schema", schema)),
                    "max_output_tokens", 12000,
                    "store", false);
            HttpRequest request = HttpRequest.newBuilder(endpoint)
                    .timeout(Duration.ofSeconds(85))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .header("User-Agent", "AX-Studio/2.0")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload),
                            StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = http.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) {
                log.warn("Detail-page JSON generation returned HTTP {}", response.statusCode());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "AI 상세페이지 문구를 생성하지 못했어요. 기본 구성으로 미리볼 수 있어요.");
            }
            JsonNode root = json.readTree(response.body());
            if (!"completed".equals(root.path("status").asText())) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "AI 생성이 완료되지 않았어요. 다시 시도해주세요.");
            }
            for (JsonNode output : root.path("output")) {
                for (JsonNode part : output.path("content")) {
                    if ("output_text".equals(part.path("type").asText())) {
                        String value = part.path("text").asText("").strip();
                        if (!value.isBlank()) return value;
                    }
                }
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI 응답이 비어 있어요.");
        } catch (ResponseStatusException ex) { throw ex; }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI 생성 요청이 중단됐어요.", ex);
        } catch (Exception ex) {
            log.warn("Detail-page structured AI failure: {}", ex.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "AI 상세페이지 제작에 실패했어요. 다시 시도하거나 기본 구성을 선택해주세요.", ex);
        }
    }
}
