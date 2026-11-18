# AX Studio — Gemini Omni 1.2 Flash, 15초·720p 제품 사진 영상 생성

## 구현 현황
- 5단계 홍보 및 SNS → YouTube → 영상이 아직 없어요 → 영상 구성안 → Gemini Omni 15초 영상 만들기
- 사용자가 실제 제품/촬영 이미지 **최대 5장**을 화면에 등록, 미리보기, 제거, 대표 사진 지정
- **현재 학교 Gateway에는 대표 사진 1장만** 요청 `input_urls`에 전송. 나머지 사진은 대표 후보로 브라우저에만 보관
- 기존 1~4단계 상품·브랜드·타깃 정보와 5장면 구성안을 합친 연출 문장을 사용자가 수정 가능
- 영상 길이 **15초 고정**, 해상도 **720p 고정**, 비율은 16:9 또는 9:16
- 사용자가 생성을 승인하면 서버에서 학교 Gateway로 비동기 영상 작업 요청
- 작업 ID/상태를 MySQL에 저장, 10초 간격으로 상태 폴링, 완료 후 MP4 다운로드
- 생성 영상 파일을 기존 YouTube 업로드 화면으로 전달. 직접 만든 MP4 업로드도 계속 허용

## 반드시 먼저 확인할 것
Google의 Gemini Omni 1.2 Flash **원 모델은** 15초·720p를 지원한다.
하지만 **한경국립대학교 학교 멀티 AI Gateway가 Gemini Omni 1.2 Flash API를 제공하는지,
해당 모델의 정확한 Gateway 모델 ID, 15초 요청 허용 여부는 확인되지 않았다.**

일반 FactChat API 문서에는 아래 항목이 정의되어 있다.
- POST `/v1/gateway/video/generation/` (JSON: model, prompt, parameters, input_urls)
- GET `/v1/gateway/video/generation/{operation_id}/?model=...` (상태)
- GET `/v1/gateway/video/generation/{operation_id}/download/?model=...` (MP4)
- Authorization: Bearer YOUR_API_KEY

학교 개발자 페이지에서 **영상 모델 ID/파라미터를 직접 확인한 후** 아래 값에 넣는다.
구글 자체 모델 ID `gemini-omni-1.2-flash`를 학교 Gateway 모델 ID로 임의 사용하지 않는다.
만약 학교 모델에서 duration 값/파라미터가 다르면 Java의 요청 어댑터를 해당 모델 스펙으로 수정한다.

## 백엔드 로컬 설정 (.env ONLY, NEVER Git)
```properties
SCHOOL_AI_API_KEY=재발급받은_학교_개발자_API_키
SCHOOL_AI_GATEWAY_BASE_URL=https://학교가_안내한_실제_API_도메인/v1/gateway
SCHOOL_AI_VIDEO_MODEL=학교_개발자_페이지에_표시된_정확한_영상_모델_ID
SCHOOL_AI_PUBLIC_ORIGIN=https://외부에서_접근_가능한_AX_STUDIO_백엔드_도메인
SCHOOL_AI_PRIVATE_UPLOAD_DIR=./private-ai-images
```

### 공개 HTTPS 주소가 왜 필요한가?
Gateway 문서는 `input_urls` 형태의 **외부에서 내려받을 수 있는 이미지 URL**을 요구한다.
따라서 PC의 `http://localhost:8080`에 저장한 이미지로는 Gateway가 접근할 수 없다.
정상적인 HTTPS 서버에 배포하거나, 테스트용 안전한 HTTPS 터널이 필요하다.
그 주소는 단순한 공개 정적 폴더가 아닌, 이 구현의
`GET /api/ax/ai-video/reference/{random-token}` 경로로 이미지를 제공한다.
토큰은 256-bit 랜덤 값이며 DB에는 SHA-256 해시만 저장한다. 요청된 이미지 접근은 1시간 후 만료된다.
개발 테스트가 끝나면 비활성 이미지를 정리하고 서버 비공개 파일을 삭제해야 한다
(자동 만료 파일 삭제/스토리지 보존 정책은 추후 작업).

### 주의
- 학교 서비스 API 키는 서버 `.env`에만 저장하고 브라우저/React 또는 GitHub에 절대 노출하지 않는다.
- 학교 제공 크레딧의 상업 서비스 사용 가능 여부를 학교 이용 약관/담당자에게 확인한다.
- 호출 성공 시 크레딧이 차감될 수 있어 사용자에게 생성 버튼 클릭 전 재확인을 받는다.
- 학교 Gateway가 15초·720p를 지원하지 않는다면 영상 요청은 실패를 보여주며 성공인 척하지 않는다.
- 제품 사진은 학교 AI 제공업체에 전송될 수 있으므로 실제 소유·사용 권한이 있는 사진만 등록한다.
- 현재는 사진 5장을 모두 AI에 전달하지 않는다. 학교 Gateway 다중 이미지 참조 지원 확인 후 확장한다.
- `.env.sample`에는 이전 작업에서 실제 인증정보가 들어간 적이 있다. 키 폐기·재발급을 권장한다.

## DB
`src/main/resources/db/ax-schema.sql`:
- `ax_ai_video_references` (사진 파일명, 만료 시간, 토큰 해시)
- `ax_ai_video_jobs` (프로젝트 ID, 작업 ID, 모델, prompt, 상태, 15초/720p)

## API
- GET `/api/ax/projects/{projectId}/ai-video/config`
- GET `/api/ax/projects/{projectId}/ai-video/latest`
- POST `/api/ax/projects/{projectId}/ai-video/generate` — Multipart: `photo`, `prompt`, `aspectRatio`
- GET `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}`
- GET `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}/download`
- GET `/api/ax/ai-video/reference/{token}` — 1시간 유효 공개 이미지 읽기 URL

나머지 API는 모두 AX Studio 로그인 JWT와 프로젝트 소유권을 요구한다.

## 테스트 순서
1. 새 학교 API 키 발급/설정, 실제 모델 ID와 Gateway 주소 및 공개 HTTPS 도메인 확보
2. SQL 테이블 생성 확인
3. `cd frontend && npm run build` / `npm run dev`, Spring Boot 실행
4. 기존 AX Studio 로그인 → 본인 프로젝트 선택 → YouTube → 영상 없음
5. 제품 사진 1~5장 등록, 대표 한 장 선택, 연출/비율 설정
6. `AI 영상 생성` 클릭 → 크레딧 차감 확인 → 작업 ID 확인
7. 진행 중 상태와 10초마다 상태조회 확인, 작업 완료 후 MP4 가져오기
8. MP4 미리보기 후 YouTube 연결 계정에 **비공개** 테스트 업로드

### 현재 검증되지 않은 항목
- 학교 Gateway의 이 모델 권한/모델 ID 및 duration=15 지원
- 외부 HTTPS 서버에서 이미지 실제 다운로드 여부
- 실제 GPU 생성/소모 크레딧/MP4 생성 및 YouTube 업로드 종단 테스트
- 로컬 Maven/TypeScript 빌드 (GitHub 소스만 수정했고 실제 빌드 환경에서 실행하지 않음)

공식 자료:
- https://docs.mindlogic.ai/docs/general/api-gateway/reference/video-generation
- https://docs.mindlogic.ai/docs/general/api-gateway/getting-started/authentication
- https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini/omni-1-2-flash
