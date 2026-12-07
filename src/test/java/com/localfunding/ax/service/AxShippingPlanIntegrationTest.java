package com.localfunding.ax.service;

import com.localfunding.auth.dto.LoginRequest;
import com.localfunding.auth.service.AuthService;
import com.localfunding.ax.dto.AxGoalRequest;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.*;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(named = "AX_SHIPPING_TEST", matches = "true")
class AxShippingPlanIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired UserService users;
    @Autowired AuthService auth;
    @Autowired AxGoalService goals;
    @Autowired AxSalesPlanService salesPlans;
    @Autowired JsonMapper json;
    @LocalServerPort int port;
    final HttpClient http = HttpClient.newHttpClient();

    record Fixture(long project, String token) {}
    private Fixture fixture() {
        String email = "shipping-" + UUID.randomUUID() + "@example.test";
        long user = users.createUser(new UserCreateRequest(email, "shipping-qa-password", "Shipping QA", "01012345678")).id();
        long project = goals.save(user, new AxGoalRequest(null, AxGoalRequest.GoalType.ONLINE_FUNDING, "FUNDING")).projectId();
        db.update("""
            INSERT INTO ax_sales_plans(ax_project_id,unit_cost,production_quantity,expected_sales,unit_price,
                shipping_cost,shipping_charged,fixed_cost,sales_fee_percent,status,confirmed_at)
            VALUES(?,1000,100,90,2000,3000,3000,0,3,'CONFIRMED',CURRENT_TIMESTAMP(6))
            """, project);
        return new Fixture(project, auth.login(new LoginRequest(email, "shipping-qa-password")).accessToken());
    }

    private HttpResponse<String> call(Fixture fixture, String method, String suffix, String body, String token) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/ax/projects/" + fixture.project() + "/shipping-plan" + suffix));
        if (token != null) request.header("Authorization", "Bearer " + token);
        if (body != null) request.header("Content-Type", "application/json");
        request.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String inputs(int capacity) {
        return """
            {"productionMethod":"직접 제작","productionStartDate":"2026-12-01","dailyCapacity":%d,
             "bufferDays":2,"packingDays":1,"sampleQuantity":2,"defectQuantity":3}
            """.formatted(capacity);
    }

    @Test
    void migrationAndFullShippingApiFlowWorkAfterRepeatedSchemaInitialization() throws Exception {
        var migration = new ResourceDatabasePopulator(new ClassPathResource("db/shipping-plan.sql"));
        migration.execute(db.getDataSource());
        migration.execute(db.getDataSource());
        Fixture f = fixture();
        assertEquals(404, call(f, "GET", "", null, f.token()).statusCode());
        assertEquals(200, call(f, "POST", "/calculate", inputs(10), f.token()).statusCode());
        var saved = call(f, "PUT", "", inputs(10), f.token());
        assertEquals(200, saved.statusCode(), saved.body());
        assertEquals("DRAFT", json.readTree(saved.body()).path("status").asText());
        assertFalse(json.readTree(saved.body()).path("salesPlanChanged").asBoolean(),saved.body());
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM ax_shipping_plans sh JOIN ax_sales_plans sa ON sa.ax_project_id=sh.ax_project_id WHERE sh.ax_project_id=? AND sh.sales_updated_at_snapshot=sa.updated_at", Integer.class, f.project()), "Snapshot must preserve the exact MySQL DATETIME(6) value");
        var loaded = call(f, "GET", "", null, f.token());
        assertEquals(200, loaded.statusCode());
        assertEquals(10, json.readTree(loaded.body()).path("inputs").path("dailyCapacity").asInt());
        assertFalse(json.readTree(loaded.body()).path("salesPlanChanged").asBoolean(),loaded.body());
        assertEquals(200, call(f, "PUT", "", inputs(20), f.token()).statusCode());
        assertEquals(1, db.queryForObject("SELECT COUNT(*) FROM ax_shipping_plans WHERE ax_project_id=?", Integer.class, f.project()));
        var confirmed = call(f, "POST", "/confirm", null, f.token());
        assertEquals(200, confirmed.statusCode(), confirmed.body());
        assertEquals("CONFIRMED", json.readTree(confirmed.body()).path("status").asText());
        JsonNode restored = json.readTree(call(f, "GET", "", null, f.token()).body());
        assertEquals("CONFIRMED", restored.path("status").asText());
        assertEquals(20, restored.path("inputs").path("dailyCapacity").asInt());
    }

    @Test
    void unchangedSalesSaveAndConfirmPreserveExistingShippingApproval() throws Exception {
        Fixture f = fixture();
        long userId = db.queryForObject("SELECT user_id FROM ax_projects WHERE id=?", Long.class, f.project());
        var original = salesPlans.get(f.project(), userId);
        assertEquals(200, call(f, "PUT", "", inputs(10), f.token()).statusCode());
        assertEquals(200, call(f, "POST", "/confirm", null, f.token()).statusCode());
        var repeated = salesPlans.saveDraft(f.project(), userId, original.inputs());
        assertEquals("CONFIRMED", repeated.status());
        assertEquals(original.updatedAt(), repeated.updatedAt());
        assertEquals(original.updatedAt(), salesPlans.confirm(f.project(), userId).updatedAt());
        assertFalse(json.readTree(call(f, "GET", "", null, f.token()).body()).path("salesPlanChanged").asBoolean());
        var sameShipping = json.readTree(call(f, "PUT", "", inputs(10), f.token()).body());
        assertEquals("CONFIRMED", sameShipping.path("status").asText());
        var input = original.inputs();
        var priceOnly = new com.localfunding.ax.dto.AxSalesPlanRequest(input.unitCost(), input.productionQuantity(),
                input.expectedSales(), input.unitPrice()+100, input.shippingCost(), input.shippingCharged(),
                input.fixedCost(), input.salesFeePercent());
        salesPlans.saveDraft(f.project(), userId, priceOnly);
        salesPlans.confirm(f.project(), userId);
        var unchangedShipping=json.readTree(call(f, "GET", "", null, f.token()).body());
        assertFalse(unchangedShipping.path("salesPlanChanged").asBoolean());
        assertEquals("CONFIRMED", unchangedShipping.path("status").asText());
        var changed = new com.localfunding.ax.dto.AxSalesPlanRequest(input.unitCost(), input.productionQuantity()+1,
                input.expectedSales(), input.unitPrice(), input.shippingCost(), input.shippingCharged(),
                input.fixedCost(), input.salesFeePercent());
        assertEquals("DRAFT", salesPlans.saveDraft(f.project(), userId, changed).status());
        assertEquals(409, call(f, "POST", "/confirm", null, f.token()).statusCode());
        var stale = json.readTree(call(f, "GET", "", null, f.token()).body());
        assertTrue(stale.path("salesPlanChanged").asBoolean());
        assertFalse(stale.path("salesPlanConfirmed").asBoolean());
    }

    @Test
    void shippingApiRejectsInvalidInputsUnauthorizedUsersAndChangedSalesPlans() throws Exception {
        Fixture f = fixture();
        Fixture other = fixture();
        assertEquals(401, call(f, "GET", "", null, null).statusCode());
        assertEquals(404, call(f, "GET", "", null, other.token()).statusCode());
        assertEquals(400, call(f, "PUT", "", inputs(0), f.token()).statusCode());
        assertEquals(200, call(f, "PUT", "", inputs(10), f.token()).statusCode());
        db.update("UPDATE ax_sales_plans SET production_quantity=110 WHERE ax_project_id=?", f.project());
        var current = call(f, "GET", "", null, f.token());
        assertEquals(200, current.statusCode());
        assertTrue(json.readTree(current.body()).path("salesPlanChanged").asBoolean());
        assertEquals(409, call(f, "POST", "/confirm", null, f.token()).statusCode());
    }
}
