# AX Studio 상품 상세페이지 제작 — 5화면 MVP

## 목표

기존 1~4단계 상품 정보를 다시 작성하지 않고 실제 제품 사진과 AI 문구 추천을 사용해 **상세페이지 PNG**를 제작합니다.
Polotno, 이미지 생성 모델, 드래그 편집기, 쇼핑몰 자동 업로드는 구현하지 않습니다.
기존 1~5단계와 홍보/SNS 제작은 그대로 유지합니다.

## 사용자 화면

1. **프로젝트 선택:** 기존 `GET /api/ax/projects` 목록에서 프로젝트 선택
2. **상품 정보 확인:** 기존 `openProject()`로 1~4단계 작성값 복원; 부족한 정보 안내
3. **상품 사진 등록:** 최대 5장 (대표 필수, 추가 사진 선택)
4. **구성·스타일 선택:** 미니멀·감성·프리미엄 색상 테마 + AI 추천/사진 중심/브랜드 스토리/특징 강조/갤러리 구성 선택, 강조 항목 지정
5. **AI 결과 확인:** 원본 사진 + AI가 추천한 제목·섹션 문구로 1,340px 세로형 PNG를 생성, 저장/다운로드

### 결과물 저장

- 결과물 모음 화면에 상품 상세페이지 리스트가 나타납니다.
- 완성본은 최대 25개까지 저장할 수 있습니다.
- 이미 저장한 버전은 다시 열 수 있으며, 다운로드 시 클라이언트에서 PNG를 다시 렌더링합니다.
- 프로젝트 원본 1~4단계 정보는 이 기능에서 수정하지 않습니다.

## API

모든 엔드포인트는 JWT 인증이 필요하며, Spring 서비스에서 `ax_projects.id, user_id` 소유권을 검사합니다.

| 방식 | 엔드포인트 | 목적 |
|---|---|---|
| GET | `/api/ax/projects/{id}/detail-page/draft` | 사진·설정·현재 결과 초안 조회 |
| PUT | `/api/ax/projects/{id}/detail-page/draft` | 자동 저장 |
| POST | `/api/ax/projects/{id}/detail-page/generate` | AI JSON 문구 추천 |
| GET | `/api/ax/projects/{id}/detail-page/versions` | 완성본 목록 |
| GET | `/api/ax/projects/{id}/detail-page/versions/{versionId}` | 완성본 재열기 |
| POST | `/api/ax/projects/{id}/detail-page/versions` | 완성본 저장 |

기존 `ax_artifacts` 테이블에 `DETAIL_PAGE_DRAFT`와 `DETAIL_PAGE_VERSION` 타입으로 저장합니다.
별도의 SQL 마이그레이션이나 업로드 디스크 경로는 필요하지 않습니다.

## 이미지 처리

1. JPG/PNG/WebP 파일을 선택합니다 (원본 파일당 7MB 이하).
2. 브라우저 Canvas가 장변을 최대 1400px로 축소하고 JPEG(품질 0.76)로 압축합니다.
3. 인증된 프로젝트별 `ax_artifacts.content` LONGTEXT에 저장합니다.
4. GPT-6.2는 프로젝트 DB와 사진을 기반으로 기획하고, Google 이미지 모델은 별도의 대표 광고 컷 및 연출 컷을 제작합니다. 원본 사진은 그대로 유지합니다.
5. TypeScript가 사진 수와 데이터 유무에 따라 HTML 섹션을 구성하고, CSS로 디자인합니다. 브라우저에서 670px HTML의 실제 높이를 측정한 다음 SVG foreignObject를 통해 2배 해상도 PNG로 출력합니다.

사용자가 제공한 제품 사진과 상품 특징을 왜곡하거나 임의 인증·할인·후기를 생성해서는 안 됩니다.

## 개발·테스트

```bash
# frontend/
npm ci
npm run dev
npm test
npm run build
```

