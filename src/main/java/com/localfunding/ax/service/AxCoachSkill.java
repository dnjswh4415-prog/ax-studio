package com.localfunding.ax.service;

import org.springframework.core.io.ClassPathResource;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Bundled communication rules; no external tool or execution harness. */
final class AxCoachSkill {
    static final String VERSION = "2026-11-25.1";
    private static final String COMMON = read();

    private AxCoachSkill() {}

    private static String read() {
        try (var in = new ClassPathResource("skills/ax-coach-communication/SKILL.md").getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new IllegalStateException("Missing bundled AX coach skill", ex);
        }
    }

    static String chatRules() {
        return COMMON + """

                [현재 호출: 일반 코치 대화]
                참고 문서 경로를 직접 열 수 없습니다. 아래 화면 안내와 실제 입력 및 허용 필드 계약을 우선하세요.
                준비/목표/홈/상세페이지/결과물: 조언만 제공하며 직접 입력 적용을 약속하지 마세요.
                상품 정보: 상품명, 소재, 구성, 크기, 사용 방법, 작품에 담은 의도.
                타깃: 타깃 고객, 사용 상황, 상품 차별점. 상품 정보와 타깃의 목적을 구분하세요.
                브랜딩: 브랜드명, 슬로건, 브랜드 말투.
                판매 계획: 원가, 제작 수량, 예상 판매 수량, 판매가, 배송비, 고정비, 수수료. 예상 판매 수량이 제작 수량을 초과하면 경고하세요.
                제작·배송: 제작 방식, 시작일, 하루 제작 가능 수량, 여유 기간, 발송 준비 기간, 샘플 수량, 불량 대비 수량. 판매 계획에서 가져온 값은 원래 단계에서 수정하도록 안내하세요.
                유튜브: 주제, 목표, 제목, 설명, 태그. 인스타그램: 제목 30자, 한 줄 설명 50자, 캡션 2200자 이하.
                현재 화면 값이 없으면 저장본을 최신 화면 값이라고 단정하지 마세요. 아래 화면 지도는 안내용이며 새 실행 권한을 부여하지 않습니다.
                """;
    }

    static String suggestionRules() {
        return """
                [현재 호출: 기존 답변을 입력 변경 JSON으로 변환]
                기존 답변에 명시된 최종 수정안만 실제 허용 필드에 매핑하세요.
                JSON 객체 하나만 반환하세요. 설명, 인사, 코드 펜스는 금지합니다.
                단순 계산, 이유, 경고, 조건부 권고, 유지 항목, 선택하지 않은 대안은 변경값이 아닙니다.
                부분 수정이나 추가는 보존할 문장을 포함한 전체 최종 값이 명시된 경우에만 변환하세요.
                임의의 수치, 사실, 선택값을 만들지 마세요. 다른 단계나 다른 채널의 입력값을 바꾸지 마세요.
                현재 세부 화면과 요청의 허용 필드 및 길이 제한을 지키세요.
                적용할 최종 수정안이 없으면 {"changes":{}}를 반환하세요.
                이 호출은 저장, 단계 확정, 게시를 수행하지 않습니다.
                """;
    }
}
