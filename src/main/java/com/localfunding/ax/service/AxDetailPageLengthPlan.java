package com.localfunding.ax.service;

import java.util.*;

/** Honor the chosen length without creating unsupported copy or redundant boards.
 * Only adds source-backed sections, not a second paid model request. */
final class AxDetailPageLengthPlan {
    private AxDetailPageLengthPlan(){}
    record Result(int aiSections, int actual, List<String> added, int coveredFacts) {
        Map<String,Object> report(int min,int max,int imageTarget,int imageActual,int availableFacts){
            boolean shortfall=actual<min, imageShortfall=imageActual<imageTarget;
            String reason=shortfall
                    ?"확인된 정보 중 중복되지 않는 구매 설명만 배치했어요. 목표 길이에 필요한 추가 상품 정보를 입력해주세요."
                    :imageShortfall?"서로 다른 제작 목적이 확인된 광고 이미지만 선택했어요. 실제 사진과 구체적인 상품 정보를 추가하면 이미지 기획을 보완할 수 있어요.":"";
            return Map.ofEntries(Map.entry("target",min),Map.entry("max",max),
                    Map.entry("actual",actual),Map.entry("aiSections",aiSections),
                    Map.entry("addedSections",added),Map.entry("coveredFacts",coveredFacts),
                    Map.entry("availableFacts",availableFacts),Map.entry("shortfall",shortfall),
                    Map.entry("imageTarget",imageTarget),Map.entry("imageActual",imageActual),
                    Map.entry("imageShortfall",imageShortfall),Map.entry("reason",reason));
        }
    }
    private record Group(String title,String focus,String role,String purpose,List<String> keys){}
    private static List<String> keys(Map<String,Object> section){
        if(section.get("evidenceKeys") instanceof List<?> list)
            return list.stream().filter(String.class::isInstance).map(String.class::cast).toList();
        return List.of();
    }
    private static String norm(String value){
        return value.replaceAll("[\\s\\p{Punct}。]+","").toLowerCase(Locale.ROOT);
    }
    private static boolean usable(String s){
        return s!=null&&!s.isBlank()&&!s.contains("<")&&!s.contains(">")&&
            !s.matches("(?is).*(배송비|택배비|운송비|배송 안내|shipping fee).*");
    }
    static Result complete(List<Map<String,Object>> sections,Map<String,String> evidence,Map<String,String> labels,
                           List<String> focus,int min,int max,boolean extended){
        List<Map<String,Object>> selected=new ArrayList<>();
        Set<String> covered=new HashSet<>(), values=new HashSet<>(), bodies=new HashSet<>(), titles=new HashSet<>(), roles=new HashSet<>();
        for(var section:sections){
            if(selected.size()>=max)break;
            var ids=keys(section).stream().filter(k->usable(evidence.get(k))).toList();
            String body=String.valueOf(section.get("body")),title=String.valueOf(section.get("title"));
            if(ids.isEmpty()||!usable(body)||!usable(title)||bodies.contains(norm(body))||titles.contains(norm(title)))continue;
            // Distinct instructions, use situations and specs no longer collapse into one topic.
            if(ids.stream().allMatch(k->values.contains(norm(evidence.get(k)))))continue;
            selected.add(section);covered.addAll(ids);
            ids.forEach(k->values.add(norm(evidence.get(k))));
            bodies.add(norm(body));titles.add(norm(title));
            roles.add(String.valueOf(section.get("imageRole")));
        }
        int aiSections=selected.size();
        var added=new ArrayList<String>();
        var sensory=new ArrayList<String>();
        var maker=new ArrayList<String>();
        var care=new ArrayList<String>();
        var other=new ArrayList<String>();
        for(String id:evidence.keySet()){
            if(!id.startsWith("extra_"))continue;
            String label=labels.getOrDefault(id,"");
            if(label.matches(".*(향|노트|풍미|맛|제형|질감|성분|원료).*"))sensory.add(id);
            else if(label.matches(".*(제작|제조|공정|작업|원산지).*"))maker.add(id);
            else if(label.matches(".*(사용|관리|보관|주의|세척|조리).*"))care.add(id);
            else other.add(id);
        }
        List<Group> groups=new ArrayList<>(List.of(
            new Group("상품에 담긴 이야기","제품 특징","none","brand",List.of("project_description")),
            new Group("향과 감각 정보","제품 특징","mood","benefit",sensory),
            new Group("이 상품만의 특징","차별점","benefit","benefit",List.of("differentiation")),
            new Group("일상에서 사용하는 순간","사용 방법","story","use",List.of("use_case","target_customer")),
            new Group("사용하고 관리하는 방법","사용 방법",extended?"routine":"none","use",join(List.of("usage_instructions"),care)),
            new Group("실제 제품 소재와 구성","상품 구성","scale","detail",List.of("material","product_contents","dimensions")),
            new Group("상품을 만든 이유","브랜드 이야기","none","brand",List.of("creative_intent","slogan")),
            new Group("제작 방식","제품 특징","none","detail",maker),
            new Group("구매 전 확인할 정보","제품 특징","none","detail",other)
        ));
        // User emphasis influences supplementation, not whether a confirmed fact is true.
        groups.sort(Comparator.comparingInt(g->focus.contains(g.focus())?0:1));
        for(Group group:groups){
            if(selected.size()>=min||selected.size()>=max)break;
            List<String> ids=new ArrayList<>();
            Set<String> local=new HashSet<>(values);
            for(String id:group.keys()){
                String value=evidence.get(id);
                if(usable(value)&&usable(labels.get(id))&&!covered.contains(id)&&local.add(norm(value))){
                    ids.add(id);if(ids.size()==4)break;
                }
            }
            if(ids.isEmpty()||titles.contains(norm(group.title())))continue;
            List<Map<String,String>> items=ids.stream().map(k->Map.of("key",k,"label",labels.get(k),"value",evidence.get(k))).toList();
            String role=group.role();
            if(!role.equals("none")&&!roles.add(role))role="none";
            String body=items.getFirst().get("value");
            Map<String,Object> block=new LinkedHashMap<>();
            block.put("title",group.title());block.put("body",body.length()>180?body.substring(0,180):body);
            block.put("imageSlot",-1);block.put("imageRole",role);
            block.put("purpose",group.purpose());block.put("presentation","full");
            block.put("visual",Map.of("composition",role.equals("none")?"statement":"stack","tone","paper","anchor","top","align","left"));
            block.put("module","factstory");block.put("evidenceKeys",ids);block.put("evidence",items);block.put("sourceOnly",true);
            selected.add(block);covered.addAll(ids);ids.forEach(k->values.add(norm(evidence.get(k))));
            titles.add(norm(group.title()));added.add(group.title());
        }
        sections.clear();sections.addAll(selected);
        return new Result(aiSections,sections.size(),List.copyOf(added),covered.size());
    }
    private static List<String> join(List<String> a,List<String> b){
        var result=new ArrayList<>(a);result.addAll(b);return result;
    }
}
