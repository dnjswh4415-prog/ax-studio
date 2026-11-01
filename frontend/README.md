# AX Studio · 진입·목표 설정 프런트엔드

Figma `z54s77c8TNSCyL7wZhNAG1`의 `2261:1156` 섹션을 2026-11-01에 읽어 옮긴 코드입니다.
React + TypeScript + 일반 CSS. Tailwind 설치가 필요하지 않습니다.
Figma Design의 레이어를 변환한 코드이며, Figma Make의 기존 원본 소스코드를 내려받은 것은 아닙니다.

## 1. 먼저 실행

Node.js 22.12 이상에서 압축을 풀고 터미널을 엽니다.

```bash
npm ci
npm run dev
```

브라우저에 표시되는 로컬 주소를 엽니다. 상단 화면 목록으로 15개 화면을 모두 확인할 수 있습니다.
`npm run build`는 TypeScript 검사 후 배포용 파일을 생성합니다.

## 2. 기존 React 프런트에 붙이기

`src/`에서 다음 파일/폴더를 프로젝트의 `src/features/ax-entry/`로 복사합니다.

- `EntryFlow.tsx`, `interaction.tsx`, `screens.ts`, `screen-manifest.json`, `entry.css`
- `screens/`, `assets/`, `fonts/`

`main.tsx`는 독립 실행용이므로 기존 프로젝트에 복사할 필요가 없습니다.
화면에 삽입합니다.

```tsx
import EntryFlow from './features/ax-entry/EntryFlow';

export default function App() {
  return <EntryFlow initialScreen="login" />;
}
```

`<EntryFlow initialScreen="goal" />`은 목표 선택에서 시작합니다.
`<EntryFlow initialScreen="setup" />`은 준비 상태 입력에서 시작합니다.
`showScreenPicker`를 추가하면 개발용 15개 화면 목록이 나타납니다.

Next.js App Router에서는 해당 코드를 클라이언트 컴포넌트에서 불러옵니다.
전역 CSS 가져오기를 루트 layout에서 관리하는 프로젝트라면 EntryFlow.tsx의
`import './entry.css'`를 루트 `app/layout.tsx`로 옮겨 실제 경로에 맞춰 가져옵니다.
Next.js의 기본 SVG import 결과가 객체라면 SVG import를 문자열 URL로 반환하는 설정을 사용하거나,
`src/assets`를 `public/ax-entry/assets`로 복사하고 화면 파일의 import를 해당 `/ax-entry/assets/파일.svg` 문자열 상수로 바꿉니다.

### CSS 충돌 방지

디자인 스타일은 `.ax-entry-root` 안에 적용됩니다. 프로젝트의 기존 전역 스타일이
`!important`로 입력창·문단·이미지를 덮어쓰는 경우에는 적용 우선순위를 확인해주세요.
아이콘 SVG와 Noto Sans KR 웹폰트는 코드 안에 로컬 파일로 포함했습니다.
폰트 라이선스는 `src/fonts/LICENSE`입니다.

## 3. 백엔드 연결 지점

`onAction`을 전달합니다. 현재 프로젝트의 API URL, 요청 필드, 인증 방식에 맞춰 연결하세요.
아래 `/YOUR_API/...`는 교체해야 하는 예시 경로입니다. 실제 엔드포인트를 추측해 넣지 않았습니다.

```tsx
import EntryFlow, { type EntryAction, type EntryValues } from './features/ax-entry/EntryFlow';

async function handleAction(action: EntryAction, values: Readonly<EntryValues>) {
  if (action === 'login') {
    const response = await fetch('/YOUR_API/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: values['이메일'], password: values['비밀번호'] }),
    });
    if (!response.ok) throw new Error('이메일과 비밀번호를 다시 확인해주세요.');
    // 실제 응답 규격에 따라 인증 상태 갱신.
    return;
  }
  if (action === 'complete') {
    // values.goal, values.salesChannel 및 준비 상태를 저장하고 앱의 홈으로 이동.
    // 프로젝트 이름: values['프로젝트 이름 · 필수']
    // 작품 소개: values['작품 소개 · 필수']
    return;
  }
  // signup / checkEmail / resetPassword / kakao / naver / askCoach도 구현.
  // 구현되지 않은 기능을 성공 처리하지 않도록 예외를 반환.
  throw new Error('이 기능의 API를 연결해주세요.');
}

export default function EntryPage() {
  return <EntryFlow onAction={handleAction} />;
}
```

