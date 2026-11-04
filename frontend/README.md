# AX Studio · 전체 프런트엔드

2026-11-04 추가 리팩터링 버전입니다. 기존 67개 디자인 상태를 30개 페이지와 2종의 공통 팝업 컴포넌트로 구성했습니다.

2026-11-03 기준 Figma `z54s77c8TNSCyL7wZhNAG1` / `0:1`의 **00~10 전체 화면**을 React + TypeScript + 일반 CSS로 옮긴 실행용 프로젝트입니다.
디자인 레이어를 기반으로 변환한 코드입니다. Figma Make의 기존 소스 저장소를 내려받은 파일은 아닙니다.

## 포함 범위

| 단계 | 범위 | 화면 수 |
| --- | --- | ---: |
| 00 | 로그인·회원가입·비밀번호 찾기·목표·판매 방식·준비 상태 | 15 |
| 01 | 작업 안내 | 1 |
| 02 | 상품기획·타깃·사용 상황·수정안 | 6 |
| 03 | 브랜딩·이름·슬로건, 별도 배치된 이름 후보 화면 포함 | 11 |
| 04 | 홍보 및 SNS, 별도 배치된 형식·채널 시안 포함 | 7 |
| 05 | 판매 계획·손익 계산·그래프 | 1 |
| 06 | 제작·배송 | 1 |
| 07 | 소개 페이지·사진·PC/모바일 미리보기 | 8 |
| 08 | 문서 구성·미리보기·내보내기 | 3 |
| 09 | 공개 점검·공유·외부 링크·홍보 일정·FAQ·반응 | 10 |
| 10 | 공통 팝업·숫자 키패드 | 4 |
| 합계 | 본 화면 63개 + 공통 팝업 4개 | **67** |

페이지에 보이는 추가 시안도 별도 컴포넌트로 포함했습니다. 숨겨진 보관본·구현 안내판·UI 기준표·연결선은 화면으로 포함하지 않았습니다.
Figma의 실제 단계 표시와 사이드바를 유지했고, 확인용 화면 선택 메뉴는 추가하지 않았습니다.

## 실행

Node.js 22.12 이상을 사용합니다. 기존에 사용 중인 Node.js 24 환경에서도 실행할 수 있습니다.
새 폴더에 압축을 풀고 `ax-studio-frontend` 폴더에서 터미널을 엽니다. 기존 프로젝트에 적용할 때는 이전 버전의 `src/screens/`와 `src/screens.ts`를 새 구조로 교체하세요.

```bash
npm ci
npm run dev
```

표시된 로컬 주소를 열면 로그인부터 시작합니다.

```bash
npm run build
npm run preview
```

빌드는 타입 검사 후 `dist`에 배포 파일을 생성합니다. 화면별 코드를 나누어 필요한 화면을 불러옵니다.
컨테이너 안에서 개발 서버를 실행하는 경우 `npm run dev -- --host 0.0.0.0`으로 실행합니다.

## 기존 React 프런트에 붙이기

기존 프로젝트에 아래 항목을 한 폴더로 복사하세요. 예: `src/features/ax-studio/`

- `StudioFlow.tsx`, `interaction.tsx`, `actions.ts`, `fields.ts`, `workflow.ts`, `pricing.ts`
- `routing.ts`, `screen-manifest.json`, `input-defaults.json`
- `design.css`, `interaction.css`
- `pages/`, `components/`, `assets/`, `fonts/`

`main.tsx`, `index.html`, 이 패키지의 `package.json`은 독립 실행용입니다. 기존 프로젝트 설정을 덮어쓸 필요가 없습니다.

```tsx
import StudioFlow from './features/ax-studio/StudioFlow';

export default function App() {
  return <StudioFlow />;
}
```

진입 화면을 지정할 수 있습니다.

