package com.localfunding.ax.service;

import java.util.Map;

/** Original art direction, informed by information structure rather than copied advertising. */
final class AxDetailPageArtDirection {
    private AxDetailPageArtDirection() {}
    private static final Map<String,String> DIRECTIONS=Map.of(
        "fragrance","향수: 큰 실물 병과 라벨, 감각적 도입, 확인된 향 정보, 사용 상황, 용량. 단일 광원과 차분한 색조. 향을 연출하는 소품은 실제 성분으로 해석하지 않는다.",
        "beauty","화장품: 실제 용기, 확인된 제형과 사용 방법, 성분·용량을 분리. 밝은 확산광과 표면 디테일. 임상 수치와 전후 사진을 발명하지 않는다.",
        "craft","공예: 전체 실루엣, 표면과 마감, 확인된 제작 이야기, 실제 구성·크기, 관리 방법. 자연 측광과 재질의 결. 제공하지 않은 공방이나 공정을 만들지 않는다.",
        "food","식품: 실제 음식과 포장, 확인된 풍미·원료, 먹는 상황, 구성과 보관. 자연광과 질감. 원재료와 제공량을 추측하지 않는다.",
        "fashion","패션: 전체 실루엣, 소재·봉제 디테일, 활용 상황, 실제 치수. 실물의 색과 형태를 유지하고 미확인 핏을 주장하지 않는다.",
        "electronics","전자: 실제 기기, 보이는 기능부, 확인된 사용 방법, 호환성과 규격. 정돈된 배경과 읽기 쉬운 표. 내부 구조를 발명하지 않는다.",
        "living","생활: 실제 물건, 사용 공간, 재질과 구성, 크기·관리. 공간 연출 소품을 포함품으로 표현하지 않는다."
    );
    static String planning(String category) {
        return "\n[V17 편집 아트디렉션] "+DIRECTIONS.getOrDefault(category,"실물, 구체적 구매 이유, 실제 사용 정보, 확인된 규격을 분리한다.")+
            " 표지는 실물을 크게 보여주고, 본문은 넓은 사진 지면과 독립적인 카피 지면을 교차한다. 매 컷마다 촬영 거리와 구도를 바꾸되 같은 상품과 팔레트를 유지한다. 사진보다 긴 설명은 별도 정보 영역에 둔다. 근거 없는 섹션이나 반복 사진은 만들지 않는다.";
    }
    static String shot(String category,String role) {
        String framing=switch(role) {
            case "detail" -> "Close macro of a verified visible surface; preserve label and edges.";
            case "scale" -> "Full product, front or side, large in frame, no fabricated measuring props.";
            case "story","routine" -> "Realistic contextual medium shot, only confirmed use; product clearly visible.";
            case "mood","finish" -> "Distinct editorial still life; real product dominates, restrained props.";
            default -> "Large recognizable product, different camera angle, verified feature only.";
        };
        String lighting=switch(category) {
            case "fragrance" -> "Controlled directional light, coherent reflections, premium still life.";
            case "beauty" -> "Soft diffuse light, true container color and surface.";
            case "craft" -> "Natural side light, tactile material and true handmade finish.";
            case "food" -> "Natural light, accurate appearance and serving context.";
            case "fashion" -> "Neutral light, true fabric color and silhouette.";
            case "electronics" -> "Clean studio light, accurate geometry and controls.";
            case "living" -> "Soft natural interior light, accurate item and scale.";
            default -> "Coherent studio lighting and background.";
        };
        return framing+" "+lighting;
    }
}
