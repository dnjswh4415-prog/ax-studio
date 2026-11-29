package com.localfunding.ax.service;
import java.util.*;

/** V15: one purchase question per board, only semantically compatible photos.
 * Exact product facts are retained in the final specification table. */
final class AxDetailPageQualityPolicy {
    private AxDetailPageQualityPolicy(){}
    private static final Set<String> SPEC=Set.of("material","dimensions","product_contents");
    static boolean originalMatches(String photoRole,String purpose,String module){
        if("detail".equals(photoRole))return "detail".equals(purpose)||"benefit".equals(purpose)&&!List.of("sensory","recommend","story").contains(module);
        return "usage".equals(photoRole)&&"use".equals(purpose);
    }
    static boolean roleMatches(String role,String purpose,String module){
        return switch(role){
            case "detail","scale" -> "detail".equals(purpose);
            case "story","routine" -> "use".equals(purpose);
            case "benefit" -> "benefit".equals(purpose);
            case "mood" -> "brand".equals(purpose)||"sensory".equals(module);
            case "finish" -> "brand".equals(purpose);
            default -> false;
        };
    }
    static int compact(List<Map<String,Object>> sections,List<String> roles,List<Integer> products,int hero){
        int before=sections.size();
        var used=new HashSet<Integer>();used.add(hero);
        var seenRoles=new HashSet<String>();
        var seenFacts=new HashSet<String>();
        var kept=new ArrayList<Map<String,Object>>();
        for(var section:sections){
            String purpose=String.valueOf(section.get("purpose")),module=String.valueOf(section.get("module"));
            int slot=section.get("imageSlot") instanceof Number n?n.intValue():-1;
            if(slot<0||slot>=roles.size()||!products.contains(slot)||used.contains(slot)||!originalMatches(roles.get(slot),purpose,module)){
                slot=-1;
                for(int i:products)if(i>=0&&i<roles.size()&&!used.contains(i)&&originalMatches(roles.get(i),purpose,module)){slot=i;break;}
            }
            section.put("imageSlot",slot);
            String role=String.valueOf(section.get("imageRole"));
            if(slot>=0||!roleMatches(role,purpose,module)||seenRoles.contains(role))role="none";
            section.put("imageRole",role);
            var ids=section.get("evidenceKeys") instanceof List<?> list?list.stream().map(String::valueOf).toList():List.<String>of();
            // Repeated specification-only panels (and their advertising shots)
            // add no buying information beyond the final product table.
            if(!ids.isEmpty()&&ids.stream().allMatch(SPEC::contains)&&slot<0)continue;
            if(slot<0&&role.equals("none")&&!ids.isEmpty()&&seenFacts.containsAll(ids))continue;
            if(slot>=0)used.add(slot);
            if(!role.equals("none"))seenRoles.add(role);
            seenFacts.addAll(ids);
            kept.add(section);
        }
        // A sparse product still has a valid factual plan; do not discard its
        // only board or fabricate a marketing message to satisfy a minimum.
        if(kept.isEmpty()&&!sections.isEmpty()){
            var first=sections.getFirst();first.put("imageSlot",-1);first.put("imageRole","none");kept.add(first);
        }
        sections.clear();sections.addAll(kept);
        return before-sections.size();
    }
    static String aspect(String role){
        return switch(role){case "hero" -> "3:4";case "detail","scale" -> "1:1";default -> "4:3";};
    }
}