```tsx
<StudioFlow initialScreen="plan" />        // 작업 목록부터 시작
<StudioFlow initialScreen="sns_channel" /> // SNS 선택부터 시작
<StudioFlow initialScreen="pricing" />     // 판매 계획부터 시작
```

독립 실행 주소에 `?screen=pricing` 또는 `#/pricing`를 붙여도 해당 화면을 엽니다. 전체 screen 값은 `SCREEN_LIST.md`에 있습니다.
`StudioFlow`의 `screen`, `onScreenChange`를 기존 라우터와 연결하여 앱에서 화면 전환을 제어할 수 있습니다.

## 백엔드 연결

현재 프로젝트의 요청/응답 규격에 맞게 `onAction`을 연결합니다.
화면 이동·입력·선택·계산은 프런트에서 처리합니다. 로그인, AI 응답/생성, 서버 저장, 서버 파일 업로드, PDF 생성, 공유 링크 발급은 실제 서비스 API가 필요합니다.
연결 함수가 없는 서버 기능은 성공한 것처럼 처리하지 않습니다.

```tsx
import StudioFlow, {
  type StudioAction,
  type StudioValues,
  type StudioActionResult,
} from './features/ax-studio/StudioFlow';

async function handleAction(
  action: StudioAction,
  values: Readonly<StudioValues>,
  files?: readonly File[],
): Promise<StudioActionResult | void> {
  if (action === 'login') {
    // /YOUR_API/login은 실제 로그인 API로 교체합니다.
    const response = await fetch('/YOUR_API/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: values.email,
        password: values.password,
      }),
    });
    if (!response.ok) throw new Error('이메일과 비밀번호를 다시 확인해주세요.');
    // 응답 규격에 따라 앱의 인증 상태를 갱신합니다.
    return; // 성공 시 목표 선택으로 이동
  }

  if (action === 'askCoach') {
    // 여기서 실제 AI/백엔드 API 호출 후 답변을 반환합니다.
    // return { coachAnswer: result.answer };
  }

  if (action === 'generateContent') {
    // values.snsChannel, snsFormat, snsCount, snsGoal 등을 사용합니다.
    // 서버 결과를 앱의 데이터와 연결한 후 다음 화면을 지정할 수 있습니다.
    // return { fields: { generatedContent: result.text }, nextScreen: 'sns_preview' };
  }

  if (action === 'uploadImages') {
    // files를 FormData에 넣어 실제 이미지 저장 API에 업로드합니다.
    // 저장된 URL을 앱의 이미지 상태/화면에 연결하세요.
  }

  // 아직 연결하지 않은 기능을 성공 처리하지 않도록 예외를 반환합니다.
  throw new Error('현재 이 기능을 사용할 수 없어요.');
}

export default function EntryPage() {
  return <StudioFlow onAction={handleAction} />;
}
```

| action | 연결할 기능 |
| --- | --- |
| login / signup | 로그인·회원가입 |
| checkEmail / resetPassword | 이메일 중복 확인·비밀번호 재설정 |
| kakao / naver | 앱의 OAuth 시작 URL로 이동 |
| saveProject | 서버에 프로젝트 저장. 브라우저 임시 저장과 별도 |
| askCoach | `coachQuestion`으로 질문. `coachAnswer`를 반환하면 코치 답변 영역에 표시 |
| generateContent | SNS 생성 API. 채널·형식·장수·목적을 전달 |
| uploadImages | 선택한 `File[]`를 서버에 업로드 |
| exportDocument | 실제 PDF 생성/다운로드 |
| shareProject | 실제 공유 링크 발급/복사 |

성공 결과는 `{ message?, fields?, nextScreen?, coachAnswer? }`를 반환할 수 있습니다.
실패는 `throw new Error('사용자에게 보여줄 안내문')`으로 전달합니다.
`onValuesChange`로 입력값을 앱 상태에 동기화하고 `initialValues`로 기존 프로젝트를 불러올 수 있습니다.
변경한 입력값은 단계 이동 중 유지됩니다. 비밀번호는 저장용 초안이나 업무/AI 콜백에 포함하지 않습니다.

