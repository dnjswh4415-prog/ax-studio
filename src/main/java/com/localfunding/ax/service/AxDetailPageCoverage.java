package com.localfunding.ax.service;

import java.util.*;

/** Complete a short AI plan from unused, creator-supplied evidence only.
 * This is not a second AI call, and it never fabricates facts to hit a length. */
final class AxDetailPageCoverage {
    private AxDetailPageCoverage() {}
    private record Group(String title, String module, String tone, List<String> keys) {}

    static Map<String,Object> complete(List<Map<String,Object>> sections,
            Map<String,String> evidence, Map<String,String> labels,
            int target, int limit, String category) {
        int initial=sections.size();
        Set<String> usedRoles=new HashSet<>();
        for(var block:sections)usedRoles.add(String.valueOf(block.get("imageRole")));
        Set<String> displayed=new LinkedHashSet<>();
        Set<String> factualModules=Set.of("benefits","comparison","specs","faq","guide","measure","factstory");
        for(var block:sections) {
            if(block.get("evidenceKeys") instanceof List<?> keys)
                for(Object key:keys) if(key instanceof String id && evidence.containsKey(id)){
                    String value=evidence.get(id).replaceAll("\\s+","").strip();
                    String copy=String.valueOf(block.get("body")).replaceAll("\\s+","");
                    String module=String.valueOf(block.get("module"));
                    // Linking a fact is not the same as actually displaying it.
                    // Structured modules show exact values; steps/recommend filter by key.
                    if(factualModules.contains(module) ||
                       ("steps".equals(module)&&"usage_instructions".equals(id)) ||
                       ("recommend".equals(module)&&List.of("target_customer","use_case").contains(id)) ||
                       (!value.isBlank()&&copy.contains(value)))displayed.add(id);
                }
        }
        List<String> added=new ArrayList<>();
        // Category-specific purchase questions; no guessed note, performance or benefit.
        List<String> sensory=new ArrayList<>(), making=new ArrayList<>(), care=new ArrayList<>(), other=new ArrayList<>();
        for(String id:evidence.keySet()) {
            if(!id.startsWith("extra_"))continue;
            String name=labels.getOrDefault(id,"");
            if(name.matches(".*(향|노트|풍미|맛|제형|질감|성분|원료).*"))sensory.add(id);
            else if(name.matches(".*(제작|공정|제조|작업|만드는|산지|원산지).*"))making.add(id);
            else if(name.matches(".*(사용|관리|보관|주의|세척|조리).*"))care.add(id);
            else other.add(id);
        }
        String sensoryTitle=switch(category){
            case "fragrance" -> "향을 고르기 전에";
            case "food" -> "맛과 원료 이야기";
            case "beauty" -> "제형과 성분을 확인하세요";
            default -> "상품의 감각과 소재";
        };
        List<Group> groups=List.of(
            new Group("어떤 상품인가요?", "factstory","paper",List.of("project_description")),
            new Group("선택할 때 확인할 특징", "benefits","soft",List.of("differentiation")),
            new Group(sensoryTitle,"factstory","accent",sensory),
            new Group("이런 순간에 함께", "recommend","paper",List.of("target_customer","use_case")),
            new Group("만드는 사람의 이야기", "factstory","ink",join(List.of("creative_intent","slogan"),making)),
            new Group("사용하기 전에 확인하세요","guide","soft",join(List.of("usage_instructions"),care)),
            new Group("크기와 구성 한눈에","measure","paper",List.of("dimensions","product_contents","material")),
            new Group("구매 전 추가 확인 사항","faq","soft",other)
        );
        for(Group group:groups) {
            if(sections.size()>=limit)break;
            List<String> keys=group.keys().stream().filter(evidence::containsKey)
                    .filter(k->!displayed.contains(k)).limit(4).toList();
            if(keys.isEmpty())continue;
            List<Map<String,String>> items=keys.stream().map(k->Map.of("key",k,"label",labels.get(k),"value",evidence.get(k))).toList();
            // Only add information not already covered by another planned board.
            // Do not put generic copy in a factual panel.
            Map<String,Object> block=new LinkedHashMap<>();
            block.put("title",group.title());
            block.put("body",items.getFirst().get("value"));
            String role=switch(group.module()){
                case "benefits" -> "benefit";
                case "measure" -> "scale";
                case "recommend" -> "story";
                case "guide" -> limit>10?"routine":"none";
                default -> group.title().equals(sensoryTitle)?"mood":"none";
            };
            if(!role.equals("none")&&!usedRoles.add(role))role="none";
            block.put("imageSlot",-1);block.put("imageRole",role);
            block.put("purpose","detail");block.put("presentation","point");
            block.put("visual",Map.of("composition","statement","tone",group.tone(),"anchor","top","align","left"));
            block.put("module",group.module());block.put("evidenceKeys",keys);block.put("evidence",items);
            block.put("sourceOnly",true);
            sections.add(block);displayed.addAll(keys);added.add(group.title());
        }
        return Map.of("target",target,"actual",sections.size(),"aiSections",initial,
            "addedSections",added,"coveredFacts",displayed.size(),"availableFacts",evidence.size(),
            "shortfall",sections.size()<target);
    }

    private static List<String> join(List<String> first,List<String> second){
        List<String> result=new ArrayList<>(first);result.addAll(second);return result;
    }
}
