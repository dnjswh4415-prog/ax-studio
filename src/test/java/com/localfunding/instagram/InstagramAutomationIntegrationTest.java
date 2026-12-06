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
 "instagram.storage-dir=/tmp/instagram-integration-assets","school-ai.api-key=mock-image-test-only","school-ai.image-model=gpt-image-2.5-sunburst","instagram.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="})
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_TEST",matches="true")
class InstagramAutomationIntegrationTest {
 @Autowired JdbcTemplate db;@Autowired UserService users;@Autowired AxGoalService goals;@Autowired AxProjectDeletionService deletion;
 @Autowired InstagramAssets assets;@Autowired InstagramPublications publications;
 @Autowired InstagramTokenCipher cipher;@Autowired JsonMapper json;
 @MockitoBean InstagramMetaClient meta;
 @MockitoBean com.localfunding.ax.service.AxCoachOpenAi ai;
 @MockitoBean InstagramPlanner planner;
 @MockitoBean InstagramImageGateway imageProvider;
 @Autowired InstagramGeneration generation;
 @Autowired InstagramCardImages cardImages;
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
   when(imageProvider.render(anyString(),anyList(),anyString())).thenReturn("data:image/jpeg;base64,"+Base64.getEncoder().encodeToString(buffer.toByteArray()));
   when(planner.revision(anyString(),any(),anyString(),anyList())).thenAnswer(call->new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(revisionFixture(call.getArgument(1),2,true)),"gpt-6.2-sol",12,20));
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
   addSource();
   for(int count:new int[]{3,5,7}){
     var result=json.createObjectNode();var cards=result.putArray("cards");
     for(int i=0;i<count;i++)cards.addObject().put("role","소개").put("title","입력 제목").put("body","확인된 설명").put("imagePrompt","사용자 제품 사진 사용");
     result.put("caption","확인된 캡션");result.put("coaching","입력 정보를 바탕으로 구성했습니다.");result.putArray("needsConfirmation").add("제품 크기 확인");
     enrichPlan(result,"저장 유도");
     when(planner.plan(anyString(),anyInt(),anyString(),anyString(),anyList())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(result),"mock-model",20,30));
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
   addSource();
   String id=String.valueOf(generation.create(project,user,new InstagramGeneration.Request(3,"제품 소개 글","저장 유도",json.createObjectNode(),UUID.randomUUID().toString())).get("id"));
   assertEquals("CANCELLED",generation.cancel(project,user,id).get("status"));generation.tick();
   assertEquals("CANCELLED",generation.get(project,user,id).get("status"));verify(planner,never()).plan(anyString(),anyInt(),anyString(),anyString(),anyList());
 }
 String addSource() throws Exception {
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(400,600,BufferedImage.TYPE_INT_RGB),"png",buffer);
   return String.valueOf(assets.upload(project,user,new MockMultipartFile("file","product.png","image/png",buffer.toByteArray()),true,null).get("id"));
 }
 String campaign(int count) throws Exception {
   return campaign(count,InstagramImageSize.PORTRAIT);
 }
 String campaign(int count,InstagramImageSize size) throws Exception {
   addSource();var result=json.createObjectNode();var cards=result.putArray("cards");
   for(int i=0;i<count;i++)cards.addObject().put("role","소개 "+i).put("title","카드 "+i).put("body","확인된 설명").put("imagePrompt","실제 제품을 보존하고 밝은 아이보리 배경과 자연광으로 연출");
   result.put("caption","기존 캡션").put("coaching","검증된 프로젝트 정보").put("designDirection","따뜻한 아이보리, 일관된 조명");result.putArray("needsConfirmation");
   enrichPlan(result,"저장 유도");
   when(planner.plan(anyString(),anyInt(),anyString(),anyString(),anyList())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(result),"mock-plan",10,20));
   return String.valueOf(generation.create(project,user,new InstagramGeneration.Request(count,"제품 소개 글","저장 유도",json.createObjectNode(),UUID.randomUUID().toString(),null,size.key)).get("id"));
 }
 static java.util.stream.Stream<org.junit.jupiter.params.provider.Arguments> sizesAndCounts(){return Arrays.stream(InstagramImageSize.values()).flatMap(size->java.util.stream.Stream.of(3,5,7).map(count->org.junit.jupiter.params.provider.Arguments.of(size,count)));}
 @Test void sizeChangesDoNotReuseAnExistingGenerationAndUnknownSizesAreRejected() throws Exception {
   addSource();String key=UUID.randomUUID().toString();var square=new InstagramGeneration.Request(3,"제품 소개 글","저장 유도",json.createObjectNode(),key,null,"feed-square");
   var first=generation.create(project,user,square);assertEquals(first.get("id"),generation.create(project,user,square).get("id"));
   var conflict=assertThrows(ResponseStatusException.class,()->generation.create(project,user,new InstagramGeneration.Request(3,"제품 소개 글","저장 유도",json.createObjectNode(),key,null,"story")));assertEquals(409,conflict.getStatusCode().value());
   var invalid=assertThrows(ResponseStatusException.class,()->generation.create(project,user,new InstagramGeneration.Request(3,"제품 소개 글","저장 유도",json.createObjectNode(),UUID.randomUUID().toString(),null,"invalid")));assertEquals(400,invalid.getStatusCode().value());
 }
 @Test void oneCardRevisionRetainsLandscapeSizeAndUntouchedImages() throws Exception {
   String base=campaign(3,InstagramImageSize.LANDSCAPE);generation.tick();var original=(tools.jackson.databind.JsonNode)generation.get(project,user,base).get("result");var cards=json.createArrayNode();
   for(var card:original.path("cards"))cards.addObject().put("id",UUID.randomUUID().toString()).put("role",card.path("role").asText()).put("title",card.path("title").asText()).put("body",card.path("body").asText()).put("imageId","source").put("generatedImageId",card.path("generatedImageId").asText()).put("generationJobId",base).put("size","feed-landscape");
   draftService.save(project,user,"sns_instagram",json.createObjectNode().put("instagramCards",json.writeValueAsString(cards)).put("instagramAppliedGenerationJobId",base).put("instagramCaption","기존 캡션").put("instagramSize","feed-landscape"));
   clearInvocations(imageProvider);String id=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(base,List.of(2),"3번째 카드 배경 변경",UUID.randomUUID().toString(),cards,"기존 캡션")).get("id"));generation.tick();var done=generation.get(project,user,id);assertEquals("COMPLETED",done.get("status"));
   assertEquals("feed-landscape",((Map<?,?>)done.get("configuration")).get("size"));var revised=(tools.jackson.databind.JsonNode)done.get("result");
   for(int i=0;i<3;i++){String asset=revised.path("cards").path(i).path("generatedImageId").asText();assets.requireGeneratedSize(project,user,asset,InstagramImageSize.LANDSCAPE);if(i<2)assertEquals(original.path("cards").path(i).path("generatedImageId").asText(),asset);}
   verify(imageProvider,times(1)).render(contains("1080x566"),anyList(),eq("1080:566"));var applied=generation.approveRevision(project,user,id);for(var card:json.readTree(applied.get("instagramCards")))assertEquals("feed-landscape",card.path("size").asText());
 }
 @org.junit.jupiter.params.ParameterizedTest @org.junit.jupiter.params.provider.MethodSource("sizesAndCounts")
 void selectedSizeReachesPlannerProviderDatabaseAndEveryStoredCard(InstagramImageSize size,int count) throws Exception {
   String id=campaign(count,size);generation.tick();var job=generation.get(project,user,id);assertEquals("COMPLETED",job.get("status"));
   assertEquals(size.key,((Map<?,?>)job.get("configuration")).get("size"));var result=(tools.jackson.databind.JsonNode)job.get("result");assertEquals(size.width,result.path("width").asInt());assertEquals(size.height,result.path("height").asInt());
   for(var card:result.path("cards")){String asset=card.path("generatedImageId").asText();var image=ImageIO.read(assets.generatedPath(project,user,asset).toFile());assertEquals(size.width,image.getWidth());assertEquals(size.height,image.getHeight());var stored=db.queryForMap("SELECT width,height FROM ax_instagram_assets WHERE id=?",asset);assertEquals(size.width,((Number)stored.get("width")).intValue());assertEquals(size.height,((Number)stored.get("height")).intValue());}
   verify(planner).plan(argThat(context->json.readTree(context).path("imageSpecification").path("size").asText().equals(size.key)),eq(count),anyString(),anyString(),anyList());
   verify(imageProvider,times(count)).render(contains(size.width+"x"+size.height),anyList(),eq(size.aspectRatio));
 }
 @Test void wrongFinalGoalRetriesPlanningBeforeGeneratingImages() throws Exception {
   String id=campaign(3);var calls=new java.util.concurrent.atomic.AtomicInteger();
   doAnswer(call->{
     var result=json.createObjectNode();var cards=result.putArray("cards");
     for(int i=0;i<3;i++)cards.addObject().put("role","소개").put("title","제품 소개").put("body","확인된 제품 정보").put("imagePrompt","원본 제품 보존");
     result.put("caption","저장해 두세요").put("coaching","프로젝트 기반");result.putArray("needsConfirmation");enrichPlan(result,"저장 유도");
     if(calls.getAndIncrement()==0)((tools.jackson.databind.node.ObjectNode)cards.path(2)).put("cta","상품 보기");
     return new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(result),"mock-plan",10,20);
   }).when(planner).plan(anyString(),anyInt(),anyString(),anyString(),anyList());
   generation.tick();var done=generation.get(project,user,id);assertEquals("COMPLETED",done.get("status"));assertEquals(2,calls.get());
   assertEquals("저장 유도",((tools.jackson.databind.JsonNode)done.get("result")).path("cards").path(2).path("cta").asText());
   verify(imageProvider,times(3)).render(anyString(),anyList(),anyString());
 }
 @Test void legacyFailedPlanResumesWithoutReplanningOrReplacingCompletedImages() throws Exception {
   String id=campaign(3);generation.tick();var done=generation.get(project,user,id);
   var legacy=(tools.jackson.databind.node.ObjectNode)((tools.jackson.databind.JsonNode)done.get("result")).deepCopy();
   String first=legacy.path("cards").path(0).path("generatedImageId").asText();
   for(var card:legacy.path("cards"))((tools.jackson.databind.node.ObjectNode)card).remove("cta");
   var last=(tools.jackson.databind.node.ObjectNode)legacy.path("cards").path(2);last.put("role","저장 유도");last.remove("generatedImageId");last.put("imageStatus","FAILED");
   db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',result_json=?,error_message=? WHERE id=?",json.writeValueAsString(legacy),"마지막 카드의 홍보 목표가 선택한 목표와 다릅니다.",id);
   clearInvocations(planner,imageProvider);generation.retry(project,user,id);generation.tick();
   var resumed=generation.get(project,user,id);assertEquals("COMPLETED",resumed.get("status"));var result=(tools.jackson.databind.JsonNode)resumed.get("result");
   assertEquals("저장 유도",result.path("cards").path(2).path("cta").asText());assertEquals(first,result.path("cards").path(0).path("generatedImageId").asText());
   verify(planner,never()).plan(anyString(),anyInt(),anyString(),anyString(),anyList());verify(imageProvider,times(1)).render(anyString(),anyList(),anyString());
 }
 @Test void generatedImagesUseReferencesPersistPortraitAndRetryOnlyMissingCards() throws Exception {
   db.update("INSERT INTO ax_brand_profiles(ax_project_id,concept_code,concept_name,brand_name,tone,status) VALUES(?,'A','실제 브랜드 콘셉트','DB 브랜드 고유명','차분한 분위기','CONFIRMED')",project);
   String id=campaign(3);
   when(imageProvider.render(anyString(),anyList(),anyString())).thenReturn(inlineFixture()).thenThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY,"mock provider timeout")).thenReturn(inlineFixture());
   generation.tick();var failed=generation.get(project,user,id);assertEquals("FAILED",failed.get("status"));
   var partial=(tools.jackson.databind.JsonNode)failed.get("result");String first=partial.path("cards").path(0).path("generatedImageId").asText();assertFalse(first.isBlank());
   assertTrue(java.nio.file.Files.exists(assets.generatedPath(project,user,first)));
   assertEquals("QUEUED",generation.retry(project,user,id).get("status"));generation.tick();
   var done=generation.get(project,user,id);assertEquals("COMPLETED",done.get("status"));var result=(tools.jackson.databind.JsonNode)done.get("result");assertEquals(first,result.path("cards").path(0).path("generatedImageId").asText());
   for(var card:result.path("cards")){var image=ImageIO.read(assets.generatedPath(project,user,card.path("generatedImageId").asText()).toFile());assertEquals(1080,image.getWidth());assertEquals(1350,image.getHeight());}
   assertEquals(1,assets.sources(project,user).size());
   verify(imageProvider,times(4)).render(contains("REAL reference product"),argThat(refs->!refs.isEmpty()&&refs.getFirst().startsWith("data:image/jpeg;base64,")),eq("4:5"));
   verify(imageProvider,times(4)).render(contains("DB 브랜드 고유명"),anyList(),eq("4:5"));
   assertThrows(ResponseStatusException.class,()->assets.generatedPath(project,user+1000,first));
 }
 String inlineFixture() throws Exception {var out=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(600,800,BufferedImage.TYPE_INT_RGB),"jpg",out);return "data:image/jpeg;base64,"+Base64.getEncoder().encodeToString(out.toByteArray());}
 void enrichPlan(tools.jackson.databind.node.ObjectNode result,String goal){
   result.put("contentTitle","확인된 제품 홍보").put("concept","실제 상품 정보로 전달하는 이야기").put("keyMessage","확인된 제품의 가치").put("targetAudience","확인이 필요한 타깃").put("designDirection","아이보리 색상, 자연광, 중앙 제품과 상하단 문구 여백");result.putArray("hashtags").add("#제품소개");
   for(int i=0;i<result.path("cards").size();i++)((tools.jackson.databind.node.ObjectNode)result.path("cards").path(i)).put("visualDirection","자연광 아래 실제 제품").put("cta",i==result.path("cards").size()-1?goal:"없음");
 }
 tools.jackson.databind.JsonNode revisionFixture(tools.jackson.databind.JsonNode cards,int index,boolean regenerate){
   var result=json.createObjectNode().put("summary",regenerate?"지정한 카드 배경 수정":"지정한 카드 문구 수정").put("changeCaption",false).put("caption","");
   var source=cards.path(index);result.putArray("changes").addObject().put("cardIndex",index).put("title",regenerate?source.path("title").asText():"수정된 제목").put("body",source.path("body").asText()).put("imagePrompt",source.path("imagePrompt").asText()).put("visualDirection",source.path("visualDirection").asText()).put("regenerateImage",regenerate);return result;
 }
 @Test void oneCardRevisionRequiresApprovalPreservesOthersAndDetectsConflicts() throws Exception {
   String base=campaign(3);generation.tick();var original=(tools.jackson.databind.JsonNode)generation.get(project,user,base).get("result");var cards=json.createArrayNode();
   for(var card:original.path("cards"))cards.addObject().put("id",UUID.randomUUID().toString()).put("role",card.path("role").asText()).put("title",card.path("title").asText()).put("body",card.path("body").asText()).put("imageId","source").put("generatedImageId",card.path("generatedImageId").asText()).put("generationJobId",base);
   var values=json.createObjectNode().put("instagramCards",json.writeValueAsString(cards)).put("instagramAppliedGenerationJobId",base).put("instagramCaption","사용자가 수정한 캡션");draftService.save(project,user,"sns_instagram",values);
   String id=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(base,List.of(2),"3번째 카드 배경을 밝게",UUID.randomUUID().toString(),cards)).get("id"));generation.tick();
   assertEquals(base,draftService.load(project,user).path("values").path("instagramAppliedGenerationJobId").asText());
   var result=(tools.jackson.databind.JsonNode)generation.get(project,user,id).get("result");for(int i=0;i<2;i++)assertEquals(cards.path(i).path("generatedImageId").asText(),result.path("cards").path(i).path("generatedImageId").asText());
   assertNotEquals(cards.path(2).path("generatedImageId").asText(),result.path("cards").path(2).path("generatedImageId").asText());
   verify(imageProvider,times(4)).render(anyString(),anyList(),anyString());
   values.put("instagramCards",json.writeValueAsString(cards).replace("카드 0","변경된 카드"));draftService.save(project,user,"sns_instagram",values);
   assertThrows(ResponseStatusException.class,()->generation.approveRevision(project,user,id));
   values.put("instagramCards",json.writeValueAsString(cards));draftService.save(project,user,"sns_instagram",values);generation.approveRevision(project,user,id);
   assertEquals(id,draftService.load(project,user).path("values").path("instagramAppliedGenerationJobId").asText());assertEquals("사용자가 수정한 캡션",draftService.load(project,user).path("values").path("instagramCaption").asText());
 }
 @Test void gptCopyOnlyRevisionDoesNotCallGeminiAndCaptionConflictIsRejected() throws Exception {
   String base=campaign(3);generation.tick();var original=(tools.jackson.databind.JsonNode)generation.get(project,user,base).get("result");var cards=json.createArrayNode();
   for(var card:original.path("cards"))cards.addObject().put("id",UUID.randomUUID().toString()).put("role",card.path("role").asText()).put("title",card.path("title").asText()).put("body",card.path("body").asText()).put("imageId","source").put("generatedImageId",card.path("generatedImageId").asText()).put("generationJobId",base);
   var values=json.createObjectNode().put("instagramCards",json.writeValueAsString(cards)).put("instagramAppliedGenerationJobId",base).put("instagramCaption","현재 캡션");draftService.save(project,user,"sns_instagram",values);
   doAnswer(call->{var plan=(tools.jackson.databind.node.ObjectNode)revisionFixture(call.getArgument(1),2,false);plan.put("changeCaption",true).put("caption","GPT가 다듬은 캡션");return new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(plan),"gpt-6.2-sol",10,20);}).when(planner).revision(anyString(),any(),anyString(),anyList());
   String id=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(base,List.of(2),"3번째 카드 문구와 캡션을 수정",UUID.randomUUID().toString(),cards,"현재 캡션")).get("id"));generation.tick();
   var done=generation.get(project,user,id);assertEquals("COMPLETED",done.get("status"));assertEquals("COPY",((tools.jackson.databind.JsonNode)done.get("result")).path("revisionKind").asText());
   for(var card:((tools.jackson.databind.JsonNode)done.get("result")).path("cards"))assertEquals(0,card.path("imageAttempts").asInt());
   verify(imageProvider,times(3)).render(anyString(),anyList(),anyString());
   values.put("instagramCaption","그 사이 사용자가 바꾼 캡션");draftService.save(project,user,"sns_instagram",values);assertThrows(ResponseStatusException.class,()->generation.approveRevision(project,user,id));
   values.put("instagramCaption","현재 캡션");draftService.save(project,user,"sns_instagram",values);generation.approveRevision(project,user,id);
   var applied=draftService.load(project,user).path("values");assertEquals("GPT가 다듬은 캡션",applied.path("instagramCaption").asText());assertEquals("수정된 제목",json.readTree(applied.path("instagramCards").asText()).path(2).path("title").asText());
 }
 @Test void captionSuggestionsPreserveFactsAndReuseRequestKeys() throws Exception {
   db.update("UPDATE ax_projects SET title=? WHERE id=?","검증 프로젝트 고유명",project);
   when(planner.caption(anyString(),anyString(),anyString(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\"확인된 첫 문구\",\"확인된 두 번째 문구\"]}","mock-caption",12,24));
   var request=new InstagramGeneration.CaptionRequest("기존 캡션","감성적으로",UUID.randomUUID().toString());
   assertEquals(2,generation.reviseCaption(project,user,request).path("captions").size());
   assertEquals(2,generation.reviseCaption(project,user,request).path("captions").size());
   verify(planner,times(1)).caption(contains("검증 프로젝트 고유명"),contains("기존 캡션"),anyString(),anyInt());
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
 tools.jackson.databind.node.ArrayNode editingCards(String jobId,InstagramImageSize size){
   var result=(tools.jackson.databind.JsonNode)generation.get(project,user,jobId).get("result");var cards=json.createArrayNode();String source=String.valueOf(assets.sources(project,user).getFirst().get("id"));int index=0;
   for(var card:result.path("cards"))cards.addObject().put("id",card.path("cardId").asText()).put("role",card.path("role").asText()).put("title",card.path("title").asText()).put("body",card.path("body").asText()).put("imageId",source).put("generatedImageId",card.path("generatedImageId").asText()).put("generationJobId",jobId).put("initialGeneratedImageId",card.path("initialGeneratedImageId").asText()).put("initialGenerationJobId",jobId).put("initialCardIndex",index++).put("size",size.key);
   return cards;
 }
 tools.jackson.databind.JsonNode fixtureLayout(){return json.readTree("""
 {"version":1,"image":{"x":0.1,"y":0.15,"width":0.8,"height":0.8},"title":{"x":0.2,"y":0.1,"width":0.6,"height":0.2,"fontSize":42},"body":{"x":0.1,"y":0.7,"width":0.8,"height":0.2,"fontSize":30}}
 """);}
 void saveEditingCards(String base,tools.jackson.databind.JsonNode cards,InstagramImageSize size){draftService.save(project,user,"sns_instagram",json.createObjectNode().put("instagramCards",json.writeValueAsString(cards)).put("instagramAppliedGenerationJobId",base).put("instagramGenerationJobId",base).put("instagramCaption","사용자 캡션 유지").put("instagramSize",size.key).put("snsCount",cards.size()));}
 @org.junit.jupiter.params.ParameterizedTest @org.junit.jupiter.params.provider.MethodSource("sizesAndCounts")
 void replacementAndOriginalRestoreKeepOtherCardsAndNeverCallAi(InstagramImageSize size,int count) throws Exception {
   String base=campaign(count,size);generation.tick();var original=editingCards(base,size);for(var c:original)((tools.jackson.databind.node.ObjectNode)c).set("layout",fixtureLayout());saveEditingCards(base,original,size);String target=original.path(2).path("id").asText(),initial=original.path(2).path("generatedImageId").asText();
   clearInvocations(planner,imageProvider);var history=cardImages.originals(project,user,base,target);assertEquals(count,((List<?>)history.get("images")).size());assertEquals(initial,history.get("recommendedAssetId"));
   var buffer=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(1400,500,BufferedImage.TYPE_INT_RGB),"png",buffer);var uploaded=assets.uploadCardImage(project,user,new MockMultipartFile("file","replacement.png","image/png",buffer.toByteArray()));String source=String.valueOf(uploaded.get("id"));
   assertThrows(ResponseStatusException.class,()->cardImages.apply(project,user,new InstagramCardImages.Apply(base,target,"UPLOAD",source,original,false)));
   var replaced=cardImages.apply(project,user,new InstagramCardImages.Apply(base,target,"UPLOAD",source,original,true));var current=json.readTree(replaced.get("instagramCards"));assertFalse(current.path(2).path("layout").has("image"));assertEquals(original.path(2).path("layout").path("title"),current.path(2).path("layout").path("title"));
   for(int i=0;i<count;i++)if(i!=2)assertEquals(original.path(i),current.path(i));assertEquals(source,current.path(2).path("imageId").asText());assertEquals(initial,current.path(2).path("initialGeneratedImageId").asText());assets.requireGeneratedSize(project,user,current.path(2).path("replacementImageId").asText(),size);
   assertEquals(initial,cardImages.originals(project,user,base,target).get("recommendedAssetId"));var restored=cardImages.apply(project,user,new InstagramCardImages.Apply(base,target,"AI",initial,current,true));var result=json.readTree(restored.get("instagramCards"));
   assertEquals(initial,result.path(2).path("generatedImageId").asText());assertFalse(result.path(2).path("usesOriginal").asBoolean());assertFalse(result.path(2).has("replacementImageId"));
   for(int i=0;i<count;i++)if(i!=2)assertEquals(original.path(i),result.path(i));var saved=draftService.load(project,user).path("values");assertEquals(result,json.readTree(saved.path("instagramCards").asText()));assertEquals("사용자 캡션 유지",saved.path("instagramCaption").asText());
   assertTrue(java.nio.file.Files.isRegularFile(assets.sourcePath(project,user,source)));assertTrue(java.nio.file.Files.isRegularFile(assets.generatedPath(project,user,initial)));verifyNoInteractions(planner,imageProvider);
 }
 @org.junit.jupiter.params.ParameterizedTest @org.junit.jupiter.params.provider.ValueSource(ints={0,1,2,3,4})
 void everyCardCanRegenerateIndependentlyWithoutChangingCopy(int index) throws Exception {
   String base=campaign(5);generation.tick();var cards=editingCards(base,InstagramImageSize.PORTRAIT);for(var c:cards)((tools.jackson.databind.node.ObjectNode)c).set("layout",fixtureLayout());saveEditingCards(base,cards,InstagramImageSize.PORTRAIT);
   doAnswer(call->{var plan=(tools.jackson.databind.node.ObjectNode)revisionFixture(call.getArgument(1),index,true);plan.put("changeCaption",true).put("caption","AI가 임의로 바꾸려는 캡션");((tools.jackson.databind.node.ObjectNode)plan.path("changes").path(0)).put("title","바꾸면 안 되는 제목").put("body","바꾸면 안 되는 본문");return new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(plan),"gpt-6.2-sol",10,20);}).when(planner).revision(anyString(),any(),anyString(),anyList());
   clearInvocations(imageProvider);String id=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(base,List.of(index),"선택 카드 배경을 밝게",UUID.randomUUID().toString(),cards,"사용자 캡션 유지","IMAGE")).get("id"));generation.tick();assertEquals("COMPLETED",generation.get(project,user,id).get("status"));
   assertEquals(base,draftService.load(project,user).path("values").path("instagramAppliedGenerationJobId").asText());var applied=generation.approveRevision(project,user,id);var updated=json.readTree(applied.get("instagramCards"));for(int n=0;n<5;n++){assertEquals(cards.path(n).path("layout").path("title"),updated.path(n).path("layout").path("title"));assertEquals(cards.path(n).path("layout").path("body"),updated.path(n).path("layout").path("body"));if(n==index)assertFalse(updated.path(n).path("layout").has("image"));else assertEquals(cards.path(n).path("layout"),updated.path(n).path("layout"));}
   for(int i=0;i<5;i++){assertEquals(cards.path(i).path("title"),updated.path(i).path("title"));assertEquals(cards.path(i).path("body"),updated.path(i).path("body"));if(i!=index)assertEquals(cards.path(i).path("generatedImageId"),updated.path(i).path("generatedImageId"));else assertNotEquals(cards.path(i).path("generatedImageId"),updated.path(i).path("generatedImageId"));assertEquals(cards.path(i).path("initialGeneratedImageId"),updated.path(i).path("initialGeneratedImageId"));}
   assertEquals("사용자 캡션 유지",draftService.load(project,user).path("values").path("instagramCaption").asText());verify(imageProvider,times(1)).render(anyString(),argThat(refs->refs.size()>=2),anyString());
 }
 @Test void restoreSurvivesReorderingAndAiRevisionAndRejectsStaleOrForeignChoices() throws Exception {
   String base=campaign(5);generation.tick();var cards=editingCards(base,InstagramImageSize.PORTRAIT);var moved=cards.remove(2);cards.insert(0,moved);saveEditingCards(base,cards,InstagramImageSize.PORTRAIT);
   doAnswer(call->new com.localfunding.ax.service.AxCoachOpenAi.Reply(json.writeValueAsString(revisionFixture(call.getArgument(1),0,true)),"gpt-6.2-sol",10,20)).when(planner).revision(anyString(),any(),anyString(),anyList());
   String revision=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(base,List.of(0),"배경 변경",UUID.randomUUID().toString(),cards,"사용자 캡션 유지","IMAGE")).get("id"));generation.tick();var current=json.readTree(generation.approveRevision(project,user,revision).get("instagramCards"));String target=current.path(0).path("id").asText(),initial=cards.path(0).path("initialGeneratedImageId").asText();
   assertEquals(initial,cardImages.originals(project,user,revision,target).get("recommendedAssetId"));clearInvocations(planner,imageProvider);
   assertThrows(ResponseStatusException.class,()->cardImages.originals(project,user+999,revision,target));assertThrows(ResponseStatusException.class,()->cardImages.apply(project,user,new InstagramCardImages.Apply(revision,target,"AI",UUID.randomUUID().toString(),current,true)));
   var restored=json.readTree(cardImages.apply(project,user,new InstagramCardImages.Apply(revision,target,"AI",initial,current,true)).get("instagramCards"));assertEquals(initial,restored.path(0).path("generatedImageId").asText());for(int i=1;i<5;i++)assertEquals(current.path(i),restored.path(i));
   assertThrows(ResponseStatusException.class,()->cardImages.apply(project,user,new InstagramCardImages.Apply(revision,target,"AI",initial,current,true)));verifyNoInteractions(planner,imageProvider);
   String next=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(revision,List.of(0),"복원 이미지 다시 수정",UUID.randomUUID().toString(),restored,"사용자 캡션 유지","IMAGE")).get("id"));generation.tick();assertEquals("COMPLETED",generation.get(project,user,next).get("status"));
   String shared=restored.path(1).path("generatedImageId").asText();var duplicate=json.readTree(cardImages.apply(project,user,new InstagramCardImages.Apply(revision,target,"AI",shared,restored,true)).get("instagramCards"));assertEquals(duplicate.path(0).path("generatedImageId"),duplicate.path(1).path("generatedImageId"));
   String duplicatedRevision=String.valueOf(generation.revise(project,user,new InstagramGeneration.Revision(revision,List.of(0),"선택 카드만 재생성",UUID.randomUUID().toString(),duplicate,"사용자 캡션 유지","IMAGE")).get("id"));generation.tick();var selectedResult=(tools.jackson.databind.JsonNode)generation.get(project,user,duplicatedRevision).get("result");assertEquals("COMPLETED",generation.get(project,user,duplicatedRevision).get("status"));assertEquals(shared,selectedResult.path("cards").path(1).path("generatedImageId").asText());assertNotEquals(shared,selectedResult.path("cards").path(0).path("generatedImageId").asText());
 }
 @Test void cardUploadBypassesOriginalPhotoCountLimitWithoutDeletingReferences() throws Exception {
   var data=new ByteArrayOutputStream();ImageIO.write(new BufferedImage(400,500,BufferedImage.TYPE_INT_RGB),"png",data);var file=new MockMultipartFile("file","product.png","image/png",data.toByteArray());
   for(int i=0;i<5;i++)assets.upload(project,user,file,true);assertEquals(5,assets.sources(project,user).size());var stored=assets.uploadCardImage(project,user,file);assertEquals(5,assets.sources(project,user).size());assertTrue(java.nio.file.Files.exists(assets.sourcePath(project,user,String.valueOf(stored.get("id")))));
 }
 @Test void invalidCardRevisionNeverChangesTheOriginalDraft() throws Exception {
   when(planner.caption(anyString(),anyString(),anyString(),anyInt())).thenReturn(new com.localfunding.ax.service.AxCoachOpenAi.Reply("{\"captions\":[\""+"긴".repeat(61)+"\",\"정상 문구\"]}","mock-caption",12,24));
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
