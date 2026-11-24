package com.localfunding.ax.service;

import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 프로젝트에 실제 YouTube 채널을 OAuth로 연결합니다. OAuth 토큰을 프런트에 반환하지 않습니다. */
@Service
public class AxYoutubeAuthService {
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final Environment env;
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15)).build();

    public AxYoutubeAuthService(JdbcTemplate jdbc, JsonMapper json, Environment env) {
        this.jdbc = jdbc;
        this.json = json;
        this.env = env;
    }

    private String setting(String name) { return env.getProperty(name, ""); }
    private String clientId() { return setting("youtube.oauth.client-id"); }
    private String clientSecret() { return setting("youtube.oauth.client-secret"); }
    private String redirectUri() { return setting("youtube.oauth.redirect-uri"); }
    private static String enc(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8); }

    public void requireOwner(long projectId, Long userId) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM ax_projects WHERE id=? AND user_id=?",
                Integer.class, projectId, userId);
        if (count == null || count != 1) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "본인 프로젝트가 아닙니다.");
    }

    private SecretKeySpec aesKey() {
        try {
            byte[] bytes = Base64.getDecoder().decode(setting("youtube.token-encryption-key"));
            if (bytes.length != 32) throw new IllegalArgumentException("AES key length");
            return new SecretKeySpec(bytes, "AES");
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "YOUTUBE_TOKEN_ENCRYPTION_KEY에 Base64 인코딩된 32바이트 키를 설정해주세요.");
        }
    }

    private void requireConfigured() {
        if (clientId().isBlank() || clientSecret().isBlank() || redirectUri().isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Google Cloud YouTube OAuth 설정이 필요합니다.");
        }
        aesKey();
    }

    private String encrypt(String plain) {
        try {
            byte[] iv = new byte[12]; random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, aesKey(), new GCMParameterSpec(128, iv));
            byte[] bytes = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            byte[] output = new byte[iv.length + bytes.length];
            System.arraycopy(iv, 0, output, 0, iv.length);
            System.arraycopy(bytes, 0, output, iv.length, bytes.length);
            return Base64.getEncoder().encodeToString(output);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "YouTube 토큰 암호화에 실패했습니다.", ex);
        }
    }

    private String decrypt(String encoded) {
        try {
            byte[] data = Base64.getDecoder().decode(encoded);
            if (data.length < 29) throw new IllegalArgumentException();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, aesKey(), new GCMParameterSpec(128, Arrays.copyOfRange(data, 0, 12)));
            return new String(cipher.doFinal(Arrays.copyOfRange(data, 12, data.length)), StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "YouTube 인증 정보를 읽지 못했습니다.", ex);
        }
    }

    private static String stateHash(String state) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(state.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) { throw new IllegalStateException(ex); }
    }

    private JsonNode call(HttpRequest request, String action) {
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2)
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        action + " 실패 (Google HTTP " + response.statusCode() + ").");
            return json.readTree(response.body());
        } catch (ResponseStatusException ex) { throw ex; }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, action + " 중단됨.", ex);
        } catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, action + " 연결 오류.", ex); }
    }

    private JsonNode token(String data) {
        return call(HttpRequest.newBuilder(URI.create("https://oauth2.googleapis.com/token"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .timeout(Duration.ofSeconds(35))
                .POST(HttpRequest.BodyPublishers.ofString(data)).build(), "Google 인증");
    }

    public Map<String, Object> status(long projectId, Long userId) {
        requireOwner(projectId, userId);
        List<Map<String, Object>> records = jdbc.queryForList("""
                SELECT channel_id, channel_title, COALESCE(channel_handle,'') channel_handle
                FROM ax_youtube_connections WHERE ax_project_id=? AND user_id=?
                """, projectId, userId);
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("connected", !records.isEmpty());
        if (!records.isEmpty()) {
            Map<String, Object> item = records.get(0);
            status.put("channelId", item.get("channel_id"));
            status.put("channelTitle", item.get("channel_title"));
            status.put("channelHandle", item.get("channel_handle"));
        }
        List<String> uploads = jdbc.query("""
                SELECT youtube_video_id FROM ax_youtube_uploads WHERE ax_project_id=? AND user_id=?
                ORDER BY id DESC LIMIT 1
                """, (rs, i) -> rs.getString(1), projectId, userId);
        if (!uploads.isEmpty()) status.put("lastVideoUrl", "https://www.youtube.com/watch?v=" + uploads.get(0));
        return status;
    }

    public Map<String, String> authorize(long projectId, Long userId) {
        requireOwner(projectId, userId);
        requireConfigured();
        byte[] nonce = new byte[32]; random.nextBytes(nonce);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(nonce);
        jdbc.update("""
                INSERT INTO ax_youtube_oauth_states (state_hash,ax_project_id,user_id,expires_at)
                VALUES (?,?,?,DATE_ADD(NOW(6),INTERVAL 10 MINUTE))
                """, stateHash(state), projectId, userId);
        String scopes = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload";
        String link = "https://accounts.google.com/o/oauth2/v2/auth" +
                "?response_type=code&access_type=offline&prompt=consent" +
                "&client_id=" + enc(clientId()) + "&redirect_uri=" + enc(redirectUri()) +
                "&scope=" + enc(scopes) + "&state=" + enc(state);
        return Map.of("authorizationUrl", link);
    }

    /** Google OAuth 공개 콜백: 원래 로그인 상태 대신 일회용 state로 프로젝트/사용자를 검증합니다. */
    public long callback(String state, String code) {
        requireConfigured();
        if (state == null || code == null || state.length() > 200 || code.isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OAuth 요청이 올바르지 않습니다.");
        String key = stateHash(state);
        record Request(long projectId, long userId, LocalDateTime expiresAt) {}
        List<Request> items = jdbc.query("""
                SELECT ax_project_id,user_id,expires_at FROM ax_youtube_oauth_states WHERE state_hash=?
                """, (rs, i) -> new Request(rs.getLong(1), rs.getLong(2),
                rs.getTimestamp(3).toLocalDateTime()), key);
        if (items.isEmpty() || jdbc.update("DELETE FROM ax_youtube_oauth_states WHERE state_hash=?", key) != 1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미 사용했거나 만료된 인증 요청입니다.");
        Request request = items.get(0);
        if (request.expiresAt().isBefore(LocalDateTime.now()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "인증 요청이 만료됐습니다.");
        requireOwner(request.projectId(), request.userId());
        JsonNode google = token("grant_type=authorization_code&code=" + enc(code) +
                "&client_id=" + enc(clientId()) + "&client_secret=" + enc(clientSecret()) +
                "&redirect_uri=" + enc(redirectUri()));
        String access = google.path("access_token").asText("");
        String refresh = google.path("refresh_token").asText("");
        if (access.isBlank() || refresh.isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "YouTube 접근 권한이 발급되지 않았습니다.");
        JsonNode channel = call(HttpRequest.newBuilder(
                        URI.create("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true"))
                .header("Authorization", "Bearer " + access).GET().build(), "YouTube 채널 확인");
        JsonNode channels = channel.path("items");
        if (!channels.isArray() || channels.isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google 계정에 YouTube 채널이 없습니다.");
        String channelId = channels.get(0).path("id").asText("");
        String title = channels.get(0).path("snippet").path("title").asText("");
        String handle = channels.get(0).path("snippet").path("customUrl").asText("");
        if (channelId.isBlank() || title.isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "채널 정보를 읽지 못했습니다.");
        jdbc.update("""
                INSERT INTO ax_youtube_connections
                 (ax_project_id,user_id,channel_id,channel_title,channel_handle,refresh_token_encrypted)
                VALUES (?,?,?,?,?,?)
                ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),channel_id=VALUES(channel_id),
                  channel_title=VALUES(channel_title),channel_handle=VALUES(channel_handle),
                  refresh_token_encrypted=VALUES(refresh_token_encrypted),updated_at=NOW(6)
                """, request.projectId(), request.userId(), channelId, title, handle, encrypt(refresh));
        return request.projectId();
    }

    public String accessForUpload(long projectId, Long userId) {
        requireOwner(projectId, userId);
        requireConfigured();
        List<String> encrypted = jdbc.query("""
                SELECT refresh_token_encrypted FROM ax_youtube_connections
                WHERE ax_project_id=? AND user_id=?
                """, (rs, i) -> rs.getString(1), projectId, userId);
        if (encrypted.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "유튜브 채널을 먼저 연결해주세요.");
        JsonNode refreshed = token("grant_type=refresh_token&refresh_token=" + enc(decrypt(encrypted.get(0))) +
                "&client_id=" + enc(clientId()) + "&client_secret=" + enc(clientSecret()));
        String access = refreshed.path("access_token").asText("");
        if (access.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "유튜브 연결이 만료됐습니다.");
        return access;
    }

    public void disconnect(long projectId, Long userId) {
        requireOwner(projectId, userId);
        jdbc.update("DELETE FROM ax_youtube_connections WHERE ax_project_id=? AND user_id=?", projectId, userId);
    }
}
