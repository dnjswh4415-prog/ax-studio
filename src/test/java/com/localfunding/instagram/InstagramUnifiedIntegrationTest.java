package com.localfunding.instagram;

import com.localfunding.ax.dto.AxGoalRequest;
import com.localfunding.ax.service.AxGoalService;
import com.localfunding.user.dto.UserCreateRequest;
import com.localfunding.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.net.URI;
import java.net.http.*;
import org.springframework.boot.test.web.server.LocalServerPort;
import com.localfunding.auth.service.AuthService;
import com.localfunding.auth.dto.LoginRequest;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "instagram.meta-app-id=12345", "instagram.meta-app-secret=test-secret", "instagram.config-id=67890",
    "instagram.redirect-uri=https://ax.example.test/api/instagram/oauth/callback",
    "instagram.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
})
@EnabledIfEnvironmentVariable(named = "AX_INSTAGRAM_TEST", matches = "true")
class InstagramUnifiedIntegrationTest {
    @Autowired InstagramUnifiedService service;
    @Autowired InstagramTokenCipher cipher;
    @Autowired JdbcTemplate db;
    @Autowired UserService users;
    @Autowired AxGoalService goals;
    @Autowired JsonMapper json;
    @MockitoBean InstagramMetaClient meta;
    @LocalServerPort int port;
    @Autowired AuthService authService;

