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
   assertDoesNotThrow(()->InstagramPublications.validate(new InstagramPublications.Request(1,List.of(asset,asset,asset),"",json.createObjectNode(),key,true,null)));
 }
 @Test void acceptsBothMySqlDateRepresentations() {
   var date=LocalDateTime.of(2026,11,24,12,0);
   assertEquals(InstagramTime.instant(Timestamp.valueOf(date)),InstagramTime.instant(date));
 }
 @Test void rejectsReelsAndMalformedTagsOrTooManyCollaborators() {
   var json=JsonMapper.builder().build();var ids=Collections.nCopies(3,UUID.randomUUID().toString());
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,ids,"",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"REELS",List.of(),List.of())));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,ids,"",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"IMAGE",List.of(new InstagramPublications.UserTag(3,"person",.5,.5)),List.of())));
   assertThrows(Exception.class,()->InstagramPublications.validate(new InstagramPublications.Request(1,ids,"",json.createObjectNode(),UUID.randomUUID().toString(),true,null,"IMAGE",List.of(),List.of("a","b","c","d"))));
 }

}
