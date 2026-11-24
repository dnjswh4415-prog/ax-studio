package com.localfunding.instagram;

import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class InstagramWebhooks {
    private static final org.slf4j.Logger log=org.slf4j.LoggerFactory.getLogger(InstagramWebhooks.class);
    private final JdbcTemplate db; private final InstagramAccess access; private final InstagramMetaClient meta;
    private final JsonMapper json; private final Environment env; private final TransactionTemplate tx;
    private final AtomicBoolean running=new AtomicBoolean();
    private final ExecutorService worker=Executors.newSingleThreadExecutor(Thread.ofPlatform().daemon().name("instagram-replies").factory());
    public record Rules(boolean commentEnabled,boolean dmEnabled,String keyword,String replyText,boolean approved) {}
    public InstagramWebhooks(JdbcTemplate db,InstagramAccess access,InstagramMetaClient meta,JsonMapper json,Environment env,TransactionTemplate tx) {
        this.db=db;this.access=access;this.meta=meta;this.json=json;this.env=env;this.tx=tx;
    }
    public String verify(String mode,String token,String challenge) {
        String expected=env.getProperty("instagram.webhook-verify-token","");
        if(expected.isBlank() || !"subscribe".equals(mode) || token==null || token.length()>200
                || !MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),token.getBytes(StandardCharsets.UTF_8))
                || challenge==null || !challenge.matches("[0-9]{1,200}"))
            throw InstagramPublications.fail(HttpStatus.FORBIDDEN,"웹훅 검증 토큰을 확인해 주세요.");
        return challenge;
    }
    public static boolean validSignature(byte[] body,String signature,String secret) {
        if(secret==null || secret.isBlank() || signature==null || !signature.matches("sha256=[a-fA-F0-9]{64}")) return false;
        try {var mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
            return MessageDigest.isEqual(mac.doFinal(body),HexFormat.of().parseHex(signature.substring(7)));
        }catch(Exception ex){return false;}
    }
    public void receive(byte[] body,String signature) {
        if(body.length>262144) throw InstagramPublications.fail(HttpStatus.PAYLOAD_TOO_LARGE,"웹훅 요청이 너무 큽니다.");
        if(!validSignature(body,signature,env.getProperty("instagram.meta-app-secret","")))
            throw InstagramPublications.fail(HttpStatus.FORBIDDEN,"웹훅 서명이 올바르지 않습니다.");
        JsonNode root;
        try{root=json.readTree(body);}catch(Exception ex){throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"웹훅 JSON이 올바르지 않습니다.");}
        if(!"instagram".equals(root.path("object").asText())) return;
        int count=0;
        for(var entry:root.path("entry")) {
            String ig=entry.path("id").asText(); if(!ig.matches("[0-9]{1,80}")) continue;
            var connections=db.queryForList("""
                SELECT c.id FROM ax_instagram_connections c LEFT JOIN ax_instagram_automation_rules r ON r.connection_id=c.id
                WHERE c.instagram_id=? AND c.status='CONNECTED'
                ORDER BY (COALESCE(r.comment_enabled,FALSE) OR COALESCE(r.dm_enabled,FALSE)) DESC,c.id DESC LIMIT 1
                """,ig);
            if(connections.isEmpty()) continue;long connection=((Number)connections.getFirst().get("id")).longValue();
            for(var change:entry.path("changes")) {
                if(++count>1000) throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"이벤트 수가 너무 많습니다.");
                if(!"comments".equals(change.path("field").asText())) continue;
                var value=change.path("value");
                insert(connection,ig,"COMMENT",value.path("id").asText(),value.path("from").path("id").asText(),value.path("text").asText(),entry.path("time").asLong(0));
            }
            for(var message:entry.path("messaging")) {
                if(++count>1000) throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"이벤트 수가 너무 많습니다.");
                if(message.path("message").path("is_echo").asBoolean() || !ig.equals(message.path("recipient").path("id").asText())) continue;
                insert(connection,ig,"DM",message.path("message").path("mid").asText(),message.path("sender").path("id").asText(),
                        message.path("message").path("text").asText(),message.path("timestamp").asLong(0)/1000);
            }
        }
    }
    private void insert(long connection,String ig,String type,String external,String sender,String text,long seconds) {
        if(seconds>10_000_000_000L) seconds/=1000;
        if(external.isBlank() || external.length()>200 || !sender.matches("[0-9]{1,80}") || sender.equals(ig) || text.isBlank() || text.length()>5000
                || "COMMENT".equals(type) && !external.matches("[0-9]{1,80}")
                || seconds<=0 || seconds>Instant.now().plusSeconds(300).getEpochSecond()) return;
        db.update("""
            INSERT IGNORE INTO ax_instagram_events(id,connection_id,event_type,external_id,sender_id,event_text,occurred_at)
            VALUES(?,?,?,?,?,?,?)
            """,InstagramPublications.hash(ig+":"+type+":"+external),connection,type,external,sender,text,Timestamp.from(Instant.ofEpochSecond(seconds)));
    }
    public Map<String,Object> rules(long project,Long user,long id) {
        access.account(project,user,id);
        var rows=db.queryForList("SELECT comment_enabled,dm_enabled,keyword,reply_text,updated_at FROM ax_instagram_automation_rules WHERE connection_id=?",id);
        if(rows.isEmpty()) return Map.of("comment_enabled",false,"dm_enabled",false,"keyword","","reply_text","");
        return rows.getFirst();
    }
    public Map<String,Object> saveRules(long project,Long user,long id,Rules rule) {
        var account=access.account(project,user,id);validateRules(rule);
        if(rule.commentEnabled() || rule.dmEnabled()) {
            access.requireEnabled();
            if(env.getProperty("instagram.webhook-verify-token","").isBlank()) throw InstagramPublications.fail(HttpStatus.SERVICE_UNAVAILABLE,"웹훅 검증 토큰을 먼저 설정해 주세요.");
            var scopes=access.permissions(account);
            if(rule.commentEnabled() && !scopes.contains("instagram_manage_comments") || rule.dmEnabled() && !scopes.contains("instagram_manage_messages"))
                throw InstagramPublications.fail(HttpStatus.FORBIDDEN,"댓글·DM 자동 응답 권한을 승인한 뒤 다시 연결해 주세요.");
            var fields=new ArrayList<String>();if(rule.commentEnabled())fields.add("comments");if(rule.dmEnabled())fields.add("messages");
            var result=meta.post(account.instagramId()+"/subscribed_apps",account.token(),Map.of("subscribed_fields",String.join(",",fields)));
            if(!result.path("success").asBoolean()) throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"웹훅 계정 구독을 확인하지 못했습니다.");
        }
        tx.executeWithoutResult(transaction->{
            db.queryForList("SELECT id FROM ax_instagram_connections WHERE instagram_id=? FOR UPDATE",account.instagramId());
            if((rule.commentEnabled()||rule.dmEnabled()) && db.queryForObject("""
                SELECT COUNT(*) FROM ax_instagram_automation_rules r JOIN ax_instagram_connections c ON c.id=r.connection_id
                WHERE c.instagram_id=? AND c.id<>? AND (r.comment_enabled=TRUE OR r.dm_enabled=TRUE)
                """,Integer.class,account.instagramId(),id)>0)
                throw InstagramPublications.fail(HttpStatus.CONFLICT,"이 Instagram 계정은 다른 프로젝트에서 자동 응답 중입니다. 중복 응답을 막기 위해 먼저 해제해 주세요.");
            db.update("""
                INSERT INTO ax_instagram_automation_rules(connection_id,comment_enabled,dm_enabled,keyword,reply_text) VALUES(?,?,?,?,?)
                ON DUPLICATE KEY UPDATE comment_enabled=VALUES(comment_enabled),dm_enabled=VALUES(dm_enabled),keyword=VALUES(keyword),reply_text=VALUES(reply_text),updated_at=CURRENT_TIMESTAMP(6)
                """,id,rule.commentEnabled(),rule.dmEnabled(),rule.keyword().trim(),rule.replyText().trim());
        });
        return rules(project,user,id);
    }
    public static void validateRules(Rules rule) {
        if(rule==null || rule.keyword()==null || rule.replyText()==null || rule.keyword().length()>80 || rule.replyText().getBytes(StandardCharsets.UTF_8).length>1000
                || (rule.commentEnabled()||rule.dmEnabled()) && (!rule.approved() || rule.keyword().isBlank() || rule.replyText().isBlank()))
            throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"키워드·1000바이트 이하 응답 문구를 입력하고 자동 응답을 승인해 주세요.");
    }
    public List<Map<String,Object>> events(long project,Long user,long id) {
        access.account(project,user,id);
        return db.queryForList("SELECT id,event_type,event_text,occurred_at,status,response_text,error_message FROM ax_instagram_events WHERE connection_id=? ORDER BY occurred_at DESC LIMIT 50",id);
    }
    @Scheduled(fixedDelayString="${instagram.reply-poll-ms:5000}",initialDelayString="${instagram.scheduler-initial-delay-ms:5000}")
    public void poll() {
        if(!access.enabled() || !running.compareAndSet(false,true))return;
        worker.execute(()->{try{tick();}catch(Exception ignored){}finally{running.set(false);}});
    }
    public void tick() {
        db.update("UPDATE ax_instagram_events SET status='UNKNOWN',error_message='응답 발송 결과를 확인해야 합니다.',locked_until=NULL WHERE status='SENDING' AND locked_until<CURRENT_TIMESTAMP(6)");
        var rows=db.queryForList("SELECT * FROM ax_instagram_events WHERE status='QUEUED' ORDER BY occurred_at LIMIT 1");
        if(rows.isEmpty())return; var event=rows.getFirst();String id=String.valueOf(event.get("id"));
        // At-most-once delivery: never re-send after a crash or ambiguous network result.
        if(db.update("UPDATE ax_instagram_events SET status='SENDING',locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE WHERE id=? AND status='QUEUED'",id)==0)return;
        boolean sending=false;
        String leasedInstagram=null,leaseToken=UUID.randomUUID().toString();
        try {
            long connection=((Number)event.get("connection_id")).longValue();
            var connectionRow=db.queryForList("SELECT ax_project_id,user_id FROM ax_instagram_connections WHERE id=?",connection).getFirst();
            var account=access.account(((Number)connectionRow.get("ax_project_id")).longValue(),((Number)connectionRow.get("user_id")).longValue(),connection);
            db.update("INSERT IGNORE INTO ax_instagram_response_locks(instagram_id) VALUES(?)",account.instagramId());
            if(db.update("UPDATE ax_instagram_response_locks SET lease_token=?,locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE WHERE instagram_id=? AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(6))",leaseToken,account.instagramId())==0)
                {db.update("UPDATE ax_instagram_events SET status='QUEUED',locked_until=NULL WHERE id=?",id);return;}
            leasedInstagram=account.instagramId();
            var ruleRows=db.queryForList("SELECT * FROM ax_instagram_automation_rules WHERE connection_id=?",connection);
            boolean dm="DM".equals(event.get("event_type"));
            if(ruleRows.isEmpty()) {skip(id,"자동 응답 규칙이 꺼져 있습니다.");return;}
            var rule=ruleRows.getFirst(); Instant occurred=InstagramTime.instant(event.get("occurred_at"));
            if(!truth(rule.get(dm?"dm_enabled":"comment_enabled")) || occurred.getEpochSecond()<InstagramTime.instant(rule.get("updated_at")).getEpochSecond())
                {skip(id,"규칙 활성화 이전 이벤트 또는 비활성 규칙입니다.");return;}
            if(occurred.isBefore(Instant.now().minusSeconds(86400))) {skip(id,"자동 응답 허용 시간(24시간)을 지났습니다.");return;}
            String keyword=String.valueOf(rule.get("keyword"));
            if(!String.valueOf(event.get("event_text")).toLowerCase(Locale.ROOT).contains(keyword.toLowerCase(Locale.ROOT)))
                {skip(id,"키워드가 일치하지 않습니다.");return;}
            int recent=db.queryForObject("SELECT COUNT(*) FROM ax_instagram_events WHERE connection_id=? AND id<>? AND status IN ('SENT','SENDING','UNKNOWN') AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,connection,id);
            if(recent>=20) {skip(id,"계정별 시간당 20회 자동 응답 한도에 도달했습니다.");return;}
            if(dm && db.queryForObject("SELECT COUNT(*) FROM ax_instagram_events WHERE connection_id=? AND sender_id=? AND id<>? AND event_type='DM' AND status IN ('SENT','SENDING','UNKNOWN') AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,connection,event.get("sender_id"),id)>0)
                {skip(id,"같은 수신자에게 1시간 내 중복 자동 응답하지 않습니다.");return;}
            access.require(account,dm?"instagram_manage_messages":"instagram_manage_comments");
            String reply=String.valueOf(rule.get("reply_text"));
            if(db.update("UPDATE ax_instagram_events e JOIN ax_instagram_response_locks l ON l.instagram_id=? SET e.response_text=? WHERE e.id=? AND e.status='SENDING' AND l.lease_token=? AND l.locked_until>CURRENT_TIMESTAMP(6)",account.instagramId(),reply,id,leaseToken)!=1)return;
            sending=true;
            JsonNode result=dm?meta.post(account.instagramId()+"/messages",account.token(),Map.of("recipient",Map.of("id",event.get("sender_id")),"message",Map.of("text",reply)))
                    :meta.post(String.valueOf(event.get("external_id"))+"/replies",account.token(),Map.of("message",reply));
            String response=result.path(dm?"message_id":"id").asText();
            if(response.isBlank()) throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"응답 발송 결과를 확인하지 못했습니다.");
            db.update("UPDATE ax_instagram_events SET status='SENT',response_id=?,locked_until=NULL WHERE id=?",response.substring(0,Math.min(response.length(),200)),id);
        } catch(Exception ex) {
            log.warn("Instagram event {} failed: {}",id,ex.getClass().getSimpleName(),ex);
            db.update("UPDATE ax_instagram_events SET status=?,error_message=?,locked_until=NULL WHERE id=?",!sending||ex instanceof InstagramMetaClient.Rejected?"FAILED":"UNKNOWN",InstagramInsights.safe(ex),id);
        } finally {
            if(leasedInstagram!=null) db.update("UPDATE ax_instagram_response_locks SET lease_token=NULL,locked_until=NULL WHERE instagram_id=? AND lease_token=?",leasedInstagram,leaseToken);
        }
    }
    private static boolean truth(Object value) {return Boolean.TRUE.equals(value)||value instanceof Number n&&n.intValue()!=0;}
    private void skip(String id,String reason) {db.update("UPDATE ax_instagram_events SET status='SKIPPED',error_message=?,locked_until=NULL WHERE id=?",reason,id);}
}
