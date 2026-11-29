package com.localfunding.ax.service;

import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.util.*;

/** Local, deterministic metadata retrieval. No external calls or embeddings.
 * The generation prompt receives editorial principles ONLY; provenance remains
 * in the approved plan, not in product evidence or rendered copy. */
final class AxDetailPageReferenceRag {
    static final String VERSION="2.0";
    private static final String ROOT="skills/ax-detail-page-production/assets/design-reference-index.json";
    record Reference(String id,String category,String title,List<String> styles,List<String> layouts,int minPhotos,
                     List<String> tags,List<String> modules,String principle,List<String> sourceIds,List<String> urls,String scope){}
    record Match(Reference reference,int score,List<String> reasons){}
    private static List<String> strings(JsonNode node){
        var result=new ArrayList<String>();
        for(JsonNode item:node)if(item.isTextual())result.add(item.asText());
        return List.copyOf(result);
    }
    private static List<Reference> load(){
        try(var in=new ClassPathResource(ROOT).getInputStream()){
            var root=JsonMapper.builder().build().readTree(in);
            if(!VERSION.equals(root.path("version").asText())||!root.path("items").isArray())throw new IllegalStateException("Invalid reference version");
            var entries=new ArrayList<Reference>();var ids=new HashSet<String>();
            for(var n:root.path("items")){
                var id=n.path("id").asText("");var category=n.path("category").asText("");
                var title=n.path("title").asText("");var principle=n.path("principle").asText("");
                int min=n.path("minPhotos").asInt(0);
                if(!id.matches("[A-Z]{2,3}-[0-9]{2}")||!ids.add(id)||title.isBlank()||principle.isBlank()||principle.length()>500||min<1||min>5||
                    !List.of("fragrance","beauty","food","craft","fashion","electronics","living","other").contains(category))
                    throw new IllegalStateException("Invalid reference "+id);
                entries.add(new Reference(id,category,title,strings(n.path("styles")),strings(n.path("layouts")),min,strings(n.path("tags")),strings(n.path("modules")),principle,strings(n.path("sourceIds")),strings(n.path("urls")),n.path("scope").asText("")));
            }
            if(entries.isEmpty())throw new IllegalStateException("Empty reference catalog");
            return List.copyOf(entries);
        }catch(Exception e){throw new IllegalStateException("Cannot load detail reference index",e);}
    }
    private static final List<Reference> INDEX=load();
    static List<Match> retrieve(Map<String,Object> context){return retrieve(context,false);}
    static List<Match> retrieveV14(Map<String,Object> context){return retrieve(context,true);}
    private static List<Match> retrieve(Map<String,Object> context,boolean expanded){
        String category=AxDetailPageStrategy.category(context);
        String style=String.valueOf(context.getOrDefault("style","minimal"));
        String layout=String.valueOf(context.getOrDefault("layoutPreference","auto"));
        int count=context.get("photoCount") instanceof Number n?n.intValue():1;
        if(context.get("photoRolesByZeroBasedIndex") instanceof List<?> roles)
            count=(int)roles.stream().filter(role->!"mood".equals(role)&&!"exclude".equals(role)&&!"info".equals(role)).count();
        final int photos=Math.max(1,count);
        String query=(context.getOrDefault("product_name","")+" "+context.getOrDefault("product_category","")+" "+
                context.getOrDefault("focus","")+" "+context.getOrDefault("evidenceLabels","")).toLowerCase(Locale.ROOT);
        var ranked=new ArrayList<Match>();
        for(var ref:INDEX){
            boolean recipe="original_v14".equals(ref.scope());
            if(recipe&&!expanded)continue;
            // Hard category and asset filters prevent unrelated retrieval.
            if((!ref.category().equals(category)&&!ref.category().equals("other"))||ref.minPhotos()>photos)continue;
            int score=ref.category().equals(category)?40:8;
            var reasons=new ArrayList<String>();reasons.add(ref.category().equals(category)?"상품 카테고리 일치":"범용 편집 보완");
            if(ref.styles().contains(style)){score+=12;reasons.add("선택 스타일 일치");}
            if(!layout.equals("auto")&&ref.layouts().contains(layout)){score+=12;reasons.add("선택 레이아웃 일치");}
            int overlap=0;for(String tag:ref.tags())if(query.contains(tag.toLowerCase(Locale.ROOT)))overlap++;
            if(recipe&&overlap==0)continue;
            score+=Math.min(12,overlap*3);
            if(recipe)score+=Math.min(8,overlap*2);if(overlap>0)reasons.add("상품 특징·강조 항목 일치");
            if(ref.minPhotos()==photos)score+=2;
            ranked.add(new Match(ref,score,List.copyOf(reasons)));
        }
        ranked.sort(Comparator.comparingInt(Match::score).reversed().thenComparing(m->m.reference().id()));
        // At most 2 category-specific briefs plus one complementary general brief.
        var result=new ArrayList<Match>();
        for(var m:ranked)if(m.reference().category().equals(category)&&result.size()<2)result.add(m);
        for(var m:ranked)if(m.reference().category().equals("other")&&!result.contains(m)&&result.size()<3)result.add(m);
        return List.copyOf(result);
    }
    static int catalogSize(){return INDEX.size();}
    static String prompt(List<Match> matches){
        var out=new StringBuilder("\n[검색된 상세페이지 편집 레퍼런스 — 상품 근거가 아닌 설계 원리]\n");
        for(var m:matches){
            var ref=m.reference();
            out.append("- ").append(ref.principle()).append(" 권장 모듈: ").append(String.join(", ",ref.modules())).append(".\n");
        }
        return out.append("상품 정보와 사용자 선택이 우선이다. 참고 원리를 적용할 자료가 없다면 생략한다. 다른 상품의 이름, 사진, 카피, 수치, 후기, 원료, 기능은 복사하지 않는다. 지원되는 JSON 스키마 안에서만 구성한다.\n").toString();
    }
    static List<Map<String,Object>> provenance(List<Match> matches){
        return matches.stream().map(m->Map.<String,Object>of("id",m.reference().id(),"title",m.reference().title(),
            "scope",m.reference().scope(),"reasons",m.reasons(),"sourceIds",m.reference().sourceIds(),"urls",m.reference().urls())).toList();
    }
}
