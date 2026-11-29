package com.localfunding.ax.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** Real HTTP, Spring Security and MySQL; only external AI responses are replaced. */
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(named="AX_DETAIL_HTTP_TEST",matches="true")
class AxDetailPageHttpIntegrationTest {
    @LocalServerPort int port;
    @Autowired JsonMapper json;
    @MockitoBean AxDetailPageAiWriter ai;
    @MockitoBean AxDetailPageImageService images;
    final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    static final String PRODUCT="data:image/jpeg;base64,AAAA";
    static final String MOOD="data:image/jpeg;base64,BBBB";
    static final String OUTPUT="data:image/jpeg;base64,CCCC";
    HttpResponse<String> request(String method,String path,String token,Object body) throws Exception {
        var req=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path)).timeout(Duration.ofSeconds(30));
        if(token!=null)req.header("Authorization","Bearer "+token);
        if(body!=null)req.header("Content-Type","application/json");
        req.method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return http.send(req.build(),HttpResponse.BodyHandlers.ofString());
    }
    JsonNode expect(int status,HttpResponse<String> response) {
        assertEquals(status,response.statusCode(),response.body());
        return response.body().isBlank()?json.createObjectNode():json.readTree(response.body());
    }
    String registerAndLogin() throws Exception {
        String email="detail-http-"+UUID.randomUUID()+"@example.test", password="qa-password-2026";
        expect(201,request("POST","/api/users",null,Map.of("email",email,"password",password,"name","Detail QA","phone","01012345678")));
        var login=expect(200,request("POST","/api/auth/login",null,Map.of("email",email,"password",password)));
        String token=login.path("accessToken").asText("");
        assertFalse(token.isBlank());
        return token;
    }
    @Test void fullDetailLifecycleAndOwnership() throws Exception {
        String owner=registerAndLogin(), other=registerAndLogin();
        long project=expect(200,request("POST","/api/ax/projects/goal",owner,Map.of("goalType","ONLINE_FUNDING","salesChannel","FUNDING"))).path("projectId").asLong();
        assertTrue(project>0);
        String base="/api/ax/projects/"+project+"/detail-page";
        expect(401,request("GET",base+"/draft",null,null));
        expect(401,request("GET",base+"/draft","invalid-token",null));
        expect(404,request("GET",base+"/draft",other,null));
        assertFalse(expect(200,request("GET",base+"/draft",owner,null)).path("exists").asBoolean());
        when(ai.write(anyMap(),anyString(),anyList())).thenReturn("""
          {"headline":"작은 향수","subheading":"일상의 작은 시작","sections":[
            {"title":"향의 인상","body":"아로마 향으로 소개합니다.","imageSlot":0,"imageRole":"mood","purpose":"benefit","module":"sensory","evidenceKeys":["extra_0"]}],
            "layout":"photo","design":{"heroSlot":0,"productPhotoSlots":[0,1],"galleryPhotoSlots":[0,1],"moodPrompt":"Studio light"}}
          """);
        when(images.render(anyString(),anyList(),anyString())).thenReturn(OUTPUT);
        var input=json.createObjectNode().put("style","warm").put("length","extended").put("layout","auto").put("notes","").put("extraFacts","향 노트: 아로마").put("photoCount",2);
        input.putArray("focus").add("제품 특징");
        input.putArray("photos").add(MOOD).add(PRODUCT);
        input.putArray("photoRoles").add("mood").add("hero");
        var result=expect(200,request("POST",base+"/generate",owner,input));
        assertEquals(16,result.path("engineVersion").asInt());
        assertEquals("1.0",result.path("design").path("production").path("version").asText());
        assertEquals("2.0",result.path("design").path("referenceVersion").asText());
        assertEquals("1.0",result.path("design").path("preservationVersion").asText());
        assertEquals("1.0",result.path("design").path("editorialVersion").asText());
        assertEquals("2.0",result.path("design").path("consistencyVersion").asText());
        assertEquals("1.0",result.path("design").path("visualQualityVersion").asText());
        assertFalse(result.path("design").path("editorialProfile").asText("").isBlank());
        assertFalse(result.path("sections").get(0).path("editorialVariant").asText("").isBlank());
        assertFalse(result.path("design").path("designReferences").isEmpty());
        assertEquals(1,result.path("design").path("heroSlot").asInt());
        assertEquals(0,result.path("design").path("moodPhotoSlots").get(0).asInt());
        assertEquals(1,result.path("design").path("productPhotoSlots").size());
        assertEquals(7,result.path("design").path("coverage").path("target").asInt());
        assertTrue(result.path("design").path("coverage").path("shortfall").asBoolean());
        var draft=json.createObjectNode().put("style","warm").put("length","extended").put("layout","auto").put("notes","").put("extraFacts","향 노트: 아로마");
        draft.putArray("focus").add("제품 특징");
        var photos=draft.putArray("photos");
        photos.addObject().put("name","fruit").put("role","mood").put("data",MOOD);
        photos.addObject().put("name","bottle").put("role","hero").put("data",PRODUCT);
        draft.set("result",result);
        expect(200,request("PUT",base+"/draft",owner,draft));
        expect(409,request("POST",base+"/versions",owner,draft));
        expect(409,request("POST",base+"/images",owner,Map.of("role","mood","prompt","test","photos",List.of(PRODUCT,MOOD),"approvalId","fake")));
        verifyNoInteractions(images);
        var approval=expect(200,request("POST",base+"/approve",owner,Map.of("plan",draft,"roles",List.of("mood"))));
        String token=approval.path("approvalId").asText("");
        assertFalse(token.isBlank());
        var asset=expect(200,request("POST",base+"/images",owner,Map.of("role","mood","prompt","test","photos",List.of(PRODUCT,MOOD),"approvalId",token)));
        when(ai.review(anyMap(),anyList())).thenReturn("{\"verdict\":\"ready\",\"summary\":\"ok\",\"issues\":[]}");
        assertEquals("ready",expect(200,request("POST",base+"/review",owner,Map.of("screenshots",List.of(OUTPUT),"reference",PRODUCT,"references",List.of(PRODUCT),"assetRole","mood"))).path("verdict").asText());
        expect(400,request("POST",base+"/review",owner,Map.of("screenshots",List.of(OUTPUT),"reference",PRODUCT,"assetRole","unknown")));
        verify(images).render(contains("MOOD ONLY"),eq(List.of(PRODUCT,MOOD)),eq("4:3"));
        assertEquals(1,asset.path("referenceSlots").get(0).asInt());
        assertEquals(0,asset.path("referenceSlots").get(1).asInt());
        draft.put("approvalId",token).put("planApproved",true);
        draft.putArray("approvedRoles").add("mood");
        ((tools.jackson.databind.node.ObjectNode)result).putArray("campaignImages").add(asset);
        expect(200,request("PUT",base+"/draft",owner,draft));
        long version=expect(200,request("POST",base+"/versions",owner,draft)).path("id").asLong();
        assertTrue(version>0);
        assertEquals(version,expect(200,request("GET",base+"/versions",owner,null)).get(0).path("id").asLong());
        assertEquals(OUTPUT,expect(200,request("GET",base+"/versions/"+version,owner,null)).path("content").path("result").path("campaignImages").get(0).path("data").asText());
        expect(404,request("GET",base+"/versions/"+version,other,null));
        draft.put("notes","changed");
        expect(200,request("PUT",base+"/draft",owner,draft));
        assertFalse(expect(200,request("GET",base+"/draft",owner,null)).path("content").path("planApproved").asBoolean());
        expect(409,request("POST",base+"/images",owner,Map.of("role","mood","prompt","test","photos",List.of(PRODUCT,MOOD),"approvalId",token)));
    }
}
