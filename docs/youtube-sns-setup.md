# AX Studio 5단계 유튜브 연동 설정

## 실제 화면 흐름
- 인스타그램과 유튜브 중 유튜브만 활성화
- 유튜브 채널 연결 또는 연결 없이 기획
- 영상 있음: 파일 선택, 로컬 프레임 3개 추출, 썸네일 선택, 제목 및 설명, 유튜브 게시
- 영상 없음: 주제, 길이, 목표 선택, 5장면 구성안 수정, AX 코치에게 영상 제작용 프롬프트 요청, 완성한 파일로 업로드
- 동영상 자동 MP4 생성 API는 아직 없습니다. 영상이 완성된 것처럼 가짜 진행 표시를 제공하지 않습니다.
- 예약 게시, 다중 채널 선택은 추후 구현할 기능입니다.

## Google Cloud 설정
1. Google Cloud Console에서 새 프로젝트를 만들고 YouTube Data API v3를 사용 설정하세요.
2. OAuth 동의 화면을 구성하고, 테스트 중이라면 본인 Google 계정을 테스트 사용자로 추가하세요.
3. OAuth Client ID를 웹 애플리케이션 유형으로 발급받으세요.
4. 승인된 리디렉션 URI에 http://localhost:8080/api/ax/youtube/callback 을 등록하세요.
5. 백엔드 프로젝트 최상위 .env에 아래 변수를 추가하세요. 값은 직접 발급받아야 하며 Git에 올리지 마세요.

YOUTUBE_CLIENT_ID=구글_발급_ID
YOUTUBE_CLIENT_SECRET=구글_발급_Secret
YOUTUBE_REDIRECT_URI=http://localhost:8080/api/ax/youtube/callback
YOUTUBE_TOKEN_ENCRYPTION_KEY=Base64_인코딩된_32바이트_랜덤_키
APP_FRONTEND_ORIGIN=http://127.0.0.1:5173

AES-256 키를 PowerShell에서 생성하는 명령:
- $bytes = New-Object byte[] 32
- $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
- $rng.GetBytes($bytes)
- $rng.Dispose()
- [Convert]::ToBase64String($bytes)

참고: 암호화 키를 변경하면 기존에 DB에 암호화한 YouTube refresh token을 읽을 수 없으니 변경하지 마세요.

## MySQL
src/main/resources/db/ax-schema.sql 파일에 ax_youtube_oauth_states, ax_youtube_connections, ax_youtube_uploads 세 테이블이 정의되어 있습니다.
기존 application.yml의 spring.sql.init.mode=always 설정에 따라 기동할 때 테이블이 없으면 생성됩니다.

## 로컬 실행 확인
1. Spring Boot 실행 후 테이블 3개 생성 확인
2. React http://127.0.0.1:5173 접속, 로그인하고 기존 프로젝트 선택
3. 5단계에서 유튜브 선택 후 Google로 로그인, 채널 이름이 실제로 출력되는지 확인
4. 비공개 설정으로 작은 MP4 영상 업로드
5. Google YouTube 응답에 영상 ID가 있는 경우만 완료 처리, 반환 URL로 실제 YouTube 영상 확인
6. 다시 프로젝트를 열고 저장된 편집 정보가 유지되는지 확인

## 제한 사항 및 보안
- 동영상 파일 자체는 브라우저 새로고침 시 복원되지 않습니다. 임시저장에는 제목/설명/구성안만 저장되므로 파일을 다시 선택해야 합니다.
- 게시 완료는 YouTube API의 응답으로만 확정됩니다.
- 업로드 퍼센트는 브라우저에서 AX Studio 서버로 전송한 비율입니다. Google 처리 중에는 완료율을 추정하지 않습니다.
- Google OAuth callback만 공개 경로이며, 모든 프로젝트 API에는 로그인 JWT가 필요합니다.
- Google refresh token은 서버에서 AES-GCM으로 암호화 후 저장되고 브라우저에는 전달하지 않습니다.
- 동영상 최대 크기 2GB. 서버에 임시 파일 저장 여유 공간이 있어야 합니다.
- 외부 공개를 위한 Google OAuth 동의 화면 검증, API 할당량 및 정책을 별도로 확인하세요.
