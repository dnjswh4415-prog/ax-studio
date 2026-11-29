package com.localfunding.ax.service;

import java.util.*;

/** Server-owned editorial profiles and safe visual variants. No extra AI call.
 * They change the presentation of confirmed facts, never their contents. */
final class AxDetailPageEditorial {
    static final String VERSION="1.0";
    private AxDetailPageEditorial(){}
    static String profile(List<AxDetailPageReferenceRag.Match> refs,String style,String layout){
        // An explicit layout is respected by the renderer. A reference determines
        // the editorial rhythm, not a replacement for the chosen layout.
        String id=refs.isEmpty()?"":refs.getFirst().reference().id();
        return switch(id){
            case "FR-02","FR-03","CR-01","LI-01","GEN-02" -> "journal";
            case "FR-05","FA-01","GEN-03" -> "campaign";
            case "FR-01","FR-04","FO-01","BE-02" -> "sensory";
            case "CR-02","BE-01","FO-02","EL-02","GEN-04" -> "guide";
            case "CR-03","EL-01","GEN-01" -> "catalog";
            default -> {
                var modules=refs.isEmpty()?List.<String>of():refs.getFirst().reference().modules();
                if(modules.contains("sensory"))yield "sensory";
                if(modules.contains("guide")||modules.contains("steps")||modules.contains("faq"))yield "guide";
                if(modules.contains("story"))yield "premium".equals(style)?"campaign":"journal";
                yield "premium".equals(style)?"campaign":"catalog";
            }
        };
    }
    static String variant(Map<String,Object> section,String profile){
        String kind=String.valueOf(section.getOrDefault("module","story"));
        String purpose=String.valueOf(section.getOrDefault("purpose","benefit"));
        List<?> items=section.get("evidence") instanceof List<?> list?list:List.of();
        boolean shortFacts=items.size()>=2&&items.size()<=4&&items.stream().allMatch(i->
            i instanceof Map<?,?> m&&m.get("value") instanceof String v&&v.length()<=55&&!v.contains("\n"));
        boolean confirmedSensory=items.stream().anyMatch(i->i instanceof Map<?,?> m&&
            String.valueOf(m.get("label")).matches(".*(향|노트|풍미|맛|제형|질감|원료|성분).*"));
        if(List.of("specs","measure").contains(kind))return "spec-sheet";
        if(List.of("steps","guide").contains(kind))return "guide-panel";
        if("faq".equals(kind))return "question-panel";
        if("sensory".equals(kind)&&confirmedSensory)return "sensory-panel";
        if("zoom".equals(kind)||"detail".equals(purpose)&&"factstory".equals(kind))return "detail-study";
        if(List.of("benefits","comparison","recommend").contains(kind))return shortFacts?"feature-grid":"feature-list";
        if("quote".equals(kind)&&!Boolean.TRUE.equals(section.get("sourceOnly")))return "statement";
        if("brand".equals(purpose)&&!Boolean.TRUE.equals(section.get("sourceOnly"))&&List.of("journal","campaign").contains(profile))return "story-chapter";
        return "standard";
    }
    static void apply(List<Map<String,Object>> sections,String profile){
        for(var section:sections)section.put("editorialVariant",variant(section,profile));
    }
    static String prompt(String profile){
        return "\n[편집 프로필 "+profile+"] 각 섹션은 하나의 구매 질문에 답하고 제목은 상품별 구체적인 문장으로 작성한다. 카피와 원문 사실의 역할을 분리한다. 표지 원본을 가리지 않고, 장식 사진보다 실제 디테일을 우선한다. 레퍼런스의 정보 구조만 전이하며 지원된 모듈을 선택한다. 사실이 없는 모듈을 억지로 채우지 않는다.";
    }
}
