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
    private static final org.slf4j.Logger log=org.slf4j.LoggerFactory.getLogger(InstagramGeneration.class);
    private final JdbcTemplate db;private final InstagramAccess access;private final AxCoachContext context;
    private final InstagramPlanner planner;private final JsonMapper json;
    private final InstagramImageProduction images;private final InstagramAssets assets;
    private final com.localfunding.ax.service.AxDraftService drafts;
    private final InstagramCardImages cardImages;
    private final AtomicBoolean running=new AtomicBoolean();
    private final ExecutorService worker=Executors.newSingleThreadExecutor(Thread.ofPlatform().daemon().name("instagram-generation").factory());
    public record Request(int count,String format,String goal,JsonNode writing,String idempotencyKey,List<String> sourceImageIds,String size) {
        public Request(int count,String format,String goal,JsonNode writing,String idempotencyKey){this(count,format,goal,writing,idempotencyKey,null,null);}
        public Request(int count,String format,String goal,JsonNode writing,String idempotencyKey,List<String> sourceImageIds){this(count,format,goal,writing,idempotencyKey,sourceImageIds,null);}
    }
    public InstagramGeneration(JdbcTemplate db,InstagramAccess access,AxCoachContext context,InstagramPlanner planner,JsonMapper json,InstagramImageProduction images,InstagramAssets assets,com.localfunding.ax.service.AxDraftService drafts,InstagramCardImages cardImages) {
        this.db=db;this.access=access;this.context=context;this.planner=planner;this.json=json;this.images=images;this.assets=assets;this.drafts=drafts;this.cardImages=cardImages;
    }
    public Map<String,Object> create(long project,Long user,Request request) {
        access.owner(project,user);
        if(request==null||!Set.of(3,5,7).contains(request.count())||!Set.of("제품 소개 글","브랜드 이야기","사용 가이드").contains(Objects.toString(request.format(),""))
            ||!Set.of("저장 유도","댓글 참여","상품 보기").contains(Objects.toString(request.goal(),""))||request.idempotencyKey()==null||!request.idempotencyKey().matches("[A-Za-z0-9_-]{16,80}"))
            throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"홍보 형식·목표·3/5/7장 구성을 확인해 주세요.");
        var imageSize=InstagramImageSize.of(request.size());
        var prior=db.queryForList("SELECT id,request_json FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey());
        String requestHash=InstagramPublications.hash(json.writeValueAsString(request));
        if(!prior.isEmpty()) {
            if(!requestHash.equals(json.readTree(String.valueOf(prior.getFirst().get("request_json"))).path("requestHash").asText()))
                throw InstagramPublications.fail(HttpStatus.CONFLICT,"같은 생성 요청 키로 다른 구성안을 요청할 수 없습니다.");
            return get(project,user,String.valueOf(prior.getFirst().get("id")));
        }
        planner.requireConfigured();
        images.requireConfigured();
        var sources=request.sourceImageIds()==null?assets.sources(project,user).stream().map(row->String.valueOf(row.get("id"))).toList():request.sourceImageIds();
        if(sources.isEmpty()||sources.size()>request.count()||new HashSet<>(sources).size()!=sources.size())throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"카드 장수 이내의 원본 제품 사진을 올려 주세요.");
        for(String source:sources)try{assets.sourcePath(project,user,source);}catch(java.io.IOException ex){throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"제품 사진을 읽을 수 없습니다.");}
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE user_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,user)>=20)
            throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"사용자별 AI 구성안 생성 한도(시간당 20회)에 도달했습니다.");
        String facts=imageSize.context(facts(project,user,"Instagram 구성안 생성",request.writing()),json);
        var stored=json.createObjectNode();stored.put("context",facts);stored.put("count",request.count());stored.put("format",request.format());stored.put("goal",request.goal());stored.put("requestHash",requestHash);
        stored.set("sourceImageIds",json.valueToTree(sources));stored.put("type","CAMPAIGN");stored.put("size",imageSize.key);
        String id=UUID.randomUUID().toString();
        try{db.update("INSERT INTO ax_instagram_generation_jobs(id,ax_project_id,user_id,idempotency_key,request_json) VALUES(?,?,?,?,?)",id,project,user,request.idempotencyKey(),json.writeValueAsString(stored));}
        catch(org.springframework.dao.DuplicateKeyException ex){var row=db.queryForList("SELECT id,request_json FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey()).getFirst();if(!requestHash.equals(json.readTree(String.valueOf(row.get("request_json"))).path("requestHash").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"중복 요청의 구성 정보가 다릅니다.");id=String.valueOf(row.get("id"));}
        return get(project,user,id);
    }
    public Map<String,Object> get(long project,Long user,String id) {
        access.owner(project,user);var rows=db.queryForList("SELECT id,status,request_json,result_json,error_message,input_tokens,output_tokens,model_name,created_at FROM ax_instagram_generation_jobs WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
        if(rows.isEmpty())throw InstagramPublications.fail(HttpStatus.NOT_FOUND,"AI 생성 작업을 찾을 수 없습니다.");
        var row=rows.getFirst();var result=new LinkedHashMap<String,Object>();result.put("id",id);result.put("status",row.get("status"));result.put("errorMessage",row.get("error_message"));
        var request=json.readTree(String.valueOf(row.get("request_json")));var configuration=new LinkedHashMap<String,Object>(InstagramImageSize.stored(request).metadata());configuration.put("count",request.path("count").asInt());configuration.put("format",request.path("format").asText());configuration.put("goal",request.path("goal").asText());result.put("configuration",configuration);result.put("baseJobId",request.path("baseJobId").asText());
        result.put("result",row.get("result_json")==null?null:json.readTree(String.valueOf(row.get("result_json"))));result.put("inputTokens",row.get("input_tokens"));result.put("outputTokens",row.get("output_tokens"));result.put("model",row.get("model_name"));return result;
    }
    @Scheduled(fixedDelayString="${instagram.generation-poll-ms:3000}",initialDelayString="${instagram.scheduler-initial-delay-ms:5000}")
    public void poll() {
        if(!running.compareAndSet(false,true))return;
        worker.execute(()->{try{tick();}catch(Exception ex){log.warn("Instagram image worker could not process a job: {}",ex.getClass().getSimpleName());}finally{running.set(false);}});
    }
    public void tick() {
        db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',error_message='서버 재시작으로 생성 결과를 확인하지 못했습니다. 다시 요청해 주세요.' WHERE status='PROCESSING' AND locked_until<CURRENT_TIMESTAMP(6)");
        var jobs=db.queryForList("SELECT * FROM ax_instagram_generation_jobs WHERE status='QUEUED' ORDER BY created_at LIMIT 1");if(jobs.isEmpty())return;
        var job=jobs.getFirst();String id=String.valueOf(job.get("id"));
        if(db.update("UPDATE ax_instagram_generation_jobs SET status='PROCESSING',locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE WHERE id=? AND status='QUEUED'",id)==0)return;
        int currentCard=-1;
        try {
            var request=json.readTree(String.valueOf(job.get("request_json")));int count=request.path("count").asInt();var imageSize=InstagramImageSize.stored(request);
            AxCoachOpenAi.Reply reply=null;JsonNode result=job.get("result_json")==null?null:json.readTree(String.valueOf(job.get("result_json")));int input=0,output=0;
            long project=((Number)job.get("ax_project_id")).longValue(),user=((Number)job.get("user_id")).longValue();
            var sourceIds=new ArrayList<String>();request.path("sourceImageIds").forEach(item->sourceIds.add(item.asText()));
            var refs=images.references(project,user,sourceIds);
            if("REVISION".equals(request.path("type").asText())&&!result.path("revisionPlanned").asBoolean()){
                reply=planner.revision(imageSize.context(request.path("context").asText(),json),result.path("cards"),request.path("revision").asText(),refs);
                result=revisionPlan((tools.jackson.databind.node.ObjectNode)result,request,json.readTree(reply.text()));
                input=reply.inputTokens()==null?0:reply.inputTokens();output=reply.outputTokens()==null?0:reply.outputTokens();
            }
            for(int attempt=0;result==null&&attempt<2;attempt++) {
                reply=planner.plan(imageSize.context(request.path("context").asText(),json),count,request.path("format").asText(),request.path("goal").asText(),refs);
                input+=reply.inputTokens()==null?0:reply.inputTokens();output+=reply.outputTokens()==null?0:reply.outputTokens();
                try{result=validate(json.readTree(reply.text().replaceFirst("^```(?:json)?\\s*","").replaceFirst("\\s*```$","")),count);validateGoal(result,count,request.path("goal").asText(),false);break;}
                catch(Exception ex){result=null;}
            }
            if(result==null)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"AI 구성안의 형식 또는 카드 장수를 검증하지 못했습니다.");
            var production=(tools.jackson.databind.node.ObjectNode)result.deepCopy();
            for(var item:production.path("cards"))if(item.path("cardId").asText().isBlank())((tools.jackson.databind.node.ObjectNode)item).put("cardId",UUID.randomUUID().toString());
            if(!"REVISION".equals(request.path("type").asText())){
                String caption=production.path("caption").asText();
                for(var tag:production.path("hashtags"))if(!caption.contains(tag.asText()))caption+=" "+tag.asText();
                if(caption.length()>2200)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"캡션과 해시태그가 Instagram 글자 수 제한을 넘었습니다. 다시 기획해 주세요.");
                production.put("caption",caption.strip());
            }
            if(!"REVISION".equals(request.path("type").asText()))validateGoal(production,count,request.path("goal").asText(),true);
            if(reply!=null)db.update("UPDATE ax_instagram_generation_jobs SET input_tokens=?,output_tokens=?,model_name=? WHERE id=? AND status='PROCESSING'",input,output,reply.model(),id);
            production.put("imageModel",images.model());production.put("size",imageSize.key);production.put("width",imageSize.width);production.put("height",imageSize.height);production.put("aspectRatio",imageSize.aspectRatio);
            production.put("stage","IMAGES");
            if(!checkpoint(id,production))return;
            for(int index=0;index<count;index++) {
                var card=(tools.jackson.databind.node.ObjectNode)production.path("cards").path(index);
                if(!card.path("generatedImageId").asText().isBlank()){assets.requireGeneratedSize(project,user,card.path("generatedImageId").asText(),imageSize);continue;}
                currentCard=index;
                if(!checkpoint(id,production))return;
                int attempts=card.path("imageAttempts").asInt();
                if(attempts>=3)throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"해당 카드 생성이 3회 실패했습니다. 원본 사진과 지시문을 확인한 뒤 새 작업을 요청해 주세요.");
                int hourly=0;
                for(var row:db.queryForList("SELECT result_json FROM ax_instagram_generation_jobs WHERE user_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR AND result_json IS NOT NULL",user))
                    for(var item:json.readTree(String.valueOf(row.get("result_json"))).path("cards"))hourly+=item.path("imageAttempts").asInt();
                if(hourly>=35)throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"이미지 생성 한도(시간당 35장)에 도달했습니다. 완성된 카드는 보존됩니다.");
                card.put("imageAttempts",attempts+1).put("imageStatus","PROCESSING");if(!checkpoint(id,production))return;
                String previous=card.path("previousImageId").asText();
                if(previous.isBlank()&&index>0)previous=production.path("cards").path(0).path("generatedImageId").asText();
                images.requireConfigured();
                String cardBrief="CARD "+(index+1)+"/"+count+" | MESSAGE: "+card.path("title").asText()+" / "+card.path("body").asText()+" | VISUAL: "+card.path("visualDirection").asText()+" | PLAN: "+card.path("imagePrompt").asText();
                String asset=images.generate(project,user,refs,visualFacts(request.path("context").asText()),production.path("designDirection").asText(),card.path("role").asText(),cardBrief,"",previous,index,imageSize);
                assets.requireGeneratedSize(project,user,asset,imageSize);
                card.put("generatedImageId",asset).put("imageStatus","COMPLETED");card.set("sourceImageIds",request.path("sourceImageIds").deepCopy());
                if(!"REVISION".equals(request.path("type").asText()))card.put("initialGeneratedImageId",asset).put("initialGenerationJobId",id).put("initialCardIndex",index);
                if(!checkpoint(id,production))return;
            }
            production.put("stage","COMPLETED");
            db.update("UPDATE ax_instagram_generation_jobs SET status='COMPLETED',result_json=?,error_message=NULL,locked_until=NULL WHERE id=? AND status='PROCESSING'",json.writeValueAsString(production),id);
            log.info("Instagram AI campaign completed: job={}, cards={}, imageModel={}",id,count,images.model());
        }catch(Exception ex){
            if(currentCard>=0)db.update("UPDATE ax_instagram_generation_jobs SET result_json=JSON_SET(result_json,?,'FAILED') WHERE id=? AND status='PROCESSING'","$.cards["+currentCard+"].imageStatus",id);
            db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',error_message=?,locked_until=NULL WHERE id=? AND status='PROCESSING'",safe(ex),id);}
    }
    private boolean checkpoint(String id,JsonNode result) {
        return db.update("UPDATE ax_instagram_generation_jobs SET result_json=?,locked_until=CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE WHERE id=? AND status='PROCESSING'",json.writeValueAsString(result),id)>0;
    }
    static JsonNode revisionPlan(tools.jackson.databind.node.ObjectNode result,JsonNode request,JsonNode plan){
        if(!plan.isObject()||!plan.path("changes").isArray()||plan.path("changes").size()>result.path("cards").size()||!plan.path("summary").isString()||plan.path("summary").asText().length()>600||!plan.path("changeCaption").isBoolean()||!plan.path("caption").isString()||plan.path("caption").asText().length()>2200)throw new IllegalArgumentException("Invalid revision plan");
        boolean imageOnly="IMAGE".equals(request.path("mode").asText());
        var targets=new HashSet<Integer>();var hints=new HashSet<Integer>();request.path("targetHints").forEach(item->hints.add(item.asInt()));
        var changed=JsonMapper.builder().build().createArrayNode();boolean imageChanged=false,copyChanged=false;
        for(var change:plan.path("changes")){
            int index=change.path("cardIndex").asInt(-1);
            if(!change.path("cardIndex").isIntegralNumber()||index<0||index>=result.path("cards").size()||!targets.add(index)||!hints.isEmpty()&&!hints.contains(index)||!change.path("regenerateImage").isBoolean())throw new IllegalArgumentException("Invalid revision target");
            for(var field:Map.of("title",20,"body",60,"imagePrompt",700,"visualDirection",300).entrySet())if(!change.path(field.getKey()).isString()||change.path(field.getKey()).asText().length()>field.getValue()||change.path(field.getKey()).asText().isBlank()&&(field.getKey().equals("title")||field.getKey().equals("body")||change.path("regenerateImage").asBoolean()))throw new IllegalArgumentException("Invalid revision copy");
            var card=(tools.jackson.databind.node.ObjectNode)result.path("cards").path(index);
            if(!imageOnly){
                if(!card.path("title").asText().equals(change.path("title").asText())||!card.path("body").asText().equals(change.path("body").asText()))copyChanged=true;
                card.put("title",change.path("title").asText()).put("body",change.path("body").asText());
            }
            if(imageOnly||change.path("regenerateImage").asBoolean()){
                String previous=card.path("replacementImageId").asText();if(previous.isBlank())previous=card.path("generatedImageId").asText();
                card.put("usesOriginal",false);
                imageChanged=true;card.put("previousImageId",previous);card.remove("generatedImageId");card.remove("replacementImageId");
                card.put("imageAttempts",0).put("imageStatus","QUEUED").put("imagePrompt",change.path("imagePrompt").asText()).put("visualDirection",change.path("visualDirection").asText());
            }
            changed.add(index);
        }
        if(!imageOnly&&plan.path("changeCaption").asBoolean()){
            if(plan.path("caption").asText().isBlank())throw new IllegalArgumentException("Empty revised caption");
            copyChanged=true;result.put("caption",plan.path("caption").asText());
        }
        result.set("changedCards",changed);result.put("changeCaption",!imageOnly&&plan.path("changeCaption").asBoolean());
        result.put("revisionSummary",plan.path("summary").asText()).put("revisionKind",imageChanged?(copyChanged?"MIXED":"IMAGE"):copyChanged?"COPY":"NONE").put("revisionPlanned",true);
        return result;
    }
    private String facts(long project,Long user,String page,JsonNode writing){
        var facts=(tools.jackson.databind.node.ObjectNode)json.readTree(context.describe(project,user,"sns_instagram",page,writing));
        String color=writing==null?"":writing.path("instagramColor").asText();
        if(color.isBlank()){
            var stored=db.queryForList("SELECT content FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type='DRAFT_SNAPSHOT' ORDER BY id DESC LIMIT 1",String.class,project,user);
            if(!stored.isEmpty())color=json.readTree(stored.getFirst()).path("values").path("instagramColor").asText();
        }
        if(color.matches("#[0-9a-fA-F]{6}"))facts.put("instagramColorPreference",color);
        return json.writeValueAsString(facts);
    }
    private String visualFacts(String context){
        var facts=json.readTree(context);var selected=new LinkedHashMap<String,String>();
        if(facts.hasNonNull("instagramColorPreference"))selected.put("colorPreference",facts.path("instagramColorPreference").asText());
        for(String key:List.of("brand_name","product_name","tone","concept_name","slogan","material","target_customer","differentiation")){
            String value=facts.path("savedProject").path(key).asText();if(!value.isBlank())selected.put(key,value.substring(0,Math.min(55,value.length())));
        }
        for(String key:List.of("brandName","brandTone","productName")){
            String value=facts.path("savedDraft").path(key).asText();if(!value.isBlank())selected.put("draft_"+key,value.substring(0,Math.min(55,value.length())));
        }
        return json.writeValueAsString(selected);
    }
    public Map<String,Object> retry(long project,Long user,String id) {
        get(project,user,id);
        if(db.update("UPDATE ax_instagram_generation_jobs SET status='QUEUED',error_message=NULL,locked_until=NULL,request_json=JSON_SET(request_json,'$.retryCount',COALESCE(JSON_EXTRACT(request_json,'$.retryCount'),0)+1) WHERE id=? AND status='FAILED' AND COALESCE(JSON_EXTRACT(request_json,'$.retryCount'),0)<3 AND JSON_UNQUOTE(JSON_EXTRACT(request_json,'$.type')) IN ('CAMPAIGN','REVISION')",id)==0)
            throw InstagramPublications.fail(HttpStatus.CONFLICT,"실패한 이미지 제작 작업만 다시 시도할 수 있습니다.");
        return get(project,user,id);
    }
    public record Revision(String baseJobId,List<Integer> cards,String instruction,String idempotencyKey,JsonNode currentCards,String currentCaption,String mode){
        public Revision(String baseJobId,List<Integer> cards,String instruction,String idempotencyKey,JsonNode currentCards){this(baseJobId,cards,instruction,idempotencyKey,currentCards,null,null);}
        public Revision(String baseJobId,List<Integer> cards,String instruction,String idempotencyKey,JsonNode currentCards,String currentCaption){this(baseJobId,cards,instruction,idempotencyKey,currentCards,currentCaption,null);}
    }
    public Map<String,Object> revise(long project,Long user,Revision request) {
        if(request==null||request.instruction()==null||request.instruction().isBlank()||request.instruction().length()>1000||request.idempotencyKey()==null||!request.idempotencyKey().matches("[A-Za-z0-9_-]{16,80}")||request.currentCaption()!=null&&request.currentCaption().length()>2200)throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"수정할 이미지와 요청을 확인해 주세요.");
        var base=get(project,user,request.baseJobId());
        if(request.mode()!=null&&!Set.of("AUTO","IMAGE").contains(request.mode())||"IMAGE".equals(request.mode())&&(request.cards()==null||request.cards().size()!=1))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"이미지를 수정할 카드 한 장을 선택해 주세요.");
        if(!"COMPLETED".equals(base.get("status")))throw InstagramPublications.fail(HttpStatus.CONFLICT,"완성된 이미지에서 수정 요청을 시작해 주세요.");
        planner.requireConfigured();
        var prior=db.queryForList("SELECT id,request_json FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND user_id=? AND idempotency_key=?",project,user,request.idempotencyKey());
        String hash=InstagramPublications.hash(json.writeValueAsString(request));
        if(!prior.isEmpty()){
            if(!hash.equals(json.readTree(String.valueOf(prior.getFirst().get("request_json"))).path("requestHash").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"같은 요청 키의 수정 내용이 다릅니다.");
            return get(project,user,String.valueOf(prior.getFirst().get("id")));
        }
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE user_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,user)>=20)throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"AI 요청 한도에 도달했습니다.");
        var config=(Map<?,?>)base.get("configuration");var result=(tools.jackson.databind.node.ObjectNode)((JsonNode)base.get("result")).deepCopy();
        var indices=request.cards();
        if(indices!=null&&(new HashSet<>(indices).size()!=indices.size()||indices.stream().anyMatch(i->i==null||i<0||i>=result.path("cards").size())))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"수정할 카드 번호를 확인해 주세요.");
        if(request.currentCards()==null||!request.currentCards().isArray()||request.currentCards().size()!=result.path("cards").size()||request.currentCards().toString().length()>20000)throw InstagramPublications.fail(HttpStatus.CONFLICT,"현재 카드 구성을 확인해 주세요.");
        // Preserve the user's current order and copy. Every reference must belong to the completed base version.
        var ordered=json.createArrayNode();
        var lineage=cardImages.lineage(project,user,request.baseJobId());
        var seen=new HashSet<String>();
        for(var current:request.currentCards()){
            String asset=current.path("generatedImageId").asText();JsonNode original=null;
            for(var item:result.path("cards"))if(current.path("id").asText().equals(item.path("cardId").asText())||current.path("id").asText().equals(item.path("clientCardId").asText()))original=item;
            if(original==null)original=cardImages.findAsset(lineage,asset);
            if(original==null||cardImages.findAsset(lineage,asset)==null||current.path("id").asText().isBlank()||!seen.add(current.path("id").asText())||!current.path("title").isString()||current.path("title").asText().length()>20||!current.path("body").isString()||current.path("body").asText().length()>60)throw InstagramPublications.fail(HttpStatus.CONFLICT,"현재 카드와 원본 버전이 다릅니다. 저장 후 다시 요청해 주세요.");
            var card=(tools.jackson.databind.node.ObjectNode)original.deepCopy();card.put("title",current.path("title").asText());card.put("body",current.path("body").asText());card.put("clientCardId",current.path("id").asText());card.put("usesOriginal",current.path("usesOriginal").asBoolean());card.put("sourceImageId",current.path("imageId").asText());card.put("imageAttempts",0);ordered.add(card);
            card.put("cardId",current.path("id").asText()).put("generatedImageId",asset);card.remove("replacementImageId");
            if(current.hasNonNull("replacementImageId")){try{assets.requireGeneratedSize(project,user,current.path("replacementImageId").asText(),InstagramImageSize.stored(lineage.getFirst().request()));}catch(java.io.IOException ex){throw InstagramPublications.fail(HttpStatus.CONFLICT,"현재 카드 이미지를 읽지 못했습니다.");}card.put("replacementImageId",current.path("replacementImageId").asText());}
            for(String field:List.of("initialGeneratedImageId","initialGenerationJobId","initialCardIndex"))if(current.has(field))card.set(field,current.path(field).deepCopy());
        }
        result.set("cards",ordered);
        var stored=(tools.jackson.databind.node.ObjectNode)json.readTree(db.queryForObject("SELECT request_json FROM ax_instagram_generation_jobs WHERE id=?",String.class,request.baseJobId()));
        stored.put("type","REVISION").put("baseJobId",request.baseJobId()).put("revision",request.instruction()).put("requestHash",hash);
        stored.put("mode",request.mode()==null?"AUTO":request.mode());
        if("IMAGE".equals(request.mode()))stored.put("revision",request.instruction()+"\n이미지만 수정합니다. 선택한 카드의 제목·본문·캡션은 그대로 유지하세요.");
        stored.set("currentCards",request.currentCards().deepCopy());
        stored.set("targetHints",json.valueToTree(indices==null?List.of():indices));
        stored.remove("retryCount");
        if(request.currentCaption()!=null)stored.put("currentCaption",request.currentCaption());else stored.remove("currentCaption");
        stored.put("context",InstagramImageSize.stored(stored).context(facts(project,user,"Instagram 콘텐츠 수정",request.currentCaption()==null?null:json.createObjectNode().put("instagramCaption",request.currentCaption())),json));
        result.put("stage","PLANNING").put("revisionPlanned",false);for(String field:List.of("revisionKind","revisionSummary","changedCards","changeCaption"))result.remove(field);String id=UUID.randomUUID().toString();
        try{db.update("INSERT INTO ax_instagram_generation_jobs(id,ax_project_id,user_id,idempotency_key,request_json,result_json) VALUES(?,?,?,?,?,?)",id,project,user,request.idempotencyKey(),json.writeValueAsString(stored),json.writeValueAsString(result));}
        catch(org.springframework.dao.DuplicateKeyException ex){var row=db.queryForList("SELECT id,request_json FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND idempotency_key=?",project,request.idempotencyKey()).getFirst();if(!hash.equals(json.readTree(String.valueOf(row.get("request_json"))).path("requestHash").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"중복 수정 요청의 내용이 다릅니다.");id=String.valueOf(row.get("id"));}
        return get(project,user,id);
    }
    @org.springframework.transaction.annotation.Transactional
    public Map<String,String> approveRevision(long project,Long user,String id) {
        var job=get(project,user,id);
        db.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",project,user);
        var request=json.readTree(db.queryForObject("SELECT request_json FROM ax_instagram_generation_jobs WHERE id=?",String.class,id));
        if(!"REVISION".equals(request.path("type").asText())||!"COMPLETED".equals(job.get("status")))throw InstagramPublications.fail(HttpStatus.CONFLICT,"완성된 이미지 수정안만 적용할 수 있습니다.");
        var values=(tools.jackson.databind.node.ObjectNode)drafts.load(project,user).path("values").deepCopy();
        var imageSize=InstagramImageSize.stored(request);
        if(!values.path("instagramSize").asText().isBlank()&&!imageSize.key.equals(values.path("instagramSize").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"수정안을 만든 뒤 이미지 규격이 변경되었습니다. 현재 규격으로 다시 생성해 주세요.");
        if(id.equals(values.path("instagramAppliedGenerationJobId").asText()))return Map.of("instagramCards",values.path("instagramCards").asText(),"instagramAppliedGenerationJobId",id,"instagramGenerationJobId",id,"instagramRevisionJobId","");
        if(!request.path("baseJobId").asText().equals(values.path("instagramAppliedGenerationJobId").asText())||!request.path("currentCards").equals(json.readTree(values.path("instagramCards").asText("[]"))))throw InstagramPublications.fail(HttpStatus.CONFLICT,"수정안을 만든 뒤 카드가 변경되었습니다. 현재 구성으로 다시 요청해 주세요.");
        var next=(tools.jackson.databind.node.ArrayNode)request.path("currentCards").deepCopy();
        var result=(JsonNode)job.get("result");
        if(result.path("changeCaption").asBoolean()&&request.hasNonNull("currentCaption")&&!request.path("currentCaption").asText().equals(values.path("instagramCaption").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"수정안을 만든 뒤 캡션이 변경되었습니다. 현재 캡션으로 다시 요청해 주세요.");
        for(int index=0;index<next.size();index++){
            String asset=result.path("cards").path(index).path("generatedImageId").asText();
            try{assets.requireGeneratedSize(project,user,asset,imageSize);}catch(java.io.IOException ex){throw InstagramPublications.fail(HttpStatus.CONFLICT,"수정 이미지 파일을 확인하지 못했습니다.");}
            ((tools.jackson.databind.node.ObjectNode)next.path(index)).put("generatedImageId",asset).put("generationJobId",id);
            ((tools.jackson.databind.node.ObjectNode)next.path(index)).put("size",imageSize.key);
            ((tools.jackson.databind.node.ObjectNode)next.path(index)).put("title",result.path("cards").path(index).path("title").asText()).put("body",result.path("cards").path(index).path("body").asText());
            ((tools.jackson.databind.node.ObjectNode)next.path(index)).put("usesOriginal",result.path("cards").path(index).path("usesOriginal").asBoolean());
            var target=(tools.jackson.databind.node.ObjectNode)next.path(index);target.remove("replacementImageId");if(result.path("cards").path(index).hasNonNull("replacementImageId"))target.put("replacementImageId",result.path("cards").path(index).path("replacementImageId").asText());
            if(!asset.equals(request.path("currentCards").path(index).path("generatedImageId").asText())&&target.path("layout").isObject())((tools.jackson.databind.node.ObjectNode)target.path("layout")).remove("image");
        }
        var changes=new LinkedHashMap<String,String>();changes.put("instagramCards",json.writeValueAsString(next));changes.put("instagramAppliedGenerationJobId",id);changes.put("instagramGenerationJobId",id);changes.put("instagramRevisionJobId","");
        if(result.path("changeCaption").asBoolean())changes.put("instagramCaption",result.path("caption").asText());
        values.put("instagramPreviousComposition",json.writeValueAsString(Map.of("cards",request.path("currentCards"),"caption",values.path("instagramCaption").asText())));
        changes.forEach(values::put);drafts.save(project,user,"sns_instagram",values);return changes;
    }
    public Map<String,Object> cancel(long project,Long user,String id) {
        get(project,user,id);
        if(db.update("UPDATE ax_instagram_generation_jobs SET status='CANCELLED',locked_until=NULL WHERE id=? AND status IN ('QUEUED','PROCESSING')",id)==0)
            throw InstagramPublications.fail(HttpStatus.CONFLICT,"이미 완료된 생성 작업입니다. 결과를 확인해 주세요.");
        return get(project,user,id);
    }
    public record CaptionRequest(String caption,String style,String idempotencyKey,String target) {
        public CaptionRequest(String caption,String style,String idempotencyKey){this(caption,style,idempotencyKey,"caption");}
    }
    public JsonNode reviseCaption(long project,Long user,CaptionRequest request) {
        access.owner(project,user);
        if(request==null||request.caption()==null||request.caption().isBlank()||request.caption().length()>2200
            ||!Set.of("담백하게","감성적으로","짧고 굵게","친근하게").contains(Objects.toString(request.style(),""))
            ||request.idempotencyKey()==null||!request.idempotencyKey().matches("[A-Za-z0-9_-]{16,80}"))
            throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"캡션과 문체를 확인해 주세요.");
        if(request.target()!=null&&!Set.of("caption","card").contains(request.target()))throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"수정할 문구를 확인해 주세요.");
        int limit="card".equals(request.target())?60:2200;
        String hash=InstagramPublications.hash(json.writeValueAsString(request));
        var prior=db.queryForList("SELECT request_json,result_json,status FROM ax_instagram_generation_jobs WHERE ax_project_id=? AND user_id=? AND idempotency_key=?",project,user,request.idempotencyKey());
        if(!prior.isEmpty()) {
            var row=prior.getFirst();
            if(!hash.equals(json.readTree(String.valueOf(row.get("request_json"))).path("requestHash").asText()))throw InstagramPublications.fail(HttpStatus.CONFLICT,"같은 요청 키의 캡션이 변경됐습니다.");
            if("COMPLETED".equals(row.get("status")))return json.readTree(String.valueOf(row.get("result_json")));
            throw InstagramPublications.fail(HttpStatus.CONFLICT,"이미 접수한 캡션 요청입니다. 잠시 후 새 요청으로 다시 시도해 주세요.");
        }
        planner.requireConfigured();
        if(db.queryForObject("SELECT COUNT(*) FROM ax_instagram_generation_jobs WHERE user_id=? AND created_at>CURRENT_TIMESTAMP(6)-INTERVAL 1 HOUR",Integer.class,user)>=20)
            throw InstagramPublications.fail(HttpStatus.TOO_MANY_REQUESTS,"AI 생성 한도(시간당 20회)에 도달했습니다.");
        String id=UUID.randomUUID().toString();
        try{db.update("INSERT INTO ax_instagram_generation_jobs(id,ax_project_id,user_id,idempotency_key,request_json,status,locked_until) VALUES(?,?,?,?,?,'PROCESSING',CURRENT_TIMESTAMP(6)+INTERVAL 5 MINUTE)",
            id,project,user,request.idempotencyKey(),json.writeValueAsString(Map.of("type","CAPTION","requestHash",hash)));}
        catch(org.springframework.dao.DuplicateKeyException ex){throw InstagramPublications.fail(HttpStatus.CONFLICT,"이미 접수한 문구 요청입니다. 잠시 후 다시 확인해 주세요.");}
        try {
            var facts=context.describe(project,user,"sns_instagram","Instagram 캡션 수정",json.createObjectNode().put("instagramCaption",request.caption()));
            var reply=planner.caption(facts,request.caption(),request.style(),limit);
            var result=json.readTree(reply.text().replaceFirst("^```(?:json)?\\s*","").replaceFirst("\\s*```$",""));
            if(!result.path("captions").isArray()||result.path("captions").size()!=2)throw new IllegalArgumentException("Invalid captions");
            for(var item:result.path("captions"))if(!item.isString()||item.asText().isBlank()||item.asText().length()>limit)throw new IllegalArgumentException("Invalid caption");
            db.update("UPDATE ax_instagram_generation_jobs SET status='COMPLETED',result_json=?,input_tokens=?,output_tokens=?,model_name=?,locked_until=NULL WHERE id=?",json.writeValueAsString(result),reply.inputTokens(),reply.outputTokens(),reply.model(),id);
            return result;
        }catch(Exception ex){db.update("UPDATE ax_instagram_generation_jobs SET status='FAILED',error_message=?,locked_until=NULL WHERE id=?",safe(ex),id);throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"캡션 수정안을 만들지 못했습니다. 기존 캡션은 유지됩니다. 다시 시도해 주세요.");}
    }
    private static String safe(Exception ex){return ex instanceof org.springframework.web.server.ResponseStatusException e?Objects.toString(e.getReason(),"AI 요청에 실패했습니다."):"AI 생성 중 오류가 발생했습니다. 기존 입력은 유지됩니다.";}
    static void validateGoal(JsonNode value,int count,String goal,boolean allowLegacy) {
        var cards=value.path("cards");
        if(!Set.of("저장 유도","댓글 참여","상품 보기").contains(goal)||!cards.isArray()||cards.size()!=count||count<1)
            throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"마지막 카드의 홍보 목표를 확인하지 못했습니다.");
        var last=cards.path(count-1);
        // Older persisted plans stored the CTA in role, before the dedicated cta field existed.
        // Only recover missing metadata from an exact match; never rewrite explicit contrary goals.
        if(allowLegacy&&!last.has("cta")&&goal.equals(last.path("role").asText().strip())){
            for(int i=0;i<count;i++)if(cards.path(i).isObject()&&!cards.path(i).has("cta"))
                ((tools.jackson.databind.node.ObjectNode)cards.path(i)).put("cta",i==count-1?goal:"없음");
        }
        if(!goal.equals(last.path("cta").asText()))throw InstagramPublications.fail(HttpStatus.BAD_GATEWAY,"마지막 카드의 홍보 목표가 선택한 목표와 다릅니다.");
    }
    static JsonNode validate(JsonNode value,int count) {
        if(!value.isObject()||!value.path("cards").isArray()||value.path("cards").size()!=count||!value.path("caption").isString()||value.path("caption").asText().length()>2200
                ||!value.path("coaching").isString()||value.path("coaching").asText().length()>2000||!value.path("needsConfirmation").isArray()||value.path("needsConfirmation").size()>20)
            throw new IllegalArgumentException("Invalid Instagram plan");
        for(var card:value.path("cards"))for(var field:Map.of("role",80,"title",20,"body",60,"imagePrompt",700).entrySet())
            if(!card.path(field.getKey()).isString()||card.path(field.getKey()).asText().isBlank()||card.path(field.getKey()).asText().length()>field.getValue())throw new IllegalArgumentException("Invalid card");
        for(var missing:value.path("needsConfirmation"))if(!missing.isString()||missing.asText().length()>300)throw new IllegalArgumentException("Invalid confirmation");
        for(var field:Map.of("contentTitle",100,"concept",500,"keyMessage",300,"targetAudience",300,"designDirection",700).entrySet())if(!value.path(field.getKey()).isString()||value.path(field.getKey()).asText().length()>field.getValue()||!field.getKey().equals("targetAudience")&&value.path(field.getKey()).asText().isBlank())throw new IllegalArgumentException("Invalid campaign strategy");
        if(!value.path("hashtags").isArray()||value.path("hashtags").size()>30)throw new IllegalArgumentException("Invalid hashtags");
        for(var tag:value.path("hashtags"))if(!tag.isString()||tag.asText().length()>80||!tag.asText().matches("#[\\p{L}\\p{N}_]+"))throw new IllegalArgumentException("Invalid hashtag");
        for(var card:value.path("cards"))if(!card.path("visualDirection").isString()||card.path("visualDirection").asText().isBlank()||card.path("visualDirection").asText().length()>300||!Set.of("없음","저장 유도","댓글 참여","상품 보기").contains(card.path("cta").asText()))throw new IllegalArgumentException("Invalid visual direction or CTA");
        return value;
    }
}
