package com.localfunding.ax.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Product detail page MVP. Photos are resized to JPEG in the client, persisted
 * in authenticated ax_artifacts LONGTEXT, never exposed as public file URLs.
 * Uses school Gateway credentials and the existing artifact storage.
 */
@Service
public class AxDetailPageService {
    private static final String DRAFT = "DETAIL_PAGE_DRAFT";
    private static final String VERSION = "DETAIL_PAGE_VERSION";
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final AxCoachHistory owner;
    private final AxDetailPageAiWriter ai;
    private final AxDetailPageImageService imageAi;
    private final AxDetailPagePlanner planner;

    public record ImageRequest(String role, String prompt, List<String> photos, String approvalId) {}
    public record ApprovalRequest(JsonNode plan, List<String> roles) {}
    private final java.util.Set<String> activeImages=java.util.concurrent.ConcurrentHashMap.newKeySet();

    public record GenerateRequest(String style, List<String> focus, String notes, String layout, Integer photoCount, List<String> photos, String length, String extraFacts, List<String> photoRoles) {}

    public AxDetailPageService(JdbcTemplate jdbc, JsonMapper json, AxCoachHistory owner, AxDetailPageAiWriter ai, AxDetailPageImageService imageAi) {
        this.jdbc = jdbc;
        this.json = json;
        this.owner = owner;
        this.ai = ai;
        this.imageAi = imageAi;
        this.planner = new AxDetailPagePlanner(jdbc,json,ai);
    }

