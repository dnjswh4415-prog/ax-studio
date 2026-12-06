package com.localfunding.instagram;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;

class InstagramPlannerTest {
    final JsonMapper json=JsonMapper.builder().build();
    @Test void usesDetailPageResponsesStructureWithInstagramSchemaAndRealImageInput() throws Exception {
        var captured=new AtomicReference<JsonNode>();var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/responses",exchange->{captured.set(json.readTree(exchange.getRequestBody().readAllBytes()));
            byte[] bytes=json.writeValueAsString(Map.of("status","completed","usage",Map.of("input_tokens",11,"output_tokens",22),"output",List.of(Map.of("content",List.of(Map.of("type","output_text","text","{\"verified\":true}")))))).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();});server.start();
        try{
            var planner=new InstagramPlanner(json,"fixture-key","gpt-6.2-sol",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/responses"));
            for(var size:InstagramImageSize.values())for(int count:new int[]{3,5,7}){
                var reply=planner.plan(size.context("{\"savedProject\":{\"brand_name\":\"DB 브랜드\"}}",json),count,"브랜드 이야기","댓글 참여",List.of("data:image/jpeg;base64,ZmFrZQ=="));
                var request=captured.get();assertEquals("gpt-6.2-sol",request.path("model").asText());assertTrue(request.path("text").path("format").path("strict").asBoolean());
                var specification=json.readTree(request.path("input").path(0).path("content").path(0).path("text").asText()).path("project").path("imageSpecification");assertEquals(size.key,specification.path("size").asText());assertEquals(size.width,specification.path("width").asInt());assertEquals(size.height,specification.path("height").asInt());
                var schema=request.path("text").path("format").path("schema");assertEquals(count,schema.path("properties").path("cards").path("minItems").asInt());assertEquals(count,schema.path("properties").path("cards").path("maxItems").asInt());
                assertTrue(schema.path("properties").has("keyMessage"));assertTrue(schema.path("properties").has("hashtags"));
                assertEquals(json.valueToTree(List.of("없음","댓글 참여")),schema.path("properties").path("cards").path("items").path("properties").path("cta").path("enum"));
                assertEquals("input_image",request.path("input").path(0).path("content").path(2).path("type").asText());assertTrue(request.path("instructions").asText().contains("댓글 참여"));
                assertEquals(11,reply.inputTokens());assertEquals(22,reply.outputTokens());
            }
        }finally{server.stop(0);}
    }
    @Test void rejectsWrongRoleModelAndReportsAuthenticationWithoutExposingSecrets() throws Exception {
        var endpoint=URI.create("http://127.0.0.1/unused");assertThrows(Exception.class,()->new InstagramPlanner(json,"fixture","image-model",endpoint).requireConfigured());
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);server.createContext("/responses",exchange->{byte[] body="private-provider-body".getBytes();exchange.sendResponseHeaders(401,body.length);exchange.getResponseBody().write(body);exchange.close();});server.start();
        try{var planner=new InstagramPlanner(json,"secret-test-only","gpt-6.2-sol",URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/responses"));var error=assertThrows(Exception.class,()->planner.plan("{}",3,"제품 소개 글","저장 유도",List.of()));assertTrue(error.getMessage().contains("401"));assertFalse(error.getMessage().contains("secret-test-only"));assertFalse(error.getMessage().contains("private-provider-body"));}finally{server.stop(0);}
    }
    tools.jackson.databind.node.ObjectNode current(){var result=json.createObjectNode();var cards=result.putArray("cards");for(int i=0;i<3;i++)cards.addObject().put("title","현재 제목").put("body","현재 본문").put("generatedImageId","asset-"+i).put("imagePrompt","현재 제품 구도").put("visualDirection","자연광");return result;}
    @Test void recoversLegacyGoalWithoutChangingCopyOrImages(){
        for(String goal:List.of("저장 유도","댓글 참여","상품 보기")){
            var plan=current();((tools.jackson.databind.node.ObjectNode)plan.path("cards").path(2)).put("role",goal);
            InstagramGeneration.validateGoal(plan,3,goal,true);
            assertEquals(goal,plan.path("cards").path(2).path("cta").asText());
            for(int i=0;i<3;i++){
                assertEquals("asset-"+i,plan.path("cards").path(i).path("generatedImageId").asText());
                assertEquals("현재 제목",plan.path("cards").path(i).path("title").asText());
                assertEquals("현재 본문",plan.path("cards").path(i).path("body").asText());
                if(i<2)assertEquals("없음",plan.path("cards").path(i).path("cta").asText());
            }
        }
    }
    @Test void refusesWrongExplicitOrAmbiguousLegacyGoals(){
        var plan=current();var last=(tools.jackson.databind.node.ObjectNode)plan.path("cards").path(2);last.put("role","저장 유도").put("cta","상품 보기");
        assertThrows(Exception.class,()->InstagramGeneration.validateGoal(plan,3,"저장 유도",true));assertEquals("상품 보기",last.path("cta").asText());
        last.remove("cta");assertThrows(Exception.class,()->InstagramGeneration.validateGoal(plan,3,"저장 유도",false));
        last.put("role","행동 유도");assertThrows(Exception.class,()->InstagramGeneration.validateGoal(plan,3,"저장 유도",true));
        assertFalse(last.has("cta"));
    }
    @Test void copyOnlyRevisionKeepsEveryImageAndEnforcesExplicitCardScope(){
        var source=current();var plan=json.createObjectNode().put("summary","3번째 카드 문구 수정").put("changeCaption",false).put("caption","");
        plan.putArray("changes").addObject().put("cardIndex",2).put("title","수정 제목").put("body","수정 본문").put("imagePrompt","현재 제품 구도").put("visualDirection","자연광").put("regenerateImage",false);
        var request=json.createObjectNode();request.putArray("targetHints").add(2);var result=InstagramGeneration.revisionPlan(source.deepCopy(),request,plan);
        assertEquals("COPY",result.path("revisionKind").asText());assertEquals("수정 제목",result.path("cards").path(2).path("title").asText());
        for(int i=0;i<3;i++)assertEquals("asset-"+i,result.path("cards").path(i).path("generatedImageId").asText());
        ((tools.jackson.databind.node.ObjectNode)plan.path("changes").path(0)).put("cardIndex",0);assertThrows(Exception.class,()->InstagramGeneration.revisionPlan(source.deepCopy(),request,plan));
    }
    @Test void imageOnlyRevisionCannotChangeCaptionOrCardCopy(){
        var source=current();source.put("caption","사용자 캡션");((tools.jackson.databind.node.ObjectNode)source.path("cards").path(2)).put("replacementImageId","current-upload");
        var request=json.createObjectNode().put("mode","IMAGE");request.putArray("targetHints").add(2);
        var plan=json.createObjectNode().put("summary","선택한 카드 배경 수정").put("changeCaption",true).put("caption","허용하지 않은 캡션 변경");
        plan.putArray("changes").addObject().put("cardIndex",2).put("title","허용하지 않은 제목").put("body","허용하지 않은 본문").put("imagePrompt","밝은 아이보리 배경").put("visualDirection","자연광").put("regenerateImage",false);
        var result=InstagramGeneration.revisionPlan(source,request,plan);
        assertEquals("IMAGE",result.path("revisionKind").asText());assertFalse(result.path("changeCaption").asBoolean());assertEquals("사용자 캡션",result.path("caption").asText());
        assertEquals("현재 제목",result.path("cards").path(2).path("title").asText());assertEquals("현재 본문",result.path("cards").path(2).path("body").asText());
        assertEquals("current-upload",result.path("cards").path(2).path("previousImageId").asText());assertFalse(result.path("cards").path(2).has("replacementImageId"));
        assertEquals("asset-0",result.path("cards").path(0).path("generatedImageId").asText());assertEquals("asset-1",result.path("cards").path(1).path("generatedImageId").asText());
    }
    @Test @EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_PLANNER_LIVE_TEST",matches="true")
    void liveGptPlansOnceFromNonPrivateReference() throws Exception {
        String key=System.getenv("SCHOOL_AI_API_KEY"),model=System.getenv("SCHOOL_AI_TEXT_MODEL"),url=System.getenv("SCHOOL_AI_TEXT_RESPONSES_URL");
        if(model==null||model.isBlank())model="gpt-6.2-sol";if(url==null||url.isBlank())url="https://api.baze.co/v1/gateway/responses/";
        var planner=new InstagramPlanner(json,key,model,URI.create(url));
        String ref=InstagramImageProduction.reference(java.nio.file.Files.readAllBytes(java.nio.file.Path.of(System.getenv("AX_INSTAGRAM_IMAGE_SOURCE"))));
        var reply=planner.plan(InstagramImageSize.LANDSCAPE.context("{\"savedProject\":{\"title\":\"비공개 정보 없는 연결 검증\",\"description\":\"기하학 테스트 이미지입니다. 실제 상품·브랜드·효능 정보는 없습니다.\"}}",json),3,"제품 소개 글","저장 유도",List.of(ref));
        var result=InstagramGeneration.validate(json.readTree(reply.text()),3);assertEquals("저장 유도",result.path("cards").path(2).path("cta").asText());
        java.nio.file.Files.writeString(java.nio.file.Path.of(System.getenv("AX_INSTAGRAM_IMAGE_OUTPUT")).resolve("live-gpt-plan.json"),json.writeValueAsString(result));
        System.out.println("LIVE_GPT_OK model="+reply.model()+" cards=3 inputTokens="+reply.inputTokens()+" outputTokens="+reply.outputTokens());
    }
}
