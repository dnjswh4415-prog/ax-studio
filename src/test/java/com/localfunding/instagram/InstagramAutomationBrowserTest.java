package com.localfunding.instagram;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import java.nio.file.*;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

/** Opt-in, isolated-DB browser QA host. Never included in the application JAR. */
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.DEFINED_PORT,properties={"server.port=18081",
 "instagram.meta-app-id=12345","instagram.meta-app-secret=test-secret","instagram.config-id=67890",
 "instagram.redirect-uri=https://ax.example.test/api/instagram/oauth/callback","instagram.automation-enabled=true",
 "instagram.scheduler-initial-delay-ms=1000","instagram.webhook-verify-token=test-verify",
 "instagram.storage-dir=/tmp/instagram-ui-assets","school-ai.api-key=mock-image-test-only","school-ai.image-model=gemini-nano-banana-2.1","instagram.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="})
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_UI_TEST",matches="true")
@Import(InstagramAutomationBrowserTest.QaWeb.class)
class InstagramAutomationBrowserTest extends InstagramAutomationIntegrationTest {
 @org.springframework.beans.factory.annotation.Autowired com.localfunding.ax.service.AxDraftService drafts;
 @Test void browserHold() throws Exception {
   String email=db.queryForObject("SELECT email FROM users WHERE id=?",String.class,user);
   var values=json.createObjectNode();
   for(String key:List.of("p1","p2","p4","p5"))values.put(key,"완료");
   values.put("projectName","Instagram 자동화 화면 검증").put("brandName","검증 도예").put("brandingExists","YES")
     .put("snsChannel","인스타그램").put("snsFormat","제품 소개 글").put("snsCount",3).put("snsGoal","저장 유도")
     .put("instagramView","format").put("instagramTitle","손으로 만든 도자기 컵").put("instagramDescription","직접 만든 컵을 소개합니다.");
   var payload=json.createObjectNode().put("screen","sns_instagram");payload.set("values",values);
   drafts.save(project,user,"sns_instagram",values);
   when(imageProvider.render(anyString(),anyList(),anyString())).thenAnswer(call->((List<String>)call.getArgument(1)).getFirst());
   doAnswer(call->{String instruction=call.getArgument(2);boolean copy=instruction.contains("문구");return new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(revisionFixture(call.getArgument(1),2,!copy)),"gpt-6.2-sol",12,20);}).when(planner).revision(anyString(),any(),anyString(),anyList());
   when(planner.caption(anyString(),anyString(),anyString(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\"현재 프로젝트를 위한 첫 번째 문구\",\"현재 프로젝트를 위한 두 번째 문구\"]}","gpt-6.2-sol",12,20));
   when(ai.generate(anyString(),anyList(),anyString(),any())).thenAnswer(call->{
     String text="현재 제품 사진과 브랜딩을 유지하면서 요청한 카드 이미지 수정안을 확인해 주세요. 확인하고 적용하기 전까지 기존 결과는 유지됩니다.";
     ((com.localfunding.ax.service.AxCoachOpenAi.Delta)call.getArgument(3)).write(text);
     return new com.localfunding.ax.service.AxCoachOpenAi.Reply(text,"mock-ui-coach",12,20);
   });
   when(planner.plan(anyString(),anyInt(),anyString(),anyString(),anyList())).thenAnswer(call->{
     String prompt="정확히 "+call.getArgument(1)+"장";
     if(prompt.contains("기존 캡션"))return new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\"직접 만든 컵으로 일상을 채워 보세요.\",\"손으로 만든 도자기 컵을 소개합니다.\"]}","mock-ui-provider",12,20);
     var matcher=java.util.regex.Pattern.compile("정확히 ([357])장").matcher(prompt);int count=matcher.find()?Integer.parseInt(matcher.group(1)):3;
     var result=json.createObjectNode();var cards=result.putArray("cards");for(int i=0;i<count;i++)cards.addObject().put("role","소개").put("title","도자기 컵 "+(i+1)).put("body","확인된 프로젝트 정보로 작성한 카드입니다.").put("imagePrompt","사용자가 올린 도자기 컵 사진");
     result.put("caption","직접 만든 도자기 컵을 소개합니다. #도자기컵").put("coaching","프로젝트 정보를 바탕으로 구성했습니다.");result.putArray("needsConfirmation").add("가격과 구매 링크 확인");enrichPlan(result,"저장 유도");
     return new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(result),"mock-ui-provider",20,30);
   });
   when(meta.post(anyString(),anyString(),anyMap())).thenAnswer(call->{var body=(Map<?,?>)call.getArgument(2);if(body.containsKey("user_tags")&&json.valueToTree(body.get("user_tags")).toString().contains("\"mi\""))throw InstagramMetaClient.rejected(400,json.readTree("{\"code\":110,\"error_subcode\":2207018}"),(Map<String,?>)body);return json.readTree("{\"id\":\""+external.incrementAndGet()+"\"}");});
   Files.writeString(Path.of("/tmp/instagram-ui-ready.json"),json.writeValueAsString(Map.of("email",email,"projectId",project,"accountId",account,"userId",user)));
   long deadline=System.currentTimeMillis()+1800000;
   while(!Files.exists(Path.of("/tmp/instagram-ui-finish"))&&System.currentTimeMillis()<deadline)Thread.sleep(1000);
   assertTrue(Files.exists(Path.of("/tmp/instagram-ui-finish")),"Browser QA did not complete");
   assertTrue(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_publications WHERE ax_project_id=? AND status='PUBLISHED'",Integer.class,project)>0);
   assertTrue(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND status='COMPLETED'",Integer.class,project)>0);
   verify(meta,atLeastOnce()).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @TestConfiguration static class QaWeb {
   @Bean @Order(0) SecurityFilterChain staticQa(HttpSecurity http)throws Exception {
     return http.securityMatcher("/","/login","/home","/sns_instagram","/sns_channel","/sns_youtube","/product","/brand","/pricing","/shipping","/story","/document_export","/assets/**").authorizeHttpRequests(auth->auth.anyRequest().permitAll()).build();
   }
   @Bean WebMvcConfigurer qaAssets(){return new WebMvcConfigurer(){@Override public void addResourceHandlers(ResourceHandlerRegistry registry){registry.addResourceHandler("/assets/**").addResourceLocations("file:/qa-frontend/assets/");}};}
   @Bean QaSpa qaSpa(){return new QaSpa();}
 }
 @RestController static class QaSpa {
   @GetMapping(value={"/","/login","/home","/sns_instagram","/sns_channel","/sns_youtube","/product","/brand","/pricing","/shipping","/story","/document_export"},produces="text/html")
   public org.springframework.core.io.Resource index(){return new org.springframework.core.io.FileSystemResource("/qa-frontend/index.html");}
 }
}
