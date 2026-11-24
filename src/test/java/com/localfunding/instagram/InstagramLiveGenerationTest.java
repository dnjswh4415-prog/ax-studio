package com.localfunding.instagram;

import com.localfunding.ax.dto.AxGoalRequest;
import com.localfunding.ax.service.AxGoalService;
import com.localfunding.ax.service.AxProjectDeletionService;
import com.localfunding.user.dto.UserCreateRequest;
import com.localfunding.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

/** Explicit opt-in: three real card requests and one caption request, isolated QA DB. */
@SpringBootTest(properties={"instagram.scheduler-initial-delay-ms=999999999","ax.coach.read-timeout-ms=60000"})
@EnabledIfEnvironmentVariable(named="AX_INSTAGRAM_LIVE_TEST",matches="true")
class InstagramLiveGenerationTest {
  @Autowired InstagramGeneration generation;
  @Autowired UserService users;
  @Autowired AxGoalService goals;
  @Autowired AxProjectDeletionService deletion;
  @Autowired JdbcTemplate db;
  @Autowired JsonMapper json;
  @Test void realProviderGeneratesThreeFiveSevenAndCaptionSuggestions() {
    long user=users.createUser(new UserCreateRequest("ig-live-"+UUID.randomUUID()+"@example.test","qa-password-2026","Instagram QA","01000000000")).id();
    long project=0;
    try {
      project=goals.save(user,new AxGoalRequest(null,AxGoalRequest.GoalType.ONLINE_FUNDING,"FUNDING")).projectId();
      db.update("UPDATE ax_projects SET title=? WHERE id=?","손으로 만든 도자기 컵 기획",project);
      for(int count:new int[]{3,5,7}){
        String id=String.valueOf(generation.create(project,user,new InstagramGeneration.Request(count,"제품 소개 글",count==3?"저장 유도":count==5?"댓글 참여":"상품 보기",json.createObjectNode().put("instagramTitle","손으로 만든 도자기 컵"),UUID.randomUUID().toString())).get("id"));
        generation.tick();var job=generation.get(project,user,id);
        assertEquals("COMPLETED",job.get("status"),String.valueOf(job.get("errorMessage")));
        JsonNode result=(JsonNode)job.get("result");assertEquals(count,result.path("cards").size());assertFalse(result.path("caption").asText().isBlank());
        assertFalse(String.valueOf(job.get("model")).startsWith("mock"));for(var card:result.path("cards")){assertTrue(card.path("title").asText().length()<=20);assertTrue(card.path("body").asText().length()<=60);}assertNotNull(job.get("inputTokens"));assertNotNull(job.get("outputTokens"));
        System.out.println("LIVE_INSTAGRAM count="+count+" model="+job.get("model")+" inputTokens="+job.get("inputTokens")+" outputTokens="+job.get("outputTokens"));
      }
      assertEquals(2,generation.reviseCaption(project,user,new InstagramGeneration.CaptionRequest("손으로 만든 도자기 컵을 소개합니다.","감성적으로",UUID.randomUUID().toString())).path("captions").size());
    } finally {if(project>0)deletion.delete(project,user);db.update("DELETE FROM users WHERE id=?",user);}
  }
}