## 입력 데이터 키와 이전 버전 호환

`onAction`, `onValuesChange`로 전달하는 값은 화면 문구와 독립된 고정 키를 사용합니다.

| 화면 필드 | 데이터 키 |
| --- | --- |
| 이메일 / 비밀번호 / 비밀번호 확인 | `email` / `password` / `passwordConfirmation` |
| 이름 / 전화번호 | `name` / `phone` |
| 프로젝트 이름 / 작품 소개 | `projectName` / `projectDescription` |
| 상품명 / 소재 | `productName` / `material` |
| 타깃 고객 / 사용 상황 / 차별점 | `targetCustomer` / `useCase` / `differentiation` |
| 브랜드명 / 슬로건 / 말투 | `brandName` / `slogan` / `brandTone` |
| 개당 원가 / 제작 수량 / 예상 판매 수량 | `unitCost` / `productionQuantity` / `expectedSales` |
| 개당 판매 가격 / 고정비 / 수수료 | `unitPrice` / `fixedCost` / `salesFeePercent` |
| 소개 제목 / 소개 내용 | `storyTitle` / `storyBody` |

전체 대응표는 `src/fields.ts`의 `fieldKeys`에 있습니다.
`initialValues`, API 결과의 `fields`에는 기존 한글 키도 넘길 수 있고 내부에서 변환합니다. 두 키가 함께 있으면 고정 키를 우선합니다.
**이전 버전 콜백에서 `values['이메일']`처럼 읽었다면 `values.email`로 변경하세요.**
화면의 라벨·입력 접근성 이름·예시 디자인은 그대로 유지합니다.

## 구현한 프런트 동작

- 디자인의 단계/화면 이동, 브라우저 뒤로 가기
- 로그인·회원가입 폼, 기본 필수값 검증, 비밀번호 표시, 동의/로그인 유지 체크
- 프로젝트·상품·브랜딩·소개 문구 등 입력 필드
- SNS 채널/형식/장수/목적 선택, 선택 상태와 일부 버튼 문구 갱신
- 코치 입력·질문 보내기 콜백, 답변 표시, 복사, 추천 질문 접기
- 판매 계획 숫자 입력, 매출·비용·손익·손익분기점 계산, 그래프 전환
- 임시 저장: 브라우저 localStorage에 초안 저장. 서버 저장은 `saveProject` 콜백
- 사진 선택창 및 업로드 콜백, 공통 팝업 표시

Figma 안의 고정 예시 문구, 사진, 프로젝트명, 분석 수치, SNS 생성 예시 등은 초기 표시용으로 남아 있습니다.
상품명이 바뀔 때 모든 결과 문구가 자동 재작성되지는 않습니다. 생성 결과·실사용 데이터·파일 URL은 기존 앱 상태와 API 규격에 맞춰 연결해야 합니다.
숫자 키패드는 공통 화면 컴포넌트로 포함되어 있으며, 판매 계획에서는 키보드로 직접 입력할 수 있습니다.
영상 제작·외부 SNS 게시·실제 펀딩 등록·결제·실시간 분석은 이 패키지에 구현된 서버 기능이 아닙니다.

## 레이아웃과 스타일

현재 본 화면 기준은 대체로 **1709×901**이며, 일부 별도 시안은 1920×1080입니다. 각 원본 크기는 manifest에 기록했습니다.
기본 `fit={true}`는 컨테이너가 좁을 때 원본 비율로 축소합니다. `fit={false}`는 원본 크기를 유지합니다.
휴대폰 폭에 맞춰 요소를 재배치하는 별도 반응형 레이아웃은 포함하지 않습니다. PC/모바일 미리보기 화면 자체는 모두 포함합니다.
스크롤이 필요한 작업 영역은 원본 레이어 구조를 따릅니다.

