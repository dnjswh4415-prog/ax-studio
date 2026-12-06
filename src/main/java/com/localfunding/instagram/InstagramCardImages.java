package com.localfunding.instagram;

import com.localfunding.ax.service.AxDraftService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.file.Files;
import java.util.*;

/** Reuses completed generation jobs and private assets. Restoring an image never calls AI. */
@Service
public class InstagramCardImages {
    private final JdbcTemplate db;private final InstagramAccess access;private final InstagramAssets assets;private final AxDraftService drafts;private final JsonMapper json;
    public InstagramCardImages(JdbcTemplate db,InstagramAccess access,InstagramAssets assets,AxDraftService drafts,JsonMapper json){this.db=db;this.access=access;this.assets=assets;this.drafts=drafts;this.json=json;}
    record Version(String id,JsonNode request,JsonNode result,String createdAt){}
    List<Version> lineage(long project,Long user,String id){
        access.owner(project,user);var versions=new ArrayList<Version>();var seen=new HashSet<String>();
        while(id!=null&&!id.isBlank()){
            if(versions.size()>=100||!seen.add(id))throw fail(HttpStatus.CONFLICT,"이미지 생성 이력을 확인하지 못했습니다.");
            var rows=db.queryForList("SELECT request_json,result_json,status,created_at FROM ax_instagram_generation_jobs WHERE id=? AND ax_project_id=? AND user_id=?",id,project,user);
            if(rows.isEmpty())throw fail(HttpStatus.NOT_FOUND,"현재 콘텐츠의 이미지 이력을 찾을 수 없습니다.");
            var row=rows.getFirst();if(!"COMPLETED".equals(row.get("status")))throw fail(HttpStatus.CONFLICT,"완성된 콘텐츠의 이미지에서 시작해 주세요.");
            var request=json.readTree(String.valueOf(row.get("request_json")));var result=json.readTree(String.valueOf(row.get("result_json")));
            if(!result.path("cards").isArray())throw fail(HttpStatus.CONFLICT,"카드 이미지 이력이 아닙니다.");
            versions.add(new Version(id,request,result,String.valueOf(row.get("created_at"))));id=request.path("baseJobId").asText();
        }
        if(versions.isEmpty())throw fail(HttpStatus.NOT_FOUND,"이미지 이력이 없습니다.");return versions;
    }
    JsonNode findAsset(List<Version> versions,String id){for(var version:versions)for(var card:version.result().path("cards"))if(!id.isBlank()&&id.equals(card.path("generatedImageId").asText()))return card;return null;}
    public Map<String,Object> originals(long project,Long user,String baseJobId,String cardId) throws IOException {
        var versions=lineage(project,user,baseJobId);var root=versions.getLast();var size=InstagramImageSize.stored(root.request());var list=new ArrayList<Map<String,Object>>();
        int index=0;for(var card:root.result().path("cards")){
            String id=card.path("generatedImageId").asText();assets.requireGeneratedSize(project,user,id,size);
            var item=new LinkedHashMap<String,Object>(size.metadata());item.put("id",id);item.put("sourceJobId",root.id());item.put("cardId",card.path("cardId").asText());item.put("cardIndex",index++);item.put("createdAt",root.createdAt());item.put("sourceImageIds",root.request().path("sourceImageIds"));list.add(item);
        }
        String recommended="";var saved=drafts.load(project,user).path("values");
        for(var card:json.readTree(saved.path("instagramCards").asText("[]")))if(Objects.equals(cardId,card.path("id").asText())){
            String original=card.path("initialGeneratedImageId").asText();if(findAsset(List.of(root),original)!=null){recommended=original;break;}
            original=card.path("generatedImageId").asText();if(findAsset(List.of(root),original)!=null){recommended=original;break;}
            for(var version:versions)for(var old:version.request().path("currentCards"))if(cardId.equals(old.path("id").asText())&&findAsset(List.of(root),old.path("generatedImageId").asText())!=null)recommended=old.path("generatedImageId").asText();
        }
        return Map.of("contentId",root.id(),"images",list,"recommendedAssetId",recommended);
    }
    public record Apply(String baseJobId,String cardId,String kind,String assetId,JsonNode expectedCards,boolean approved){}
    @Transactional
    public Map<String,String> apply(long project,Long user,Apply request) throws IOException {
        access.owner(project,user);
        if(request==null||!request.approved()||!Set.of("AI","UPLOAD").contains(Objects.toString(request.kind(),""))||request.expectedCards()==null||!request.expectedCards().isArray()||request.expectedCards().isEmpty()||request.expectedCards().size()>7||request.expectedCards().toString().length()>20000)throw fail(HttpStatus.BAD_REQUEST,"적용할 카드와 승인한 이미지를 확인해 주세요.");
        db.queryForList("SELECT id FROM ax_projects WHERE id=? AND user_id=? FOR UPDATE",project,user);
        var values=(ObjectNode)drafts.load(project,user).path("values").deepCopy();var current=json.readTree(values.path("instagramCards").asText("[]"));
        if(!Objects.equals(request.baseJobId(),values.path("instagramAppliedGenerationJobId").asText())||!request.expectedCards().equals(current))throw fail(HttpStatus.CONFLICT,"이미지 선택 중 카드가 변경되었습니다. 현재 카드를 다시 불러와 주세요.");
        ObjectNode selected=null;for(var card:current)if(card.path("id").asText().equals(request.cardId())){if(selected!=null)throw fail(HttpStatus.CONFLICT,"카드 ID가 중복되었습니다.");selected=(ObjectNode)card;}
        if(selected==null)throw fail(HttpStatus.NOT_FOUND,"선택한 카드가 없습니다.");
        var versions=lineage(project,user,request.baseJobId());var size=InstagramImageSize.of(selected.hasNonNull("size")?selected.path("size").asText():values.path("instagramSize").asText("feed-portrait"));
        if("AI".equals(request.kind())){
            var root=versions.getLast();if(findAsset(List.of(root),Objects.toString(request.assetId(),""))==null)throw fail(HttpStatus.NOT_FOUND,"현재 콘텐츠에서 최초 생성한 이미지가 아닙니다.");
            String normalized=request.assetId();var originalSize=InstagramImageSize.stored(root.request());
            if(originalSize!=size)normalized=String.valueOf(assets.saveGenerated(project,user,Files.readAllBytes(assets.generatedPath(project,user,request.assetId())),size).get("id"));
            assets.requireGeneratedSize(project,user,normalized,size);selected.put("generatedImageId",request.assetId()).put("generationJobId",root.id()).put("usesOriginal",false);selected.remove("replacementImageId");
            if(!normalized.equals(request.assetId()))selected.put("replacementImageId",normalized);
        }else{
            var path=assets.sourcePath(project,user,request.assetId());if(!path.getFileName().toString().startsWith("card-source-"))throw fail(HttpStatus.BAD_REQUEST,"카드 교체용으로 올린 이미지를 선택해 주세요.");
            String normalized=String.valueOf(assets.saveGenerated(project,user,Files.readAllBytes(path),size).get("id"));assets.requireGeneratedSize(project,user,normalized,size);
            selected.put("imageId",request.assetId()).put("replacementImageId",normalized).put("usesOriginal",true);
        }
        if(selected.path("layout").isObject())((ObjectNode)selected.path("layout")).remove("image");
        selected.put("size",size.key);var changes=new LinkedHashMap<String,String>();changes.put("instagramCards",json.writeValueAsString(current));changes.put("instagramGenerationJobId",request.baseJobId());
        changes.forEach(values::put);drafts.save(project,user,"sns_instagram",values);return changes;
    }
    private static org.springframework.web.server.ResponseStatusException fail(HttpStatus status,String message){return InstagramPublications.fail(status,message);}
}
