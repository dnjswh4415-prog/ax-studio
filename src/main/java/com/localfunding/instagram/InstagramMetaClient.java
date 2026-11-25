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

    /** A rejected POST is distinguishable from an ambiguous transport failure. Never retry publication blindly. */
    public static class Rejected extends org.springframework.web.server.ResponseStatusException {
        public final String errorCode;
        public Rejected(HttpStatus status, String message) { this(status,message,null); }
        public Rejected(HttpStatus status,String message,String errorCode){super(status,message);this.errorCode=errorCode;}
    }

    static Rejected rejected(int httpStatus,JsonNode error,Map<String,?> request) {
        int code=error.path("code").asInt(),subcode=error.path("error_subcode").asInt();
        if(code==110&&request.containsKey("user_tags"))return new Rejected(HttpStatus.BAD_REQUEST,"인물 태그의 계정을 찾을 수 없거나 태그할 수 없습니다. 인물 태그에서 정확한 사용자 이름으로 수정하거나 삭제한 뒤 새로 게시해 주세요. (Meta "+code+" / "+subcode+")","INVALID_USER_TAG");
        if(code==110&&request.containsKey("collaborators"))return new Rejected(HttpStatus.BAD_REQUEST,"공동 작업자 계정을 확인할 수 없습니다. 사용자 이름을 수정하거나 초대를 삭제한 뒤 새로 게시해 주세요.","INVALID_COLLABORATOR");
        if(code==110)return new Rejected(HttpStatus.BAD_REQUEST,"Instagram 계정 ID를 확인할 수 없습니다. 계정을 다시 연결해 주세요.","INVALID_ACCOUNT");
        if(code==190)return new Rejected(HttpStatus.UNAUTHORIZED,"계정 인증이 만료됐습니다. 다시 연결해 주세요.","TOKEN_EXPIRED");
        if(httpStatus==429||code==4||code==32||code==613||code==36003)return new Rejected(HttpStatus.TOO_MANY_REQUESTS,"Meta 요청·게시 한도에 도달했습니다.","RATE_LIMIT");
        return new Rejected(HttpStatus.FORBIDDEN,"Meta가 요청을 거절했습니다. 계정 권한·미디어 규격을 확인해 주세요. (코드 "+code+")",null);
    }

    public JsonNode post(String path, String token, Map<String, ?> body) {
        if (!path.matches("[A-Za-z0-9_/-]{1,200}")) throw failure(HttpStatus.BAD_REQUEST, "잘못된 Meta 경로입니다.");
        try {
            var request = HttpRequest.newBuilder(URI.create("https://graph.facebook.com/" + version + "/" + path))
                    .timeout(Duration.ofSeconds(30)).header("Authorization", "Bearer " + token)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            var response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 500) throw failure(HttpStatus.BAD_GATEWAY, "Meta 응답을 확인하지 못했습니다.");
            var result = json.readTree(response.body());
            if (response.statusCode() >= 400 || result.hasNonNull("error")) {
                throw rejected(response.statusCode(),result.path("error"),body);
            }
            return result;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt(); throw failure(HttpStatus.BAD_GATEWAY, "Meta 요청이 중단됐습니다.");
        } catch (IOException | tools.jackson.core.JacksonException ex) {
            throw failure(HttpStatus.BAD_GATEWAY, "Meta 요청 결과를 확인하지 못했습니다.");
        }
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
