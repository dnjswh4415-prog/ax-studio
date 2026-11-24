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
4. AI는 프로젝트 DB의 실제 상품 정보로 문구만 작성합니다. **사진의 내용을 분석하되 사진을 합성하거나 변경하지 않습니다.**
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
AI 텍스트 추천은 기존 `ax.coach.*` / `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_RESPONSES_URL` 설정을 사용합니다. 기본 endpoint는 OpenAI Responses API입니다. 학교 영상 AI의 `SCHOOL_AI_*` 설정은 호출하지 않습니다. 서버에 등록된 키 소유자의 API 사용량이 차감되며 AX 로그인 JWT나 ChatGPT 구독과 별개입니다. 결과 화면에서 다른 구성으로 바꾸거나 저장·다운로드할 때는 AI를 다시 호출하지 않습니다.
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

원본 `render_hero_photo`, `render_summary`, `render_spec_photo`, `render_page`, 테마 CSS 및 `capture_file`의 동작 원리를 AX Studio에 맞게 재구현했습니다. `detailPageTemplate.ts`는 이스케이프된 상품 데이터로 HTML을 구성하고 `detailPageTemplate.css`는 AX 전용 3종 디자인을 제공합니다. `detailPageCanvas.ts`는 실제 HTML 레이아웃을 측정하고 브라우저에서 1,340px PNG로 래스터화합니다. 서버에 Python, Playwright, rembg, 새로운 DB 또는 외부 이미지 API를 추가하지 않습니다. 기존 Java AI 작성기와 프로젝트/결과물 API를 유지합니다. 교육 교구재 문구·캐릭터·원본 폰트·엑셀 일괄 처리와 배경 제거는 포함하지 않습니다. 내보내기 시 브라우저 내장 글꼴에 따라 줄바꿈이 조금 다를 수 있습니다. 이전 저장본은 저장된 상품 문구와 사진을 새 템플릿으로 다시 렌더링합니다.

## 5장 및 다양한 구성 업데이트

사진 1~5장, 압축 데이터 URL은 장당 최대 1,000,000자이며 전체 저장 JSON은 최대 5,500,000자입니다. 프런트 nginx 상세페이지 API 경로는 요청 최대 6 MiB입니다. 외부 리버스 프록시도 동일한 요청 크기를 허용해야 합니다. AI는 1~5개 섹션, 15~65자 권장 본문과 구성 유형(enum)을 반환합니다. 사진 1~5장을 저해상도 비전 입력으로 전송하여 구성과 색상을 추천합니다. 이미지 입력 토큰이 추가됩니다. 상품 사실은 기존 DB에서 가져오며 배송비는 출력하지 않습니다. 미리보기에서 구성만 바꾸면 기존 문구와 사진으로 다시 출력하므로 추가 AI 호출이 없습니다.

## GPT-6 디자인 기획 업데이트

기본 텍스트 모델을 `gpt-6-sol`로 통일합니다. 실행 환경의 `OPENAI_MODEL`이 우선하므로 로컬 및 운영 `.env`도 변경 후 재시작해야 합니다. 학교 영상 API는 변경하지 않습니다. 모델은 실제 상품 사진을 분석해 대표 사진 번호, 히어로 배치, 배경/강조/글자 색상, 섹션별 표현 방식 및 순서를 JSON으로 반환합니다. 검증된 제한형 레이아웃과 색상만 렌더링하며 임의 HTML/JS는 실행하지 않습니다. 기존 저장본은 디자인 정보가 없는 경우 기존 템플릿으로 호환합니다. 구성 변경·PNG 다운로드는 추가 호출이 없습니다. 홈과 상세페이지는 공통 WorkspaceMenu를 사용합니다.