백엔드 Spring Boot와 MySQL을 기존 개발 환경대로 실행해야 실제 저장과 AI 추천이 가능합니다.
AI 텍스트 추천은 학교 Gateway의 `SCHOOL_AI_API_KEY`, `SCHOOL_AI_TEXT_MODEL`, `SCHOOL_AI_TEXT_RESPONSES_URL` 설정을 사용합니다. 개인 OpenAI API 키로 자동 대체하지 않습니다. 서버에 등록된 키 소유자의 API 사용량이 차감되며 AX 로그인 JWT나 ChatGPT 구독과 별개입니다. 결과 화면에서 다른 구성으로 바꾸거나 저장·다운로드할 때는 AI를 다시 호출하지 않습니다.
AI API가 준비되지 않았을 때는 4번 화면의 **기본 구성으로 미리보기** 버튼으로 사용 가능합니다.

PR 자동 검증: React 정적/단위 테스트, Java 컴파일, Chromium 실제 5화면 플로우.
Chromium 테스트는 AI 응답을 모의 처리하므로 유료 API를 호출하지 않습니다.

## 제한·후속 고도화

- 사진은 상세페이지 전용으로 저장합니다. 유튜브 SNS 사진과의 공통 사진 보관함은 추후 통합합니다.
- AI는 사용자 사진을 분석해 배치를 설계합니다. 상품의 규격, 성능 등 사실은 DB에서만 가져옵니다.
- 기본 템플릿은 실제 DB 글만 배치하므로 원본 설명이 부족하면 결과물이 빈약할 수 있습니다.
- 25개 보관 한도 안에서 버전 삭제 기능은 아직 제공하지 않습니다. 필요하면 별도 추가합니다.
- 완성본 저장은 PNG 바이너리가 아니라 레이아웃 데이터와 압축 사진을 저장합니다.

## Product-Page-Automation 이식 (2026-11-24)

원본 `render_hero_photo`, `render_summary`, `render_spec_photo`, `render_page`, 테마 CSS 및 `capture_file`의 동작 원리를 AX Studio에 맞게 재구현했습니다. `detailPageTemplate.ts`는 이스케이프된 상품 데이터로 HTML을 구성하고 `detailPageTemplate.css`는 AX 전용 3종 디자인을 제공합니다. `detailPageCanvas.ts`는 실제 HTML 레이아웃을 측정하고 브라우저에서 1,340px PNG로 래스터화합니다. 서버에 Python, Playwright, rembg 또는 새로운 DB를 추가하지 않습니다. V2에서는 학교 이미지 Gateway를 사용합니다. 기존 Java AI 작성기와 프로젝트/결과물 API를 유지합니다. 교육 교구재 문구·캐릭터·원본 폰트·엑셀 일괄 처리와 배경 제거는 포함하지 않습니다. 내보내기 시 브라우저 내장 글꼴에 따라 줄바꿈이 조금 다를 수 있습니다. 이전 저장본은 저장된 상품 문구와 사진을 새 템플릿으로 다시 렌더링합니다.

## 5장 및 다양한 구성 업데이트

사진 1~5장, 압축 데이터 URL은 장당 최대 1,000,000자이며 전체 저장 JSON은 최대 6,800,000자입니다. 프런트 nginx 상세페이지 API 경로는 요청 최대 8 MiB입니다. 외부 리버스 프록시도 동일한 요청 크기를 허용해야 합니다. AI는 1~5개 섹션, 15~65자 권장 본문과 구성 유형(enum)을 반환합니다. 사진 1~5장을 저해상도 비전 입력으로 전송하여 구성과 색상을 추천합니다. 이미지 입력 토큰이 추가됩니다. 상품 사실은 기존 DB에서 가져오며 배송비는 출력하지 않습니다. 미리보기에서 구성만 바꾸면 기존 문구와 사진으로 다시 출력하므로 추가 AI 호출이 없습니다.

## GPT-6 디자인 기획 업데이트

