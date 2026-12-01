package com.localfunding.instagram;

import org.springframework.http.HttpStatus;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import java.util.Map;

/** Instagram's existing four UI choices. The server owns the final pixel dimensions. */
public enum InstagramImageSize {
    SQUARE("feed-square",1080,1080,"1:1","1024x1024"),
    PORTRAIT("feed-portrait",1080,1350,"4:5","1024x1536"),
    LANDSCAPE("feed-landscape",1080,566,"1080:566","1536x1024"),
    STORY("story",1080,1920,"9:16","1024x1536");
    public final String key,aspectRatio,providerSize;
    public final int width,height;
    InstagramImageSize(String key,int width,int height,String aspectRatio,String providerSize){this.key=key;this.width=width;this.height=height;this.aspectRatio=aspectRatio;this.providerSize=providerSize;}
    public static InstagramImageSize of(String key){
        // Requests saved before size was supported were always produced at 1080 x 1350.
        if(key==null)return PORTRAIT;
        for(var size:values())if(size.key.equals(key))return size;
        throw InstagramPublications.fail(HttpStatus.BAD_REQUEST,"지원하는 Instagram 이미지 규격을 선택해 주세요.");
    }
    public Map<String,Object> metadata(){return Map.of("size",key,"width",width,"height",height,"aspectRatio",aspectRatio);}
    public String context(String context,tools.jackson.databind.json.JsonMapper json){
        ObjectNode facts=(ObjectNode)json.readTree(context);facts.set("imageSpecification",json.valueToTree(metadata()));
        return json.writeValueAsString(facts);
    }
    public static InstagramImageSize stored(JsonNode request){return of(request.hasNonNull("size")?request.path("size").asText():null);}
}
