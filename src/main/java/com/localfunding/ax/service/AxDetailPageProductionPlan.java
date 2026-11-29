package com.localfunding.ax.service;

import java.util.*;

/** V16 production planning: deduplicate purchase questions, not all uses of a fact.
 * A material/configuration board may have its own legitimate photograph. No new claims. */
final class AxDetailPageProductionPlan {
    private AxDetailPageProductionPlan() {}
    private static final Set<String> PHYSICAL = Set.of("material", "dimensions", "product_contents");
    private static List<String> keys(Map<String,Object> section) {
        return section.get("evidenceKeys") instanceof List<?> values
                ? values.stream().filter(String.class::isInstance).map(String.class::cast).toList() : List.of();
    }
    private static String normalized(String text) {
        return text.replaceAll("[\\s\\p{Punct}。]+", "").toLowerCase(Locale.ROOT);
    }
    private static boolean sensory(List<String> ids, Map<String,String> labels) {
        return ids.stream().anyMatch(id -> labels.getOrDefault(id, "").matches(".*(향|노트|풍미|맛|제형|질감).*"));
    }
    private static String question(Map<String,Object> section, List<String> ids, Map<String,String> labels) {
        if (sensory(ids,labels)) return "sensory";
        String purpose = String.valueOf(section.get("purpose"));
        if ("use".equals(purpose)) return ids.contains("usage_instructions") ? "instructions" : "occasion";
        if ("detail".equals(purpose)) return ids.contains("product_contents") || ids.contains("dimensions") ? "configuration" : "material";
        if ("brand".equals(purpose)) return "brand";
        return "recommend".equals(section.get("module")) ? "audience" : "feature";
    }
    private static String shot(String question, boolean extended) {
        return switch (question) {
            case "sensory" -> "mood";
            case "instructions" -> extended ? "routine" : "story";
            case "occasion" -> "story";
            case "configuration" -> "scale";
            case "material" -> "detail";
            case "brand" -> "finish";
            case "feature" -> "benefit";
            default -> "none";
        };
    }
    private static Map<String,Object> physicalBoard(Map<String,Object> source, List<String> ids,
                                                    Map<String,String> evidence, Map<String,String> labels, boolean configuration) {
        var block = new LinkedHashMap<>(source);
        block.put("title", configuration ? "크기와 구성, 한눈에" : "직접 살펴보는 소재");
        String body=evidence.get(ids.getFirst());
        block.put("body",body.substring(0,Math.min(body.length(),180)));
        block.put("module", configuration ? "measure" : "zoom");
        block.put("imageSlot", -1);
        block.put("evidenceKeys",ids);
        block.put("evidence",ids.stream().map(id -> Map.of("key",id,"label",labels.get(id),"value",evidence.get(id))).toList());
        block.put("sourceOnly",true);
        return block;
    }
    static int refine(List<Map<String,Object>> sections, Map<String,String> evidence, Map<String,String> labels,
                      List<String> photoRoles, List<Integer> products, int hero, boolean extended, int maximum) {
        int before = sections.size();
        var expanded = new ArrayList<Map<String,Object>>();
        int spare = Math.max(0,maximum-sections.size());
        for (var section : sections) {
            var ids = keys(section);
            // Only split a source-only factual list. Never cut an AI-written sentence in half.
            if (extended && spare>0 && Boolean.TRUE.equals(section.get("sourceOnly")) && ids.contains("material")
                    && ids.stream().allMatch(PHYSICAL::contains) && ids.size()>1) {
                var config = ids.stream().filter(id -> !id.equals("material")).toList();
                if (config.stream().anyMatch(id -> !normalized(evidence.get(id)).equals(normalized(evidence.get("material"))))) {
                    expanded.add(physicalBoard(section,List.of("material"),evidence,labels,false));
                    expanded.add(physicalBoard(section,config,evidence,labels,true));
                    spare--; continue;
                }
            }
            expanded.add(new LinkedHashMap<>(section));
        }
        var kept = new ArrayList<Map<String,Object>>();
        Set<String> signatures = new HashSet<>(), usedShots = new HashSet<>();
        Set<Integer> usedPhotos = new HashSet<>(); usedPhotos.add(hero);
        for (var section : expanded) {
            var ids = keys(section).stream().filter(evidence::containsKey).toList();
            if (ids.isEmpty()) continue;
            String question = question(section,ids,labels);
            String signature = question+"|"+ids.stream().map(evidence::get).map(AxDetailPageProductionPlan::normalized).sorted().toList();
            if (!signatures.add(signature)) continue;
            if (question.equals("sensory")) section.put("module","sensory");
            int slot = section.get("imageSlot") instanceof Number value ? value.intValue() : -1;
            if (!usableOriginal(slot,section,photoRoles,products,usedPhotos)) {
                slot = -1;
                for (int candidate : products) if (usableOriginal(candidate,section,photoRoles,products,usedPhotos)) {
                    slot=candidate; break;
                }
            }
            section.put("imageSlot",slot);
            String role = shot(question,extended);
            if (slot>=0) { usedPhotos.add(slot); role="none"; }
            else if (usedShots.size()>=(extended?7:4) || role.equals("none") || !usedShots.add(role)) role="none";
            section.put("imageRole",role);
            // A unique confirmed specification is retained even without an original detail photo.
            // It either has an approved shot or remains a compact factual panel.
            kept.add(section);
            if (kept.size()>=maximum) break;
        }
        sections.clear(); sections.addAll(kept);
        return Math.max(0,before-kept.size());
    }
    /**
     * The AI target excludes originals. If enough distinct, grounded questions
     * exist, reserve their campaign shots and move displaced originals to the
     * existing product gallery (the renderer retains every eligible original).
     * Never invent a section or duplicate a role merely to meet the target.
     */
    static void reserveCampaignShots(List<Map<String,Object>> sections,Map<String,String> labels,boolean extended){
        if(!extended)return;
        Set<String> assigned=new HashSet<>();
        for(var section:sections){
            String role=String.valueOf(section.get("imageRole"));
            if(!"none".equals(role))assigned.add(role);
        }
        var candidates=new LinkedHashMap<String,Map<String,Object>>();
        for(var section:sections){
            if(!(section.get("imageSlot") instanceof Number n)||n.intValue()<0)continue;
            String role=shot(question(section,keys(section),labels),true);
            if(!role.equals("none")&&!assigned.contains(role))candidates.putIfAbsent(role,section);
        }
        // A sparse plan should keep meaningful originals in context rather than
        // spending credits moving them just to chase an unattainable number.
        if(assigned.size()+candidates.size()<6)return;
        for(var entry:candidates.entrySet()){
            if(assigned.size()>=6)break;
            entry.getValue().put("imageSlot",-1);
            entry.getValue().put("imageRole",entry.getKey());
            assigned.add(entry.getKey());
        }
    }
    private static boolean usableOriginal(int slot, Map<String,Object> section, List<String> roles,
                                          List<Integer> products, Set<Integer> used) {
        if (slot<0 || !products.contains(slot) || used.contains(slot)) return false;
        String role = slot<roles.size() ? roles.get(slot) : "auto";
        String purpose = String.valueOf(section.get("purpose"));
        // Automatic product photos can illustrate physical details, but cannot prove a use action.
        return role.equals("auto") && purpose.equals("detail") ||
                AxDetailPageQualityPolicy.originalMatches(role,purpose,String.valueOf(section.get("module")));
    }
    static Map<String,Object> report(List<Map<String,Object>> sections, List<String> imageRoles,
                                     boolean closingShot, boolean extended, int target, int maximum) {
        int originals = (int)sections.stream().filter(s -> s.get("imageSlot") instanceof Number n && n.intValue()>=0).count();
        int planned = originals + (int)sections.stream().filter(s -> !"none".equals(s.get("imageRole"))).count()+1;
        if (closingShot) planned++;
        int visualTarget = extended ? 6 : 4;
        return Map.ofEntries(Map.entry("version","1.0"),Map.entry("enhancementVersion","1.1"),Map.entry("length",extended?"extended":"standard"),
                Map.entry("generatedTarget",extended?6:4),Map.entry("generatedActual",imageRoles.size()),Map.entry("generatedShortfall",imageRoles.size()<(extended?6:4)),
                Map.entry("bodyTarget",target),Map.entry("bodyMax",maximum),Map.entry("bodyActual",sections.size()),
                Map.entry("visualTarget",visualTarget),Map.entry("visualActual",planned),
                Map.entry("originalSections",originals+1),Map.entry("generatedRoles",List.copyOf(imageRoles)),
                Map.entry("informationShortfall",sections.size()<target),Map.entry("visualShortfall",planned<visualTarget));
    }
}