기본 텍스트 모델을 `gpt-6.2-sol`로 통일합니다. 실행 환경의 `SCHOOL_AI_TEXT_MODEL`이 우선합니다. 로컬 및 운영 `.env`를 변경 후 재시작해야 합니다. 학교 영상 API는 변경하지 않습니다. 모델은 실제 상품 사진을 분석해 대표 사진 번호, 히어로 배치, 배경/강조/글자 색상, 섹션별 표현 방식 및 순서를 JSON으로 반환합니다. 검증된 제한형 레이아웃과 색상만 렌더링하며 임의 HTML/JS는 실행하지 않습니다. 기존 저장본은 디자인 정보가 없는 경우 기존 템플릿으로 호환합니다. 구성 변경·PNG 다운로드는 추가 호출이 없습니다. 홈과 상세페이지는 공통 WorkspaceMenu를 사용합니다.

## V2 — 학교 Gateway 기반 광고 이미지 제작

```dotenv
SCHOOL_AI_API_KEY=기존_학교_키
SCHOOL_AI_TEXT_MODEL=gpt-6.2-sol
SCHOOL_AI_TEXT_RESPONSES_URL=https://factchat-cloud.mindlogic.ai/v1/gateway/responses/
SCHOOL_AI_IMAGE_MODEL=gemini-nano-banana-2.1
SCHOOL_AI_IMAGE_URL=https://factchat-cloud.mindlogic.ai/v1/gateway/images/generate/
```

학교 키는 로컬/배포 서버에만 설정하며 Git에 커밋하지 않습니다. 기존 영상 모델 및 Gateway 설정은 유지합니다. 실제 학교 조직의 모델 목록은 인증된 GET `/v1/gateway/models/`에서 확인합니다. 모델이 활성화되어 있지 않으면 학교 AI 관리자에게 문의합니다. 개인 API로 자동 fallback하지 않습니다.

GPT-6.2가 광고 이미지별 프롬프트와 카피를 JSON으로 반환합니다. 새 `POST /api/ax/projects/{id}/detail-page/images`는 프로젝트 소유권을 검사하고 Google 모델에 원본 상품 사진을 `input_images`로 전달합니다. 2K 생성 요청 후 서버에서 장변 1400px, 데이터 URL 60만자 이하 JPEG로 압축합니다. 대표(3:4)와 추가 연출(4:3)은 각각 한 번 생성합니다. 각 이미지의 재생성은 별도 과금되며 실패한 이미지만 다시 요청할 수 있습니다. 실제 사진과 광고 연출 이미지를 구분 표시하고 원본 상품 사진을 계속 제공하며, 사용자가 불일치한 연출 이미지를 제외할 수 있습니다. 카피·가격은 이미지 AI가 아니라 HTML/DB에서 렌더링합니다. 결과물 자동 품질 평가와 RAG는 아직 포함하지 않습니다. 두 신규 모델의 실제 호출과 품질은 학교 계정으로 검증해야 합니다.

## V3 — 전문 상세페이지 엔진 (2026-11-24)

이 섹션이 위 V1/V2의 렌더링 및 생성 설정을 대체합니다. 원본 ZIP의 템플릿이나 장식은 사용하지 않습니다.