| action | 의미 / 주요 values |
| --- | --- |
| login | 이메일, 비밀번호, rememberMe |
| signup | 이름, 이메일, 비밀번호, 비밀번호 확인, 전화번호, termsAgreed |
| checkEmail | 이메일 |
| resetPassword | 이메일, 이름 |
| kakao / naver | 소셜 로그인 시작. 앱의 OAuth URL로 이동하도록 처리 |
| complete | goal, salesChannel, 프로젝트 이름 · 필수, 작품 소개 · 필수, 판매 경험 / 준비한 자료, 희망 일정 / 제약 조건 · 선택 |
| askCoach | coachQuestion. 코치의 실제 답변 렌더링은 앱의 채팅 상태와 연결하여 확장 |

onAction이 없으면 API 기능은 연결 안내를 표시합니다. 로그인 성공·이메일 확인·메일 발송을 흉내 내지 않습니다.
onAction Promise가 성공해야 로그인·회원가입 다음 화면 또는 재설정 안내로 이동합니다.
API 오류는 `throw new Error('안내문')`로 전달하면 오류 화면/메시지가 표시됩니다.
비밀번호는 메모리에만 유지하며 localStorage에 저장하지 않습니다. `rememberMe`는 API 연결 측에서 처리하세요.

## 4. 포함 화면 15개

| screen | Figma 노드 | 화면 |
| --- | --- | --- |
| login | 2262:1156 | 로그인 |
| signup | 2262:1185 | 회원가입 |
| signup_agreed | 2262:1217 | 약관 동의 상태 |
| goal | 2262:1250 | 목표 선택 |
| goal_selected | 2262:1269 | 온라인 판매 준비 |
| channel | 2262:1293 | 판매 방식 선택 |
| channel_selected | 2262:1314 | 판매 방식 확정 |
| setup | 2262:1337 | 준비 상태 입력 |
| brand_goal | 2262:1371 | 브랜드 정리 목표 |
| store_goal | 2262:1392 | 온라인 스토어 목표 |
| forgot | 2284:757 | 비밀번호 찾기 |
| reset_sent | 2284:758 | 재설정 안내 |
| login_error | 2284:759 | 로그인 오류 |
| signup_error | 2284:760 | 회원가입 확인 오류 |
| login_visible | 2284:761 | 비밀번호 표시 상태 |

Figma 원본: https://www.figma.com/design/z54s77c8TNSCyL7wZhNAG1/?node-id=2261-1156

## 5. 크기와 구현 범위

기준 캔버스는 원본과 같은 1920×1080입니다.
`fit` 기본값은 true이며 컨테이너가 좁으면 전체 디자인을 비율대로 축소합니다.
`fit={false}`이면 원본 크기로 가로 스크롤됩니다. 모바일 재배치용 반응형 디자인은 별도 작업이 필요합니다.

입력·비밀번호 표시·체크박스·목표/판매 방식 선택·화면 전환·코치 답변 복사·추천 질문 접기를 구현했습니다.
준비 상태의 초기 내용 및 코치 대화는 Figma의 예시입니다. 실제 사용자 데이터·AI 답변은 앱의 상태와 API에 연결해야 합니다.
프로젝트 홈 이후 화면은 요청한 섹션에 포함되지 않아 `complete` 이벤트로 전달합니다.
원본 화면 코드는 `src/screens/`, 공통 동작은 `src/interaction.tsx`, 흐름/API 경계는 `src/EntryFlow.tsx`에 있습니다.

## 6. 확인 결과

TypeScript 검사와 프로덕션 빌드 통과. 브라우저에서 15개 화면을 렌더링해 원본과 대조했습니다.
50개 SVG 파일, 55개 표시 위치의 로딩·비율·크기를 확인했고 런타임 오류가 없었습니다.
이메일/비밀번호 입력, 비밀번호 표시 전환, 로그인 유지 체크, API 미연결 안내,
목표 선택 → 판매 방식 선택 → 준비 상태 입력 흐름, 질문 빈값 안내를 확인했습니다.
실제 서버의 로그인·회원가입·OAuth·AI 응답은 API 연결 후 별도 확인이 필요합니다.
