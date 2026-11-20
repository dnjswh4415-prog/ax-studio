package com.localfunding.instagram;

import com.localfunding.ax.service.AxYoutubeAuthService;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class InstagramUnifiedService {
    private final JdbcTemplate db;
    private final InstagramMetaClient meta;
    private final InstagramTokenCipher cipher;
    private final AxYoutubeAuthService projects;
    private final TransactionTemplate tx;
    private final Environment env;
    private final SecureRandom random = new SecureRandom();

    public record Authorization(String authorizationUrl, String state) {}
    public record ConnectionResult(long projectId, List<Long> accountIds) {}
    private record Pending(long project, long user, String config) {}
    private record Profile(String id, String username) {}

    public InstagramUnifiedService(JdbcTemplate db, InstagramMetaClient meta, InstagramTokenCipher cipher,
            AxYoutubeAuthService projects, TransactionTemplate tx, Environment env) {
        this.db = db;
        this.meta = meta;
        this.cipher = cipher;
        this.projects = projects;
        this.tx = tx;
        this.env = env;
    }

    private String setting(String key) { return env.getProperty("instagram." + key, ""); }
    private static boolean numeric(String value) { return value.matches("[0-9]{1,40}"); }

    private void configured() {
        if (!numeric(setting("meta-app-id")) || !numeric(setting("config-id")) || setting("meta-app-secret").isBlank()) {
            throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE, "Meta 앱 ID, 앱 시크릿과 통합 로그인 구성 ID를 설정해주세요.");
        }
        try {
            var uri = URI.create(setting("redirect-uri"));
            if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null
                    || uri.getQuery() != null || uri.getFragment() != null) throw new IllegalArgumentException();
        } catch (IllegalArgumentException ex) {
            throw InstagramMetaClient.failure(HttpStatus.SERVICE_UNAVAILABLE, "Meta에 등록한 HTTPS 콜백 주소를 설정해주세요.");
        }
        cipher.validate();
    }

    public Authorization authorize(long project, Long user) {
        projects.requireOwner(project, user);
        configured();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        db.update("DELETE FROM ax_instagram_oauth_states WHERE expires_at<=CURRENT_TIMESTAMP(6)");
        db.update("""
            INSERT INTO ax_instagram_oauth_states(state_hash,user_id,ax_project_id,config_id,expires_at)
            VALUES(?,?,?,?,CURRENT_TIMESTAMP(6)+INTERVAL 10 MINUTE)
            """, hash(state), user, project, setting("config-id"));
        return new Authorization("https://www.facebook.com/dialog/oauth?" + InstagramMetaClient.parameters(Map.of(
                "client_id", setting("meta-app-id"), "config_id", setting("config-id"),
                "redirect_uri", setting("redirect-uri"), "response_type", "code",
                "display", "popup", "prompt", "login", "state", state)), state);
    }

    // Bind the OAuth cookie on the public callback host, rather than localhost.
    public String launch(long project, Long user) {
        return Objects.requireNonNull(tx.execute(transaction -> {
            var authorization = authorize(project, user);
            db.update("UPDATE ax_instagram_oauth_states SET state_hash=? WHERE state_hash=?",
                    hash("launch:" + authorization.state()), hash(authorization.state()));
            return URI.create(setting("redirect-uri")).resolve("/api/instagram/oauth/launch").toString()
                    + "?ticket=" + authorization.state();
        }));
    }

    public Authorization redeemLaunch(String ticket) {
        configured();
        if (ticket == null || !ticket.matches("[A-Za-z0-9_-]{43}")) throw invalidState();
        return Objects.requireNonNull(tx.execute(transaction -> {
            var rows = db.query("""
                SELECT ax_project_id,user_id,config_id FROM ax_instagram_oauth_states
                WHERE state_hash=? AND expires_at>CURRENT_TIMESTAMP(6) FOR UPDATE
                """, (rs, i) -> new Pending(rs.getLong(1), rs.getLong(2), rs.getString(3)), hash("launch:" + ticket));
            if (rows.isEmpty() || !rows.getFirst().config().equals(setting("config-id"))) throw invalidState();
            db.update("DELETE FROM ax_instagram_oauth_states WHERE state_hash=?", hash("launch:" + ticket));
            var pending = rows.getFirst();
            return authorize(pending.project(), pending.user());
        }));
    }

    public ConnectionResult callback(String state, String cookie, String code, String error) {
        configured();
        if (state == null || !state.matches("[A-Za-z0-9_-]{43}") || cookie == null
                || !MessageDigest.isEqual(state.getBytes(StandardCharsets.UTF_8), cookie.getBytes(StandardCharsets.UTF_8))) {
            throw invalidState();
        }
        var pending = Objects.requireNonNull(tx.execute(transaction -> {
            var rows = db.query("""
                SELECT ax_project_id,user_id,config_id FROM ax_instagram_oauth_states
                WHERE state_hash=? AND expires_at>CURRENT_TIMESTAMP(6) FOR UPDATE
                """, (rs, i) -> new Pending(rs.getLong(1), rs.getLong(2), rs.getString(3)), hash(state));
            if (rows.isEmpty()) throw invalidState();
            db.update("DELETE FROM ax_instagram_oauth_states WHERE state_hash=?", hash(state));
            return rows.getFirst();
        }));
        if (!pending.config().equals(setting("config-id"))) throw invalidState();
        projects.requireOwner(pending.project(), pending.user());
        if (error != null || code == null || code.isBlank() || code.length() > 2048) {
            throw InstagramMetaClient.failure(HttpStatus.BAD_REQUEST, "Instagram 연결이 취소됐거나 인증이 실패했습니다.");
        }
        String access = meta.exchange(setting("meta-app-id"), setting("meta-app-secret"), code,
                setting("redirect-uri")).path("access_token").asText("");
        if (access.isBlank()) throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "Meta 인증 토큰을 받지 못했습니다.");
        var info = meta.inspect(setting("meta-app-id"), setting("meta-app-secret"), access);
        if (!info.path("is_valid").asBoolean() || !setting("meta-app-id").equals(info.path("app_id").asText())
                || !info.path("expires_at").isIntegralNumber() || !info.path("expires_at").canConvertToLong()) {
            throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "Meta 토큰 검증에 실패했습니다.");
        }
        long expiry = info.path("expires_at").asLong();
        if (expiry != 0 && expiry <= Instant.now().getEpochSecond()) {
            throw InstagramMetaClient.failure(HttpStatus.UNAUTHORIZED, "Meta 토큰이 만료되었습니다. 다시 연결해주세요.");
        }
        boolean basic = false, publish = false;
        for (var scope : info.path("scopes")) {
            basic |= "instagram_basic".equals(scope.asText());
            publish |= "instagram_content_publish".equals(scope.asText());
        }
        if (!basic) throw InstagramMetaClient.failure(HttpStatus.FORBIDDEN, "Instagram 프로필 조회 권한을 승인해주세요.");
        String business = id(meta.get("me", access, Map.of("fields", "client_business_id")), "client_business_id");
        var profiles = profiles(access);
        boolean canPublish = publish;
        Timestamp expires = expiry == 0 ? null : Timestamp.from(Instant.ofEpochSecond(expiry));
        return Objects.requireNonNull(tx.execute(transaction -> {
            projects.requireOwner(pending.project(), pending.user());
            var ids = new ArrayList<Long>();
            for (var profile : profiles) {
                String identity = pending.user() + ":" + pending.project() + ":" + profile.id();
                db.update("""
                    INSERT INTO ax_instagram_connections(user_id,ax_project_id,instagram_id,username,client_business_id,
                        config_id,access_token_encrypted,expires_at,can_publish,status)
                    VALUES(?,?,?,?,?,?,?,?,?,'CONNECTED')
                    ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),username=VALUES(username),
                        client_business_id=VALUES(client_business_id),config_id=VALUES(config_id),
                        access_token_encrypted=VALUES(access_token_encrypted),expires_at=VALUES(expires_at),
                        can_publish=VALUES(can_publish),status='CONNECTED',updated_at=CURRENT_TIMESTAMP(6)
                    """, pending.user(), pending.project(), profile.id(), profile.username(), business, pending.config(),
                    cipher.encrypt(access, identity), expires, canPublish);
                ids.add(db.queryForObject("SELECT id FROM ax_instagram_connections WHERE ax_project_id=? AND instagram_id=?",
                        Long.class, pending.project(), profile.id()));
            }
            return new ConnectionResult(pending.project(), ids);
        }));
    }

    private List<Profile> profiles(String access) {
        var result = new TreeMap<String, Profile>();
        var query = new HashMap<>(Map.of("fields", "id,username", "limit", "100"));
        var cursors = new HashSet<String>();
        for (int page = 0; page < 20; page++) {
            var body = meta.get("me/assigned_instagram_accounts", access, query);
            if (!body.path("data").isArray()) throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "공유된 계정 목록이 올바르지 않습니다.");
            for (var item : body.path("data")) {
                String external = id(item, "id"), name = item.path("username").asText("");
                if (!name.matches("[A-Za-z0-9._]{1,100}")) {
                    throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "Instagram 계정 이름을 확인하지 못했습니다.");
                }
                result.put(external, new Profile(external, name));
            }
            var paging = body.path("paging");
            if (paging.path("next").asText("").isBlank()) {
                if (result.isEmpty()) throw InstagramMetaClient.failure(HttpStatus.FORBIDDEN, "로그인에서 공유할 Professional Instagram 계정을 선택해주세요.");
                return List.copyOf(result.values());
            }
            String after = paging.path("cursors").path("after").asText("");
            if (after.isBlank() || after.length() > 2048 || !cursors.add(after)) break;
            // Only the cursor is used. Meta's next URL is never followed.
            query.put("after", after);
        }
        throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "공유된 Instagram 계정을 모두 조회하지 못했습니다.");
    }

    public List<Map<String, Object>> accounts(long project, Long user) {
        projects.requireOwner(project, user);
        return db.queryForList("""
            SELECT id,instagram_id AS instagramId,username,expires_at AS expiresAt,can_publish AS canPublish,updated_at AS updatedAt,
                CASE WHEN status='CONNECTED' AND expires_at<=CURRENT_TIMESTAMP(6) THEN 'EXPIRED' ELSE status END AS status
            FROM ax_instagram_connections WHERE ax_project_id=? AND user_id=? ORDER BY id
            """, project, user);
    }

    public Map<String, Object> capabilities(long project, Long user) {
        var items = accounts(project, user);
        boolean connected = items.stream().anyMatch(item -> "CONNECTED".equals(item.get("status")));
        boolean publish = items.stream().anyMatch(item -> "CONNECTED".equals(item.get("status"))
                && (Boolean.TRUE.equals(item.get("canPublish")) || item.get("canPublish") instanceof Number n && n.intValue() == 1));
        return Map.of("login", "UNIFIED", "connected", connected, "accountCount", items.size(),
                "publishPermission", publish, "accounts", items);
    }

    public void disconnect(long project, Long user, Long account) {
        projects.requireOwner(project, user);
        String sql = """
            UPDATE ax_instagram_connections SET access_token_encrypted=NULL,status='DISCONNECTED',can_publish=FALSE,
                updated_at=CURRENT_TIMESTAMP(6) WHERE ax_project_id=? AND user_id=?
            """;
        if (account == null) db.update(sql, project, user);
        else if (db.update(sql + " AND id=?", project, user, account) == 0) {
            throw InstagramMetaClient.failure(HttpStatus.NOT_FOUND, "연결된 계정을 찾을 수 없습니다.");
        }
    }

    private static String id(JsonNode item, String field) {
        String value = item.path(field).asText("");
        if (!numeric(value)) throw InstagramMetaClient.failure(HttpStatus.BAD_GATEWAY, "Meta 계정 ID를 확인하지 못했습니다.");
        return value;
    }

    private static RuntimeException invalidState() {
        return InstagramMetaClient.failure(HttpStatus.BAD_REQUEST, "인증 요청이 만료됐거나 이미 사용됐습니다.");
    }

    private static String hash(String text) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8))); }
        catch (NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }
}
