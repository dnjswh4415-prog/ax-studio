# PR #30 연결 우선순위

검토 기준은 failure-review-20261125.md의 고정 커밋이다. 이후 코드가 바뀌면 해당 파일을 다시 확인하라.

## 1. 실행 버전 먼저 확인

저장된 result.engineVersion, design.skillVersion, 프런트 빌드와 실제 배포 커밋을 기록하라. 기존 결과를 다시 열어본 것과 새 기획을 생성한 것을 구분하라. 업데이트 후 과거 결과의 재렌더링이 달라질 수 있으므로 사용자 확인 없이 일괄 덮어쓰지 마라.

## 2. 지침 연결

AxDetailPageSkill.VERSION을 실제 배포한 지침 버전으로 기록하라. V3 지침과 V2 초기 design-tokens의 버전은 다른 자산의 버전이므로 혼동하지 마라. 기존 loader가 읽는 SKILL.md, design-and-photo-rules.md와 perfume.md에는 실행에 필요한 핵심 규칙을 직접 포함하라.
새 references/retail-art-direction.md를 학교 모델에도 전달하려면 loader가 해당 파일을 읽고 필요한 부분을 포함하도록 변경하라. 파일 내부의 상대 경로는 외부 API가 자동 탐색하지 않는다.
planning, image prompt, final review에는 각 단계에서 필요한 규칙만 보내라.

## 3. 스키마와 정보

기존 strict schema를 쓰는 동안은 headline/subheading/design/sections와 현재 enum만 반환하라. 예시 editorialPlan을 기존 응답에 임의로 추가하지 마라.

PR30의 section.purpose는 benefit/use/detail/brand의 enum이다. 구매 질문을 이 필드에 자연어로 넣지 마라. 별도 작업 명세에서 질문을 기록하고 현재 API에서는 맞는 enum을 선택하라. section.module은 story/benefits/steps/faq/specs/recommend/sensory/zoom/quote/comparison, imageRole은 story/detail/mood/benefit/scale/routine/finish/none이다. visual.composition은 overlay/inset/split/stack/statement, tone은 paper/ink/accent/soft, anchor는 top/bottom, align은 left/center다. imageSlot은 원본 사진 인덱스 또는 -1이다. 현재 백엔드의 필수 필드와 범위를 확인한 뒤 반환하라.
제목과 body 외 세부 설명이 필요하면 buyerQuestion, copyBlocks, verifiedFactItems, photoIntent, layoutVariant, copySafeArea 등의 후보를 설계하고 전체 연결을 구현하라. 각 후보 필드는 제안이며 현재 코드에 존재한다고 주장하지 마라.
변경 시 AiWriter schema → Service 파서/검증 → frontend/src/detailPageApi.ts 타입 → detailPageTemplate.ts 렌더러 → 검수 → 저장 버전 호환성을 함께 맞춰라.

## 4. 렌더러

기획한 cover와 section layout을 지원 범위에서 존중하라. 텍스트 넘침이나 피사체 가림으로 변경할 때만 이유를 기록하고 fallback을 적용하라.
현재 V10의 cover stack 강제와 i%3 배치 치환을 확인하라. 사진은 크게 보존하면서 여백, 안전영역과 텍스트 위계로 변화를 만들고 텍스트 오버레이를 강제하지 마라.
원문 사실 표와 소비자 설명을 분리하라. Coverage가 미표시 정보를 발견하면 기존 관련 섹션에 병합하거나 하단 정보로 보내고, sourceOnly 범용 패널을 기계적으로 본문에 추가하지 마라.
사용하지 않은 광고 사진은 기획 목적이 없으면 내보내기에서 제외하라. 생성 비용을 썼다는 이유로 전부 넣지 마라.

## 5. 사진과 화면 검수

원본을 참조한 이미지라도 병 비율, 라벨과 손 크기를 실제로 비교하라. 고해상도 디테일 검수와 전체 리듬 검수를 구분하라. 학교 모델의 지원 형식을 확인하고 detail 수준을 변경하되 추측한 지원값으로 배포하지 마라.
이미지 압축 전후 라벨을 비교하고 작은 글자가 손상되면 원본 참조 컷으로 대체하거나 압축/저장 정책을 조정하라.
현재 canvas의 원본 비율/여백 검사를 보존하라. 크롭과 inset 확장을 구현할 때 안전한 크롭 메타데이터와 검사 기준을 함께 변경하라. CSS에서 object-fit만 바꾸면 기존 검사가 실패할 수 있다.

## 완료 증거

현재 입력 → 기획 JSON → 서버 변환된 result → 실제 최종 PNG를 함께 비교하라. 모바일 360/390px와 원본 출력 너비에서 확인하라. 결과 제목, 사진 역할, 새로운 정보, 상품 일치, 텍스트 가독성과 파일 버전을 확인하라.
이 파일은 구현 작업 명세다. 지침 파일 업데이트만으로 위 코드가 변경되거나 배포된 것은 아니다.
