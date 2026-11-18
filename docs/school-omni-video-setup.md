# AX Studio — Gemini Omni 1.2 Flash, 15초·720p 제품 사진 영상 생성

## 구현 현황
- 5단계 홍보 및 SNS → YouTube → 영상이 아직 없어요 → 영상 구성안 → Gemini Omni 15초 영상 만들기
- 사용자가 실제 제품/촬영 이미지 **최대 5장**을 화면에 등록, 미리보기, 제거, 대표 사진 지정
- **현재 학교 Gateway에는 대표 사진 1장만** 요청 `input_urls`에 전송. 나머지 사진은 대표 후보로 브라우저에만 보관
- 기존 1~4단계 상품·브랜드·타깃 정보와 5장면 구성안을 합친 연출 문장을 사용자가 수정 가능
- 영상 길이 **15초 고정**, 해상도 **720p 고정**, 비율은 16:9 또는 9:16
- 사용자가 생성을 승인하면 서버에서 학교 Gateway로 비동기 영상 작업 요청
- 작업 ID/상태를 MySQL에 저장하고 10초 간격으로 상태 폴링. 실패 사유를 추가 테이블에 기록
- 학교 Gateway가 completed를 반환하면 MP4를 서버 비공개 폴더에 저장하고 **DB에 저장 파일명/크기 기록**
- 프로젝트 재접속 후 저장된 영상을 다시 재생하거나 내 컴퓨터에 MP4 다운로드 가능
- 영상 생성·확인·다운로드는 YouTube 게시와 별개. 선택한 사용자는 기존 YouTube 업로드 화면으로 이동
- Gateway에 생성 요청을 보내기 전에 이미지 URL의 HTTPS 응답/이미지 여부를 서버에서 검사 (ngrok HTML 경고 사전 차단)
- 기존 failed 작업은 `실패 원인 다시 조회` 버튼으로 학교 Gateway 상태를 다시 GET. **새 영상을 생성하지 않고 크레딧도 새로 예약하지 않음**

## 반드시 먼저 확인할 것
Google의 Gemini Omni 1.2 Flash **원 모델은** 15초·720p를 지원한다.
학교 사용량 화면에 모델 `google/gemini-omni-flash/v1.2`가 **실제 호출 2회**로 기록되었고,
프로젝트 18의 작업 #1이 `failed`로 끝난 것을 확인했다.
따라서 학교 Gateway가 작업 접수까지 처리한 것은 확인되지만, **15초/720p 실제 영상 결과 생성 성공은 아직 확인되지 않았다.**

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
SCHOOL_AI_VIDEO_MODEL=google/gemini-omni-flash/v1.2
SCHOOL_AI_PUBLIC_ORIGIN=https://외부에서_접근_가능한_AX_STUDIO_백엔드_도메인
SCHOOL_AI_PRIVATE_UPLOAD_DIR=./private-ai-images
SCHOOL_AI_VIDEO_STORAGE_DIR=./private-ai-videos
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
- `ax_ai_video_job_results` (학교 원본 상태, 실패 메시지, 서버 저장 MP4 파일명/크기, 확인 및 저장 시각)

새 결과 테이블은 `CREATE TABLE IF NOT EXISTS`이므로 **기존 작업 #1을 삭제하거나 ALTER 하지 않고** Spring Boot 재기동 시 생성된다.
`application.yml`의 `spring.sql.init.mode=always`가 실행되는지 확인한다.

```sql
USE local_funding;
SHOW TABLES LIKE 'ax_ai_video%';
SELECT j.id,j.ax_project_id,j.status,j.model,r.provider_status,r.error_message,
       r.storage_name,r.content_bytes,r.saved_at
FROM ax_ai_video_jobs j
LEFT JOIN ax_ai_video_job_results r ON r.job_id=j.id
ORDER BY j.id DESC LIMIT 10;
```

## MP4 저장 위치
- 실제 MP4 파일: Spring Boot 실행 작업 폴더 아래 `./private-ai-videos/{uuid}.mp4`
- DB에는 `storage_name`과 바이트 크기만 저장 (MP4 BLOB는 DB에 넣지 않음)
- 이 폴더는 `.gitignore`에 등록되어 GitHub로 커밋되지 않음
- 파일 조회는 JWT와 프로젝트 소유권 검사 후 `/download`로만 가능
- 파일은 서버 디스크에 남으므로 PC 또는 VPS를 옮기면 함께 백업·이관 필요
- 자동 보관 기간/삭제 기능은 이번 단계에 포함되지 않아 운영 시 용량 정책 필요

