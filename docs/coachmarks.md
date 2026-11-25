# AX Studio 최초 안내 코치마크

## 이 파일의 기준

2026-11-25 #31의 `dd4b7806aa5fcb2894aabce4b668fba818f492e3` 소스를 기준으로 아래 프런트 변경을 추가한다. 실서비스 배포는 별도다.

## 변경 내용

1. 상품기획, 브랜딩, 판매 계획, 제작·배송, SNS 채널 선택과 유튜브 구성안 화면에 최초 안내를 표시한다.
2. Figma의 예전 화면 배경은 복사하지 않는다. 실제 화면의 입력란/요약 영역을 찾아 검은색 75% 오버레이와 안내 문구만 겹친다. 화면 크기나 스크롤이 바뀌면 강조 위치도 갱신한다.
3. 안내의 다음/확인/닫기/그만 보기/Escape 중 하나로 상호작용하면 해당 안내 이력을 저장한다. 다음은 현재 안내의 두 번째 설명으로 이동하며, 이후 재방문이나 새로고침에서는 자동 안내를 다시 시작하지 않는다.
4. 이력의 기준은 MySQL의 ax_coachmark_history(사용자 ID, 안내 종류)다. JWT 사용자로만 조회/저장하며, 기기·브라우저·프로젝트가 달라도 같은 계정의 확인 이력을 공유한다. 기존 localStorage 기록 및 일시적인 저장 실패 기록은 현재 계정의 조회 성공 후 서버로 재전송한다. 조회에 실패하면 안내를 숨겨 정상 작업을 방해하지 않는다.
5. 평소 사용하는 AX 코치 버튼은 그대로 열고 닫을 수 있다. 버튼 아이콘은 기존 흰 별 벡터를 주황색 원 안에 배치한다.
6. 영상 길이와 코치마크 설명은 현재 지원하는 15초·30초·1분·1~3분에 맞춘다. 1~3분 선택 후 제작 화면에서 최종 길이를 정하는 기존 동작을 유지한다. 영상 생성 API/모델/길이 제한은 변경하지 않았다.

## 주요 변경 파일

- `frontend/src/coachmarks.ts`: 안내 내용, 계정별 이력과 강조 좌표 계산
- `frontend/src/components/StageCoachmarks.tsx`: 실제 화면 위의 최초 안내와 키보드 조작
- `frontend/src/components/stage-coachmarks.css`: 검은 오버레이와 안내 스타일
- `frontend/src/StudioFlow.tsx`: 작업 화면 연결
- `frontend/src/components/CoachToggle.tsx`: 아이콘과 안내 대상 표시
- `frontend/src/pages/ProductPage.tsx`: 상품 입력란의 안내 대상 표시
- `frontend/src/pages/SnsYoutubePage.tsx`: 영상 입력란의 안내 대상 표시와 길이 설명
- `frontend/tests/coachmarks.test.cjs`: 이력 유지/계정 구분/강조 범위 등의 테스트

## 로컬 실행

프로젝트 루트의 기존 백엔드 설정을 사용한다. 프런트는 `frontend` 폴더에서 실행한다.

```powershell
cd frontend
npm ci
npm run dev
```

```powershell
npm test
npm run build
```

Node.js는 현재 Vite 버전이 지원하는 버전을 사용한다. API 요청은 기존 설정대로 `localhost:8080`에 전달한다. 실제 환경 변수와 런타임 업로드 자료는 기존 로컬/서버 환경의 것을 사용한다.

## 확인한 범위

- TypeScript 검사 및 Vite 프로덕션 빌드 통과
- 프런트 자동 테스트 126개 통과
- Chromium에서 실제 작업 화면과 안내를 함께 렌더링해 최초 안내/새로고침/일반 코치 열기/단계별 진행/창 크기 변경/Escape/영상 길이 선택지/계정 및 프로젝트 변경을 확인
- 브라우저 확인에서는 API 응답을 테스트 데이터로 대체했다. 학교 AI 유료 호출, 실제 DB 저장, OAuth나 게시 요청은 실행하지 않았다.

의존성 설치와 빌드는 위 명령으로 실행한다. DB 기반 이력 변경: Spring Boot 시작 시 db/coachmarks.sql을 자동 적용한다. 기존 테이블은 수정하지 않는다. GET /api/ax/coachmarks 및 PUT /api/ax/coachmarks/{guide}는 JWT가 필요하다. 중복 요청은 최초 확인 시각을 보존한다. DB 통합 테스트는 기존 AX_DETAIL_HTTP_TEST=true인 MySQL CI에서 실행한다. 이전 브라우저 기록은 해당 브라우저로 다시 로그인할 때만 이전할 수 있다. 서버 저장에 실패한 기록은 기기 간 동기화되기 전까지 기존 브라우저에 남는다. 위의 종전 테스트 결과는 이 변경 전의 기록이며 신규 CI를 별도 확인한다.