    @Test
    void httpAuthorizationLaunchAndCancellationKeepCookieOnCallbackHost() throws Exception {
        long owner = user();
        long project = goals.save(owner, new AxGoalRequest(null, AxGoalRequest.GoalType.ONLINE_FUNDING, "FUNDING")).projectId();
        String email = db.queryForObject("SELECT email FROM users WHERE id=?", String.class, owner);
        String token = authService.login(new LoginRequest(email, "qa-password-2026")).accessToken();
        var http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();
        String root = "http://localhost:" + port;
        var start = http.send(HttpRequest.newBuilder(URI.create(root + "/api/ax/projects/" + project + "/instagram/authorize"))
                .header("Authorization", "Bearer " + token).POST(HttpRequest.BodyPublishers.noBody()).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(200, start.statusCode());
        assertTrue(start.headers().firstValue("Set-Cookie").isEmpty());
        var launch = URI.create(json.readTree(start.body()).path("authorizationUrl").asText());
        assertEquals("ax.example.test", launch.getHost());
        var redirect = http.send(HttpRequest.newBuilder(URI.create(root + launch.getRawPath() + "?" + launch.getRawQuery())).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(302, redirect.statusCode());
        var metaUrl = URI.create(redirect.headers().firstValue("Location").orElseThrow());
        assertEquals("www.facebook.com", metaUrl.getHost());
        String setCookie = redirect.headers().firstValue("Set-Cookie").orElseThrow();
        assertTrue(setCookie.contains("Secure"));
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("SameSite=Lax"));
        assertTrue(setCookie.contains("Path=/api/instagram/oauth/callback"));
        String cookie = setCookie.split(";", 2)[0];
        String state = cookie.substring("ax_instagram_state=".length());
        assertTrue(metaUrl.getQuery().contains("state=" + state));
        var cancelled = http.send(HttpRequest.newBuilder(URI.create(root + "/api/instagram/oauth/callback?state=" + state + "&error=access_denied"))
                .header("Cookie", cookie).header("Accept", "text/html").build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(400, cancelled.statusCode());
        assertTrue(cancelled.body().contains("취소"));
        assertTrue(cancelled.headers().firstValue("Content-Type").orElseThrow().startsWith("text/html"));
        assertEquals("no-referrer", cancelled.headers().firstValue("Referrer-Policy").orElseThrow());
        var replay = http.send(HttpRequest.newBuilder(URI.create(root + launch.getRawPath() + "?" + launch.getRawQuery())).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(400, replay.statusCode());
        var noLogin = http.send(HttpRequest.newBuilder(URI.create(root + "/api/ax/projects/" + project + "/instagram/status")).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(401, noLogin.statusCode());
    }

    @Test
    void unifiedConnectionValidatesStateAndPersistsAllAssignedAccountsWithEncryptedTokens() {
        long user = user();
        long project = goals.save(user, new AxGoalRequest(null, AxGoalRequest.GoalType.ONLINE_FUNDING, "FUNDING")).projectId();
        var start = service.authorize(project, user);
        URI url = URI.create(start.authorizationUrl());
        assertEquals("www.facebook.com", url.getHost());
        assertTrue(url.getQuery().contains("config_id=67890"));
        assertFalse(url.getQuery().contains("scope="));
        assertThrows(ResponseStatusException.class, () -> service.callback(start.state(), "other-browser", "code", null));
        when(meta.exchange("12345", "test-secret", "code", "https://ax.example.test/api/instagram/oauth/callback"))
                .thenReturn(node("{\"access_token\":\"test-access-token\"}"));
        when(meta.inspect("12345", "test-secret", "test-access-token")).thenReturn(node("""
            {"app_id":"12345","is_valid":true,"expires_at":0,"scopes":["instagram_basic","instagram_content_publish"]}
            """));
        when(meta.get("me", "test-access-token", Map.of("fields", "client_business_id")))
                .thenReturn(node("{\"client_business_id\":\"456\"}"));
        when(meta.get(eq("me/assigned_instagram_accounts"), eq("test-access-token"), anyMap())).thenAnswer(call -> {
            Map<String, String> params = call.getArgument(2);
            return params.containsKey("after")
                ? node("{\"data\":[{\"id\":\"222\",\"username\":\"second\"}]}")
                : node("""
                    {"data":[{"id":"111","username":"first"}],
                      "paging":{"next":"https://untrusted.example/","cursors":{"after":"second-page"}}}
                    """);
        });
        var connected = service.callback(start.state(), start.state(), "code", null);
        assertEquals(2, connected.accountIds().size());
        var status = service.capabilities(project, user);
        assertEquals(true, status.get("connected"));
        assertEquals(true, status.get("publishPermission"));
        var rows = service.accounts(project, user);
        assertEquals(2, rows.size());
        assertNull(rows.getFirst().get("expiresAt"));
        assertFalse(rows.getFirst().containsKey("access_token_encrypted"));
        var saved = db.queryForMap("SELECT * FROM ax_instagram_connections WHERE id=?", connected.accountIds().getFirst());
        String encrypted = (String) saved.get("access_token_encrypted");
        assertNotEquals("test-access-token", encrypted);
        assertEquals("test-access-token", cipher.decrypt(encrypted, user + ":" + project + ":111"));
        assertThrows(ResponseStatusException.class, () -> cipher.decrypt(encrypted, "wrong-owner"));
        assertThrows(ResponseStatusException.class, () -> service.callback(start.state(), start.state(), "code", null));
        assertThrows(ResponseStatusException.class, () -> service.accounts(project, user()));

        var reconnect = service.authorize(project, user);
        service.callback(reconnect.state(), reconnect.state(), "code", null);
        assertEquals(2, service.accounts(project, user).size());
        db.update("UPDATE ax_instagram_connections SET expires_at=CURRENT_TIMESTAMP(6)-INTERVAL 1 DAY WHERE ax_project_id=?", project);
        assertEquals(false, service.capabilities(project, user).get("connected"));
        service.disconnect(project, user, null);
        assertEquals(0, db.queryForObject("SELECT COUNT(*) FROM ax_instagram_connections WHERE ax_project_id=? AND access_token_encrypted IS NOT NULL", Integer.class, project));
    }

    @Test
    void publicHostLaunchUsesSingleUseTicketSeparateFromCallbackState() {
        long owner = user();
        long project = goals.save(owner, new AxGoalRequest(null, AxGoalRequest.GoalType.ONLINE_FUNDING, "FUNDING")).projectId();
        String launch = service.launch(project, owner);
        URI uri = URI.create(launch);
        assertEquals("https", uri.getScheme());
        assertEquals("ax.example.test", uri.getHost());
        assertEquals("/api/instagram/oauth/launch", uri.getPath());
        String ticket = uri.getQuery().substring("ticket=".length());
        assertThrows(ResponseStatusException.class, () -> service.callback(ticket, ticket, "code", null));
        var auth = service.redeemLaunch(ticket);
        assertNotEquals(ticket, auth.state());
        assertEquals("www.facebook.com", URI.create(auth.authorizationUrl()).getHost());
        assertThrows(ResponseStatusException.class, () -> service.redeemLaunch(ticket));
        assertThrows(ResponseStatusException.class, () -> service.redeemLaunch(auth.state()));
        var cancelled = assertThrows(ResponseStatusException.class,
                () -> service.callback(auth.state(), auth.state(), null, "access_denied"));
        assertTrue(cancelled.getReason().contains("취소"));
        assertThrows(ResponseStatusException.class, () -> service.callback(auth.state(), auth.state(), "code", null));
        String expired = URI.create(service.launch(project, owner)).getQuery().substring("ticket=".length());
        db.update("UPDATE ax_instagram_oauth_states SET expires_at=CURRENT_TIMESTAMP(6)-INTERVAL 1 DAY WHERE ax_project_id=?", project);
        assertThrows(ResponseStatusException.class, () -> service.redeemLaunch(expired));
        assertThrows(ResponseStatusException.class, () -> service.launch(project, user()));
        assertTrue(service.accounts(project, owner).isEmpty());
    }

    @Test
    void cancelledExpiredAndWrongAppRequestsDoNotSaveConnections() {
        long user = user();
        long project = goals.save(user, new AxGoalRequest(null, AxGoalRequest.GoalType.ONLINE_FUNDING, "FUNDING")).projectId();
        var cancel = service.authorize(project, user);
        assertThrows(ResponseStatusException.class, () -> service.callback(cancel.state(), cancel.state(), null, "access_denied"));
        assertThrows(ResponseStatusException.class, () -> service.callback(cancel.state(), cancel.state(), "code", null));
        var expired = service.authorize(project, user);
        db.update("UPDATE ax_instagram_oauth_states SET expires_at=CURRENT_TIMESTAMP(6)-INTERVAL 1 DAY WHERE ax_project_id=?", project);
        assertThrows(ResponseStatusException.class, () -> service.callback(expired.state(), expired.state(), "code", null));
        var wrong = service.authorize(project, user);
        when(meta.exchange(anyString(), anyString(), anyString(), anyString())).thenReturn(node("{\"access_token\":\"wrong\"}"));
        when(meta.inspect(anyString(), anyString(), anyString())).thenReturn(node("""
            {"is_valid":true,"app_id":"999","expires_at":0,"scopes":["instagram_basic"]}
            """));
        assertThrows(ResponseStatusException.class, () -> service.callback(wrong.state(), wrong.state(), "code", null));
        assertTrue(service.accounts(project, user).isEmpty());
    }

    private long user() {
        return users.createUser(new UserCreateRequest("ig-unified-" + UUID.randomUUID() + "@example.test",
                "qa-password-2026", "Instagram QA", "01012345678")).id();
    }

    private JsonNode node(String value) { return json.readTree(value); }
}
