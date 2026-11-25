package com.localfunding.ax.service;

import org.springframework.core.io.ClassPathResource;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;

/** Versioned, bundled production rules, not a trained model or executable plugin. */
final class AxDetailPageSkill {
    static final String VERSION="2.0";
    private static final String ROOT="skills/ax-detail-page-production/";
    private static final String COMMON=read("SKILL.md");
    private static final String DESIGN=read("references/design-and-photo-rules.md");
    private static final String RETAIL=read("references/retail-art-direction.md");
    private static final String RUBRIC=read("references/quality-rubric.md");
    private static final String PERFUME=read("references/perfume.md");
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
    static String planningRules(Map<String,Object> facts) {
        return "\n[AX Studio 상세페이지 Skill "+VERSION+" — 서버 내장 지침]\n"+COMMON+"\n"+DESIGN+"\n"+RETAIL+"\n"+RUBRIC+
            (fragrance(facts)?"\n"+PERFUME:"")+"\n[디자인 토큰: 초기 제안]\n"+TOKENS+
            "\n현재 호출은 기획 단계만 수행합니다. 위 지침 중 서버 실행·저장·검수는 애플리케이션 책임이며 모델은 실행 완료라고 주장하지 않습니다. 기존 JSON 출력 스키마, evidenceKeys와 사진 번호를 그대로 사용하세요. 외부 참고 디자인은 제공되지 않은 경우 분석했다고 주장하지 마세요. 실제 대표 및 디테일 사진을 우선하고 보조 광고 이미지에는 확인되지 않은 뒷면이나 부품을 만들지 마세요.\n";
    }
}
