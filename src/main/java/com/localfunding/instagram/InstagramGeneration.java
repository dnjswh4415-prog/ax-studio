package com.localfunding.instagram;

import com.localfunding.ax.service.AxCoachContext;
import com.localfunding.ax.service.AxCoachOpenAi;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class InstagramGeneration {
    private final JdbcTemplate db;private final InstagramAccess access;private final AxCoachContext context;
    private final AxCoachOpenAi ai;private final JsonMapper json;
    private final AtomicBoolean running=new AtomicBoolean();
    private final ExecutorService worker=Executors.newSingleThreadExecutor(Thread.ofPlatform().daemon().name("instagram-generation").factory());
    public record Request(int count,String format,String goal,JsonNode writing,String idempotencyKey) {}
    public InstagramGeneration(JdbcTemplate db,InstagramAccess access,AxCoachContext context,AxCoachOpenAi ai,JsonMapper json) {
        this.db=db;this.access=access;this.context=context;this.ai=ai;this.json=json;
    }
    public Map<String,Object> create(long project,Long user,Request request) {
        access.owner(project,user);
        if(request==null||!Set.of(3,5,7).contains(request.count())||!Set.of("제품 소개 글","브랜드 이야기","사용 가이드").contains(Objects.toString(request.format(),""))
            ||!Set.of("저장 유도","댓글 참여","상품 보기").contains(Objects.toString(request.goal(),""))||request.idempotencyKey()==null||!request.idempotencyKey().matches("[A-Za-z0-9_-]{16,80}"))
            throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"홍보 형식·목표·3/5/7장 구성을 확인해 주세요.");
        var prior=db.queryForList("SELECT id,request_json FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey());
        String requestHash=InstagramPublications.hash(json.writeValueAsString(request));
        if(!prior.isEmpty()) {
            if(!requestHash.equals(json.readTree(String.valueOf(prior.getFirst().get("request_json"))).path("requestHash").asText()))
                throw InstagramPublications.fail(HttpStatus.CONFLICT,"같은 생성 요청 키로 다른 구성안을 요청할 수 없습니다.");
            return get(project,user,String.valueOf(prior.getFirst().get("id")));
        }
        ai.requireConfigured();
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE user_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,user)>=20)
            throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"사용자별 AI 구성안 생성 한도(시간당 20회)에 도달했습니다.");
        String facts=context.describe(project,user,"sns_instagram","Instagram 구성안 생성",request.writing());
        var stored=json.createObjectNode();stored.put("context",facts);stored.put("count",request.count());stored.put("format",request.format());stored.put("goal",request.goal());stored.put("requestHash",requestHash);
        String id=UUID.randomUUID().toString();
        try{db.update("INSERT INTO ax_instagram_generation_jobs(id,ax_project_id,user_id,idempotency_key,request_json) VALUES(?,?,?,?,?)",id,project,user,request.idempotencyKey(),json.writeValueAsString(stored));}
        catch(org.springframework.dao.DuplicateKeyException ex){id=db.queryForObject("SELECT id FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND idempotency_key=?",String.class,project,request.idempotencyKey());}
        return get(project,user,id);
    }
    public Map<String,Object> get(long project,Long user,String id) {
        access.owner(project,user);var rows=db.queryForList("SELECT id,status,request_json,result_json,error_message,input_tokens,output_tokens,model_name,created_at FROM ax_instagram_generation_jobs WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        if(rows.isEmpty())throw InstagramPublications.fail(HttpStatus.NOT_FOUND,"AI 생성 작업을 찾을 수 없습니다.");
        var row=rows.getFirst();var result=new LinkedHashMap<String,Object>();result.put("id",id);result.put("status",row.get("status"));result.put("errorMessage",row.get("error_message"));
        var request=json.readTree(String.valueOf(row.get("request_json")));result.put("configuration",Map.of("count",request.path("count").asInt(),"format",request.path("format").asText(),"goal",request.path("goal").asText()));
        result.put("result",row.get("result_json")==null?null:json.readTree(String.valueOf(row.get("result_json"))));result.put("inputTokens",row.get("input_tokens"));result.put("outputTokens",row.get("output_tokens"));result.put("model",row.get("model_name"));return result;
    }
    public Map<String,Object> cancel(long project,Long user,String id) {
        get(project,user,id);
        db.update("UPDATE ax_instagram_generation_jobs SET status='CANCELLED',locked_until=NULL WHERE id=? AND status IN ('QUEUED','PROCESSING')",id);
        return get(project,user,id);
    }
    @Scheduled(fixedDelayString="${instagram.generation-poll-ms:3000}",initialDelayString="${instagram.scheduler-initial-delay-ms:5000}")
    public void poll() {
        if(!running.compareAndSet(false,true))return;
        worker.execute(()->{try{tick();}catch(Exception ignored){}finally{running.set(false);}});
    }
    public void tick() {
        db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',error_message='서버 재시작으로 생성 결과를 확인하지 못했습니다. 다시 요청해 주세요.' WHERE status='PROCESSING' AND locked_until<CURRENT_TIMESTAMP(6)");
        var jobs=db.queryForList("SELECT * FROM ax_instagram_generation_jobs WHERE status='QUEUED' ORDER BY created_at LIMIT 1");if(jobs.isEmpty())return;
        var job=jobs.getFirst();String id=String.valueOf(job.get("id"));
        if(db.update("UPDATE ax_instagram_generation_jobs SET status='PROCESSING',locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE WHERE id=? AND status='QUEUED'",id)==0)return;
        try {
            var request=json.readTree(String.valueOf(job.get("request_json")));int count=request.path("count").asInt();
            String prompt="""
                Instagram 카드뉴스 구성안을 JSON 객체 하나로 작성하세요. 코드 펜스나 JSON 밖 설명은 금지합니다.
                정확히 %d장, 홍보 형식 '%s', 마지막 장 목표 '%s'입니다.
                확인된 프로젝트 사실만 사용하세요. DB에 없는 제품 효과, 재료, 인증, 수치, 일정, URL은 만들지 마세요.
                추천 표현은 사실과 구분하고, 누락된 정보는 needsConfirmation 배열에 적으세요.
                구조: {"cards":[{"role":"역할","title":"제목","body":"본문"}],"caption":"해시태그 포함 캡션","coaching":"구성 이유","needsConfirmation":["확인할 정보"]}
                카드 제목은 60자, 본문은 160자, 캡션은 2200자 이하로 작성하세요.
                """.formatted(count,request.path("format").asText(),request.path("goal").asText());
            AxCoachOpenAi.Reply reply=null;JsonNode result=null;int input=0,output=0;
            for(int attempt=0;attempt<2;attempt++) {
                reply=ai.generate(request.path("context").asText(),List.of(),prompt,ignored->{},count==7?4500:3000);
                input+=reply.inputTokens()==null?0:reply.inputTokens();output+=reply.outputTokens()==null?0:reply.outputTokens();
                try{result=validate(json.readTree(reply.text().replaceFirst("^```(?:json)?\\s*","").replaceFirst("\\s*```$","")),count);break;}
                catch(Exception ex){prompt+="\n직전 출력의 JSON 스키마 또는 카드 수가 잘못됐습니다. 모든 필드와 정확한 카드 수를 다시 확인하세요.";}
            }
            if(result==null)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"AI 구성안의 형식 또는 카드 장수를 검증하지 못했습니다.");
            db.update("UPDATE ax_instagram_generation_jobs SET status='COMPLETED',result_json=?,input_tokens=?,output_tokens=?,model_name=?,locked_until=NULL WHERE id=? AND status='PROCESSING'",json.writeValueAsString(result),input,output,reply.model(),id);
        }catch(Exception ex){db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',error_message=?,locked_until=NULL WHERE id=? AND status='PROCESSING'",ex instanceof org.springframework.web.server.ResponseStatusException status?Objects.toString(status.getReason(),"AI 생성에 실패했습니다."):"AI 생성에 실패했습니다. 기존 입력은 유지됩니다.",id);}
    }
    static JsonNode validate(JsonNode value,int count) {
        if(!value.isObject()||!value.path("cards").isArray()||value.path("cards").size()!=count||!value.path("caption").isString()||value.path("caption").asText().length()>2200
                ||!value.path("coaching").isString()||value.path("coaching").asText().length()>2000||!value.path("needsConfirmation").isArray()||value.path("needsConfirmation").size()>20)
            throw new IllegalArgumentException("Invalid Instagram plan");
        for(var card:value.path("cards"))for(var field:Map.of("role",80,"title",60,"body",160).entrySet())
            if(!card.path(field.getKey()).isString()||card.path(field.getKey()).asText().isBlank()||card.path(field.getKey()).asText().length()>field.getValue())throw new IllegalArgumentException("Invalid card");
        for(var missing:value.path("needsConfirmation"))if(!missing.isString()||missing.asText().length()>300)throw new IllegalArgumentException("Invalid confirmation");
        return value;
    }
}
