package com.localfunding.instagram;

import com.localfunding.ax.dto.AxGoalRequest;
import com.localfunding.ax.service.AxGoalService;
import com.localfunding.ax.service.AxProjectDeletionService;
import com.localfunding.user.dto.UserCreateRequest;
import com.localfunding.user.service.UserService;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={"instagram.meta-app-id=12345","instagram.meta-app-secret=test-secret","instagram.config-id=67890",
 "instagram.redirect-uri=https://ax.example.test/api/instagram/oauth/callback","instagram.publishing-enabled=true",
 "instagram.scheduler-initial-delay-ms=999999999","instagram.webhook-verify-token=test-verify",
 "instagram.storage-dir=/tmp/instagram-integration-assets","instagram.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="})
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_TEST",matches="true")
class InstagramAutomationIntegrationTest {
 @Autowired JdbcTemplate db;@Autowired UserService users;@Autowired AxGoalService goals;@Autowired AxProjectDeletionService deletion;
 @Autowired InstagramAssets assets;@Autowired InstagramPublications publications;
 @Autowired InstagramTokenCipher cipher;@Autowired JsonMapper json;
 @MockitoBean InstagramMetaClient meta;
 @MockitoBean com.localfunding.ax.service.AxCoachOpenAi ai;
 @Autowired InstagramGeneration generation;
 @org.springframework.boot.test.web.server.LocalServerPort int port;
 long user,project,account;String asset;
 final AtomicLong external=new AtomicLong(700000);
 @BeforeEach void setup() throws Exception {
   user=users.createUser(new UserCreateRequest("ig-auto-"+UUID.randomUUID()+"@example.test","qa-password-2026","QA", "01000000000")).id();
   project=goals.save(user,new AxGoalRequest(null,AxGoalRequest.GoalType.ONLINE_FUNDING,"FUNDING")).projectId();
   db.update("INSERT INTO ax_instagram_connections(user_id,ax_project_id,instagram_id,username,client_business_id,config_id,access_token_encrypted,can_publish) VALUES(?,?,'123456789','qa_account','555','67890',?,TRUE)",user,project,cipher.encrypt("fixture-token",user+":"+project+":123456789"));
   account=db.queryForObject("SELECT id FROM ax_instagram_connections WHERE ax_project_id=?",Long.class,project);
   when(meta.inspect(anyString(),anyString(),anyString())).thenReturn(json.readTree("{\"is_valid\":true,\"app_id\":\"12345\",\"scopes\":[\"instagram_basic\",\"instagram_content_publish\",\"instagram_manage_comments\",\"instagram_manage_messages\",\"instagram_manage_insights\"]}"));
   when(meta.get(anyString(),anyString(),anyMap())).thenAnswer(call->{
     String path=call.getArgument(0);var query=(Map<?,?>)call.getArgument(2);
     if(path.endsWith("/content_publishing_limit"))return json.readTree("{\"data\":[{\"quota_usage\":0,\"config\":{\"quota_total\":100}}]}");
     if(path.endsWith("/insights"))return json.readTree("{\"data\":[{\"name\":\"reach\",\"values\":[{\"value\":12}]}]}");
     if(path.endsWith("/media"))return json.readTree("{\"data\":[{\"id\":\"777\",\"caption\":\"실제 프로젝트 피드\",\"permalink\":\"https://www.instagram.com/p/fixture/\"}]}");
     if("status_code".equals(query.get("fields")))return json.readTree("{\"status_code\":\"FINISHED\"}");
     return json.readTree("{\"permalink\":\"https://www.instagram.com/p/fixture/\"}");
   });
   when(meta.post(anyString(),anyString(),anyMap())).thenAnswer(call->{String path=call.getArgument(0);
     if(path.endsWith("/subscribed_apps"))return json.readTree("{\"success\":true}");
     if(path.endsWith("/messages"))return json.readTree("{\"message_id\":\"reply-mid\"}");
     return json.readTree("{\"id\":\""+external.incrementAndGet()+"\"}");});
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(1080,1080,BufferedImage.TYPE_INT_RGB),"png",buffer);
   asset=String.valueOf(assets.upload(project,user,new MockMultipartFile("file","card.png","image/png",buffer.toByteArray())).get("id"));
 }
 @AfterEach void cleanup(){if(project>0)deletion.delete(project,user);if(user>0)db.update("DELETE FROM users WHERE id=?",user);}
 InstagramPublications.Request request(int count,Instant scheduled){return new InstagramPublications.Request(account,Collections.nCopies(count,asset),"프로젝트 캡션 #도자기",json.createObjectNode().put("title","프로젝트"),UUID.randomUUID().toString(),true,scheduled);}
 @Test void carouselCountsAndIdempotency() {
   for(int count:new int[]{3,5,7}){
     var body=request(count,null);String id=String.valueOf(publications.create(project,user,body).get("id"));
     assertEquals(id,publications.create(project,user,body).get("id"));
     publications.tick();var result=publications.get(project,user,id);
     assertEquals("PUBLISHED",result.get("status"));assertEquals(count,((Number)result.get("completedItems")).intValue());
     assertEquals("https://www.instagram.com/p/fixture/",result.get("permalink"));
   }
   verify(meta,times(3)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void schedulingCancellationAndOwnership() {
   String id=String.valueOf(publications.create(project,user,request(3,Instant.now().plusSeconds(3600))).get("id"));
   publications.tick();verify(meta,never()).post(eq("123456789/media_publish"),anyString(),anyMap());
   assertEquals("QUEUED",publications.get(project,user,id).get("status"));
   assertThrows(ResponseStatusException.class,()->publications.get(project,user+1000,id));
   var unapproved=request(3,null);
   assertThrows(ResponseStatusException.class,()->publications.create(project,user,new InstagramPublications.Request(account,unapproved.assetIds(),"",unapproved.snapshot(),unapproved.idempotencyKey(),false,null)));
 }
 @Test void simultaneousDuplicateRequestsCreateOnlyOneJob() throws Exception {
   var body=request(3,null);
   try(var executor=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
     var one=executor.submit(()->publications.create(project,user,body));
     var two=executor.submit(()->publications.create(project,user,body));
     assertEquals(one.get().get("id"),two.get().get("id"));
   }
   assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_publications WHERE ax_project_id=?",Integer.class,project));
   try(var executor=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
     var one=executor.submit(()->publications.tick());var two=executor.submit(()->publications.tick());one.get();two.get();
   }
   verify(meta,times(1)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void serverRestartInPublishPhaseRequiresExternalVerification() {
   String id=String.valueOf(publications.create(project,user,request(3,null)).get("id"));
   db.update("UPDATE ax_instagram_publications SET status='PUBLISHING',locked_until=CURRENT_TIMESTAMP(6)-INTERVAL 1 MINUTE WHERE id=?",id);
   publications.tick();assertEquals("UNKNOWN",publications.get(project,user,id).get("status"));
   verify(meta,never()).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void expiredWorkerLeaseCannotPublishAfterAnotherWorkerTakesOver() throws Exception {
   String id=String.valueOf(publications.create(project,user,request(3,null)).get("id"));
   var started=new java.util.concurrent.CountDownLatch(1);var release=new java.util.concurrent.CountDownLatch(1);var first=new java.util.concurrent.atomic.AtomicBoolean(true);
   when(meta.post(eq("123456789/media"),anyString(),anyMap())).thenAnswer(call->{
     if(first.compareAndSet(true,false)){started.countDown();assertTrue(release.await(10,java.util.concurrent.TimeUnit.SECONDS));}
     return json.readTree("{\"id\":\""+external.incrementAndGet()+"\"}");
   });
   try(var executor=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()){
     var oldWorker=executor.submit(()->publications.tick());assertTrue(started.await(10,java.util.concurrent.TimeUnit.SECONDS));
     db.update("UPDATE ax_instagram_publications SET locked_until=CURRENT_TIMESTAMP(6)-INTERVAL 1 SECOND WHERE id=?",id);
     try{publications.tick();}finally{release.countDown();}oldWorker.get();
   }
   assertEquals("PUBLISHED",publications.get(project,user,id).get("status"));
   verify(meta,times(1)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void ambiguousPublishNeverRetries() {
   when(meta.post(eq("123456789/media_publish"),anyString(),anyMap())).thenThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY,"transport failed"));
   String id=String.valueOf(publications.create(project,user,request(3,null)).get("id"));publications.tick();
   assertEquals("UNKNOWN",publications.get(project,user,id).get("status"));
   assertThrows(ResponseStatusException.class,()->publications.retry(project,user,id));
   publications.tick();verify(meta,times(1)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void signedAssetsAndMimeValidation() throws Exception {
   String url=assets.publicUrl(asset);var uri=java.net.URI.create(url);var parts=uri.getQuery().split("&");
   long expiry=Long.parseLong(parts[0].split("=")[1]);String signature=parts[1].split("=")[1];
   assertTrue(assets.readSigned(asset,expiry,signature).length>0);
   assertThrows(ResponseStatusException.class,()->assets.readSigned(asset,expiry,"bad"));
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,new MockMultipartFile("file","bad.png","image/png",new byte[]{1,2,3})));
   assertThrows(ResponseStatusException.class,()->assets.requireOwned(project,user+1000,asset));
 }
 @Test void aiPlansValidateCountsPreserveHistoryAndReuseRequestKeys() throws Exception {
   for(int count:new int[]{3,5,7}){
     var result=json.createObjectNode();var cards=result.putArray("cards");
     for(int i=0;i<count;i++)cards.addObject().put("role","소개").put("title","입력 제목").put("body","확인된 설명").put("imagePrompt","사용자 제품 사진 사용");
     result.put("caption","확인된 캡션");result.put("coaching","입력 정보를 바탕으로 구성했습니다.");result.putArray("needsConfirmation").add("제품 크기 확인");
     when(ai.generate(anyString(),anyList(),anyString(),any(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(result),"mock-model",20,30));
     var request=new InstagramGeneration.Request(count,"제품 소개 글","저장 유도",json.createObjectNode().put("instagramTitle","입력 제목"),UUID.randomUUID().toString());
     String id=String.valueOf(generation.create(project,user,request).get("id"));
     assertEquals(id,generation.create(project,user,request).get("id"));generation.tick();
     var completed=generation.get(project,user,id);assertEquals("COMPLETED",completed.get("status"));
     assertEquals(count,((tools.jackson.databind.JsonNode)completed.get("result")).path("cards").size());
     assertEquals(20,completed.get("inputTokens"));assertThrows(ResponseStatusException.class,()->generation.get(project,user+1000,id));
   }
   assertEquals(3,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND status='COMPLETED'",Integer.class,project));
 }
 @Autowired com.localfunding.ax.service.AxDraftService drafts;
 @Test void tagsAndCollaboratorsAreForwardedToTheCorrectContainers() {
   var basic=request(3,null);
   var body=new InstagramPublications.Request(account,basic.assetIds(),basic.caption(),basic.snapshot(),basic.idempotencyKey(),true,null,"IMAGE",
       List.of(new InstagramPublications.UserTag(1,"qa_person",.25,.75)),List.of("qa_creator"));
   String id=String.valueOf(publications.create(project,user,body).get("id"));publications.tick();
   assertEquals("PUBLISHED",publications.get(project,user,id).get("status"));
   var args=org.mockito.ArgumentCaptor.forClass(Map.class);verify(meta,times(4)).post(eq("123456789/media"),anyString(),args.capture());
   var calls=args.getAllValues();assertFalse(calls.get(0).containsKey("user_tags"));
   assertEquals("qa_person",json.readTree(String.valueOf(calls.get(1).get("user_tags"))).get(0).path("username").asText());
   assertEquals(.25,json.readTree(String.valueOf(calls.get(1).get("user_tags"))).get(0).path("x").asDouble());
   assertEquals("qa_creator",json.readTree(String.valueOf(calls.get(3).get("collaborators"))).get(0).asText());
 }
 @Test void sourceImagesAllowPortraitButPublishingRequiresRenderedCards() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(200,400,BufferedImage.TYPE_INT_RGB),"png",buffer);
   String original=String.valueOf(assets.upload(project,user,new MockMultipartFile("file","portrait.png","image/png",buffer.toByteArray())).get("id"));
   assertTrue(java.nio.file.Files.exists(assets.ownedPath(project,user,original)));
   assertThrows(ResponseStatusException.class,()->assets.requirePublishable(project,user,original));
   assertThrows(ResponseStatusException.class,()->assets.ownedPath(project,user+1000,original));
   assets.delete(project,user,original);assertThrows(ResponseStatusException.class,()->assets.ownedPath(project,user,original));
   String id=String.valueOf(publications.create(project,user,request(3,null)).get("id"));
   assertThrows(ResponseStatusException.class,()->assets.delete(project,user,asset));assertEquals("QUEUED",publications.get(project,user,id).get("status"));
 }
 @Test void disconnectedUserCanSaveRestoreAndCancelGenerationWithoutLosingInputs() throws Exception {
   db.update("UPDATE ax_instagram_connections SET status='DISCONNECTED' WHERE id=?",account);
   var input=json.createObjectNode().put("snsChannel","인스타그램").put("snsFormat","사용 가이드").put("instagramTitle","저장한 제목").put("instagramDescription","한 줄 설명")
      .put("snsCount",7).put("snsGoal","상품 보기").put("instagramImages","[{\"id\":\"local\",\"assetId\":\""+asset+"\"}]");
   drafts.save(project,user,"sns_instagram",input);assertEquals("저장한 제목",drafts.load(project,user).path("values").path("instagramTitle").asText());
   assertTrue(java.nio.file.Files.exists(assets.ownedPath(project,user,asset)));
   var req=new InstagramGeneration.Request(7,"사용 가이드","상품 보기",input,UUID.randomUUID().toString());
   String id=String.valueOf(generation.create(project,user,req).get("id"));
   assertEquals("CANCELLED",generation.cancel(project,user,id).get("status"));generation.tick();
   verify(ai,never()).generate(anyString(),anyList(),anyString(),any(),anyInt());
   assertEquals("한 줄 설명",drafts.load(project,user).path("values").path("instagramDescription").asText());
 }
 @Test void failedAiOutputIsRetryableAndPreservesSavedDraft() throws Exception {
   var input=json.createObjectNode().put("instagramTitle","원래 제목");drafts.save(project,user,"sns_instagram",input);
   when(ai.generate(anyString(),anyList(),anyString(),any(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{}","mock",1,1));
   var req=new InstagramGeneration.Request(3,"브랜드 이야기","댓글 참여",input,UUID.randomUUID().toString());
   String id=String.valueOf(generation.create(project,user,req).get("id"));generation.tick();assertEquals("FAILED",generation.get(project,user,id).get("status"));
   assertEquals("원래 제목",drafts.load(project,user).path("values").path("instagramTitle").asText());
 }
 @Autowired org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping mappings;
 @Test void onlyFigmaRoutesAreExposedAndSpecificationCanBeRead() throws Exception {
   var paths=mappings.getHandlerMethods().keySet().stream().flatMap(mapping->mapping.getPatternValues().stream()).toList();
   assertFalse(paths.contains("/api/instagram/webhook"));
   for(String suffix:List.of("rules","media","sync","events"))assertFalse(paths.contains("/api/ax/projects/{project}/instagram/accounts/{account}/"+suffix));
   var response=java.net.http.HttpClient.newHttpClient().send(java.net.http.HttpRequest.newBuilder(java.net.URI.create("http://localhost:"+port+"/instagram-automation.openapi.json")).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
   assertEquals(200,response.statusCode());assertTrue(response.body().contains("PublicationRequest"));
 }
 @Autowired com.localfunding.auth.service.AuthService auth;
 @Test void coachUsesProjectAndJobContextAndKeepsConversationHistory() throws Exception {
   String publication=String.valueOf(publications.create(project,user,request(3,Instant.now().plusSeconds(3600))).get("id"));
   when(ai.generate(anyString(),anyList(),anyString(),any())).thenAnswer(call->{
     String context=call.getArgument(0);assertTrue(context.contains("instagramPublication"));assertTrue(context.contains(publication));
     var delta=(com.localfunding.ax.service.AxCoachOpenAi.Delta)call.getArgument(3);delta.write("예약한 카드와 캡션을 함께 확인해 볼게요.");
     return new com.localfunding.ax.service.AxCoachOpenAi.Reply("예약한 카드와 캡션을 함께 확인해 볼게요.","mock-coach",10,20);
   });
   String email=db.queryForObject("SELECT email FROM users WHERE id=?",String.class,user);
   String token=auth.login(new com.localfunding.auth.dto.LoginRequest(email,"qa-password-2026")).accessToken();
   var client=java.net.http.HttpClient.newHttpClient();long after=0;
   for(int turn=0;turn<2;turn++) {
     var body=json.createObjectNode().put("screen","sns_instagram").put("page","결과 확인").put("message",turn==0?"예약 상태를 알려 주세요":"앞에서 말한 캡션도 확인해 주세요").put("after",after);
     body.putObject("writing").put("instagramCaption","작성한 캡션");
     var response=client.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create("http://localhost:"+port+"/api/ax/projects/"+project+"/coach")).header("Authorization","Bearer "+token).header("Content-Type","application/json").POST(java.net.http.HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
     assertEquals(200,response.statusCode());assertTrue(response.body().contains("\"type\":\"done\""));
     after=db.queryForObject("SELECT MAX(m.id) FROM ax_messages m JOIN ax_conversations c ON c.id=m.conversation_id WHERE c.ax_project_id=? AND c.user_id=?",Long.class,project,user);
   }
   var histories=org.mockito.ArgumentCaptor.forClass(List.class);verify(ai,times(2)).generate(anyString(),histories.capture(),anyString(),any());
   assertTrue(histories.getAllValues().get(0).isEmpty());assertEquals(2,histories.getAllValues().get(1).size());
 }
 }