일반 CSS로 작성했으며 Tailwind는 필요하지 않습니다. 스타일은 `.ax-entry-root` 안으로 제한했습니다.
동일한 내용의 원본 자산을 묶어 64개 로컬 파일로 정리했고 임시 Figma 자산 URL을 실행 코드에 남기지 않았습니다.
Noto Sans KR, Pretendard 웹폰트와 각 라이선스는 `src/fonts/`에 포함했습니다.

Next.js에서 옮겨 쓸 경우 클라이언트 컴포넌트에서 `StudioFlow`를 가져옵니다. 프로젝트 규칙에 따라 CSS import를 루트 layout으로 옮길 수 있습니다.
Next.js의 SVG import가 문자열 URL이 아닌 객체를 반환하는 설정이라면, 자산을 `public/ax-studio/assets`에 복사하고 화면 import를 해당 경로의 문자열 URL로 바꾸거나 URL import용 번들러 설정을 사용하세요.

## 파일 위치

| 파일 | 역할 |
| --- | --- |
| src/pages/ | 업무 페이지 컴포넌트 30개 |
| src/components/ | 사이드바, 헤더, 단계바, 코치, 폼 필드, 버튼과 팝업 |
| src/routing.ts | 기존 상태 키 67개를 페이지와 표시 상태에 연결 |
| src/StudioFlow.tsx | 화면 흐름·API 경계·임시 저장·팝업 |
| src/interaction.tsx | 입력·버튼·선택 동작과 공통 렌더링 |
| src/actions.ts | 표시 문구와 독립된 버튼 동작, 다음·이전 단계 흐름 |
| src/fields.ts | 입력 데이터 키와 이전 한글 키 호환, 민감 정보 필터 |
| src/workflow.ts | 공통 7단계 이름과 기본 이동 경로 |
| src/pricing.ts | 손익 계산 공식 |
| src/design.css | 디자인 스타일 |
| src/interaction.css | 입력·선택·동적 그래프 스타일 |
| src/screen-manifest.json | 화면 이름·Figma 노드·원본 크기 |
| src/input-defaults.json | 디자인의 입력 예시 값 |
| src/assets/ | 원본 이미지·아이콘 |

원본: https://www.figma.com/design/z54s77c8TNSCyL7wZhNAG1/?node-id=0-1

## 추가 리팩터링 내용

- 코치·헤더·사이드바·페이지 설정의 반복값을 공통 기본값과 상태별 변경값으로 분리했습니다.
- 단계바는 7단계 정의와 현재 단계별 설정으로 렌더링하며, 원본 시안의 스타일·이동 경로 차이는 유지했습니다.
- 주요 버튼에는 `interaction`을 명시하고, 외부 `onClick`이 있으면 해당 이벤트를 우선합니다.
- 목표·타깃·브랜딩 폼·코치의 일부 포괄적인 속성 이름을 의미 있는 이름으로 바꿨습니다.
- 생성된 스타일 클래스와 일부 세부 디자인 분기의 내부 속성은 남아 있습니다. 라디오 선택과 일부 원본 레이어 동작에는 기존 어댑터를 유지합니다.
- API 데이터 키를 정리하고, 예전 키 입력을 변환하는 호환 계층을 추가했습니다.

```bash
npm test
npm run build
```

`tests/core.test.cjs`는 입력 키 호환·민감 정보 제외·손익 계산·버튼 동작을 확인합니다. 브라우저에서 화면 흐름과 67개 상태의 렌더링도 별도로 확인했습니다.

## 확인 결과

67개 디자인 상태의 렌더링을 이전 버전과 비교했습니다. 타입 검사와 프로덕션 빌드, 로그인·목표 설정, 손익 계산, 임시 저장, SNS 선택 및 코치 콜백 테스트를 통과했습니다. 인증과 AI는 테스트용 응답으로 확인했습니다.
