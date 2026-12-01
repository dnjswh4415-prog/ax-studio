package com.localfunding.instagram;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class InstagramPublications {
    private static final org.slf4j.Logger log=org.slf4j.LoggerFactory.getLogger(InstagramPublications.class);
    private final JdbcTemplate db; private final InstagramAccess access; private final InstagramAssets assets;
    private final InstagramMetaClient meta; private final JsonMapper json;
    private final ExecutorService worker=Executors.newSingleThreadExecutor(Thread.ofPlatform().daemon().name("instagram-publisher").factory());
    private final AtomicBoolean running=new AtomicBoolean();
    public record Request(long accountId,List<String> assetIds,String caption,JsonNode snapshot,
                          String idempotencyKey,boolean approved,Instant scheduledAt,String mediaType,List<String> userTags,List<String> collaborators) {
        public Request(long accountId,List<String> assetIds,String caption,JsonNode snapshot,String idempotencyKey,boolean approved,Instant scheduledAt,String mediaType) {
            this(accountId,assetIds,caption,snapshot,idempotencyKey,approved,scheduledAt,mediaType,List.of(),List.of());
        }
        public Request(long accountId,List<String> assetIds,String caption,JsonNode snapshot,String idempotencyKey,boolean approved,Instant scheduledAt) {
            this(accountId,assetIds,caption,snapshot,idempotencyKey,approved,scheduledAt,"IMAGE");
        }
    }
    public InstagramPublications(JdbcTemplate db,InstagramAccess access,InstagramAssets assets,InstagramMetaClient meta,JsonMapper json) {
        this.db=db;this.access=access;this.assets=assets;this.meta=meta;this.json=json;
    }
    public Map<String,Object> create(long project,Long user,Request request) {
        access.owner(project,user); validate(request);
        String hash=hash(json.writeValueAsString(request));
        var existing=db.queryForList("SELECT * FROM ax_instagram_publications WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey());
        if(!existing.isEmpty()) {
            if(!hash.equals(existing.getFirst().get("request_hash"))) throw fail(HttpStatus.CONFLICT,"같은 멱등성 키로 다른 콘텐츠를 게시할 수 없습니다.");
            return present(existing.getFirst());
        }
        access.requireEnabled(); var account=access.account(project,user,request.accountId()); access.require(account,"instagram_content_publish");
        var campaignCards=request.snapshot().path("cards");
        if(campaignCards.isArray()&&java.util.stream.StreamSupport.stream(campaignCards.spliterator(),false).anyMatch(card->card.hasNonNull("generatedImageId"))){
            if(!Set.of(3,5,7).contains(campaignCards.size())||campaignCards.size()!=request.assetIds().size())throw fail(HttpStatus.BAD_REQUEST,"완성한 AI 카드 장수와 게시 이미지 장수가 다릅니다.");
            for(var card:campaignCards){
                String generated=card.path("generatedImageId").asText(),job=card.path("generationJobId").asText();
                var rows=db.queryForList("SELECT result_json FROM ax_instagram_generation_jobs WHERE id=? AND ax_project_id=? AND user_id=? AND status='COMPLETED'",job,project,user);
                if(rows.isEmpty()||generated.isBlank())throw fail(HttpStatus.CONFLICT,"AI 이미지 생성이 끝난 뒤 게시해 주세요.");
                boolean found=false;for(var result:json.readTree(String.valueOf(rows.getFirst().get("result_json"))).path("cards"))if(generated.equals(result.path("generatedImageId").asText()))found=true;
                if(!found)throw fail(HttpStatus.CONFLICT,"게시 이미지와 생성 결과가 다릅니다.");
                try{assets.generatedPath(project,user,generated);}catch(java.io.IOException ex){throw fail(HttpStatus.CONFLICT,"생성된 이미지 파일을 확인해 주세요.");}
                if(card.path("usesOriginal").asBoolean())try{assets.sourcePath(project,user,card.path("imageId").asText());}catch(java.io.IOException ex){throw fail(HttpStatus.CONFLICT,"선택한 원본 사진을 확인해 주세요.");}
            }
        }
        String mediaType=request.mediaType()==null?"IMAGE":request.mediaType();
        for(String id:request.assetIds()) {
            assets.requirePublishable(project,user,id);
            if(assets.isVideo(id)!=mediaType.equals("REELS"))throw fail(HttpStatus.BAD_REQUEST,"게시 형식과 업로드한 파일 형식이 다릅니다.");
        }
        // Validate the configured public origin before accepting a job.
        assets.publicUrl(request.assetIds().getFirst());
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_publications WHERE ax_project_id=? AND status IN ('QUEUED','UPLOADING','PROCESSING','PUBLISHING')",Integer.class,project)>=10)
            throw fail(HttpStatus.TOO_MANY_REQUESTS,"대기 중인 게시 작업이 많습니다. 기존 작업을 확인해 주세요.");
        String id=UUID.randomUUID().toString();
        var snapshot=json.createObjectNode();snapshot.put("_mediaType",mediaType);snapshot.set("content",request.snapshot());
        snapshot.set("_userTags",json.valueToTree(request.userTags()==null?List.of():request.userTags()));
        snapshot.set("_collaborators",json.valueToTree(request.collaborators()==null?List.of():request.collaborators()));
        try {
            db.update("""
                INSERT INTO ax_instagram_publications(id,ax_project_id,user_id,connection_id,idempotency_key,request_hash,
                  snapshot,caption,asset_ids,scheduled_at,total_items) VALUES(?,?,?,?,?,?,?,?,?,?,?)
                    """,id,project,user,request.accountId(),request.idempotencyKey(),hash,json.writeValueAsString(snapshot),
                    request.caption(),json.writeValueAsString(request.assetIds()),request.scheduledAt()==null?null:Timestamp.from(request.scheduledAt()),request.assetIds().size());
        } catch(org.springframework.dao.DuplicateKeyException ex) {
            var row=db.queryForList("SELECT * FROM ax_instagram_publications WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey()).getFirst();
            if(!hash.equals(row.get("request_hash"))) throw fail(HttpStatus.CONFLICT,"중복 게시 요청의 내용이 다릅니다.");
            return present(row);
        }
        return get(project,user,id);
    }
    public static void validate(Request request) {
        if(request==null || !request.approved() || request.accountId()<=0 || request.caption()==null || request.caption().length()>2200
                || request.assetIds()==null || request.assetIds().isEmpty() || request.assetIds().size()>7
                || request.assetIds().stream().anyMatch(id->id==null || !id.matches("[a-f0-9-]{36}"))
                || request.idempotencyKey()==null || !request.idempotencyKey().matches("[A-Za-z0-9_-]{16,80}")
                || request.snapshot()==null || !request.snapshot().isObject() || request.snapshot().toString().length()>50_000)
            throw fail(HttpStatus.BAD_REQUEST,"승인된 콘텐츠·계정·이미지 1/3/5/7장과 멱등성 키를 확인해 주세요.");
        if(request.mediaType()!=null&&!"IMAGE".equals(request.mediaType()))
            throw fail(HttpStatus.BAD_REQUEST,"Instagram 카드 이미지 게시만 지원합니다.");
        validatePeople(request.userTags(),20);validatePeople(request.collaborators(),3);
        if(request.scheduledAt()!=null && (!request.scheduledAt().isAfter(Instant.now().plusSeconds(30)) || request.scheduledAt().isAfter(Instant.now().plusSeconds(28*86400))))
            throw fail(HttpStatus.BAD_REQUEST,"예약 시각은 현재 30초 이후부터 28일 이내로 선택해 주세요.");
    }
    static void validatePeople(List<String> names,int limit) {
        if(names!=null&&(names.size()>limit||new HashSet<>(names).size()!=names.size()||names.stream().anyMatch(name->name==null||!name.matches("[A-Za-z0-9._]{1,30}"))))
            throw fail(HttpStatus.BAD_REQUEST,"Instagram 사용자 이름과 인원 제한을 확인해 주세요.");
    }
    public List<Map<String,Object>> list(long project,Long user) {
        access.owner(project,user);return db.queryForList("SELECT * FROM ax_instagram_publications WHERE ax_project_id=? AND user_id=? ORDER BY created_at DESC LIMIT 50",project,user)
                .stream().map(this::present).toList();
    }
    private Map<String,Object> owned(long project,Long user,String id) {
        access.owner(project,user);
        var rows=db.queryForList("SELECT * FROM ax_instagram_publications WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        if(rows.isEmpty()) throw fail(HttpStatus.NOT_FOUND,"게시 작업을 찾을 수 없습니다.");return rows.getFirst();
    }
    public Map<String,Object> get(long project,Long user,String id) {return present(owned(project,user,id));}
    public Map<String,Object> cancel(long project,Long user,String id) {
        owned(project,user,id);
        if(db.update("UPDATE ax_instagram_publications SET status='CANCELLED',stage='CANCELLED',updated_at=CURRENT_TIMESTAMP(6) WHERE id=? AND status='QUEUED' AND locked_until IS NULL",id)==0)
            throw fail(HttpStatus.CONFLICT,"이미 시작된 작업은 취소할 수 없습니다. 게시 상태를 확인해 주세요.");
        return get(project,user,id);
    }
    public Map<String,Object> retry(long project,Long user,String id) {
        var row=owned(project,user,id);access.requireEnabled();
        if(Set.of("INVALID_USER_TAG","INVALID_COLLABORATOR","INVALID_ACCOUNT").contains(Objects.toString(present(row).get("errorCode"),"")))throw fail(HttpStatus.CONFLICT,"게시 설정을 수정한 뒤 새 게시 요청을 승인해 주세요. 잘못된 설정을 그대로 재시도할 수 없습니다.");
        if(db.update("""
            UPDATE ax_instagram_publications SET status='QUEUED',stage='QUEUED',scheduled_at=NULL,child_ids=NULL,
                container_id=NULL,completed_items=0,error_code=NULL,error_message=NULL,locked_until=NULL,started_at=NULL,updated_at=CURRENT_TIMESTAMP(6)
            WHERE id=? AND status='FAILED' AND attempts<3
            """,id)==0) throw fail(HttpStatus.CONFLICT,"실패가 확인된 작업만 3회 이내 다시 시도할 수 있습니다. 결과 불명 작업은 재게시하지 않습니다.");
        return get(project,user,id);
    }
    public Map<String,Object> reconcile(long project,Long user,String id) {
        var row=owned(project,user,id);var account=access.account(project,user,((Number)row.get("connection_id")).longValue());
        if(row.get("container_id")==null) return get(project,user,id);
        String status=meta.get(String.valueOf(row.get("container_id")),account.token(),Map.of("fields","status_code")).path("status_code").asText();
        return Map.of("publication",present(row),"externalContainerStatus",status,
                "message","외부 컨테이너 상태를 조회했습니다. 결과가 불명확한 작업은 Instagram에서 확인하기 전 재게시하지 마세요.");
    }
    private Map<String,Object> present(Map<String,Object> row) {
        var result=new LinkedHashMap<String,Object>();
        String[][] fields={{"id","id"},{"accountId","connection_id"},{"status","status"},{"stage","stage"},
                {"completedItems","completed_items"},{"totalItems","total_items"},{"scheduledAt","scheduled_at"},
                {"createdAt","created_at"},{"updatedAt","updated_at"},{"permalink","permalink"},{"mediaId","media_id"},
                {"errorCode","error_code"},{"errorMessage","error_message"}};
        for(var field:fields) result.put(field[0],InstagramTime.api(row.get(field[1])));
        var snapshot=json.readTree(String.valueOf(row.get("snapshot")));
        if("FAILED".equals(row.get("status"))&&Objects.toString(row.get("error_message"),"").contains("(코드 110)")&&row.get("child_ids")==null&&snapshot.path("_userTags").isArray()&&!snapshot.path("_userTags").isEmpty()){
            result.put("errorCode","INVALID_USER_TAG");result.put("errorMessage","인물 태그에 입력한 계정을 확인할 수 없습니다. 인물 태그를 수정하거나 삭제한 뒤 새로 게시해 주세요. (Meta 110)");
        }
        result.put("mediaType",snapshot.path("_mediaType").asText("IMAGE"));return result;
    }
    @Scheduled(fixedDelayString="${instagram.publish-poll-ms:5000}",initialDelayString="${instagram.scheduler-initial-delay-ms:5000}")
    public void poll() {
        if(!access.enabled() || !running.compareAndSet(false,true)) return;
        worker.execute(()->{try {tick();} catch(Exception ignored) { /* durable state is recovered on the next tick */ } finally {running.set(false);}});
    }
    public void tick() {
        db.update("UPDATE ax_instagram_publications SET status='UNKNOWN',stage='VERIFY_EXTERNAL',error_code='PUBLISH_RESULT_UNKNOWN',error_message='서버 재시작으로 게시 결과를 확인해야 합니다.',locked_until=NULL WHERE status='PUBLISHING' AND locked_until<CURRENT_TIMESTAMP(6)");
        var jobs=db.queryForList("""
            SELECT id FROM ax_instagram_publications WHERE status IN ('QUEUED','UPLOADING','PROCESSING')
              AND (scheduled_at IS NULL OR scheduled_at<=CURRENT_TIMESTAMP(6))
              AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(6)) ORDER BY created_at LIMIT 1
            """);
        if(jobs.isEmpty()) return;
        String id=String.valueOf(jobs.getFirst().get("id"));
        if(db.update("UPDATE ax_instagram_publications SET locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 10 MINUTE,attempts=attempts+IF(status='QUEUED',1,0),started_at=COALESCE(started_at,CURRENT_TIMESTAMP(6)) WHERE id=? AND status IN ('QUEUED','UPLOADING','PROCESSING') AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(6))",id)==0) return;
        run(id);
    }
    public void run(String id) {
        var row=db.queryForList("SELECT * FROM ax_instagram_publications WHERE id=?",id).getFirst();
        Object lease=row.get("locked_until");
        boolean publishing=false;
        try {
            if(row.get("started_at")!=null && InstagramTime.instant(row.get("started_at")).isBefore(Instant.now().minusSeconds(1800)))
                throw fail(HttpStatus.GATEWAY_TIMEOUT,"미디어 준비 시간이 30분을 초과했습니다. 이미지와 계정 상태를 확인해 주세요.");
            var account=access.account(((Number)row.get("ax_project_id")).longValue(),((Number)row.get("user_id")).longValue(),((Number)row.get("connection_id")).longValue());
            access.require(account,"instagram_content_publish");
            var limits=meta.get(account.instagramId()+"/content_publishing_limit",account.token(),Map.of("fields","config,quota_usage")).path("data");
            for(var limit:limits) if(limit.path("config").path("quota_total").asInt(0)>0 && limit.path("quota_usage").asInt()>=limit.path("config").path("quota_total").asInt())
                throw fail(HttpStatus.TOO_MANY_REQUESTS,"현재 Instagram 게시 한도에 도달했습니다. 이후 시각으로 예약해 주세요.");
            var assetIds=json.readTree(String.valueOf(row.get("asset_ids")));
            var snapshot=json.readTree(String.valueOf(row.get("snapshot")));
            if("REELS".equals(snapshot.path("_mediaType").asText()))throw fail(HttpStatus.BAD_REQUEST,"이전 릴스 작업은 실행하지 않습니다. 카드 이미지로 다시 준비해 주세요.");
            var children=new ArrayList<String>();
            if(row.get("child_ids")!=null) json.readTree(String.valueOf(row.get("child_ids"))).forEach(value->children.add(value.asText()));
            setStage(id,"UPLOADING","CREATE_MEDIA",lease);
            for(int i=children.size();i<assetIds.size();i++) {
                var body=new LinkedHashMap<String,Object>(); body.put("image_url",assets.publicUrl(assetIds.get(i).asText()));
                if(i==0&&snapshot.path("_userTags").isArray()&&!snapshot.path("_userTags").isEmpty()) {
                    var tags=json.createArrayNode();snapshot.path("_userTags").forEach(name->tags.addObject().put("username",name.asText()).put("x",0.5).put("y",0.5));
                    body.put("user_tags",tags);
                }
                if(assetIds.size()==1&&snapshot.path("_collaborators").isArray()&&!snapshot.path("_collaborators").isEmpty())body.put("collaborators",snapshot.path("_collaborators"));
                if(assetIds.size()>1) body.put("is_carousel_item",true);else body.put("caption",row.get("caption"));
                children.add(externalId(meta.post(account.instagramId()+"/media",account.token(),body)));
                fenced(db.update("UPDATE ax_instagram_publications SET child_ids=?,completed_items=?,updated_at=CURRENT_TIMESTAMP(6) WHERE id=? AND locked_until=? AND locked_until>CURRENT_TIMESTAMP(6)",json.writeValueAsString(children),children.size(),id,lease));
            }
            String container=Objects.toString(row.get("container_id"),"");
            setStage(id,"PROCESSING","WAIT_MEDIA",lease);
            for(String child:children) if(!ready(child,account.token())) {release(id,lease);return;}
            if(container.isBlank()) {
                var body=new LinkedHashMap<String,Object>();body.put("media_type","CAROUSEL");body.put("children",children);body.put("caption",row.get("caption"));
                if(snapshot.path("_collaborators").isArray()&&!snapshot.path("_collaborators").isEmpty())body.put("collaborators",snapshot.path("_collaborators"));
                container=children.size()==1?children.getFirst():externalId(meta.post(account.instagramId()+"/media",account.token(),body));
                fenced(db.update("UPDATE ax_instagram_publications SET container_id=? WHERE id=? AND locked_until=? AND locked_until>CURRENT_TIMESTAMP(6)",container,id,lease));
            }
            setStage(id,"PROCESSING","WAIT_MEDIA",lease);
            if(!ready(container,account.token())) {release(id,lease);return;}
            setStage(id,"PUBLISHING","PUBLISH_MEDIA",lease);publishing=true;
            String mediaId=externalId(meta.post(account.instagramId()+"/media_publish",account.token(),Map.of("creation_id",container)));
            fenced(db.update("UPDATE ax_instagram_publications SET status='PUBLISHED',stage='PUBLISHED',media_id=?,locked_until=NULL,updated_at=CURRENT_TIMESTAMP(6) WHERE id=? AND status='PUBLISHING' AND locked_until=?",mediaId,id,lease));
            // A permalink read failure must never turn a successful publish into a retryable failure.
            try {String url=meta.get(mediaId,account.token(),Map.of("fields","permalink")).path("permalink").asText();
                if(url.startsWith("https://www.instagram.com/")) db.update("UPDATE ax_instagram_publications SET permalink=? WHERE id=?",url,id);
            } catch(Exception ignored) {}
        } catch(Exception ex) {
            if(ex instanceof LostLease)return;
            log.warn("Instagram publication {} failed: {}",id,ex.getClass().getSimpleName(),ex);
            boolean unknown=publishing && !(ex instanceof InstagramMetaClient.Rejected);
            int status=ex instanceof ResponseStatusException re?re.getStatusCode().value():500;
            String code=unknown?"PUBLISH_RESULT_UNKNOWN":status==401?"TOKEN_EXPIRED":status==403?"PERMISSION_DENIED":status==429?"RATE_LIMIT":"PUBLISH_FAILED";
            if(!unknown&&ex instanceof InstagramMetaClient.Rejected rejected&&rejected.errorCode!=null)code=rejected.errorCode;
            String message=unknown?"게시 요청 이후 결과를 확인하지 못했습니다. 재게시 전에 Instagram과 외부 상태를 확인해 주세요."
                    :ex instanceof ResponseStatusException re?Objects.toString(re.getReason(),"게시 요청에 실패했습니다."):"게시 준비 중 오류가 발생했습니다. 입력 내용은 유지됩니다.";
            db.update("UPDATE ax_instagram_publications SET status=?,stage=?,error_code=?,error_message=?,locked_until=NULL,updated_at=CURRENT_TIMESTAMP(6) WHERE id=? AND locked_until=?",unknown?"UNKNOWN":"FAILED",unknown?"VERIFY_EXTERNAL":"FAILED",code,message,id,lease);
        }
    }
    private boolean ready(String id,String token) {
        String state=meta.get(id,token,Map.of("fields","status_code")).path("status_code").asText();
        if(Set.of("ERROR","EXPIRED").contains(state)) throw fail(HttpStatus.BAD_REQUEST,"Instagram 미디어 처리에 실패했습니다. 이미지 규격을 확인해 주세요.");
        return "FINISHED".equals(state);
    }
    private static class LostLease extends RuntimeException {}
    private static void fenced(int changed){if(changed!=1)throw new LostLease();}
    private void release(String id,Object lease) {fenced(db.update("UPDATE ax_instagram_publications SET status='PROCESSING',locked_until=NULL WHERE id=? AND locked_until=? AND locked_until>CURRENT_TIMESTAMP(6)",id,lease));}
    private void setStage(String id,String status,String stage,Object lease) {fenced(db.update("UPDATE ax_instagram_publications SET status=?,stage=?,updated_at=CURRENT_TIMESTAMP(6) WHERE id=? AND locked_until=? AND locked_until>CURRENT_TIMESTAMP(6)",status,stage,id,lease));}
    static String externalId(JsonNode value) {String id=value.path("id").asText();if(!id.matches("[0-9]{1,80}")) throw fail(HttpStatus.BAD_GATEWAY,"Meta 식별자를 확인하지 못했습니다.");return id;}
    static String hash(String value) {try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));}catch(Exception ex){throw new IllegalStateException(ex);}}
    static ResponseStatusException fail(HttpStatus status,String message) {return InstagramMetaClient.failure(status,message);}
}