## API
- GET `/api/ax/projects/{projectId}/ai-video/config`
- GET `/api/ax/projects/{projectId}/ai-video/latest`
- POST `/api/ax/projects/{projectId}/ai-video/generate` — Multipart: `photo`, `prompt`, `aspectRatio`
- GET `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}` — 저장/실패 메시지 포함
- GET `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}?refresh=true` — 실패한 기존 작업도 원격 재조회, 생성 비용 없음
- POST `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}/save` — 완료된 MP4 서버 저장 재시도
- GET `/api/ax/projects/{projectId}/ai-video/jobs/{jobId}/download` — 서버에 저장된 MP4 (JWT 필수)
- GET `/api/ax/ai-video/reference/{token}` — 1시간 유효 공개 이미지 읽기 URL

나머지 API는 모두 AX Studio 로그인 JWT와 프로젝트 소유권을 요구한다.

## 테스트 순서
1. 새 학교 API 키 발급/설정, 실제 모델 ID와 Gateway 주소 및 공개 HTTPS 도메인 확보
2. SQL 테이블 생성 확인
3. `cd frontend && npm run build` / `npm run dev`, Spring Boot 실행
4. 기존 AX Studio 로그인 → 본인 프로젝트 선택 → YouTube → 영상 없음
5. 제품 사진 1~5장 등록, 대표 한 장 선택, 연출/비율 설정
6. `AI 영상 생성` 클릭 → 크레딧 차감 확인 → 작업 ID 확인
7. **먼저 이전 실패 작업 #1 조회**: 새로운 생성 없이 `실패 원인 다시 조회`를 눌러 학교가 보내는 오류 메시지 확인
8. 새 영상 생성 버튼 클릭 시 이미지 URL 사전 검증 성공 → Gateway가 새 작업 ID를 발급하는지 확인
9. 10초마다 상태 조회. `failed`면 `error_message` 확인 / `completed`면 서버의 `private-ai-videos` 폴더 확인
10. `서버에 저장된 MP4 재생하기` → 브라우저에서 재생 → `내 컴퓨터에 MP4 다운로드`
11. 새로고침 후에도 이전 프로젝트에서 같은 저장 파일을 다시 열 수 있는지 확인
12. 원하는 경우에만 기존 YouTube 연결 계정에 **비공개** 테스트 업로드

### 현재 검증되지 않은 항목
- 학교 Gateway의 이 모델 권한/모델 ID 및 duration=15 지원
- 외부 HTTPS 서버에서 이미지 실제 다운로드 여부
- 실제 GPU 생성/소모 크레딧/MP4 생성 및 YouTube 업로드 종단 테스트
- 로컬 Maven/TypeScript 빌드 (GitHub 소스만 수정했고 실제 빌드 환경에서 실행하지 않음)

공식 자료:
- https://docs.mindlogic.ai/docs/general/api-gateway/reference/video-generation
- https://docs.mindlogic.ai/docs/general/api-gateway/getting-started/authentication
- https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini/omni-1-2-flash


## 실패 진단: 학교 API 호출은 되지만 결과가 failed인 경우
- 이전 코드(PR #17)는 `failed`만 저장하고 학교의 `error`/`detail` 메시지는 버렸다.
- 이번 코드에서는 폴링 결과의 오류 메시지를 저장하고 프런트에 표시한다.
- 이미 `failed`인 작업은 화면에서 `실패 원인 다시 조회 (새 생성 아님)`을 눌러 원격 결과를 다시 확인할 수 있다.
- 구 API 응답 자체에 세부 오류가 없다면 실패 원인을 단정할 수 없다. 학교 담당자에게 **operation_id**와 모델 ID를 전달해 문의한다. 채팅에 API 키를 공유할 필요 없다.
- 주의: 이미지 URL 확인은 개발 서버 → ngrok 경로만 사전 검증한다. 학교 제공업체가 보는 네트워크와 완전히 같지는 않으므로 사전 검증 성공만으로 생성 성공을 보장하지 않는다.
- `failed` 작업의 모델/15초/720p 설정은 MySQL에 남아 있어 삭제하지 않고 진단 가능하다.
- 학교 사용량 대시보드의 크레딧 0.00은 생성 완료의 증거가 아니다. 실패 건 환불일 수도 있다.

## 실제 성공 확인 기준
**성공이라고 판단하려면 다음 조건이 모두 만족해야 한다.**
1. Gateway 상태 `completed`
2. Spring Boot가 **정상 MP4 바이트**(MP4 ftyp 시그니처)를 받은 뒤 비공개 폴더에 저장
3. DB `ax_ai_video_job_results.storage_name`에 UUID 파일명 기록
4. 브라우저에서 영상 재생 및 사용자 다운로드 성공

위 중 하나라도 실패하면 프런트에서 `완료`만 보여주지 않고 정확한 단계를 구분해 표시한다.
