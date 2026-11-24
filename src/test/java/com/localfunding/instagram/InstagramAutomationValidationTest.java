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
   assertDoesNotThrow(()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset,asset),"",json.createObjectNode(),key,true,null)));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,Collections.nCopies(8,asset),"",json.createObjectNode(),key,true,null)));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,true,null,"REELS")));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,true,Instant.now().minusSeconds(60))));
   assertDoesNotThrow(()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset),"",json.createObjectNode(),key,true,null)));
 }
 @Test void validatesPeopleWithoutInventedAccounts() {
   assertDoesNotThrow(()->InstagramPublications.validatePeople(List.of("valid.name"),3));
   assertThrows(Exception.class,()->InstagramPublications.validatePeople(List.of("@invalid"),3));
   assertThrows(Exception.class,()->InstagramPublications.validatePeople(List.of("a","b","c","d"),3));
   assertThrows(Exception.class,()->InstagramPublications.validatePeople(List.of("same","same"),20));
 }
 @Test void acceptsBothMySqlDateRepresentations() {
   var date=LocalDateTime.of(2026,11,24,12,0);
   assertEquals(InstagramTime.instant(Timestamp.valueOf(date)),InstagramTime.instant(date));
 }
}
