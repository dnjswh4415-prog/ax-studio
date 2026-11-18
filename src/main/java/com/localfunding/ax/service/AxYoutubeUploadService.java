package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 실제 YouTube Data API 영상 게시. 성공 응답에 video.id가 있을 때만 완료 처리. */
@Service
public class AxYoutubeUploadService {
    private final AxYoutubeAuthService auth;
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(20))
            .followRedirects(HttpClient.Redirect.NEVER).build();

    public AxYoutubeUploadService(AxYoutubeAuthService auth, JdbcTemplate jdbc, JsonMapper json) {
        this.auth = auth;
        this.jdbc = jdbc;
        this.json = json;
    }

    public Map<String, Object> upload(long projectId, Long userId, MultipartFile video,
             MultipartFile thumbnail, String title, String description, String tags, String privacy,
             boolean madeForKids, String publishAt) {
        auth.requireOwner(projectId, userId);
        if (video == null || video.isEmpty() || video.getSize() > 2_000_000_000L ||
            video.getContentType() == null || !video.getContentType().startsWith("video/")) {
            throw bad("2GB 이하의 MP4 또는 MOV 등 동영상 파일을 선택해주세요.");
        }
        if (title == null || title.isBlank() || title.length() > 100 ||
                title.contains("<") || title.contains(">")) throw bad("제목은 1~100자로 입력해주세요.");
        if (description == null || description.getBytes(StandardCharsets.UTF_8).length > 5000
                || description.contains("<") || description.contains(">")) {
            throw bad("설명은 UTF-8 기준 5,000바이트 이하로 입력해주세요.");
        }
        if (!List.of("private", "public", "unlisted").contains(privacy))
            throw bad("공개, 일부 공개, 비공개를 선택해주세요.");
        if (thumbnail != null && !thumbnail.isEmpty() &&
                (thumbnail.getSize() > 2_000_000L ||
                !List.of("image/jpeg", "image/png").contains(thumbnail.getContentType()))) {
            throw bad("썸네일은 2MB 이하의 JPG 또는 PNG여야 합니다.");
        }
        List<String> cleanTags = new ArrayList<>();
        if (tags != null) for (String raw : tags.split(",")) {
            String tag = raw.trim().replaceFirst("^#", "");
            if (!tag.isBlank() && cleanTags.size() < 15) cleanTags.add(tag);
        }
        Instant publishTime = null;
        if (publishAt != null && !publishAt.isBlank()) {
            try { publishTime = Instant.parse(publishAt); }
            catch (DateTimeParseException ex) { throw bad("예약 시간은 올바른 ISO-8601 UTC 형식이어야 합니다."); }
            if (!publishTime.isAfter(Instant.now().plusSeconds(120)))
                throw bad("예약 게시 시간은 현재 시각보다 최소 2분 뒤여야 합니다.");
            if (!"private".equals(privacy))
                throw bad("YouTube 예약 게시에는 비공개 설정이 필요합니다.");
        }
        String bearer = auth.accessForUpload(projectId, userId);
        Map<String, Object> statusData = new LinkedHashMap<>();
        statusData.put("privacyStatus", privacy);
        statusData.put("selfDeclaredMadeForKids", madeForKids);
        if (publishTime != null) statusData.put("publishAt", publishTime.toString());
        Map<String, Object> metadata = Map.of(
                "snippet", Map.of("title", title.trim(), "description", description,
                        "categoryId", "22", "tags", cleanTags),
                "status", statusData
        );

        Path tempVideo = null;
        Path tempThumbnail = null;
        try {
            tempVideo = Files.createTempFile("ax-yt-video-", ".tmp");
            try (var in = video.getInputStream()) {
                Files.copy(in, tempVideo, StandardCopyOption.REPLACE_EXISTING);
            }
            HttpRequest init = HttpRequest.newBuilder(
                    URI.create("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"))
                    .timeout(Duration.ofSeconds(90))
                    .header("Authorization", "Bearer " + bearer)
                    .header("Content-Type", "application/json; charset=UTF-8")
                    .header("X-Upload-Content-Type", video.getContentType())
                    .header("X-Upload-Content-Length", Long.toString(Files.size(tempVideo)))
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(metadata)))
                    .build();
            HttpResponse<String> started = http.send(init, HttpResponse.BodyHandlers.ofString());
            if (started.statusCode() / 100 != 2)
                throw server("YouTube 업로드 준비 실패 (HTTP " + started.statusCode() + ")");
            String location = started.headers().firstValue("Location").orElse("");
            if (location.isBlank()) throw server("YouTube 업로드 주소를 받지 못했습니다.");
            URI uploadUrl = URI.create(location);
            if (!"https".equals(uploadUrl.getScheme()) || uploadUrl.getHost() == null ||
                    !(uploadUrl.getHost().equals("www.googleapis.com") ||
                      uploadUrl.getHost().endsWith(".googleapis.com"))) {
                throw server("YouTube 업로드 주소 검증에 실패했습니다.");
            }
            HttpRequest media = HttpRequest.newBuilder(uploadUrl).timeout(Duration.ofMinutes(45))
                    .header("Content-Type", video.getContentType())
                    .PUT(HttpRequest.BodyPublishers.ofFile(tempVideo)).build();
            HttpResponse<String> result = http.send(media, HttpResponse.BodyHandlers.ofString());
            if (result.statusCode() / 100 != 2)
                throw server("YouTube 영상 전송 실패 (HTTP " + result.statusCode() + ")");
            String videoId = json.readTree(result.body()).path("id").asText("");
            if (!videoId.matches("[A-Za-z0-9_-]{6,64}"))
                throw server("YouTube에서 영상 ID를 반환하지 않았습니다.");
            jdbc.update("""
                    INSERT INTO ax_youtube_uploads
                    (ax_project_id,user_id,youtube_video_id,title,privacy_status)
                    VALUES (?,?,?,?,?)
                    """, projectId, userId, videoId, title.trim(), privacy);
            String warning = "";
            if (thumbnail != null && !thumbnail.isEmpty()) {
                tempThumbnail = Files.createTempFile("ax-yt-thumb-", ".tmp");
                try (var in = thumbnail.getInputStream()) {
                    Files.copy(in, tempThumbnail, StandardCopyOption.REPLACE_EXISTING);
                }
                HttpRequest cover = HttpRequest.newBuilder(URI.create(
                        "https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=" +
                        URLEncoder.encode(videoId, StandardCharsets.UTF_8)))
                        .timeout(Duration.ofMinutes(2))
                        .header("Authorization", "Bearer " + bearer)
                        .header("Content-Type", thumbnail.getContentType())
                        .POST(HttpRequest.BodyPublishers.ofFile(tempThumbnail)).build();
                HttpResponse<String> coverResult = http.send(cover, HttpResponse.BodyHandlers.ofString());
                if (coverResult.statusCode() / 100 != 2) {
                    warning = "영상은 게시됐지만 썸네일 설정에 실패했어요. YouTube Studio에서 확인해주세요.";
                }
            }
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("videoId", videoId);
            response.put("videoUrl", "https://www.youtube.com/watch?v=" + videoId);
            response.put("privacy", privacy);
            if (publishTime != null) response.put("publishAt", publishTime.toString());
            response.put("warning", warning);
            return response;
        } catch (ResponseStatusException ex) { throw ex; }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw server("YouTube 업로드 요청이 중단됐습니다.");
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "영상 전송 중 오류가 발생했습니다.", ex);
        } finally {
            delete(tempVideo);
            delete(tempThumbnail);
        }
    }

    private static void delete(Path file) {
        if (file != null) try { Files.deleteIfExists(file); } catch (IOException ignored) { }
    }
    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
    private static ResponseStatusException server(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, msg);
    }
}
