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
 "instagram.redirect-uri=https://ax.example.test/api/instagram/oauth/callback","instagram.automation-enabled=true",
 "instagram.scheduler-initial-delay-ms=999999999","instagram.webhook-verify-token=test-verify",
 "instagram.storage-dir=/tmp/instagram-integration-assets","instagram.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="})
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_TEST",matches="true")
class InstagramAutomationIntegrationTest {
 @Autowired JdbcTemplate db;@Autowired UserService users;@Autowired AxGoalService goals;@Autowired AxProjectDeletionService deletion;
 @Autowired InstagramAssets assets;@Autowired InstagramPublications publications;@Autowired InstagramWebhooks webhooks;
 @Autowired InstagramInsights insights;@Autowired InstagramTokenCipher cipher;@Autowired JsonMapper json;
 @MockitoBean InstagramMetaClient meta;
 @MockitoBean InstagramVideoValidator videoValidator;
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
   for(int count:new int[]{1,3,5,7}){
     var body=request(count,null);String id=String.valueOf(publications.create(project,user,body).get("id"));
     assertEquals(id,publications.create(project,user,body).get("id"));
     publications.tick();var result=publications.get(project,user,id);
     assertEquals("PUBLISHED",result.get("status"));assertEquals(count,((Number)result.get("completedItems")).intValue());
     assertEquals("https://www.instagram.com/p/fixture/",result.get("permalink"));
   }
   verify(meta,times(4)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
 @Test void schedulingCancellationAndOwnership() {
   String id=String.valueOf(publications.create(project,user,request(3,Instant.now().plusSeconds(3600))).get("id"));
   publications.tick();verify(meta,never()).post(eq("123456789/media_publish"),anyString(),anyMap());
   assertEquals("CANCELLED",publications.cancel(project,user,id).get("status"));
   assertThrows(ResponseStatusException.class,()->publications.get(project,user+1000,id));
   var unapproved=request(3,null);
   assertThrows(ResponseStatusException.class,()->publications.create(project,user,new InstagramPublications.Request(account,unapproved.assetIds(),"",unapproved.snapshot(),unapproved.idempotencyKey(),false,null)));
 }
 @Test void reelsUseVideoContainerAndSameApprovalPipeline() throws Exception {
   when(videoValidator.validate(any())).thenReturn(new InstagramVideoValidator.Video(720,1280,4));
   byte[] mp4=new byte[]{0,0,0,12,'f','t','y','p','i','s','o','m'};
   String video=String.valueOf(assets.upload(project,user,new MockMultipartFile("file","reel.mp4","video/mp4",mp4)).get("id"));
   var body=new InstagramPublications.Request(account,List.of(video),"릴스 캡션",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"REELS");
   String id=String.valueOf(publications.create(project,user,body).get("id"));publications.tick();
   assertEquals("PUBLISHED",publications.get(project,user,id).get("status"));
   verify(meta).post(eq("123456789/media"),anyString(),argThat(map->"REELS".equals(map.get("media_type"))&&map.containsKey("video_url")&&!map.containsKey("image_url")));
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
   String id=String.valueOf(publications.create(project,user,request(1,null)).get("id"));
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
 @Test void webhookHttpVerificationAndSignatureFailures() throws Exception {
   var client=java.net.http.HttpClient.newHttpClient();String root="http://localhost:"+port;
   var good=client.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create(root+"/api/instagram/webhook?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=1234")).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
   assertEquals(200,good.statusCode());assertEquals("1234",good.body());
   var bad=client.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create(root+"/api/instagram/webhook")).header("Content-Type","application/json").POST(java.net.http.HttpRequest.BodyPublishers.ofString("{}" )).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
   assertEquals(403,bad.statusCode());assertTrue(bad.body().contains("PERMISSION_DENIED"));
   byte[] body="{\"object\":\"instagram\",\"entry\":[]}".getBytes(StandardCharsets.UTF_8);
   var accepted=client.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create(root+"/api/instagram/webhook")).header("Content-Type","application/json").header("X-Hub-Signature-256",signature(body)).POST(java.net.http.HttpRequest.BodyPublishers.ofByteArray(body)).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
   assertEquals(200,accepted.statusCode());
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
 @Test void webhookSignatureDeduplicationAndCommentReply() throws Exception {
   webhooks.saveRules(project,user,account,new InstagramWebhooks.Rules(true,true,"안내","안녕하세요. 확인된 상품 정보는 프로젝트에서 확인해 주세요.",true));
   String payload="{\"object\":\"instagram\",\"entry\":[{\"id\":\"123456789\",\"time\":"+Instant.now().getEpochSecond()+",\"changes\":[{\"field\":\"comments\",\"value\":{\"id\":\"888\",\"from\":{\"id\":\"444\"},\"text\":\"안내 부탁해요\"}}]}]}";
   byte[] body=payload.getBytes(StandardCharsets.UTF_8);String signature=signature(body);
   assertThrows(ResponseStatusException.class,()->webhooks.receive(body,"sha256="+"0".repeat(64)));
   webhooks.receive(body,signature);webhooks.receive(body,signature);
   assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_events WHERE connection_id=?",Integer.class,account));
   webhooks.tick();webhooks.tick();verify(meta,times(1)).post(eq("888/replies"),anyString(),anyMap());
   assertEquals("SENT",webhooks.events(project,user,account).getFirst().get("status"));
 }
 @Test void dmEchoAndExpiredWindowDoNotSend() throws Exception {
   webhooks.saveRules(project,user,account,new InstagramWebhooks.Rules(false,true,"안내","안내 응답",true));
   long old=Instant.now().minusSeconds(90000).toEpochMilli();
   String payload="{\"object\":\"instagram\",\"entry\":[{\"id\":\"123456789\",\"messaging\":[{\"sender\":{\"id\":\"444\"},\"recipient\":{\"id\":\"123456789\"},\"timestamp\":"+old+",\"message\":{\"mid\":\"old-mid\",\"text\":\"안내\"}},{\"message\":{\"mid\":\"echo-mid\",\"is_echo\":true}}]}]}";
   byte[] body=payload.getBytes(StandardCharsets.UTF_8);webhooks.receive(body,signature(body));webhooks.tick();
   verify(meta,never()).post(eq("123456789/messages"),anyString(),anyMap());
   assertEquals("SKIPPED",webhooks.events(project,user,account).getFirst().get("status"));
 }
 @Test void dmReplySendsOnceAndPreventsRepeatedRecipientResponses() throws Exception {
   webhooks.saveRules(project,user,account,new InstagramWebhooks.Rules(false,true,"안내","안내 응답",true));
   for(String mid:List.of("first-mid","second-mid")){
     String payload="{\"object\":\"instagram\",\"entry\":[{\"id\":\"123456789\",\"messaging\":[{\"sender\":{\"id\":\"444\"},\"recipient\":{\"id\":\"123456789\"},\"timestamp\":"+Instant.now().toEpochMilli()+",\"message\":{\"mid\":\""+mid+"\",\"text\":\"안내\"}}]}]}";
     byte[] body=payload.getBytes(StandardCharsets.UTF_8);webhooks.receive(body,signature(body));webhooks.receive(body,signature(body));webhooks.tick();
   }
   verify(meta,times(1)).post(eq("123456789/messages"),anyString(),anyMap());
   assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_events WHERE connection_id=? AND status='SENT'",Integer.class,account));
   assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_events WHERE connection_id=? AND status='SKIPPED'",Integer.class,account));
 }
 @Test void feedAndInsightsArePersisted() {
   insights.syncAccount(new InstagramAccess.Account(account,project,user,"123456789","qa_account","fixture-token"));
   var cached=insights.cached(project,user,account);assertEquals(1,((List<?>)cached.get("items")).size());
   assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM ax_instagram_media_cache WHERE connection_id=? AND insights IS NOT NULL",Integer.class,account));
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
 static String signature(byte[] body)throws Exception{var mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec("test-secret".getBytes(StandardCharsets.UTF_8),"HmacSHA256"));return "sha256="+HexFormat.of().formatHex(mac.doFinal(body));}
}
