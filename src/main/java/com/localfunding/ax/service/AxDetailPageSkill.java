package com.localfunding.ax.service;

import org.springframework.core.io.ClassPathResource;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.List;
import java.util.Map;

/** Versioned, bundled production rules, not a trained model or executable plugin. */
final class AxDetailPageSkill {
    static final String VERSION="4.0";
    private static final String ROOT="skills/ax-detail-page-production/";
    // Planning receives a concise runtime brief; the full SKILL.md remains the
    // authoring/maintenance reference and is not sent as agent instructions.
    private static final String PLAN_COMMON="""
            상품과 브랜드에 맞는 독립적인 긴 판매용 상세이미지를 설계한다. 실제 DB 사실, 원본 사진, 사용자 스타일·강조·길이 선택이 우선이다.
            상품 정체, 구매 이유, 확인된 감각/특징·사용 맥락, 실물 디테일과 구매 정보의 흐름을 설계한다. 서로 다른 구매 질문·근거·사진 역할·배치를 연결하고 동일한 사실, 촬영 거리, 구도와 내부 역할명을 반복하지 않는다.
            충분한 근거가 있으면 선택한 본문/이미지 목표를 유지한다. 정보 부족은 missingInformation에 별도로 기록하고 본문에 미완성 문구를 넣거나 사실을 발명하지 않는다. 향 목록을 임의로 피라미드화하지 않는다.
            제품의 실물 형태·비율·재질·색·라벨·로고·구성을 보존한다. 투명 유리의 투과·액체색·반사와 접지 그림자를 고려한다. 미확인 뒷면, 성분, 인증, 효능, 지속시간, 원산지, 리뷰, 할인과 구성품을 발명하지 않는다.
            사진마다 실제 참조, 시점·거리·제품 위치·광원·반사·배경·소품·텍스트 안전영역을 지정한다. 별도 텍스트 레이어, 충분한 명암 대비, 제목 위계와 섹션 연결을 설계하되 지원되는 JSON 필드만 사용한다. 구매 버튼·옵션·후기 위젯을 가짜로 출력하지 않는다.
            참고자료는 편집 원리만 적용하고 타 브랜드의 사진·문구·로고·사실을 복제하지 않는다. 현재 자료의 실제 조사 또는 최종 PNG 검수·저장·승인·판매처 게시를 수행했다고 주장하지 않는다. 승인·소유권·저장·검수는 서버 책임이며 기획 결과는 검토용이다.
            """;
    private static final String DESIGN=read("references/design-and-photo-rules.md");
    private static final String RETAIL=read("references/retail-art-direction.md");
    private static final String RUBRIC=read("references/quality-rubric.md");
    private static final String PERFUME=read("references/perfume.md");
    private static final String COMMERCIAL=read("references/commercial-production.md");
    private static final String PATTERNS=read("references/korean-perfume-patterns.md");
    private static final String TOKENS=read("assets/design-tokens.json");
    private static String read(String name) {
        try(var in=new ClassPathResource(ROOT+name).getInputStream()){
            return new String(in.readAllBytes(),StandardCharsets.UTF_8);
        }catch(IOException e){throw new IllegalStateException("Missing bundled detail skill: "+name,e);}
    }
    static boolean fragrance(Map<String,Object> facts) {
        String words=(facts.getOrDefault("product_name","")+" "+facts.getOrDefault("project_title","")+" "+facts.getOrDefault("product_category","")).toLowerCase(Locale.ROOT);
        return words.contains("향수")||words.contains("perfume")||words.contains("fragrance")||words.contains("parfum");
    }
    private static String section(String source,String heading,String next) {
        int from=source.indexOf(heading);
        int to=source.indexOf(next,Math.max(0,from+heading.length()));
        if(from<0||to<0)throw new IllegalStateException("Missing bundled skill section: "+heading);
        return source.substring(from,to).strip();
    }
    // Use a few transferable editorial principles, never the competitor product facts,
    // brand names, raw URLs or all 30 examples as product evidence.
    static String fragrancePatterns(Map<String,Object> facts) {
        int count=facts.get("photoCount") instanceof Number number?number.intValue():1;
        List<String> names=count>=3?List.of("논픽션","그랑핸드","페사드"):List.of("논픽션","유쏘풀");
        var principles=new java.util.ArrayList<String>();
        for(String line:PATTERNS.split("\\R")){
            if(!line.startsWith("| "))continue;
            String[] cells=line.split("\\|",-1);
            if(cells.length<5||names.stream().noneMatch(n->cells[1].trim().startsWith(n+" KR")))continue;
            principles.add("- "+cells[3].trim());
        }
        return "\n[첨부 사례 관찰에서 추출한 편집 원리 — 타 상품의 사실이나 실측 규격이 아님]\n"+
            String.join("\n",principles)+"\n"+
            section(PATTERNS,"## 세 가지 자체 템플릿","## 구현 가능한 섹션 명세")+"\n"+
            section(PATTERNS,"## 중복을 합치는 판단","## AX Studio 연결");
    }
    static String imageRules() {
        return """
                Preserve the actual visible product identity. Specify camera angle, focal point, product placement, light direction and reflection, surface and contact shadow, props, and copy-safe space. Do not infer unseen sides, a nozzle, packaging or ingredients. Keep transparent glass transmission, liquid color, label spelling, proportions and cap consistent with the original. Never reconstruct an unreadable label or present an unverified accessory as included. If an exact edit is not feasible, prefer a neutral composition with the visible original rather than inventing details. No generated advertising text.
                """;
    }
    static String reviewRules() {
        return "\n[Skill "+VERSION+" 검수 기준]\n"+RUBRIC+"\n"+
            section(COMMERCIAL,"## 7. 검수와 개선","## 8. 확인한 1차 자료")+
            "\n현재 응답은 기존 verdict/summary/issues 스키마만 사용하세요. 원본 대조가 불가능한 항목을 확인 완료라고 주장하지 말고, 사실·상품 동일성, 구매 정보, 편집 문제 순서로 우선 수정 지시를 작성하세요. 전체가 아닌 일부 화면만 제공되면 전체 검수 통과라고 하지 마세요.";
    }
    static String planningRules(Map<String,Object> facts) {
        return "\n[AX Studio 상세페이지 Skill "+VERSION+" — 서버 내장 지침]\n"+PLAN_COMMON+"\n"+DESIGN+"\n"+RETAIL+"\n"+RUBRIC+
            "\n"+section(COMMERCIAL,"## 2. 상품 정보와 카피","## 4. 사진 촬영과 합성")+"\n"+
            section(COMMERCIAL,"### 생성/편집 브리프","## 5. 섹션 제작 명세")+
            (fragrance(facts)?"\n"+PERFUME+fragrancePatterns(facts):"")+"\n[디자인 토큰: 초기 제안]\n"+TOKENS+
            "\n현재 호출은 기획 단계만 수행합니다. 위 지침 중 서버 실행·저장·검수는 애플리케이션 책임이며 모델은 실행 완료라고 주장하지 않습니다. 기존 JSON 출력 스키마, evidenceKeys와 사진 번호를 그대로 사용하세요. 첨부 사례는 기록된 편집 원리만 참고하고 현재 페이지를 직접 열람하거나 타 상품의 사실을 사용했다고 주장하지 마세요. 출력 채널은 독립적인 긴 상세 이미지로 가정하며 새로운 API 필드나 가짜 구매 UI를 출력하지 마세요. 실제 대표 및 디테일 사진을 우선하고 보조 광고 이미지에는 확인되지 않은 뒷면이나 부품을 만들지 마세요.\n"+
            "\n[현재 사이트의 사용자 선택 우선 조건] 일반형은 본문 5~6개, 확장형은 7~9개 목표입니다. 실제 근거가 충분하면 이 범위까지 작성하세요. 위 스킬의 짧은 상품형 권고는 정보가 부족할 때만 적용하며 선택한 길이를 무시할 이유가 아닙니다. 사용자가 선택한 강조 항목과 서로 다른 구매 질문을 각각 검토하고, 실제로 같은 사실만 반복할 때 통합하세요. 이미지 목표는 일반형 4장, 확장형 6장 이상의 목적 있는 보조 컷입니다. 사진이 적어도 확인 가능한 서로 다른 구도는 활용하되 근거 없는 향, 성분, 효능이나 제품 형태는 만들지 마세요. 부족한 근거는 missingInformation에 명시하세요.\n";
    }
}