    private void requireOwner(long projectId, Long userId) {
        if (userId == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        owner.requireOwner(projectId, userId);
    }

    public Map<String, Object> draft(long projectId, Long userId) {
        requireOwner(projectId, userId);
        var rows = jdbc.queryForList("""
                SELECT content FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type=?
                ORDER BY id DESC LIMIT 1
                """, String.class, projectId, userId, DRAFT);
        if (rows.isEmpty()) return Map.of("exists", false);
        return Map.of("exists", true, "content", json.readTree(rows.getFirst()));
    }

    @Transactional
    public Map<String, Object> saveDraft(long projectId, Long userId, JsonNode content) {
        requireOwner(projectId, userId);
        checkedContent(content,false);
        lockProject(projectId,userId);
        JsonNode old=storedDraft(projectId,userId);
        var next=(tools.jackson.databind.node.ObjectNode)content.deepCopy();
        String token=content.path("approvalId").asText("");
        if(!content.path("planApproved").asBoolean(false)||!AxDetailPageApproval.approved(old,token)
            ||!AxDetailPageApproval.samePlan(old,content)||!AxDetailPageApproval.roles(old).equals(AxDetailPageApproval.roles(content))){
            next.put("planApproved",false);next.remove("approvalId");next.remove("approvedRoles");
        }
        return persistDraft(projectId,userId,next);
    }

    private void lockProject(long projectId,Long userId){
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",Long.class,projectId,userId);
    }
    private JsonNode storedDraft(long projectId,Long userId) {
        var rows=jdbc.queryForList("SELECT content FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type=? ORDER BY id DESC LIMIT 1",String.class,projectId,userId,DRAFT);
        return rows.isEmpty()?null:json.readTree(rows.getFirst());
    }
    @Transactional
    public Map<String,Object> approve(long projectId,Long userId,ApprovalRequest request){
        requireOwner(projectId,userId);
        if(request==null||request.plan()==null)throw AxDetailPageApproval.conflict("저장된 기획안이 필요해요.");
        lockProject(projectId,userId);
        JsonNode old=storedDraft(projectId,userId);
        if(!AxDetailPageApproval.samePlan(old,request.plan()))throw AxDetailPageApproval.conflict("기획안이 변경됐어요. 최신 내용을 저장한 후 다시 승인해주세요.");
        AxDetailPageApproval.validateRoles(old,request.roles());
        var approved=(tools.jackson.databind.node.ObjectNode)old.deepCopy();
        String token=java.util.UUID.randomUUID().toString();
        approved.put("planApproved",true).put("approvalId",token);
        var roles=approved.putArray("approvedRoles");
        request.roles().forEach(roles::add);
        persistDraft(projectId,userId,approved);
        return Map.of("approvalId",token);
    }
    private Map<String,Object> persistDraft(long projectId,Long userId,JsonNode content){
        String encoded=checkedContent(content,false);
        var ids = jdbc.queryForList("""
                SELECT id FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type=?
                ORDER BY id DESC LIMIT 1
                """, Long.class, projectId, userId, DRAFT);
        if (ids.isEmpty()) {
            jdbc.update("""
                    INSERT INTO ax_artifacts(ax_project_id,user_id,artifact_type,title,content,status)
                    VALUES (?, ?, ?, '상세페이지 작업 중', ?, 'SAVED')
                    """, projectId, userId, DRAFT, encoded);
        } else {
            jdbc.update("UPDATE ax_artifacts SET content=?,updated_at=NOW(6) WHERE id=? AND user_id=?",
                    encoded, ids.getFirst(), userId);
        }
        return Map.of("saved", true);
    }

    @Transactional
    public Map<String, Object> saveVersion(long projectId, Long userId, JsonNode content) {
        requireOwner(projectId, userId);
        String encoded = checkedContent(content, true);
        jdbc.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",
                Long.class, projectId, userId);
        if(content.path("result").path("engineVersion").asInt(0)>=9){
            JsonNode stored=storedDraft(projectId,userId);
            if(!AxDetailPageApproval.approved(stored,content.path("approvalId").asText(""))
                ||!AxDetailPageApproval.samePlan(stored,content))
                throw AxDetailPageApproval.conflict("현재 기획안을 다시 승인한 후 결과물을 저장해주세요.");
            for(JsonNode asset:content.path("result").path("campaignImages")){
                if(!AxDetailPageApproval.roles(stored).contains(asset.path("role").asText("")))
                    throw AxDetailPageApproval.conflict("승인되지 않은 광고 이미지가 포함되어 있어요.");
            }
        }
        Long count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM ax_artifacts WHERE ax_project_id=? AND user_id=? AND artifact_type=?
                """, Long.class, projectId, userId, VERSION);
        if (count != null && count >= 25)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "상세페이지 결과물은 최대 25개까지 보관할 수 있어요.");
        String title = content.path("result").path("headline").asText("상품 상세페이지");
        title = title.length() > 190 ? title.substring(0, 190) : title;
        jdbc.update("""
                INSERT INTO ax_artifacts(ax_project_id,user_id,artifact_type,title,content,status)
                VALUES (?, ?, ?, ?, ?, 'SAVED')
                """, projectId, userId, VERSION, title, encoded);
        Long id = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        return Map.of("saved", true, "id", id == null ? 0 : id);
    }

    public List<Map<String, Object>> versions(long projectId, Long userId) {
        requireOwner(projectId, userId);
        return jdbc.query("""
                SELECT id,title,created_at FROM ax_artifacts
                WHERE ax_project_id=? AND user_id=? AND artifact_type=?
                ORDER BY id DESC LIMIT 25
                """, (rs, row) -> Map.of(
                    "id", rs.getLong("id"),
                    "title", rs.getString("title") == null ? "상품 상세페이지" : rs.getString("title"),
                    "createdAt", rs.getTimestamp("created_at").toLocalDateTime().toString()
                ), projectId, userId, VERSION);
    }

    public Map<String, Object> version(long projectId, Long userId, long versionId) {
        requireOwner(projectId, userId);
        var rows = jdbc.queryForList("""
                SELECT content FROM ax_artifacts
                WHERE id=? AND ax_project_id=? AND user_id=? AND artifact_type=?
                """, String.class, versionId, projectId, userId, VERSION);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "상세페이지 결과물을 찾을 수 없어요.");
        return Map.of("content", json.readTree(rows.getFirst()));
    }

    public Map<String, Object> generateImage(long projectId, Long userId, ImageRequest request) {
        requireOwner(projectId, userId);
        if (request == null || request.role() == null || !List.of("hero","story","detail","mood","benefit","scale","routine","finish").contains(request.role()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미지 역할을 확인해주세요.");
        JsonNode stored=storedDraft(projectId,userId);
        AxDetailPageApproval.requireImage(stored,request.approvalId(),request.role(),request.photos());
        var references=AxDetailPhotoRoles.references(stored,request.role());
        String composition = switch (request.role()) {
            case "hero" -> "Signature hero photograph. Strong recognizable product silhouette, precise original label, sophisticated studio light, all important product elements within central safe area.";
            case "story" -> "Lifestyle photograph, realistic use context appropriate to the actual product. Wide horizontal composition.";
            case "benefit" -> "A visual demonstration of a verified product feature, without invented effects or measurements.";
            case "scale" -> "Distinct full-product straight-on or side-profile studio photograph, true proportions, entire item inside frame, neutral background. Never invent dimensions, measurement graphics or comparison objects.";
            case "routine" -> "A different authentic use moment, only as described by the supplied product information.";
            case "finish" -> "Distinctive closing campaign photograph, minimal props, faithful product and coordinated lighting.";
            case "detail" -> "True macro close-up of a visible product surface, genuine label or cap/seam, sharply focused, realistic texture. A distinctly tighter crop than the hero. Do not invent internal components or ingredients.";
            default -> "Brand atmosphere photograph with a distinct artistic angle, coordinated palette and believable props. The original product remains recognizable.";
        };
        boolean consistent="1.0".equals(stored.path("result").path("design").path("consistencyVersion").asText(""));
        boolean v15=stored.path("result").path("engineVersion").asInt(0)>=15;
        String aspect = v15?AxDetailPageQualityPolicy.aspect(request.role()):consistent?"4:3":switch(request.role()) {
            case "hero" -> "3:4";
            case "detail", "scale" -> "1:1";
            default -> "4:3";
        };
        if(consistent||v15){
            var design=stored.path("result").path("design");
            String palette=java.util.stream.Stream.of("paper","ink","accent")
                .map(k->design.path(k).asText("")).filter(v->v.matches("#[0-9A-Fa-f]{6}")).collect(java.util.stream.Collectors.joining(", "));
            composition+=" Same collection: coordinated color temperature, soft directional lighting and neutral surface. Palette "+palette+
                (v15?". Product must be clearly visible, not a tiny object or empty atmosphere. Make the real item the focal point; use role-specific framing. No background-only or props-only image.":". Consistent 4:3 frame, generous edge clearance, recognizable product. No borders or text.");
        }
        String requested=request.prompt()==null?"":request.prompt();
        if(consistent||v15)requested=bounded(requested,750);
        String key=projectId+":"+request.approvalId()+":"+request.role();
        if(!activeImages.add(key))throw AxDetailPageApproval.conflict("동일한 광고 이미지 제작이 진행 중이에요.");
        try{
            // Only the server-approved primary product reference may opt into
            // masking. Mood, excluded and automatically classified photos never do.
            if(stored.path("result").path("engineVersion").asInt(0)>=14&&references!=null&&!references.slots().isEmpty()){
                int primary=references.slots().getFirst();
                var active=new ArrayList<JsonNode>();
                for(JsonNode p:stored.path("photos"))if(!p.path("excluded").asBoolean(false)&&!"exclude".equals(p.path("role").asText("")))active.add(p);
                var photo=active.get(primary);
                if(photo.path("preserveProduct").asBoolean(false)&&List.of("hero","detail","usage").contains(photo.path("role").asText(""))){
                    var asset=preserveImage(stored,photo,primary,request.role());
                    AxDetailPageApproval.requireImage(storedDraft(projectId,userId),request.approvalId(),request.role(),request.photos());
                    return asset;
                }
            }
            String image=imageAi.render(references==null?composition+"\n"+requested:references.brief()+"\n"+composition+"\n"+requested,references==null?request.photos():references.images(),aspect);
            AxDetailPageApproval.requireImage(storedDraft(projectId,userId),request.approvalId(),request.role(),request.photos());
            return references==null?Map.of("role",request.role(),"data",image):Map.of("role",request.role(),"data",image,"referenceSlots",references.slots());
        }finally{activeImages.remove(key);}
    }

    Map<String,Object> preserveImage(JsonNode stored,JsonNode photo,int primary,String role){
        String source=photo.path("data").asText("");
        var paper=stored.path("result").path("design").path("paper").asText("#F5F1E9");
        var color=AxDetailProductMask.palette(paper);
        try{
            var mask=AxDetailProductMask.separate(source);
            if(mask.isEmpty())return Map.of("role",role,"data",AxDetailPageImageService.compress(source),
                "referenceSlots",List.of(primary),"preservation","original-fallback","preservationNote","배경 분리 조건을 충족하지 않아 원본 사진을 유지했어요.");
            String background=null;
            try{
                background=imageAi.renderBackground(AxDetailProductMask.backgroundReference(color),paper);
            }catch(ResponseStatusException ex){
                if(Thread.currentThread().isInterrupted())throw ex;
                // The provider may reject background-only prompts. Keep the
                // approved product and use the local studio instead.
            }
            String image;boolean generated=false;
            if(background!=null){
                try{image=AxDetailProductMask.render(mask.get(),background,color);generated=true;}
                catch(Exception ex){image=AxDetailProductMask.render(mask.get(),null,color);}
            }else image=AxDetailProductMask.render(mask.get(),null,color);
            return Map.of("role",role,"data",image,"referenceSlots",List.of(primary),
                "preservation",generated?"masked-ai-background":"masked-studio",
                "preservationNote",generated?"원본 상품 영역과 AI 배경을 합성했어요.":"원본 상품 영역과 로컬 스튜디오 배경을 합성했어요.");
        }catch(ResponseStatusException ex){throw ex;}
        catch(Exception ex){
            // A malformed or undecodable input is never sent to AI as a
            // silently redrawn product. Report it and preserve the saved draft.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"원본 보존 합성을 할 수 없는 사진이에요. 사진을 다시 등록하거나 원본 보존 옵션을 해제해주세요.",ex);
        }
    }

    public record ReviewRequest(List<String> screenshots, String reference, List<String> references,String assetRole) {
        public ReviewRequest(List<String> screenshots,String reference){this(screenshots,reference,null,null);}
        public ReviewRequest(List<String> screenshots,String reference,List<String> references){this(screenshots,reference,references,null);}
    }

    public Map<String,Object> review(long projectId, Long userId, ReviewRequest request) {
        requireOwner(projectId,userId);
        if(request==null||request.screenshots()==null||request.screenshots().isEmpty()||
                request.screenshots().size()>4||request.screenshots().stream().anyMatch(p->!reviewImage(p))||
                !reviewImage(request.reference()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"검수 이미지 형식 또는 용량을 확인해주세요.");
        var references=new java.util.LinkedHashSet<String>();
        references.add(request.reference());
        if(request.references()!=null){
            if(request.references().size()>5||request.references().stream().anyMatch(p->!reviewImage(p)))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"상품 참고 사진을 확인해주세요.");
            references.addAll(request.references());
        }
        if(references.size()>5)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"참고 사진은 최대 5장입니다.");
        List<String> images=new ArrayList<>(request.screenshots());
        images.addAll(references);
        Map<String,Object> context=new LinkedHashMap<>();
        context.put("pageSlices",request.screenshots().size());
        context.put("referenceIndex",request.screenshots().size());
        context.put("referenceCount",references.size());
        if(request.assetRole()!=null){
            if(!AxDetailPageApproval.ROLES.contains(request.assetRole())||request.screenshots().size()!=1)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"검수할 광고 이미지 역할을 확인해주세요.");
            context.put("assetRole",request.assetRole());
            var saved=storedDraft(projectId,userId);
            if(saved!=null)for(JsonNode section:saved.path("result").path("sections"))if(request.assetRole().equals(section.path("imageRole").asText(""))){
                context.put("sectionTitle",bounded(section.path("title").asText(""),100));
                context.put("sectionCopy",bounded(section.path("body").asText(""),200));break;
            }
        }
        JsonNode review=json.readTree(ai.review(context,images));
        List<String> issues=new ArrayList<>();
        if(review.path("issues").isArray()) for(JsonNode issue:review.path("issues")) {
            String value=bounded(issue.asText("").strip(),160);
            if(!value.isBlank()) issues.add(value);
            if(issues.size()>=4)break;
        }
        return Map.of("verdict",choice(review.path("verdict").asText(""),List.of("ready","revise"),"revise"),
                "summary",bounded(review.path("summary").asText(""),220),"issues",issues);
    }

    private static boolean reviewImage(String p) {
        return p!=null&&p.length()<=1_000_000&&p.matches("^data:image/jpeg;base64,[A-Za-z0-9+/=]+$");
    }

    String checkedContent(JsonNode node, boolean finalVersion) {
        return AxDetailPageContentValidator.checkedContent(json,node,finalVersion);
    }

    public Map<String, Object> generate(long projectId, Long userId, GenerateRequest options) {
        requireOwner(projectId,userId);
        return planner.generate(projectId,userId,options);
    }
    private static String bounded(String value,int max){return value.substring(0,Math.min(max,value.length()));}
    private static String choice(String value,List<String> allowed,String fallback){return allowed.contains(value)?value:fallback;}
}
