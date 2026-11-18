package com.localfunding.ax.service;

import org.springframework.core.env.Environment;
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
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;

/**
 * School API Gateway: image-referenced 15-second 720p video.
 * Only the configured server-side model/base/key are used; never accept arbitrary URLs from a client.
 * The gateway reference documents ONE input image. AX Studio keeps up to five photos in the
 * browser, with one selected lead photo sent to the gateway until multi-reference support is proven.
 */
@Service
public class AxOmniVideoService {
    private static final int SECONDS = 15;
    private static final String RESOLUTION = "720p";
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
        referenceBase();
    }

    public Map<String, Object> config(long projectId, Long userId) {
        auth.requireOwner(projectId, userId);
        boolean ready = !key().isBlank() && !model().isBlank()
                && !setting("school-ai.gateway-base-url").isBlank()
                && !setting("school-ai.public-origin").isBlank();
        return Map.of("enabled", ready, "durationSeconds", SECONDS, "resolution", RESOLUTION,
                "maxPhotos", 5, "gatewayReferenceImages", 1,
                "message", ready ? "학교 AI API가 설정됐어요. 생성 시 학교 크레딧이 차감될 수 있어요."
                        : "API 키·학교 Gateway 주소·영상 모델 ID·공개 HTTPS 주소 설정이 필요해요.");
    }

    private Path privateDir() {
        String path = setting("school-ai.private-upload-dir");
        return Path.of(path.isEmpty() ? "./private-ai-images" : path).toAbsolutePath().normalize();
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
        if (response.statusCode() / 100 != 2)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    action + " 실패 (학교 Gateway HTTP " + response.statusCode()
                            + "). 모델 허용 여부와 요청 형식을 확인해주세요.");
        try { return json.readTree(response.body()); }
        catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "학교 Gateway 응답을 해석할 수 없습니다.", ex);
        }
    }

    public Map<String, Object> start(long projectId, Long userId, MultipartFile leadPhoto,
                                     String prompt, String aspectRatio) {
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
        String referenceUrl = saveReference(projectId, userId.longValue(), leadPhoto);
        Map<String, Object> body = Map.of(
                "model", model(), "prompt", prompt,
                "parameters", Map.of("duration", SECONDS, "resolution", RESOLUTION,
                        "aspect_ratio", aspectRatio),
                "input_urls", List.of(referenceUrl));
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
            statement.setInt(9, SECONDS);
            return statement;
        }, holder);
        Number id = holder.getKey();
        if (id == null) throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "영상 작업 ID를 저장하지 못했습니다.");
        return Map.of("id", id.longValue(), "status", "processing",
                "durationSeconds", SECONDS, "resolution", RESOLUTION);
    }

    private record Job(long id, String operation, String model, String status) {}
    private Job job(long projectId, Long userId, long jobId) {
        auth.requireOwner(projectId, userId);
        List<Job> rows = jdbc.query("""
                SELECT id,operation_id,model,status FROM ax_ai_video_jobs
                WHERE id=? AND ax_project_id=? AND user_id=?
                """, (rs,i) -> new Job(rs.getLong(1),rs.getString(2),rs.getString(3),rs.getString(4)),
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
                SELECT id FROM ax_ai_video_jobs WHERE ax_project_id=? AND user_id=? ORDER BY id DESC LIMIT 1
                """, (rs,i) -> rs.getLong(1), projectId, userId);
        return ids.isEmpty() ? Map.of("found", false) : Map.of("found", true, "jobId", ids.get(0));
    }

    public Map<String, Object> status(long projectId, Long userId, long jobId) {
        Job job = job(projectId, userId, jobId);
        if (!"processing".equals(job.status()))
            return Map.of("id", job.id(), "status", job.status(), "resolution", RESOLUTION,
                    "durationSeconds", SECONDS);
        HttpResponse<String> response = request(authorized(operationUri(job, false)).GET().build());
        JsonNode remote = jsonResponse(response, "영상 상태 확인");
        String provider = remote.path("status").asText("processing").toLowerCase();
        String status = switch (provider) {
            case "completed", "succeeded", "success" -> "completed";
            case "failed", "error", "cancelled" -> "failed";
            default -> "processing";
        };
        if (!"processing".equals(status)) {
            jdbc.update("""
                    UPDATE ax_ai_video_jobs SET status=?,updated_at=NOW(6)
                    WHERE id=? AND ax_project_id=? AND user_id=?
                    """, status, jobId, projectId, userId);
        }
        return Map.of("id", jobId, "status", status, "resolution", RESOLUTION,
                "durationSeconds", SECONDS);
    }

    public ResponseEntity<byte[]> download(long projectId, Long userId, long jobId) {
        Job job = job(projectId, userId, jobId);
        if (!"completed".equals(job.status()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "영상 생성 완료 후 내려받을 수 있어요.");
        try {
            HttpRequest request = authorized(operationUri(job, true))
                    .header("Accept", "video/mp4").GET().build();
            HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            if (response.statusCode() / 100 != 2) {
                response.body().close();
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "학교 Gateway 영상 다운로드 실패 (HTTP " + response.statusCode() + ").");
            }
            String mime = response.headers().firstValue("Content-Type").orElse("");
            if (!mime.contains("video/mp4") && !mime.contains("application/octet-stream")) {
                response.body().close();
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Gateway가 MP4가 아닌 응답을 반환했습니다. 다운로드 규격을 확인해주세요.");
            }
            try (InputStream body = response.body()) {
                byte[] bytes = body.readNBytes(MAX_VIDEO_BYTES + 1);
                if (bytes.length > MAX_VIDEO_BYTES)
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                            "생성 영상이 80MB를 초과했습니다. 별도 영상 저장소 연결이 필요합니다.");
                return ResponseEntity.ok().contentType(MediaType.parseMediaType("video/mp4"))
                        .header(HttpHeaders.CACHE_CONTROL, "no-store")
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ax-studio-ai-video.mp4\"")
                        .body(bytes);
            }
        } catch (ResponseStatusException ex) { throw ex; }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "영상 다운로드가 중단됐습니다.", ex);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "영상 다운로드 연결 오류.", ex);
        }
    }
}
