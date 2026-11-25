package com.localfunding.ax.service;

import org.springframework.core.env.Environment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import java.sql.Statement;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.StandardCopyOption;
import java.nio.file.AtomicMoveNotSupportedException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;

/**
 * School API Gateway: image-referenced 15-second 1080p video.
 * Only the configured server-side model/base/key are used; never accept arbitrary URLs from a client.
 * The gateway reference documents ONE input image. AX Studio keeps up to five photos in the
 * browser, with one selected lead photo sent to the gateway until multi-reference support is proven.
 */
@Service
public class AxOmniVideoService {
    private static final Logger log = LoggerFactory.getLogger(AxOmniVideoService.class);
    private static final int SECONDS = 15;
    private static final String RESOLUTION = "1080p";
    private static final long MAX_IMAGE_BYTES = 8_000_000;
    private static final int MAX_VIDEO_BYTES = 80_000_000;
    private final AxYoutubeAuthService auth;
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final Environment env;
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15)).followRedirects(HttpClient.Redirect.NEVER).build();

    public AxOmniVideoService(AxYoutubeAuthService auth, JdbcTemplate jdbc, JsonMapper json, Environment env) {
        this.auth = auth;
        this.jdbc = jdbc;
        this.json = json;
        this.env = env;
    }

    private String setting(String key) { return env.getProperty(key, "").trim(); }
    private String key() { return setting("school-ai.api-key"); }
    private String model() { return setting("school-ai.video-model"); }

    private URI base() {
        String raw = setting("school-ai.gateway-base-url").replaceAll("/+$", "");
        try {
            URI uri = URI.create(raw);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                    || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null)
                throw new IllegalArgumentException();
            return uri;
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SCHOOL_AI_GATEWAY_BASE_URL에 학교에서 안내한 HTTPS Gateway 기본 URL을 설정해주세요.");
        }
    }

    private String referenceBase() {
        String raw = setting("school-ai.public-origin").replaceAll("/+$", "");
        try {
            URI uri = URI.create(raw);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                    || (uri.getPath() != null && uri.getPath().length() > 1) || uri.getUserInfo() != null
                    || uri.getQuery() != null || uri.getFragment() != null)
                throw new IllegalArgumentException();
            return raw;
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SCHOOL_AI_PUBLIC_ORIGIN에 외부에서 접근 가능한 서버의 HTTPS Origin을 설정해야 사진을 AI에 전달할 수 있어요.");
        }
    }

    private String gatewayPath() {
        String basePath = base().getPath();
        // Accept either a host URL or a URL already ending with /v1/gateway.
        return (basePath != null && basePath.endsWith("/v1/gateway")) ? "" : "/v1/gateway";
    }
    private URI gateway(String suffix) {
        String origin = base().toString().replaceAll("/+$", "");
        return URI.create(origin + gatewayPath() + suffix);
    }
    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }
    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private void configured() {
        if (key().isEmpty() || model().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "학교 AI API 키와 실제 영상 모델 ID가 아직 설정되지 않았어요.");
        }
        base();
    }

    public Map<String, Object> config(long projectId, Long userId) {
        auth.requireOwner(projectId, userId);
        boolean ready = !key().isBlank() && !model().isBlank()
                && !setting("school-ai.gateway-base-url").isBlank();
        return Map.of("enabled", ready, "model", model(), "durationSeconds", SECONDS, "resolution", RESOLUTION,
                "maxPhotos", 5, "gatewayReferenceImages", 1,
                "message", ready
                        ? "학교 AI API가 설정됐어요. 사진은 표준 JPEG로 변환해 직접 전송합니다. ngrok이 필요하지 않아요."
                        : "학교 AI API 키·Gateway 주소·영상 모델 ID 설정이 필요해요.");
    }

    private Path privateDir() {
        String path = setting("school-ai.private-upload-dir");
        return Path.of(path.isEmpty() ? "./private-ai-images" : path).toAbsolutePath().normalize();
    }
    private Path videoDir() {
        String path = setting("school-ai.video-storage-dir");
        return Path.of(path.isEmpty() ? "./private-ai-videos" : path).toAbsolutePath().normalize();
    }

    private static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) { throw new IllegalStateException(ex); }
    }

    private String saveReference(long projectId, long userId, MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_IMAGE_BYTES)
            throw bad("대표 이미지는 8MB 이하 JPG 또는 PNG 파일이어야 합니다.");
        String contentType = file.getContentType();
        if (!List.of("image/jpeg", "image/png").contains(contentType))
            throw bad("JPG 또는 PNG 형식의 사진만 지원합니다.");
        try {
            byte[] bytes = file.getBytes();
            if (bytes.length > MAX_IMAGE_BYTES || ImageIO.read(new ByteArrayInputStream(bytes)) == null)
                throw bad("올바른 JPG 또는 PNG 이미지가 아닙니다.");
            Path dir = privateDir();
            Files.createDirectories(dir);
            String name = UUID.randomUUID() + ("image/png".equals(contentType) ? ".png" : ".jpg");
            Path local = dir.resolve(name);
            Files.write(local, bytes, StandardOpenOption.CREATE_NEW);
            byte[] nonce = new byte[32];
            random.nextBytes(nonce);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(nonce);
            try {
                jdbc.update("""
                    INSERT INTO ax_ai_video_references
                    (ax_project_id,user_id,storage_name,mime_type,token_hash,expires_at)
                    VALUES (?,?,?,?,?,DATE_ADD(NOW(6),INTERVAL 60 MINUTE))
                    """, projectId, userId, name, contentType, sha256(token));
            } catch (RuntimeException ex) {
                Files.deleteIfExists(local);
                throw ex;
            }
            return referenceBase() + "/api/ax/ai-video/reference/" + token;
        } catch (ResponseStatusException ex) { throw ex; }
        catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "제품 사진 저장에 실패했습니다.", ex);
        }
    }

    /** Public only via an unguessable one-hour token; photos live outside the static uploads path. */
    public ResponseEntity<byte[]> reference(String token) {
        if (token == null || !token.matches("^[A-Za-z0-9_-]{40,50}$"))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        List<Map<String, Object>> found = jdbc.queryForList("""
                SELECT storage_name,mime_type FROM ax_ai_video_references
                WHERE token_hash=? AND expires_at > NOW(6)
                """, sha256(token));
        if (found.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        Map<String, Object> row = found.get(0);
        try {
            Path path = privateDir().resolve(String.valueOf(row.get("storage_name"))).normalize();
            if (!path.startsWith(privateDir())) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            return ResponseEntity.ok().contentType(MediaType.parseMediaType(String.valueOf(row.get("mime_type"))))
                    .header(HttpHeaders.CACHE_CONTROL, "private, max-age=60")
                    .body(Files.readAllBytes(path));
        } catch (IOException ex) { throw new ResponseStatusException(HttpStatus.NOT_FOUND); }
    }

    /**
     * Check the exact public reference URL before requesting a credit-consuming generation.
     * Do not use ngrok-skip-browser-warning: the provider won't send that header.
     */
    private void verifyPublicImage(String url) {
        try {
            HttpRequest probe = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(20)).header("User-Agent", "AXStudio-ImageProbe/1.0")
                    .GET().build();
            HttpResponse<InputStream> response = http.send(probe, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                String mime = response.headers().firstValue("Content-Type").orElse("").toLowerCase();
                if (response.statusCode() != 200 || !mime.startsWith("image/")) {
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                            "사진 공개 URL 검증 실패: HTTP " + response.statusCode()
                                    + ", Content-Type=" + mime.substring(0, Math.min(mime.length(), 80))
                                    + ". ngrok 주소와 경고/로그인 페이지 여부를 확인해주세요. 영상 생성 요청은 전송하지 않았습니다.");
                }
                byte[] head = body.readNBytes(16);
                if (head.length < 4)
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                            "사진 공개 URL에서 이미지 본문을 받을 수 없습니다. 생성 요청은 보내지 않았어요.");
            }
        } catch (ResponseStatusException ex) { throw ex; }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "사진 공개 URL 검사 중 요청이 중단됐습니다. AI 생성 요청은 전송하지 않았어요.", ex);
        } catch (IOException | IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "사진 공개 HTTPS 주소에 연결할 수 없습니다. ngrok과 Spring Boot 실행 상태를 확인해주세요. AI 생성 요청은 전송하지 않았어요.", ex);
        }
    }

    private HttpResponse<String> request(HttpRequest request) {
        try { return http.send(request, HttpResponse.BodyHandlers.ofString()); }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "학교 AI 연결이 중단됐습니다.", ex);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "학교 AI Gateway 연결 실패.", ex);
        }
    }
    private HttpRequest.Builder authorized(URI uri) {
        return HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(65))
                .header("Authorization", "Bearer " + key());
    }
    private JsonNode jsonResponse(HttpResponse<String> response, String action) {
        if (response.statusCode() / 100 != 2) {
            String details = "";
            try {
                JsonNode payload = json.readTree(response.body());
                JsonNode error = payload.path("error");
                if (error.isObject())
                    details = error.path("message").asText(error.path("detail").asText(""));
                else details = error.asText("");
                if (details.isBlank()) details = payload.path("detail").asText(payload.path("message").asText(""));
            } catch (Exception ignored) { /* Non-JSON provider response */ }
            if (details.isBlank()) details = response.body();
            String safe = safeDetail(details);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    action + " 실패 (학교 Gateway HTTP " + response.statusCode() + ")"
                            + (safe.isBlank() ? ". 모델/요청 형식을 확인해주세요." : ": " + safe));
        }
        try { return json.readTree(response.body()); }
        catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "학교 Gateway 응답을 해석할 수 없습니다.", ex);
        }
    }

    public Map<String, Object> start(long projectId, Long userId, MultipartFile leadPhoto,
                                     String prompt, String aspectRatio) {
        auth.requireOwner(projectId, userId);
        Integer production = jdbc.queryForObject("SELECT COUNT(*) FROM ax_video_productions WHERE ax_project_id=? AND user_id=? AND status IN ('queued','processing')", Integer.class, projectId, userId);
        if (production != null && production > 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 영상 제작 작업이 진행 중이에요.");
        return startEncoded(projectId,userId,AxOmniImageEncoder.encode(leadPhoto),prompt,aspectRatio,SECONDS);
    }

    synchronized Map<String,Object> startEncoded(long projectId, Long userId, String imageDataUrl, String prompt, String aspectRatio, int seconds) {
        if (seconds < 3 || seconds > 15) throw bad("클립 길이는 3~15초로 설정해주세요.");
        auth.requireOwner(projectId, userId);
        configured();
        if (prompt == null || prompt.isBlank() || prompt.length() > 4000)
            throw bad("연출 설명은 1~4,000자로 입력해주세요.");
        if (!List.of("16:9", "9:16").contains(aspectRatio))
            throw bad("화면 비율은 16:9 또는 9:16을 선택해주세요.");
        Integer active = jdbc.queryForObject("""
                SELECT COUNT(*) FROM ax_ai_video_jobs
                WHERE ax_project_id=? AND user_id=? AND status='processing'
                """, Integer.class, projectId, userId);
        if (active != null && active > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "이미 생성 중인 영상이 있어요. 완료되거나 실패한 다음 다시 요청해주세요.");
        // Inline base64 avoids ngrok warning/interstitial pages being fetched by the provider.
        // It is NOT sent to the browser or logged. The Gateway accepts data URLs in input_urls.
        Map<String, Object> body = Map.of(
                "model", model(), "prompt", prompt,
                "parameters", Map.of("duration", seconds, "resolution", RESOLUTION,
                        "aspect_ratio", aspectRatio),
                "input_urls", List.of(imageDataUrl));
        String data;
        try { data = json.writeValueAsString(body); }
        catch (Exception ex) { throw new IllegalStateException(ex); }
        HttpResponse<String> response = request(authorized(gateway("/video/generation/"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(data, StandardCharsets.UTF_8)).build());
        JsonNode result = jsonResponse(response, "영상 생성");
        String operation = result.path("operation_id").asText("");
        if (operation.isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "학교 Gateway에서 작업 ID를 반환하지 않았습니다.");
        KeyHolder holder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO ax_ai_video_jobs
                    (ax_project_id,user_id,operation_id,model,status,prompt,aspect_ratio,resolution,duration_seconds)
                    VALUES (?,?,?,?,?,?,?,?,?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, projectId);
            statement.setLong(2, userId);
            statement.setString(3, operation);
            statement.setString(4, model());
            statement.setString(5, "processing");
            statement.setString(6, prompt);
            statement.setString(7, aspectRatio);
            statement.setString(8, RESOLUTION);
            statement.setInt(9, seconds);
            return statement;
        }, holder);
        Number id = holder.getKey();
        if (id == null) throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "영상 작업 ID를 저장하지 못했습니다.");
        return Map.of("id", id.longValue(), "status", "processing",
                "durationSeconds", seconds, "resolution", RESOLUTION);
    }


    private record Job(long id, String operation, String model, String status, int seconds) {}

    private Job job(long projectId, Long userId, long jobId) {
        auth.requireOwner(projectId, userId);
        List<Job> rows = jdbc.query("""
                SELECT id,operation_id,model,status,duration_seconds FROM ax_ai_video_jobs
                WHERE id=? AND ax_project_id=? AND user_id=?
                """, (rs,i) -> new Job(rs.getLong(1),rs.getString(2),rs.getString(3),rs.getString(4),rs.getInt(5)),
                jobId, projectId, userId);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "생성 작업이 없습니다.");
        return rows.get(0);
    }

    private URI operationUri(Job job, boolean download) {
        String suffix = "/video/generation/" + enc(job.operation())
                + (download ? "/download/" : "/") + "?model=" + enc(job.model());
        return gateway(suffix);
    }

    public Map<String, Object> latest(long projectId, Long userId) {
        auth.requireOwner(projectId, userId);
        List<Long> ids = jdbc.query("""
                SELECT id FROM ax_ai_video_jobs WHERE ax_project_id=? AND user_id=? AND NOT EXISTS (SELECT 1 FROM ax_detail_video_jobs d WHERE d.job_id=ax_ai_video_jobs.id) ORDER BY id DESC LIMIT 1
                """, (rs,i) -> rs.getLong(1), projectId, userId);
        return ids.isEmpty() ? Map.of("found", false) : Map.of("found", true, "jobId", ids.get(0));
    }

    private Map<String, Object> resultRow(long id) {
        List<Map<String,Object>> rows = jdbc.queryForList("""
                SELECT provider_status,error_message,storage_name,content_bytes,checked_at,saved_at
                FROM ax_ai_video_job_results WHERE job_id=?
                """, id);
        return rows.isEmpty() ? Map.of() : rows.get(0);
    }

    private String safeDetail(String input) {
        if (input == null || input.isBlank()) return "";
        String safe = input.replaceAll("(?i)data:image/[a-z0-9.+-]+;base64,[a-z0-9+/=]+", "[image omitted]")
                .replaceAll("(?i)(baze_|sk-proj-|sk-)[A-Za-z0-9_./-]+", "[redacted]")
                .replaceAll("https?://[^\\s]+", "[URL]");
        return safe.substring(0, Math.min(safe.length(), 1050));
    }

    /** Provider error details may be text, nested detail, or an object with a message. */
    private String failureMessage(JsonNode remote) {
        for (String field : List.of("error", "failure_reason", "error_message", "detail", "message", "reason")) {
            JsonNode value = remote.path(field);
            if (value.isMissingNode() || value.isNull()) continue;
            String found = value.isObject()
                    ? value.path("message").asText(value.path("detail").asText(""))
                    : value.asText("");
            if (!found.isBlank()) return safeDetail(found);
        }
        return "학교 Gateway가 failed 상태를 반환했지만 오류 세부내용은 제공하지 않았습니다. 개발자 페이지에서 해당 작업을 확인해주세요.";
    }

    private void recordPoll(long id, String provider, String failure) {
        jdbc.update("""
                INSERT INTO ax_ai_video_job_results (job_id,provider_status,error_message,checked_at)
                VALUES (?,?,?,NOW(6))
                ON DUPLICATE KEY UPDATE provider_status=VALUES(provider_status),
                  error_message=VALUES(error_message),checked_at=NOW(6)
                """, id, provider, failure);
    }

    private void recordStored(long id, String name, long size) {
        jdbc.update("""
                INSERT INTO ax_ai_video_job_results
                  (job_id,provider_status,error_message,storage_name,content_bytes,checked_at,saved_at)
                VALUES (?,'completed',NULL,?,?,NOW(6),NOW(6))
                ON DUPLICATE KEY UPDATE provider_status='completed',error_message=NULL,
                  storage_name=VALUES(storage_name),content_bytes=VALUES(content_bytes),saved_at=NOW(6)
                """, id, name, size);
    }

    private void recordSaveError(long id, String error) {
        jdbc.update("""
                INSERT INTO ax_ai_video_job_results (job_id,provider_status,error_message,checked_at)
                VALUES (?,'completed',?,NOW(6))
                ON DUPLICATE KEY UPDATE error_message=VALUES(error_message),checked_at=NOW(6)
                """, id, safeDetail(error));
    }

    private boolean isStored(long id) {
        Map<String, Object> row = resultRow(id);
        Object name = row.get("storage_name");
        if (name == null || String.valueOf(name).isBlank()) return false;
        Path path = videoDir().resolve(String.valueOf(name)).normalize();
        return path.startsWith(videoDir()) && Files.isRegularFile(path);
    }

    private Map<String, Object> jobView(Job job) {
        Map<String, Object> result = new LinkedHashMap<>();
        Map<String, Object> details = resultRow(job.id());
        result.put("id", job.id());
        result.put("status", job.status());
        result.put("resolution", RESOLUTION);
        result.put("durationSeconds", job.seconds());
        result.put("model", job.model());
        result.put("operationId", job.operation());
        result.put("saved", isStored(job.id()));
        if (details.get("provider_status") != null)
            result.put("providerStatus", String.valueOf(details.get("provider_status")));
        if (details.get("error_message") != null)
            result.put("errorMessage", String.valueOf(details.get("error_message")));
        if (details.get("content_bytes") != null)
            result.put("fileBytes", ((Number) details.get("content_bytes")).longValue());
        if (details.get("checked_at") != null)
            result.put("lastCheckedAt", String.valueOf(details.get("checked_at")));
        return result;
    }

    /**
     * Fetch the MP4 from the Gateway and store it in a private local folder.
     * A completed API job alone is not proof of a locally saved usable video.
     */
    private void storeVideo(Job job) {
        if (isStored(job.id())) return;
        Path tmp = null;
        Path target = null;
        String phase = "create-directory";
        try {
            Path dir = videoDir();
            Files.createDirectories(dir);
            tmp = dir.resolve(UUID.randomUUID() + ".part");
            String fileName = UUID.randomUUID() + ".mp4";
            target = dir.resolve(fileName);
            // MP4 downloads are much slower than status polls, particularly for 1080p files.
            // This is a retrieval of the EXISTING operation and does not start another generation.
            HttpRequest request = HttpRequest.newBuilder(operationUri(job, true))
                    .timeout(Duration.ofMinutes(4))
                    .header("Authorization", "Bearer " + key())
                    .header("Accept", "video/mp4").GET().build();
            phase = "gateway-connection";
            HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() != 200)
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                            "Gateway MP4 다운로드 실패 (HTTP " + response.statusCode() + ").");
                String mime = response.headers().firstValue("Content-Type").orElse("").toLowerCase();
                if (!mime.contains("video/mp4") && !mime.contains("application/octet-stream"))
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                            "Gateway의 다운로드 응답이 MP4가 아닙니다. (Content-Type: "
                                    + safeDetail(mime) + ")");
                long total = 0;
                phase = "temporary-file-open";
                try (OutputStream output = Files.newOutputStream(tmp, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE)) {
                    byte[] buffer = new byte[8192];
                    int n;
                    while (true) {
                        phase = "gateway-body-read";
                        n = body.read(buffer);
                        if (n == -1) break;
                        total += n;
                        if (total > MAX_VIDEO_BYTES)
                            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                                    "영상 파일이 80MB를 초과했습니다.");
                        phase = "temporary-file-write";
                        output.write(buffer, 0, n);
                    }
                    phase = "temporary-file-close";
                }
                if (total < 12) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "영상 파일 크기가 너무 작습니다.");
                phase = "mp4-header-validation";
                try (InputStream check = Files.newInputStream(tmp)) {
                    byte[] header = check.readNBytes(12);
                    if (header[4] != 'f' || header[5] != 't' || header[6] != 'y' || header[7] != 'p')
                        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                                "다운로드 받은 결과가 유효한 MP4 파일이 아닙니다.");
                }
                phase = "final-file-move";
                try { Files.move(tmp, target, StandardCopyOption.ATOMIC_MOVE); }
                catch (AtomicMoveNotSupportedException ex) { Files.move(tmp, target); }
                phase = "database-record";
                recordStored(job.id(), fileName, total);
            }
        } catch (ResponseStatusException ex) {
            recordSaveError(job.id(), "영상 생성은 완료됐으나 서버 저장 실패: " + ex.getReason());
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("AX video MP4 download interrupted: job={}, phase={}", job.id(), phase, ex);
            recordSaveError(job.id(), "영상 다운로드가 중단됐습니다.");
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "영상 다운로드가 중단됐습니다.", ex);
        } catch (IOException ex) {
            // Expose a safe stage and error TYPE for diagnosis, not the Gateway URL/API key.
            String category = switch (phase) {
                case "create-directory", "temporary-file-open", "temporary-file-write",
                        "temporary-file-close", "mp4-header-validation", "final-file-move" -> "로컬 파일 저장";
                default -> "Gateway 네트워크 다운로드";
            };
            String detail = category + " 실패 (" + phase + " / "
                    + ex.getClass().getSimpleName() + "). 기존 영상 저장을 다시 시도할 수 있습니다.";
            log.warn("AX video MP4 save failed: job={}, phase={}, exception={}",
                    job.id(), phase, ex.getClass().getSimpleName(), ex);
            recordSaveError(job.id(), detail);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, detail, ex);
        } finally {
            if (tmp != null) try { Files.deleteIfExists(tmp); } catch (IOException ignored) { }
            // Do not delete a successfully persisted final MP4.
            if (target != null && !isStored(job.id()))
                try { Files.deleteIfExists(target); } catch (IOException ignored) { }
        }
    }

    /**
     * Force refresh is for diagnostics of already failed jobs (including old PR #17 jobs).
     * It only GETs provider state: it does NOT generate another video or spend credits.
     */
    public Map<String, Object> status(long projectId, Long userId, long jobId, boolean refresh) {
        Job original = job(projectId, userId, jobId);
        if (!refresh && !"processing".equals(original.status())) return jobView(original);
        HttpResponse<String> response = request(authorized(operationUri(original, false))
                .header("Accept", "application/json").GET().build());
        JsonNode remote = jsonResponse(response, "영상 상태 확인");
        String provider = remote.path("status").asText("processing").toLowerCase();
        String status = switch (provider) {
            case "completed", "succeeded", "success" -> "completed";
            case "failed", "error", "cancelled" -> "failed";
            default -> "processing";
        };
        String message = "failed".equals(status) ? failureMessage(remote) : null;
        jdbc.update("""
                UPDATE ax_ai_video_jobs SET status=?,updated_at=NOW(6)
                WHERE id=? AND ax_project_id=? AND user_id=?
                """, status, jobId, projectId, userId);
        recordPoll(jobId, provider, message);
        Job current = job(projectId, userId, jobId);
        if ("completed".equals(status) && !isStored(jobId)) {
            try { storeVideo(current); }
            catch (ResponseStatusException ignored) { /* expose persisted error to UI, allow manual retry */ }
        }
        return jobView(current);
    }

    public Map<String, Object> save(long projectId, Long userId, long jobId) {
        Job job = job(projectId, userId, jobId);
        if (!"completed".equals(job.status()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Gateway가 영상 생성을 완료해야 저장할 수 있습니다.");
        storeVideo(job);
        return jobView(job);
    }

    Path savedPath(long projectId, Long userId, long jobId) {
        Job job = job(projectId,userId,jobId);
        if (!"completed".equals(job.status()) || !isStored(jobId)) throw new ResponseStatusException(HttpStatus.CONFLICT,"저장된 클립을 찾을 수 없어요.");
        Path path=videoDir().resolve(String.valueOf(resultRow(jobId).get("storage_name"))).normalize();
        if (!path.startsWith(videoDir()) || !Files.isRegularFile(path)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"클립 파일이 없어요.");
        return path;
    }

    public ResponseEntity<Resource> download(long projectId, Long userId, long jobId) {
        Job job = job(projectId, userId, jobId);
        if (!"completed".equals(job.status()) || !isStored(jobId))
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "아직 AX Studio에 MP4가 저장되지 않았습니다. 먼저 영상 저장 버튼을 눌러주세요.");
        String filename = String.valueOf(resultRow(job.id()).get("storage_name"));
        Path file = videoDir().resolve(filename).normalize();
        if (!file.startsWith(videoDir()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        try {
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("video/mp4"))
                    .contentLength(Files.size(file))
                    .header(HttpHeaders.CACHE_CONTROL, "no-store")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ax-studio-ai-video.mp4\"")
                    .body(new FileSystemResource(file));
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "저장된 MP4 파일을 읽을 수 없습니다.", ex);
        }
    }
}
