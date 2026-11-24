package com.localfunding.instagram;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import java.time.*;
import java.sql.Timestamp;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class InstagramAutomationValidationTest {
 @Test void validatesApprovalCountsAndSchedule() {
   var json=JsonMapper.builder().build();String asset=UUID.randomUUID().toString();String key=UUID.randomUUID().toString();
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,false,null)));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset,asset),"",json.createObjectNode(),key,true,null)));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,true,Instant.now().minusSeconds(60))));
   assertDoesNotThrow(()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,true,null)));
 }
 @Test void validatesRulesWithoutImplicitApproval() {
   assertThrows(Exception.class,()->InstagramWebhooks.validateRules(new InstagramWebhooks.Rules(true,false,"안내","응답",false)));
   assertThrows(Exception.class,()->InstagramWebhooks.validateRules(new InstagramWebhooks.Rules(false,true,"안내","가".repeat(400),true)));
   assertDoesNotThrow(()->InstagramWebhooks.validateRules(new InstagramWebhooks.Rules(false,false,"","",false)));
   assertFalse(InstagramWebhooks.validSignature("{}".getBytes(StandardCharsets.UTF_8),"sha256="+"0".repeat(64),"test-secret"));
 }
 @Test void acceptsBothMySqlDateRepresentations() {
   var date=LocalDateTime.of(2026,11,24,12,0);
   assertEquals(InstagramTime.instant(Timestamp.valueOf(date)),InstagramTime.instant(date));
 }
}
