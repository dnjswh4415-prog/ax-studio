package com.localfunding.ax.service;

import com.localfunding.auth.dto.LoginRequest;
import com.localfunding.auth.service.AuthService;
import com.localfunding.user.dto.UserCreateRequest;
import com.localfunding.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.*;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(named = "AX_DETAIL_HTTP_TEST", matches = "true")
class AxCoachmarkIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired UserService users;
    @Autowired AuthService auth;
    @Autowired JsonMapper json;
    @LocalServerPort int port;
    private final HttpClient http = HttpClient.newHttpClient();

    record Account(long id, String email, String token) {}

    private Account account() {
        String email = "coachmark-" + UUID.randomUUID() + "@example.test";
        long id = users.createUser(new UserCreateRequest(email, "coachmark-qa-password", "Coachmark QA", "01012345678")).id();
        return new Account(id, email, auth.login(new LoginRequest(email, "coachmark-qa-password")).accessToken());
    }

    private HttpResponse<String> call(String method, String suffix, String token) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/ax/coachmarks" + suffix));
        if (token != null) request.header("Authorization", "Bearer " + token);
        return http.send(request.method(method, HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void historySurvivesLoginAndIsIsolatedAndIdempotent() throws Exception {
        var migration = new ResourceDatabasePopulator(new ClassPathResource("db/coachmarks.sql"));
        migration.execute(db.getDataSource());
        migration.execute(db.getDataSource());
        Account first = account(), second = account();
        assertEquals(401, call("GET", "", null).statusCode());
        assertEquals(401, call("PUT", "/product", null).statusCode());
        var empty = call("GET", "", first.token());
        assertEquals(200, empty.statusCode(), empty.body());
        assertTrue(json.readTree(empty.body()).isEmpty());
        assertEquals(400, call("PUT", "/unknown", first.token()).statusCode());
        assertEquals(204, call("PUT", "/product", first.token()).statusCode());
        var timestamp = db.queryForObject("SELECT seen_at FROM ax_coachmark_history WHERE user_id=? AND guide_key='product'",
                java.time.LocalDateTime.class, first.id());
        assertNotNull(timestamp);
        assertEquals(204, call("PUT", "/product", first.token()).statusCode());
        assertEquals(timestamp, db.queryForObject("SELECT seen_at FROM ax_coachmark_history WHERE user_id=? AND guide_key='product'",
                java.time.LocalDateTime.class, first.id()));
        assertEquals(204, call("PUT", "/brand", first.token()).statusCode());
        assertEquals(204, call("PUT", "/coach_intro", first.token()).statusCode());
        assertEquals(204, call("PUT", "/coach_intro", first.token()).statusCode());

        String newLogin = auth.login(new LoginRequest(first.email(), "coachmark-qa-password")).accessToken();
        var loaded = call("GET", "", newLogin);
        assertEquals(200, loaded.statusCode(), loaded.body());
        assertEquals(json.readTree("[\"brand\",\"coach_intro\",\"product\"]"), json.readTree(loaded.body()));
        assertTrue(loaded.headers().firstValue("Cache-Control").orElse("").contains("no-store"));
        assertTrue(json.readTree(call("GET", "?userId=" + first.id(), second.token()).body()).isEmpty());
        assertEquals(204, call("PUT", "/shipping?userId=" + first.id(), second.token()).statusCode());
        assertEquals(json.readTree("[\"shipping\"]"), json.readTree(call("GET", "", second.token()).body()));
        assertEquals(3, db.queryForObject("SELECT COUNT(*) FROM ax_coachmark_history WHERE user_id=?", Integer.class, first.id()));
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM ax_coachmark_history WHERE user_id=?", Integer.class, second.id()));
    }
}
