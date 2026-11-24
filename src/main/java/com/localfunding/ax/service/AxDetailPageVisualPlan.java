package com.localfunding.ax.service;

import java.util.*;

/** V7 prioritizes distinct buying questions, not a minimum number of text panels. */
final class AxDetailPageVisualPlan {
    private AxDetailPageVisualPlan() {}
    private static final Set<String> SPEC = Set.of("dimensions","material","product_contents");
    private static final Set<String> USE = Set.of("usage_instructions","use_case","target_customer");
    private static final Set<String> MAKER = Set.of("creative_intent","slogan");

    private static List<String> keys(Map<String,Object> section) {
        if(section.get("evidenceKeys") instanceof List<?> list)
            return list.stream().filter(String.class::isInstance).map(String.class::cast).toList();
        return List.of();
    }
    private static boolean image(Map<String,Object> section) {
        return section.get("imageRole") instanceof String role && !role.equals("none");
    }
    private static String topic(Map<String,Object> section, Map<String,String> labels) {
        List<String> ids=keys(section);
        String module=String.valueOf(section.get("module"));
        if(!ids.isEmpty()&&ids.stream().allMatch(SPEC::contains))return "spec";
        if(!ids.isEmpty()&&ids.stream().allMatch(USE::contains))return "use";
        if(!ids.isEmpty()&&ids.stream().allMatch(k->MAKER.contains(k)||labels.getOrDefault(k,"").matches(".*(제작|제조|공정).*")))return "maker";
        if("sensory".equals(module)||(!ids.isEmpty()&&ids.stream().allMatch(k->labels.getOrDefault(k,"").matches(".*(향|노트|풍미|제형|맛).*"))))return "sensory";
        if(ids.contains("differentiation"))return "benefit";
        return String.join("|",ids.stream().sorted().toList());
    }
    static Map<String,Object> compact(List<Map<String,Object>> sections, Map<String,String> labels,int limit) {
        int before=sections.size();
        Map<String,Map<String,Object>> chosen=new LinkedHashMap<>();
        for(var section:sections){
            String topic=topic(section,labels);
            if(topic.isBlank())continue;
            String module=String.valueOf(section.get("module"));
            // Full specifications already exist in the product information table.
            if(topic.equals("spec")&&!image(section))continue;
            // A FAQ should not repeat another use or specification block.
            if(module.equals("faq")&&(topic.equals("use")||topic.equals("spec")))continue;
            var previous=chosen.get(topic);
            if(previous==null || (!image(previous)&&image(section)))chosen.put(topic,section);
        }
        // Prefer visually supported boards when the plan is still too dense.
        var selected=new ArrayList<>(chosen.values());
        if(selected.size()>limit){
            var ranked=new ArrayList<>(selected);
            ranked.sort(Comparator.comparingInt((Map<String,Object> b)->image(b)?0:1));
            var keep=Collections.newSetFromMap(new IdentityHashMap<Map<String,Object>,Boolean>());
            keep.addAll(ranked.subList(0,limit));
            selected.removeIf(b->!keep.contains(b));
        }
        // Do not repeat an already covered fact in another text-only board.
        Set<String> seen=new HashSet<>();
        var result=new ArrayList<Map<String,Object>>();
        for(var b:selected){
            var ids=keys(b);
            if(!image(b)&&!ids.isEmpty()&&seen.containsAll(ids))continue;
            result.add(b);seen.addAll(ids);
        }
        sections.clear();sections.addAll(result);
        return Map.of("before",before,"after",sections.size(),"removed",before-sections.size());
    }
}
