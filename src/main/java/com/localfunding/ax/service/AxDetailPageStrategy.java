package com.localfunding.ax.service;
import java.util.*;

/** Small curated editorial pattern retrieval; never supplies product facts. */
final class AxDetailPageStrategy {
    private AxDetailPageStrategy(){}
    private record Pattern(String id,String keywords,String brief){}
    private static final List<Pattern> PATTERNS=List.of(
        new Pattern("fragrance","향수|디퓨저|퍼퓸|perfume|fragrance|diffuser","대표 실물 → 확인된 향의 인상 → 사용 공간 → 라벨·용량. 향료나 향 노트를 연출 소품으로 추정하지 않는다."),
        new Pattern("beauty","화장품|스킨케어|크림|세럼|cosmetic|skincare","실제 제품과 제형 → 확인된 특징 → 사용법 → 성분·용량. 임상 효과, 전후 비교를 발명하지 않는다."),
        new Pattern("food","식품|음식|과자|빵|커피|food|coffee","실제 음식 → 확인된 원료·풍미 → 먹는 상황 → 보관·구성. 식재료 및 원산지 추정 금지."),
        new Pattern("craft","도자기|공예|수공예|머그|목공|ceramic|pottery|craft","실물 전체 → 표면과 재질 확대 → 제작 의도 → 사용 장면 → 크기·관리. 수작업 공정은 입력 근거가 있을 때만."),
        new Pattern("fashion","의류|가방|패션|신발|fashion|apparel","실루엣 → 소재·디테일 → 사용 상황 → 규격. 실제 착용 사진이 없다면 핏을 단정하지 않는다."),
        new Pattern("electronics","전자|기기|충전|electronics|device","실물 → 확인된 기능 → 사용법 → 호환성과 규격. 성능 수치나 내부 구조 추정 금지."),
        new Pattern("living","생활|인테리어|가구|조명|living|furniture","실물과 공간 → 소재·구성 → 활용 상황 → 규격·관리. 공간 연출 소품은 구성품과 구분한다.")
    );
    static String category(Map<String,Object> context){
        String source=(context.getOrDefault("product_name","")+" "+context.getOrDefault("project_title","")+" "+context.getOrDefault("product_category","")).toLowerCase(Locale.ROOT);
        return PATTERNS.stream().filter(p->Arrays.stream(p.keywords().split("\\|")).anyMatch(source::contains)).map(Pattern::id).findFirst().orElse("other");
    }
    static String brief(Map<String,Object> context){
        String selected=category(context);
        return "\n[V13 카테고리 편집 패턴: "+selected+"]\n"+
            PATTERNS.stream().filter(p->p.id().equals(selected)).map(Pattern::brief).findFirst().orElse("실물 → 구체적 구매 이유 → 사용 상황 → 확인된 정보. 불필요한 반복은 생략.")+
            "\n역할별 산출물을 순서대로 검토한 뒤 하나의 JSON으로 확정한다. 상품 분석: 확인된 사실과 사진 역할 분리. 마케팅: 구매 질문과 정보 순서. 카피: 근거별 구체적인 짧은 제목과 문장. 아트디렉션: 사진마다 구도·색감·문구 위치·원본 활용 목적. 최종 검토: 반복된 문구 및 사실, 부적절한 소품, 사진 없는 설명의 과도한 장식 제거. 이 패턴은 자체 편집 가이드이며 상품 사실이 아니다.";
    }
    static void assignOriginals(List<Map<String,Object>> sections,List<String> roles,List<Integer> products,int hero){
        if(roles.isEmpty())return;
        Set<Integer> used=new HashSet<>();used.add(hero);
        // Reserve explicit detail/usage photos for their matching purpose first.
        for(var section:sections){
            String purpose=String.valueOf(section.get("purpose"));
            String desired=purpose.equals("detail")?"detail":purpose.equals("use")?"usage":"";
            if(desired.isEmpty())continue;
            for(int i:products)if(!used.contains(i)&&desired.equals(roles.get(i))){
                section.put("imageSlot",i);used.add(i);break;
            }
        }
        used.clear();used.add(hero);
        for(var section:sections){
            int original=section.get("imageSlot") instanceof Number n?n.intValue():-1;
            String purpose=String.valueOf(section.get("purpose"));
            if(original>=0&&products.contains(original)&&!used.contains(original)
                &&(!"detail".equals(roles.get(original))||"detail".equals(purpose))
                &&(!"usage".equals(roles.get(original))||"use".equals(purpose)))used.add(original);
            else section.put("imageSlot",-1);
        }
    }
    /** Keep V13 boards and original photos. Reserve only shots that can actually be displayed. */
    static void allocateCampaign(List<Map<String,Object>> sections, boolean extended) {
        Set<String> used = new HashSet<>();
        for (var section : sections) {
            int slot = section.get("imageSlot") instanceof Number n ? n.intValue() : -1;
            if (slot >= 0) {
                section.put("imageRole", "none");
                continue;
            }
            String purpose = String.valueOf(section.get("purpose"));
            String module = String.valueOf(section.get("module"));
            List<String> choices = switch (purpose) {
                case "detail" -> List.of("detail", "scale");
                case "use" -> extended ? List.of("story", "routine") : List.of("story");
                case "brand" -> extended ? List.of("mood", "finish") : List.of("mood");
                case "benefit" -> "sensory".equals(module) ? List.of("mood", "benefit") : List.of("benefit");
                default -> List.of();
            };
            String preferred = String.valueOf(section.get("imageRole"));
            String role = choices.contains(preferred) && !used.contains(preferred) ? preferred :
                    choices.stream().filter(r -> !used.contains(r)).findFirst().orElse("none");
            if (!role.equals("none")) used.add(role);
            section.put("imageRole", role);
        }
    }
}
