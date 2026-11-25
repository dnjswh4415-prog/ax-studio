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
 @Test void reelsAreOutsideThePrototypeAndRejected() throws Exception {
   byte[] mp4=new byte[]{0,0,0,12,'f','t','y','p','i','s','o','m'};
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,new MockMultipartFile("file","reel.mp4","video/mp4",mp4)));
   assertThrows(ResponseStatusException.class,()->publications.create(project,user,new InstagramPublications.Request(account,List.of(asset),"릴스 캡션",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"REELS")));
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
 @Test void prototypeDoesNotExposeWebhookAutomation() throws Exception {
   var client=java.net.http.HttpClient.newHttpClient();
   var response=client.send(java.net.http.HttpRequest.newBuilder(java.net.URI.create("http://localhost:"+port+"/api/instagram/webhook?hub.mode=subscribe")).build(),java.net.http.HttpResponse.BodyHandlers.ofString());
   assertEquals(404,response.statusCode());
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
 @Test void sourcePhotosPersistWithOwnershipAndReplacement() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(360,1200,BufferedImage.TYPE_INT_RGB),"png",buffer);
   var file=new MockMultipartFile("file","portrait.png","image/png",buffer.toByteArray());
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,file));
   String source=String.valueOf(assets.upload(project,user,file,true,null).get("id"));
   assertEquals(1,assets.sources(project,user).size());assertTrue(java.nio.file.Files.exists(assets.sourcePath(project,user,source)));
   assertThrows(ResponseStatusException.class,()->assets.sourcePath(project,user+1000,source));
   String replacement=String.valueOf(assets.upload(project,user,file,true,source).get("id"));
   assertEquals(1,assets.sources(project,user).size());assertThrows(ResponseStatusException.class,()->assets.sourcePath(project,user,source));
   assets.removeSource(project,user,replacement);assertTrue(assets.sources(project,user).isEmpty());
 }
 @Test void peopleArePlacedOnTheSupportedContainers() {
   var body=new InstagramPublications.Request(account,Collections.nCopies(3,asset),"입력 캡션",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"IMAGE",List.of("person.name"),List.of("co.creator"));
   String id=String.valueOf(publications.create(project,user,body).get("id"));publications.tick();
   assertEquals("PUBLISHED",publications.get(project,user,id).get("status"));
   verify(meta).post(eq("123456789/media"),anyString(),argThat(value->value.containsKey("user_tags")&&String.valueOf(value.get("user_tags")).contains("person.name")&&Boolean.TRUE.equals(value.get("is_carousel_item"))));
   verify(meta).post(eq("123456789/media"),anyString(),argThat(value->"CAROUSEL".equals(value.get("media_type"))&&String.valueOf(value.get("collaborators")).contains("co.creator")));
 }
 @Test void cancelledGenerationDoesNotRunOrOverwriteInputs() throws Exception {
   String id=String.valueOf(generation.create(project,user,new InstagramGeneration.Request(3,"제품 소개 글","저장 유도",json.createObjectNode(),UUID.randomUUID().toString())).get("id"));
   assertEquals("CANCELLED",generation.cancel(project,user,id).get("status"));generation.tick();
   assertEquals("CANCELLED",generation.get(project,user,id).get("status"));verify(ai,never()).generate(anyString(),anyList(),anyString(),any(),anyInt());
 }
 @Test void captionSuggestionsPreserveFactsAndReuseRequestKeys() throws Exception {
   db.update("UPDATE ax_projects SET title=? WHERE id=?","검증 프로젝트 고유명",project);
   when(ai.generate(anyString(),anyList(),anyString(),any(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\"확인된 첫 문구\",\"확인된 두 번째 문구\"]}","mock-caption",12,24));
   var request=new InstagramGeneration.CaptionRequest("기존 캡션","감성적으로",UUID.randomUUID().toString());
   assertEquals(2,generation.reviseCaption(project,user,request).path("captions").size());
   assertEquals(2,generation.reviseCaption(project,user,request).path("captions").size());
   verify(ai,times(1)).generate(contains("검증 프로젝트 고유명"),anyList(),contains("기존 캡션"),any(),anyInt());
   assertThrows(ResponseStatusException.class,()->generation.reviseCaption(project,user+1000,request));
   assertEquals(12,db.queryForObject("SELECT input_tokens FROM ax_instagram_generation_jobs WHERE ax_project_id=?",Integer.class,project));
 }

 @Test void sourceLimitAllowsReplacementButRejectsSixthPhoto() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(500,700,BufferedImage.TYPE_INT_RGB),"png",buffer);
   var file=new MockMultipartFile("file","portrait.png","image/png",buffer.toByteArray());
   String first="";for(int i=0;i<5;i++){String id=String.valueOf(assets.upload(project,user,file,true,null).get("id"));if(i==0)first=id;}
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,file,true,null));
   assets.upload(project,user,file,true,first);assertEquals(5,assets.sources(project,user).size());
 }
 @Test void invalidCardRevisionNeverChangesTheOriginalDraft() throws Exception {
   when(ai.generate(anyString(),anyList(),anyString(),any(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\""+"긴".repeat(61)+"\",\"정상 문구\"]}","mock-caption",12,24));
   assertThrows(ResponseStatusException.class,()->generation.reviseCaption(project,user,new InstagramGeneration.CaptionRequest("기존 카드 문구","담백하게",UUID.randomUUID().toString(),"card")));
   assertEquals("FAILED",db.queryForObject("SELECT status FROM ax_instagram_generation_jobs WHERE ax_project_id=?",String.class,project));
 }

 @Test void sourcePhotosAcceptFifteenMbAndRejectLargerFiles() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(400,600,BufferedImage.TYPE_INT_RGB),"png",buffer);
   var allowed=Arrays.copyOf(buffer.toByteArray(),15*1024*1024);
   assertEquals("image/png",assets.upload(project,user,new MockMultipartFile("file","large.png","image/png",allowed),true,null).get("mimeType"));
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,new MockMultipartFile("file","too-large.png","image/png",Arrays.copyOf(allowed,allowed.length+1)),true,null));
 }
 @Test void completedPostDoesNotBlockANewApprovedPublication() {
   String first=String.valueOf(publications.create(project,user,request(3,null)).get("id"));publications.tick();
   assertEquals("PUBLISHED",publications.get(project,user,first).get("status"));
   String next=String.valueOf(publications.create(project,user,request(3,null)).get("id"));assertNotEquals(first,next);publications.tick();
   assertEquals("PUBLISHED",publications.get(project,user,next).get("status"));verify(meta,times(2)).post(eq("123456789/media_publish"),anyString(),anyMap());
 }

 @Autowired com.localfunding.ax.service.AxDraftService draftService;
 @Test void sourceCapacityFollowsSavedThreeFiveSevenWithoutDeletingPhotos() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(400,600,BufferedImage.TYPE_INT_RGB),"png",buffer);
   var file=new MockMultipartFile("file","source.png","image/png",buffer.toByteArray());
   for(int limit:new int[]{3,5,7}){
     for(var row:assets.sources(project,user))assets.removeSource(project,user,String.valueOf(row.get("id")));
     draftService.save(project,user,"sns_instagram",json.createObjectNode().put("snsCount",limit));
     assertEquals(limit,assets.sourceLimit(project,user));
     for(int n=0;n<limit;n++)assets.upload(project,user,file,true,null);
     assertThrows(ResponseStatusException.class,()->assets.upload(project,user,file,true,null));
     String first=String.valueOf(assets.sources(project,user).getFirst().get("id"));assets.upload(project,user,file,true,first);
     assertEquals(limit,assets.sources(project,user).size());
   }
   draftService.save(project,user,"sns_instagram",json.createObjectNode().put("snsCount",3));
   assertEquals(7,assets.sources(project,user).size());assertEquals(3,assets.sourceLimit(project,user));
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user,file,true,null));
   assertThrows(ResponseStatusException.class,()->assets.upload(project,user+1000,file,true,null));
 }

 @Test void reducingFivePhotosToThreeUpdatesTheSavedSelectionAndCardReferences() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(400,600,BufferedImage.TYPE_INT_RGB),"png",buffer);
   var file=new MockMultipartFile("file","source.png","image/png",buffer.toByteArray());
   draftService.save(project,user,"sns_instagram",json.createObjectNode().put("snsCount",5));
   var ids=new ArrayList<String>();for(int n=0;n<5;n++)ids.add(String.valueOf(assets.upload(project,user,file,true,null).get("id")));
   var values=json.createObjectNode().put("snsCount",5).put("instagramCards","[{\"imageId\":\""+ids.getLast()+"\"}]");draftService.save(project,user,"sns_instagram",values);
   var removedPath=assets.sourcePath(project,user,ids.getLast());
   var changes=assets.select(project,user,new InstagramAssets.Selection(3,ids));assertEquals(3,changes.get("instagramImageCount"));assertEquals(3,assets.sources(project,user).size());assertFalse(java.nio.file.Files.exists(removedPath));
   var stored=draftService.load(project,user).path("values");assertEquals(3,stored.path("snsCount").asInt());assertEquals(3,json.readTree(stored.path("instagramImageOrder").asText()).size());assertEquals(ids.getFirst(),json.readTree(stored.path("instagramCards").asText()).get(0).path("imageId").asText());
   assertThrows(ResponseStatusException.class,()->assets.select(project,user,new InstagramAssets.Selection(3,ids)));
   assertEquals(3,assets.sources(project,user).size());
 }
 @Test void invalidUserTagsAreActionableAndNeverRetriedUnchanged() {
   when(meta.post(eq("123456789/media"),anyString(),anyMap())).thenThrow(InstagramMetaClient.rejected(400,json.readTree("{\"code\":110,\"error_subcode\":2207018}"),Map.of("user_tags",List.of("mi"))));
   var body=new InstagramPublications.Request(account,Collections.nCopies(3,asset),"입력",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"IMAGE",List.of("mi"),List.of());
   String id=String.valueOf(publications.create(project,user,body).get("id"));publications.tick();assertEquals("INVALID_USER_TAG",publications.get(project,user,id).get("errorCode"));db.update("UPDATE ax_instagram_publications SET error_code='PERMISSION_DENIED',error_message='Meta가 요청을 거절했습니다. (코드 110)' WHERE id=?",id);assertEquals("INVALID_USER_TAG",publications.get(project,user,id).get("errorCode"));assertThrows(ResponseStatusException.class,()->publications.retry(project,user,id));verify(meta,never()).post(eq("123456789/media_publish"),anyString(),anyMap());
 }
}