- 학교 GPT-6.2 Sol이 상품의 실제 정보 및 사진을 분석하여 구매 이유, 사용 맥락, 실제 제품 특징, 브랜드 이야기 순서와 각각의 이미지 연결 및 카피를 설계합니다. 입력이 부족할 경우 섹션 수를 줄입니다. 사실이 없는 인증, 효능, 향 노트, 리뷰, 할인, 배송비 등은 임의 생성하지 않습니다.
- 학교 이미지 모델 기본값: `gpt-image-2.5-sunburst`. 환경변수로 다른 지원 모델을 선택할 수 있습니다. 텍스트/이미지 Gateway 기본 도메인은 모두 `api.baze.co`입니다. 기존 영상 설정은 유지합니다.
- 이미지 생성 최대 4회: hero(3:4 요청), story(4:3), detail(1:1), mood(4:3). 제공자가 다른 비율을 반환해도 실제 비율대로 출력해 템플릿에 의한 회색 레터박스를 방지합니다. 원본 사진을 자르거나 왜곡하지 않습니다. 이미지 자체에 들어 있는 여백은 별개입니다.
- 새 에디토리얼 렌더러는 원본 사진과 AI 연출 사진을 분리하고, AI가 연결한 섹션별 이미지를 사용합니다. 원본 사진은 결과물에서도 보존합니다. 기존 V1/V2 데이터도 새 렌더러에서 열 수 있으며, 저장된 문구나 이미지를 재사용할 때 추가 AI 호출은 없습니다.
- 실제 DOM의 이미지/프레임 크기와 비율을 PNG 변환 전에 검사합니다. AI의 상품 동일성 평가와 자동 재생성은 아직 미구현이므로 사용자 검토가 필요합니다.
- 결과 화면에서 원하는 이미지 역할만 다시 생성 가능. 생성 실패 시 이미 저장한 성공 결과물은 보존하며, 실패한 역할을 다시 선택합니다. 재생성은 추가 학교 크레딧을 사용합니다.
- 최대 사용자 사진 5장(장당 100만 자), 연출 사진 4장(장당 60만 자), 전체 JSON 800만 자, nginx 상세페이지 요청 한도 9m. 기존 LONGTEXT 스키마를 유지합니다. 배포 시 상위 프록시 및 MySQL max_allowed_packet도 이 크기를 수용해야 합니다.

```dotenv
SCHOOL_AI_GATEWAY_BASE_URL=https://api.baze.co/v1/gateway
SCHOOL_AI_TEXT_MODEL=gpt-6.2-sol
SCHOOL_AI_TEXT_RESPONSES_URL=https://api.baze.co/v1/gateway/responses/
SCHOOL_AI_IMAGE_MODEL=gpt-image-2.5-sunburst
SCHOOL_AI_IMAGE_URL=https://api.baze.co/v1/gateway/images/generate/
SCHOOL_AI_VIDEO_MODEL=google/gemini-omni-flash/v1.2
```

실제 학교 키는 기존 로컬 환경변수를 유지합니다. 브라우저 테스트는 외부 API를 호출하지 않고 가로/세로/정사각 생성 사진을 모의 반환합니다. 실제 향수 상품으로 API 생성 품질 비교가 필요합니다.

## V4 — 브랜드 아트보드와 실제 결과 검수

새로운 AI 기획은 engineVersion=4입니다. 이전에 저장한 V3는 호환 렌더러로 열립니다. V4에서는 GPT가 각 섹션의 합성 방식(overlay/inset/split/stack/statement), 배경 톤, 카피 위치, 서체 및 장식 모티프를 설계합니다. 텍스트는 이미지 모델에 맡기지 않고 실제 한국어로 출력합니다. overlay용 이미지는 문구 영역을 비우도록 프롬프트를 추가하며, 실제 DOM에서 이미지가 짧거나 문구가 차지하는 면적이 너무 크면 별도 문구 패널로 전환합니다. 실제 상품 사진만 선별하여 이미지 생성에 사용하고 소비자용 갤러리는 최대 두 장으로 축소합니다. 원본은 초안에 보존합니다. 사진 분류는 AI 판단이므로 사용자가 직접 확인하고 참고 자료 표시를 사용할 수 있습니다.

완성 화면의 'AI 품질 검수하기'는 PNG를 최대 4개 JPEG 구간으로 축소하고 실제 상품 사진 한 장을 추가하여 학교 GPT-6.2에 전달합니다. 디자인 검수 의견과 개선점을 제공하며, 정확성 보증 또는 자동 승인이나 자동 재생성은 아닙니다. 추가 학교 크레딧이 사용됩니다. 실제 API 응답/시각 검수 품질은 학교 계정에서 별도 테스트해야 합니다.
