# AX Studio — Oracle Cloud ARM64 시연 서버 배포

이 문서는 **로컬 개발 환경을 유지**한 채 Oracle Ubuntu 24.04 ARM64 서버에서 별도의 배포 구성을 사용하는 방법입니다.

## 구성

- 로컬 개발: 기존 `compose.yaml` + 로컬 `.env` (변경하지 않음)
- 서버: `compose.prod.yaml` + 서버 전용 `.env.production`
- 서버 호스트 Nginx: 공개 80/443 → 127.0.0.1:5173 → 프런트 컨테이너 → /api/ 요청은 Spring Boot
- MySQL과 Spring Boot 포트는 공인 IP에 공개하지 않음. MySQL과 업로드 파일은 Docker named volume에 보존됨
- 서버 이미지: Java 25 + MySQL 8.0.44 Oracle Linux 9 ARM64 + Node 기반 React 빌드

## 배포 전 필수 보안 작업

1. 기존 Git 이력에 비밀키가 포함되어 있었으므로, 모든 유출 가능성이 있는 API 키, OAuth 비밀키, SMTP 앱 비밀번호, JWT 키, DB 비밀번호, YouTube 토큰 암호화 키를 즉시 폐기/교체합니다.
2. 예시 파일에는 비밀값을 적지 않습니다. Git 과거 이력 정리 여부도 점검합니다. **이력 삭제만으로 노출된 키는 안전해지지 않습니다.**
3. SSH는 본인 IP만 22/tcp 허용. Oracle 보안 규칙에서 80/443만 공개. 3306/8080/5173은 공개하지 않습니다.
4. 팀원 로그인, OAuth 및 결제 시연 이전에 도메인 + HTTPS를 적용합니다. 초기 HTTP 공인 IP 테스트는 비인증 화면 표시만 확인합니다.
5. DB 및 업로드 볼륨을 주기적으로 백업합니다. 토스 결제는 시연 서버에서 비활성화하며 `TOSS_SECRET_KEY`는 비워둡니다. 결제 API 호출은 HTTP 503을 반환합니다.

## 서버에 GitHub 저장소를 내려받은 후

```bash
cd ~/ax-studio
cp .env.production.example .env.production
chmod 600 .env.production
nano .env.production
```

- `APP_FRONTEND_ORIGIN`: 실제 공개 HTTPS 사이트 Origin (끝에 `/` 없이)
- 카카오/네이버/유튜브 Redirect URI: 같은 도메인에 맞춰 변경하고 각 공급자 개발자 콘솔에도 등록
- `MYSQL_ROOT_PASSWORD`와 `DB_PASSWORD`는 서로 다른 새 비밀번호
- `JWT_SECRET`: `openssl rand -base64 48`
- `YOUTUBE_TOKEN_ENCRYPTION_KEY`: `openssl rand -base64 32`
- 비밀번호·인증키를 채팅/스크린샷/커밋에 공개하지 않기
- `SCHOOL_AI_API_KEY`: 폐기·재발급한 Gateway 키만 서버에 저장. 영상 모델과 Gateway URL은 템플릿에 준비되어 있음
- `SCHOOL_AI_PUBLIC_ORIGIN`: 최신 영상 생성은 이미지를 Base64로 직접 전달하므로 ngrok 주소를 넣지 않고 비워둠
- OAuth 등록에는 실제 HTTPS 도메인이 필요하며, IP 주소로 먼저 테스트할 때는 로그인이나 개인정보를 처리하지 않음

## 배포 전 구성 확인

```bash
sudo docker compose --env-file .env.production -f compose.prod.yaml config --quiet
```

오류가 없다면 다음 명령으로 실행합니다.

```bash
sudo docker compose --env-file .env.production -f compose.prod.yaml up -d --build
sudo docker compose --env-file .env.production -f compose.prod.yaml ps
sudo docker compose --env-file .env.production -f compose.prod.yaml logs --tail=100 backend
curl -I http://127.0.0.1:5173/
```

**처음 시작할 때:** JPA `ddl-auto=update`, SQL 초기화, 로그인/프로젝트 작성/DB 저장을 테스트하고 로그의 에러를 확인해야 합니다. 빌드 성공만으로 기능 정상 작동은 보장되지 않습니다.

## 공개 Nginx 연결

```bash
sudo apt update && sudo apt install -y nginx
sudo cp deploy/nginx.host.prod.conf.example /etc/nginx/sites-available/ax-studio
sudo nano /etc/nginx/sites-available/ax-studio
# ax.example.com을 실제 도메인으로 변경
sudo ln -s /etc/nginx/sites-available/ax-studio /etc/nginx/sites-enabled/ax-studio
sudo nginx -t
sudo systemctl reload nginx
```

기본 사이트와 설정이 충돌하면 기존 `/etc/nginx/sites-enabled/default` 링크를 먼저 비활성화한 후 재검사합니다. 실제 도메인의 DNS A 레코드를 Oracle 공인 IP에 연결하고, 도메인 확인 후 Certbot으로 HTTPS를 적용합니다.

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ax.example.com
sudo certbot renew --dry-run
```

위 `ax.example.com`은 설명용이며 실제 소유한 도메인으로 변경해야 합니다.

## 이후 Git 업데이트

```bash
cd ~/ax-studio
GIT_SSH_COMMAND="ssh -i ~/.ssh/ax_studio_github -o IdentitiesOnly=yes" git pull --ff-only origin main
sudo docker compose --env-file .env.production -f compose.prod.yaml up -d --build
sudo docker compose --env-file .env.production -f compose.prod.yaml ps
```

**주의:** `docker compose down -v`, `docker volume rm`은 데이터 삭제 위험이 있으므로 실행하지 마세요. 앱 사용자 비밀번호를 변경할 때, 이미 초기화된 MySQL의 `MYSQL_PASSWORD` 값만 바꿔서는 실제 DB 사용자 비밀번호가 변경되지 않습니다.

## 로컬과 서버 분리 원칙

- 로컬 소스: `npm run dev`에서는 OAuth 팝업의 기본 백엔드 주소가 `http://localhost:8080`.
- 배포 React 빌드: `import.meta.env.PROD`일 때 OAuth 팝업을 사이트의 `window.location.origin`으로 요청해 동일 Origin을 사용.
- 그 밖의 상대경로 `/api/...` 요청은 서버 Nginx가 백엔드로 전달.
- 서버용 환경변수 파일은 서버 디스크에만 두고 Git에 커밋하지 않음.
