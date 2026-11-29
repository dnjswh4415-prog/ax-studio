package com.localfunding.ax.service;

import tools.jackson.databind.JsonNode;
import java.util.*;

/** Active photo indices are stable across planning, approval and rendering. */
final class AxDetailPhotoRoles {
    private AxDetailPhotoRoles(){}
    private static final List<String> ROLES=List.of("auto","hero","detail","usage","mood","info");
    static boolean validStoredRole(JsonNode photo){
        return photo.path("role").isMissingNode()||photo.path("role").isNull()||
            ROLES.contains(photo.path("role").asText(""))||"exclude".equals(photo.path("role").asText(""));
    }
    static List<String> validate(List<String> roles,int count){
        if(roles==null||roles.isEmpty())return List.of();
        if(roles.size()!=count||roles.stream().anyMatch(r->r==null||!ROLES.contains(r))||
                Collections.frequency(roles,"hero")>1||roles.stream().allMatch(r->"mood".equals(r)||"info".equals(r)))
            throw AxDetailPageApproval.conflict("사진 역할을 확인하고 실제 상품 사진을 최소 한 장 등록해주세요.");
        return List.copyOf(roles);
    }
    private static boolean isProductRole(String role){return !"mood".equals(role)&&!"info".equals(role);}
    static List<Integer> moodSlots(List<String> roles){
        List<Integer> result=new ArrayList<>();
        for(int i=0;i<roles.size();i++)if("mood".equals(roles.get(i)))result.add(i);
        return result;
    }
    static List<Integer> productSlots(List<String> roles,List<Integer> selected,int proposedHero){
        Set<Integer> result=new LinkedHashSet<>();
        for(int i=0;i<roles.size();i++)if(List.of("hero","detail","usage").contains(roles.get(i)))result.add(i);
        for(int i:selected)if(i>=0&&i<roles.size()&&isProductRole(roles.get(i)))result.add(i);
        if(result.isEmpty()){
            if(proposedHero>=0&&proposedHero<roles.size()&&isProductRole(roles.get(proposedHero)))result.add(proposedHero);
            else for(int i=0;i<roles.size();i++)if(isProductRole(roles.get(i))){result.add(i);break;}
        }
        if(result.isEmpty())throw AxDetailPageApproval.conflict("실제 상품 사진이 필요해요.");
        return List.copyOf(result);
    }
    static int hero(List<String> roles,List<Integer> products,int proposed){
        int explicit=roles.indexOf("hero");
        if(explicit>=0)return explicit;
        return products.contains(proposed)?proposed:products.getFirst();
    }
    private static List<JsonNode> active(JsonNode draft){
        List<JsonNode> list=new ArrayList<>();
        for(JsonNode p:draft.path("photos"))if(!p.path("excluded").asBoolean(false)&&!"exclude".equals(p.path("role").asText("")))list.add(p);
        return list;
    }
    private static List<String> actualRoles(List<JsonNode> active){
        return active.stream().map(p->p.path("role").asText("auto")).toList();
    }
    private static List<Integer> indices(JsonNode nodes){
        List<Integer> list=new ArrayList<>();
        for(JsonNode n:nodes)if(n.isIntegralNumber())list.add(n.asInt());
        return list;
    }
    static void validateApproved(JsonNode draft){
        var design=draft.path("result").path("design");
        if(!design.path("photoRoles").isArray())return; // legacy drafts
        var photos=active(draft);
        var roles=validate(actualRoles(photos),photos.size());
        var planned=new ArrayList<String>();
        for(JsonNode n:design.path("photoRoles"))planned.add(n.asText(""));
        if(!roles.equals(planned))throw AxDetailPageApproval.conflict("사진 역할이 변경됐어요. 기획안을 다시 만들어주세요.");
        var selected=indices(design.path("productPhotoSlots"));
        var products=productSlots(roles,selected,design.path("heroSlot").asInt(-1));
        if(!selected.equals(products)||!moodSlots(roles).equals(indices(design.path("moodPhotoSlots")))||
                !products.contains(design.path("heroSlot").asInt(-1))||
                hero(roles,products,design.path("heroSlot").asInt(-1))!=design.path("heroSlot").asInt(-1))
            throw AxDetailPageApproval.conflict("사진 활용 계획을 다시 생성해주세요.");
    }
    record References(List<String> images,List<Integer> slots,String brief){}
    static References references(JsonNode draft){return references(draft,null);}
    static References references(JsonNode draft,String shot){
        var design=draft.path("result").path("design");
        if(!design.path("photoRoles").isArray())return null;
        validateApproved(draft);
        var photos=active(draft);var roles=actualRoles(photos);
        var slots=new LinkedHashSet<Integer>();
        boolean v13=draft.path("result").path("engineVersion").asInt(0)>=13&&shot!=null;
        var products=indices(design.path("productPhotoSlots"));
        int hero=design.path("heroSlot").asInt();
        if(v13){
            String preferred=List.of("detail","scale","benefit").contains(shot)?"detail":
                List.of("story","routine").contains(shot)?"usage":"hero";
            for(int slot:products)if(preferred.equals(roles.get(slot)))slots.add(slot);
        }
        slots.add(hero);
        slots.addAll(products);
        if(!v13||!List.of("detail","scale").contains(shot))slots.addAll(moodSlots(roles));
        var images=new ArrayList<String>();var descriptions=new ArrayList<String>();
        int n=0;
        for(int slot:slots){
            images.add(photos.get(slot).path("data").asText(""));
            String role=roles.get(slot);
            descriptions.add((++n)+":"+("mood".equals(role)?"MOOD ONLY (palette, background, props)": "REAL PRODUCT identity ("+role+")"));
        }
        return new References(List.copyOf(images),List.copyOf(slots),
                "ORDERED USER REFERENCES (highest priority): "+String.join("; ",descriptions)+
                ". Only REAL PRODUCT references define identity. Use MOOD ONLY references for visual atmosphere, never as ingredient, scent-note or included-item evidence. Use the mood direction where suitable; keep technical product details faithful."+(v13?" First image is the shot-specific primary reference; preserve its visible angle and label.":""));
    }
}
