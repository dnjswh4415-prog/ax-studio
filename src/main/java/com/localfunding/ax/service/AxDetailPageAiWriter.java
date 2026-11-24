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
    private final int maxOutputTokens;

    public AxDetailPageAiWriter(JsonMapper json,
            @Value("${ax.coach.openai-api-key:}") String apiKey,
            @Value("${ax.coach.model:gpt-6.2-sol}") String model,
            @Value("${ax.coach.responses-url:https://api.baze.co/v1/gateway/responses/}") URI endpoint,
            @Value("${school-ai.text-max-output-tokens:6000}") int maxOutputTokens) {
        this.json = json;
        this.apiKey = apiKey == null ? "" : apiKey.strip();
        this.model = model == null ? "" : model.strip();
        this.endpoint = endpoint;
        this.maxOutputTokens = Math.max(1024, Math.min(16000, maxOutputTokens));
    }

    public void requireConfigured() {
        if (apiKey == null || apiKey.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SCHOOL_AI_API_KEY가 설정되지 않았어요. 기본 구성으로 미리볼 수 있어요.");
    }

    public String write(Map<String, Object> context, String instructions, List<String> photos) {
        requireConfigured();
        Map<String, Object> visual = Map.of("type", "object", "additionalProperties", false,
                "properties", Map.of(
                        "composition", Map.of("type", "string", "enum", List.of("overlay","inset","split","stack","statement")),
                        "tone", Map.of("type", "string", "enum", List.of("paper","ink","accent","soft")),
                        "anchor", Map.of("type", "string", "enum", List.of("top","bottom")),
                        "align", Map.of("type", "string", "enum", List.of("left","center"))),
                "required", List.of("composition","tone","anchor","align"));
        Map<String, Object> section = Map.of(
                "type", "object",
                "properties", Map.of(
                        "title", Map.of("type", "string"),
                        "body", Map.of("type", "string"),
                        "imageSlot", Map.of("type", "integer"),
                        "presentation", Map.of("type", "string", "enum", List.of("full", "split", "quote", "point")),
                        "purpose", Map.of("type", "string", "enum", List.of("benefit", "use", "detail", "brand")),
                        "imageRole", Map.of("type", "string", "enum", List.of("story", "detail", "mood", "none")),
                        "visual", visual),
                "required", List.of("title", "body", "imageSlot", "presentation", "purpose", "imageRole", "visual"),
                "additionalProperties", false);
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("headline", Map.of("type", "string"));
        properties.put("subheading", Map.of("type", "string"));
        properties.put("layout", Map.of("type", "string", "enum", List.of("photo", "editorial", "feature", "gallery")));
        properties.put("design", Map.of("type", "object", "additionalProperties", false,
                "properties", Map.ofEntries(
                        Map.entry("heroSlot", Map.of("type","integer")),
                        Map.entry("heroMode", Map.of("type","string","enum",List.of("wide","split","poster"))),
                        Map.entry("accent", Map.of("type","string")),
                        Map.entry("paper", Map.of("type","string")),
                        Map.entry("ink", Map.of("type","string")),
                        Map.entry("rationale", Map.of("type","string")),
                        Map.entry("heroPrompt", Map.of("type","string")),
                        Map.entry("storyPrompt", Map.of("type","string")),
                        Map.entry("detailPrompt", Map.of("type","string")),
                        Map.entry("moodPrompt", Map.of("type","string")),
                        Map.entry("cover", visual),
                        Map.entry("productPhotoSlots", Map.of("type","array","items",Map.of("type","integer"))),
                        Map.entry("galleryPhotoSlots", Map.of("type","array","items",Map.of("type","integer"))),
                        Map.entry("motif", Map.of("type","string","enum",List.of("line","curve","none"))),
                        Map.entry("typography", Map.of("type","string","enum",List.of("editorial","modern","soft"))),
                        Map.entry("closing", Map.of("type","string"))),
                "required", List.of("heroSlot","heroMode","accent","paper","ink","rationale","heroPrompt","storyPrompt","detailPrompt","moodPrompt","cover","productPhotoSlots","galleryPhotoSlots","motif","typography","closing")));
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
                    "max_output_tokens", maxOutputTokens,
                    "reasoning", Map.of("effort", "low"),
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
                throw gatewayFailure(response.statusCode(), response.body());
            }
            JsonNode root = json.readTree(response.body());
            if (!"completed".equals(root.path("status").asText())) {
                String status = safeCode(root.path("status").asText(""));
                String reason = safeCode(root.path("incomplete_details").path("reason").asText(""));
                log.warn("Detail-page AI incomplete: model={}, status={}, reason={}", safeCode(model), status, reason);
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "학교 AI 기획 미완료 (status=" + status + ", reason=" + reason + "). 출력 토큰 설정을 확인해주세요.");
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
        catch (java.net.http.HttpTimeoutException ex) {
            log.warn("Detail-page school AI timeout: model={}", safeCode(model));
            throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT, "학교 AI 기획 요청 시간이 초과됐어요.", ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI 생성 요청이 중단됐어요.", ex);
        } catch (Exception ex) {
            log.warn("Detail-page structured AI failure: {}", ex.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "AI 상세페이지 제작에 실패했어요. 다시 시도하거나 기본 구성을 선택해주세요.", ex);
        }
    }
    // Do not expose upstream free-form bodies: they may echo private prompts,
    // images, credentials or provider internals. Report status and safe codes only.
    private ResponseStatusException gatewayFailure(int status, String body) {
        String code = "-";
        try {
            JsonNode root = json.readTree(body);
            code = safeCode(root.path("error").path("code").asText(""));
            if ("-".equals(code)) code = safeCode(root.path("detail").path("code").asText(""));
            if ("-".equals(code)) code = safeCode(root.path("error").path("type").asText(""));
        } catch (Exception ignored) { /* Non-JSON upstream error */ }
        log.warn("Detail-page school AI rejected: upstream HTTP {}, code={}, model={}, maxOutputTokens={}",
                status, code, safeCode(model), maxOutputTokens);
        String hint = switch (status) {
            case 400 -> "모델의 요청 형식 및 이미지/구조화 출력 지원을 확인해주세요.";
            case 401 -> "SCHOOL_AI_API_KEY 인증을 확인해주세요.";
            case 402 -> "학교 크레딧 잔액 및 요청 예상 비용을 확인해주세요.";
            case 403 -> "학교 조직의 API 및 모델 사용 권한을 확인해주세요.";
            case 404 -> "학교 Gateway 모델 ID 및 Responses URL을 확인해주세요.";
            case 413 -> "상품 사진 요청 용량을 줄여주세요.";
            case 429 -> "학교 AI 호출 제한에 도달했어요.";
            default -> "학교 AI Gateway의 상태를 확인해주세요.";
        };
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                "학교 AI 기획 요청 실패 (Gateway HTTP " + status + ", code=" + code + "). " + hint);
    }

    private String safeCode(String value) {
        if (value == null || value.isBlank() || (!apiKey.isBlank() && value.contains(apiKey))
                || !value.matches("[A-Za-z0-9_.-]{1,64}")) return "-";
        return value;
    }
}
