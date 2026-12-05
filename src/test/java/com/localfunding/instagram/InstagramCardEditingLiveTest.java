package com.localfunding.instagram;

import com.localfunding.ax.service.AxDraftService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.json.JsonMapper;
import javax.imageio.ImageIO;
import java.net.URI;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Opt-in only: two GPT calls and one image edit using synthetic, non-private reference files. */
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_EDIT_LIVE_TEST",matches="true")
class InstagramCardEditingLiveTest {
 @Test void rewritesTextAndEditsOnlyTheSelectedImageWithBothReferences() throws Exception {
   var json=JsonMapper.builder().build();String key=System.getenv("SCHOOL_AI_API_KEY");assertNotNull(key);
   var planner=new InstagramPlanner(json,key,System.getenv("SCHOOL_AI_TEXT_MODEL"),URI.create(System.getenv("SCHOOL_AI_TEXT_RESPONSES_URL")));
   var gateway=new InstagramImageGateway(json,key,System.getenv("SCHOOL_AI_IMAGE_MODEL"),URI.create(System.getenv("SCHOOL_AI_IMAGE_URL")));
   Path source=Path.of(System.getenv("AX_INSTAGRAM_IMAGE_SOURCE")),previous=Path.of(System.getenv("AX_INSTAGRAM_PREVIOUS_IMAGE")),output=Path.of(System.getenv("AX_INSTAGRAM_IMAGE_OUTPUT"));Files.createDirectories(output);
   String context=InstagramImageSize.PORTRAIT.context("{\"savedProject\":{\"title\":\"공개 정보 없는 이미지 수정 검증\",\"description\":\"실제 상품이 아닌 색상 도형 참조입니다. 효능·브랜드·가격을 만들지 마세요.\"}}",json);
   var refs=List.of(InstagramImageProduction.reference(Files.readAllBytes(source)));
   var copy=planner.caption(context,"기하학 도형으로 만든 테스트 이미지입니다.","설명을 짧게 작성해 주세요.",2200);assertEquals(2,json.readTree(copy.text()).path("captions").size());
   var current=json.createObjectNode().put("caption","사용자 캡션 보존");var cards=current.putArray("cards");for(int i=0;i<3;i++)cards.addObject().put("title","검증 카드 "+(i+1)).put("body","현재 문구 유지").put("imagePrompt","제품 형태와 색상을 유지하고 자연광으로 연출").put("visualDirection","따뜻한 아이보리 배경").put("generatedImageId","existing-"+i);
   var reply=planner.revision(context,cards,"3번째 카드 이미지만 배경을 밝은 아이보리로 수정해 주세요. 제목·본문·캡션은 유지하세요.",refs);
   var request=json.createObjectNode().put("mode","IMAGE");request.putArray("targetHints").add(2);var planned=InstagramGeneration.revisionPlan(current,request,json.readTree(reply.text()));
   assertEquals("existing-0",planned.path("cards").path(0).path("generatedImageId").asText());assertEquals("existing-1",planned.path("cards").path(1).path("generatedImageId").asText());assertFalse(planned.path("cards").path(2).has("generatedImageId"));assertEquals("검증 카드 3",planned.path("cards").path(2).path("title").asText());assertEquals("사용자 캡션 보존",planned.path("caption").asText());
   var env=new MockEnvironment().withProperty("school-ai.api-key",key).withProperty("school-ai.image-model",System.getenv("SCHOOL_AI_IMAGE_MODEL")).withProperty("instagram.storage-dir",output.toString());
   var assets=spy(new InstagramAssets(mock(JdbcTemplate.class),mock(InstagramAccess.class),env,mock(AxDraftService.class)));doReturn(previous).when(assets).generatedPath(1,1L,"previous-card");
   var production=new InstagramImageProduction(gateway,assets,env);var changed=planned.path("cards").path(2);String id=production.generate(1,1L,refs,"실제 상품 아님, 테스트 도형","아이보리, 따뜻한 자연광","선택 카드 수정",changed.path("imagePrompt").asText(),"배경을 밝은 아이보리로","previous-card",2,InstagramImageSize.PORTRAIT);
   var image=ImageIO.read(output.resolve(id+".jpg").toFile());assertEquals(1080,image.getWidth());assertEquals(1350,image.getHeight());verify(assets).generatedPath(1,1L,"previous-card");Files.copy(output.resolve(id+".jpg"),output.resolve("edited-card-3.jpg"),StandardCopyOption.REPLACE_EXISTING);
   Files.writeString(output.resolve("live-edit-result.json"),json.writeValueAsString(Map.of("plannerModel",reply.model(),"imageModel",System.getenv("SCHOOL_AI_IMAGE_MODEL"),"captionCandidates",2,"selectedCard",3,"referenceImages",2,"width",1080,"height",1350,"captionPreserved",true,"otherCardsPreserved",true,"instagramPublished",false)));
   System.out.println("LIVE_EDIT_OK planner="+reply.model()+" image="+System.getenv("SCHOOL_AI_IMAGE_MODEL")+" selectedCard=3 references=2 dimensions=1080x1350");
 }
}
