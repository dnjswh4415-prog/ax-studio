package com.localfunding.ax.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Compares the exact saved plan and input snapshots, not a client approval flag alone. */
final class AxDetailPageApproval {
    static final List<String> ROLES=List.of("hero","story","detail","mood","benefit","scale","routine","finish");
    private static final List<String> INPUTS=List.of("style","length","extraFacts","focus","notes","photos");
    private AxDetailPageApproval(){}
    private static JsonNode plan(JsonNode draft) {
        JsonNode result=draft.path("result");
        if(!result.isObject())return result;
        ObjectNode copy=(ObjectNode)result.deepCopy();
        copy.remove("campaignImages");
        return copy;
    }
    static boolean samePlan(JsonNode a,JsonNode b) {
        if(a==null||b==null||!plan(a).equals(plan(b)))return false;
        for(String key:INPUTS)if(!a.path(key).equals(b.path(key)))return false;
        // Layout overrides in the result viewer are cosmetic; result.layout remains part of the plan.
        return true;
    }
    static List<String> roles(JsonNode draft) {
        List<String> result=new ArrayList<>();
        for(JsonNode role:draft.path("approvedRoles"))result.add(role.asText(""));
        return result;
    }
    static boolean approved(JsonNode draft,String token) {
        return draft!=null&&token!=null&&!token.isBlank()&&draft.path("planApproved").asBoolean(false)
            &&token.equals(draft.path("approvalId").asText(""));
    }
    static void validateRoles(JsonNode draft,List<String> roles) {
        if(!draft.path("result").path("aiGenerated").asBoolean(false)||!draft.path("result").path("sections").isArray()
                ||draft.path("result").path("sections").isEmpty()||draft.path("photos").isEmpty())
            throw conflict("유효한 기획안과 실제 상품 사진이 필요해요.");
        AxDetailPhotoRoles.validateApproved(draft);
        List<String> allowed=new ArrayList<>();
        for(JsonNode role:draft.path("result").path("imageRoles"))if(ROLES.contains(role.asText("")))allowed.add(role.asText(""));
        if(allowed.isEmpty()&&draft.path("result").path("engineVersion").asInt(0)<11)allowed.addAll(List.of("hero","story","detail","mood"));
        if(roles==null||roles.size()>8||new HashSet<>(roles).size()!=roles.size()||roles.stream().anyMatch(r->!allowed.contains(r)))
            throw conflict("기획안의 이미지 선택을 확인해주세요.");
    }
    static void requireImage(JsonNode stored,String token,String role,List<String> photos) {
        if(!approved(stored,token)||!roles(stored).contains(role))throw conflict("현재 기획안을 먼저 승인하고 선택한 이미지만 제작해주세요.");
        Set<String> originals=new HashSet<>();
        for(JsonNode p:stored.path("photos"))if(!p.path("excluded").asBoolean(false))originals.add(p.path("data").asText(""));
        if(photos==null||photos.isEmpty()||photos.stream().anyMatch(p->!originals.contains(p)))
            throw conflict("승인된 원본 상품 사진과 일치하지 않아요.");
    }
    static ResponseStatusException conflict(String message){return new ResponseStatusException(HttpStatus.CONFLICT,message);}
}
