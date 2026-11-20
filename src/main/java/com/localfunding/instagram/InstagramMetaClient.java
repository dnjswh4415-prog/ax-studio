package com.localfunding.instagram;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class InstagramMetaClient {
    private final JsonMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final String version;

    public InstagramMetaClient(JsonMapper json, @Value("${instagram.graph-version}") String version) {
        if (!version.matches("v[0-9]+\\.[0-9]+")) throw new IllegalArgumentException("Invalid Meta API version");
        this.json = json;
        this.version = version;
    }

    public JsonNode exchange(String appId, String secret, String code, String redirect) {
        return get("oauth/access_token", null, Map.of("client_id", appId, "client_secret", secret,
                "code", code, "redirect_uri", redirect));
    }

    public JsonNode inspect(String appId, String secret, String token) {
        return get("debug_token", appId + "|" + secret, Map.of("input_token", token)).path("data");
    }

    public JsonNode get(String path, String token, Map<String, String> query) {
        try {
            var request = HttpRequest.newBuilder(URI.create("https://graph.facebook.com/" + version + "/" + path
                    + (query.isEmpty() ? "" : "?" + parameters(query)))).timeout(Duration.ofSeconds(20));
            if (token != null) request.header("Authorization", "Bearer " + token);
            var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 500) throw failure(HttpStatus.BAD_GATEWAY, "Meta 연결 응답을 확인하지 못했습니다.");
            if (response.statusCode() == 429) throw failure(HttpStatus.TOO_MANY_REQUESTS, "Meta 요청 한도에 도달했습니다.");
            var body = json.readTree(response.body());
            if (response.statusCode() >= 400 || body.hasNonNull("error")) {
                int code = body.path("error").path("code").asInt();
                if (code == 190 || response.statusCode() == 401) {
                    throw failure(HttpStatus.UNAUTHORIZED, "Instagram 계정을 다시 연결해주세요.");
                }
                throw failure(HttpStatus.FORBIDDEN, "Instagram 계정 공유 및 앱 권한을 확인해주세요.");
            }
            return body;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw failure(HttpStatus.BAD_GATEWAY, "Meta 요청이 중단됐습니다.");
        } catch (IOException | tools.jackson.core.JacksonException ex) {
            throw failure(HttpStatus.BAD_GATEWAY, "Meta 서비스에 연결하지 못했습니다.");
        }
    }

    static String parameters(Map<String, String> values) {
        return values.entrySet().stream().map(e -> encode(e.getKey()) + "=" + encode(e.getValue()))
                .collect(Collectors.joining("&"));
    }

    private static String encode(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8); }
    static ResponseStatusException failure(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
