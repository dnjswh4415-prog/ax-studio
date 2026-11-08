import { fieldKey } from './fields';
import { runInteraction, type StudioInteraction } from './actions';
import {
  createContext,
  useContext,
  Children,
  isValidElement,
  cloneElement,
  type ReactNode,
  type HTMLAttributes,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
} from 'react';
import { calculatePricing, pricingDefaults } from './pricing';
export type StudioValues = Record<string, string | number | boolean>;
export type StudioAction =
  | 'login'
  | 'signup'
  | 'checkEmail'
  | 'resetPassword'
  | 'kakao'
  | 'naver'
  | 'saveProject'
  | 'generateContent'
  | 'askCoach'
  | 'exportDocument'
  | 'shareProject'
  | 'uploadImages';
export interface StudioContextValue {
  screen: string;
  draftStatus?: 'idle' | 'saving' | 'saved' | 'error';
  values: StudioValues;
  setValue: (key: string, value: string | number | boolean) => void;
  navigate: (screen: string, set?: StudioValues) => void;
  action: (name: StudioAction, payload?: StudioValues) => void;
  notice: (text: string) => void;
  save: () => void;
  closeOverlay: () => void;
}
export const StudioContext = createContext<StudioContextValue | null>(null);
const CoachScope = createContext(false);
export function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((n) =>
      typeof n === 'string' || typeof n === 'number'
        ? String(n)
        : isValidElement<{ children?: ReactNode }>(n)
          ? textOf(n.props.children)
          : '',
    )
    .join('');
}
function readName(node: ReactNode): string {
  return isValidElement<{ 'data-name'?: string }>(node) ? node.props['data-name'] || '' : '';
}
function radioCount(node: ReactNode): number {
  return Children.toArray(node).reduce<number>(
    (s, n) =>
      s +
      (readName(n) === 'Radio Button'
        ? 1
        : isValidElement<{ children?: ReactNode }>(n)
          ? radioCount(n.props.children)
          : 0),
    0,
  );
}
function choice(
  name: string,
  text: string,
  c: StudioContextValue,
): { key: string; value: string } | undefined {
  if (/^(인스타그램|유튜브|네이버 블로그) 선택$/.test(name))
    return { key: 'snsChannel', value: name.replace(' 선택', '') };
  if (radioCountText(text, '3장', '5장', '7장'))
    return { key: 'snsCount', value: text.match(/[357]장/)![0] };
  if (text.includes('저장 유도')) return { key: 'snsGoal', value: '저장 유도' };
  if (text.includes('댓글 참여')) return { key: 'snsGoal', value: '댓글 참여' };
  if (text.includes('상품 보기') && text.length < 100)
    return { key: 'snsGoal', value: '상품 보기' };
  if (['sns_format', 'sns_format_variant_a', 'sns_format_variant_b'].includes(c.screen)) {
    for (const word of [
      '제품 소개 글',
      '카드뉴스',
      '브랜드 이야기',
      '사용 가이드',
      '릴스',
      '숏폼',
      '영상',
    ])
      if (text.includes(word)) return { key: 'snsFormat', value: word };
  }
  if (c.screen === 'sns_channel_variant')
    for (const word of ['인스타그램', '유튜브', '네이버 블로그', '틱톡'])
      if (text.includes(word)) return { key: 'snsChannel', value: word };
}
function radioCountText(text: string, ...labels: string[]) {
  return (
    labels.filter((l) => text.includes(l)).length === 1 && labels.some((l) => text.startsWith(l))
  );
}
function getHandler(name: string, text: string, c: StudioContextValue): (() => void) | undefined {
  text = text.trim();
  if (name.startsWith('action|')) {
    try {
      const a = JSON.parse(name.slice(7).replaceAll("'", '"')) as {
        to?: string;
        set?: StudioValues;
      };
      if (a.to) return () => (a.to === 'save' ? c.save() : c.navigate(a.to!, a.set));
    } catch {
      /* Handle only well-formed exported action data. */
    }
  }
  if (name === '3단계 / 홍보 및 SNS') return () => c.navigate('sns_channel');
  if (name.includes('비밀번호 보기'))
    return () => c.setValue('showPassword', !c.values.showPassword);
  if (name.includes('카카오') && name !== '소셜 로그인') return () => c.action('kakao');
  if (name.includes('네이버 로그인')) return () => c.action('naver');
  if (name === 'B / 로그인') return () => c.action('login');
  if (name === 'B / 회원가입') return () => c.action('signup');
  if (name === 'B / 중복확인') return () => c.action('checkEmail');
  if (name === 'B / 비밀번호 재설정') return () => c.action('resetPassword');
  if (text === '비밀번호를 잊으셨나요?') return () => c.navigate('forgot');
  if (name === '회원가입 링크') return () => c.navigate('signup');
  if (name === '로그인 링크' || text === '로그인 화면으로 돌아가기')
    return () => c.navigate('login');
  if (text === '이메일 다시 입력') return () => c.navigate('forgot');
  if (name === 'Button - 코치 답변 복사')
    return () => {
      const answer =
        document.querySelector('.ax-entry-root [data-name="Heading 3"]')?.parentElement
          ?.textContent || '';
      if (navigator.clipboard)
        void navigator.clipboard.writeText(answer).then(
          () => c.notice('답변을 복사했어요.'),
          () => c.notice('브라우저에서 복사를 허용해주세요.'),
        );
    };
  if (name === 'Button - 답변이 도움이 돼요')
    return () => {
      c.setValue('coachHelpful', !c.values.coachHelpful);
    };
  if (name === 'Button - 질문 보내기') return () => c.action('askCoach');
  if (name === 'Button - 이전 장')
    return () => c.setValue('snsSlide', Math.max(1, Number(c.values.snsSlide || 4) - 1));
  if (name === 'Button - 다음 장')
    return () =>
      c.setValue(
        'snsSlide',
        Math.min(
          Number(String(c.values.snsCount || '5').replace('장', '')),
          Number(c.values.snsSlide || 4) + 1,
        ),
      );
  if (/^Button - [1-7]장/.test(name))
    return () => c.setValue('snsSlide', Number(name.match(/[1-7]/)![0]));
  if (name.startsWith('그래프 탭 '))
    return () => c.setValue('pricingTab', name.replace('그래프 탭 ', ''));
  if (name === '동작 / 예시값 불러오기')
    return () => {
      Object.entries(pricingDefaults).forEach(([k, v]) => c.setValue(k, v));
      c.setValue('pricingDirty', true);
    };
  if (name === '동작 / 예상 손익 계산')
    return () => {
      const r = calculatePricing(c.values);
      if (r.sold > r.quantity) {
        c.notice('예상 판매 수량은 전체 제작 수량 이하로 입력해주세요.');
        return;
      }
      c.setValue('pricingDirty', true);
    };
  if (text === '프로젝트 홈' || text === '프로젝트 개요' || text === '작업 목록')
    return () => c.navigate('plan');
  if (text === '결과물 모음') return () => c.navigate('document');
  if (text === '성과 확인') return () => c.navigate('analytics');
  if (text === '임시 저장') return c.save;
  if (text === '공유') return () => c.navigate('share');
  if (text === 'PDF 미리보기') return () => c.navigate('document_preview');
  if (text === '구성 다시 확인') return () => c.navigate('document');
  if (text === '확인' && c.screen.endsWith('dialog')) return c.closeOverlay;
  if (text.includes('문서 다운로드') || text.includes('PDF 다운로드'))
    return () => c.action('exportDocument');
  if (text === '추천 질문 접기⌃' || text.startsWith('추천 질문 접기'))
    return () => c.setValue('questionsCollapsed', !c.values.questionsCollapsed);
  if (text === '추천 이유를 더 알고 싶어요' || text === '무엇을 준비하면 좋을까요?')
    return () => c.setValue('coachQuestion', text);
  if (text === '적용하기') return () => runInteraction({ type: 'applyRecommendation' }, c);
  if (text === '이전 단계') return () => runInteraction({ type: 'previous' }, c);
  if (
    (name === 'Button' || name === 'AX/Primary' || name === 'AX/Secondary') &&
    /계속하기|확정|완료|다음|초안 만들기/.test(text)
  )
    return () => {
      if (text.includes('초안 만들기')) c.action('generateContent', { kind: 'sns' });
      else runInteraction({ type: 'next' }, c);
    };
  if (
    (name === 'Button' || name.startsWith('동작')) &&
    /사진.*(등록|추가)|파일.*(선택|업로드)/.test(text)
  )
    return () => c.action('uploadImages');
  if (name === 'Button' && text.includes('링크 복사')) return () => c.action('shareProject');
}
type NodeProps = HTMLAttributes<HTMLDivElement> & {
  interaction?: StudioInteraction;
  'data-name'?: string;
  'data-node-id'?: string;
};
function replaceLast(children: ReactNode, value: ReactNode): ReactNode {
  const all = Children.toArray(children);
  const last = all.length - 1;
  return all.map((child, i) =>
    i === last && isValidElement<{ children?: ReactNode }>(child)
      ? cloneElement(child, {}, value)
      : child,
  );
}
export function DesignNode(props: NodeProps) {
  const c = useContext(StudioContext);
  const inCoach = useContext(CoachScope);
  const name = props['data-name'] || '';
  const raw = textOf(props.children).trim();
  let { children, style, interaction, ...rest } = props;
  let extra: CSSProperties = {};
  if (
    c &&
    name.startsWith('Input / ') &&
    !Children.toArray(children).some(
      (child) => isValidElement(child) && (child.type === 'input' || child.type === 'textarea'),
    )
  ) {
    const field = name.slice(8);
    const first = Children.toArray(children)[0];
    const cls = isValidElement<{ className?: string }>(first) ? first.props.className : '';
    const password = field.includes('비밀번호');
    const isAuth = [
      'login',
      'login_error',
      'login_visible',
      'signup',
      'signup_agreed',
      'signup_error',
      'forgot',
    ].includes(c.screen);
    const placeholder = raw;
    const initial = !isAuth || (c.screen === 'login_visible' && password) ? placeholder : '';
    children = (
      <>
        <input
          className={`${cls || ''} ax-native-input`}
          aria-label={field}
          name={field}
          type={
            password
              ? !c.values.showPassword
                ? 'password'
                : 'text'
              : field.includes('이메일')
                ? 'email'
                : field.includes('전화')
                  ? 'tel'
                  : 'text'
          }
          autoComplete={
            password
              ? c.screen.startsWith('signup')
                ? 'new-password'
                : 'current-password'
              : field === '이메일'
                ? 'email'
                : field === '이름'
                  ? 'name'
                  : 'off'
          }
          value={String(c.values[fieldKey(field)] ?? initial)}
          placeholder={initial ? undefined : placeholder}
          onChange={(e) => c.setValue(field, e.target.value)}
        />
        {Children.toArray(children).slice(1)}
      </>
    );
  }
  if (c && name === 'Text Area - AX 코치에게 질문')
    children = (
      <textarea
        className="ax-native-textarea"
        aria-label="AX 코치에게 질문"
        placeholder="AX 코치에게 무엇이든 물어보세요"
        value={String(c.values.coachQuestion || '')}
        onChange={(e) => c.setValue('coachQuestion', e.target.value)}
      />
    );
  if (c && c.screen === 'pricing') {
    const r = calculatePricing(c.values);
    const results: Record<string, number | null> = {
      '매출 + 배송비 수입': r.revenue,
      '총 지출': r.expenses,
      '예상 손익': r.profit,
      '손익분기 판매량': r.breakeven,
      '예상 판매량': r.sold,
      '전체 제작 수량': r.quantity,
    };
    if (Object.hasOwn(results, name))
      children = replaceLast(
        children,
        results[name] === null ? '계산 불가' : results[name]!.toLocaleString('ko-KR'),
      );
    if (c.values.pricingDirty) {
      if (name === '예상 판매량 비율') extra.width = `${r.salesRatio * 100}%`;
      if (name === '손익분기점 위치') extra.left = `${r.breakRatio * 100}%`;
      if (name === '손익분기점 상태')
        children = replaceLast(
          children,
          r.breakeven !== null && r.sold >= r.breakeven
            ? '손익분기점을 넘는 판매 계획이에요.'
            : '판매 수량이나 가격을 다시 확인해주세요.',
        );
    }
    if (
      name === '판매 계획 시각화 대시보드' &&
      c.values.pricingTab &&
      c.values.pricingTab !== 'breakeven'
    )
      children = replaceLast(
        children,
        <PricingChart tab={String(c.values.pricingTab)} values={c.values} />,
      );
  }
  if (c && inCoach && c.values.coachAnswer && name === 'Paragraph') {
    children = replaceLast(
      children,
      <p style={{ margin: 0, lineHeight: '26px', whiteSpace: 'pre-wrap' }}>
        {String(c.values.coachAnswer)}
      </p>,
    );
    extra.overflowY = 'auto';
  }
  const isChoice =
    c &&
    (((name === 'Radio Button' || radioCount(props.children) === 1) && raw.length < 200) ||
      /^(인스타그램|유튜브|네이버 블로그) 선택$/.test(name));
  const option = c && isChoice ? choice(name, raw, c) : undefined;
  const handler = c
    ? interaction
      ? () => runInteraction(interaction, c)
      : getHandler(name, raw, c)
    : undefined;
  const choose = option && c ? () => c.setValue(option.key, option.value) : undefined;
  const click = props.onClick ? undefined : choose || handler;
  if (
    c &&
    name === 'Container' &&
    c.values.questionsCollapsed &&
    raw === '추천 이유를 더 알고 싶어요무엇을 준비하면 좋을까요?'
  )
    return null;
  const node = (
    <div
      {...rest}
      style={{ ...style, ...extra }}
      data-ax-selected={
        option && c?.values[option.key] !== undefined
          ? c.values[option.key] === option.value
          : undefined
      }
      role={option ? 'radio' : click ? 'button' : rest.role}
      aria-checked={option ? c?.values[option.key] === option.value : undefined}
      tabIndex={click ? 0 : rest.tabIndex}
      onClick={
        !props.onClick && click
          ? (e) => {
              e.stopPropagation();
              click();
            }
          : rest.onClick
      }
      onKeyDown={
        !props.onClick && click
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                click();
              }
            }
          : rest.onKeyDown
      }
    >
      {children}
    </div>
  );
  return name === 'Sidebar - AX 코치 대화창' ? (
    <CoachScope.Provider value={true}>{node}</CoachScope.Provider>
  ) : (
    node
  );
}
export function DesignLink({
  interaction,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  'data-name'?: string;
  interaction?: StudioInteraction;
}) {
  const c = useContext(StudioContext);
  const click = c
    ? interaction
      ? () => runInteraction(interaction, c)
      : getHandler(props['data-name'] || '', textOf(props.children), c)
    : undefined;
  return (
    <a
      {...props}
      href={props.href || '#'}
      onClick={(e) => {
        if (props.onClick) {
          props.onClick(e);
          return;
        }
        if (click) {
          e.preventDefault();
          e.stopPropagation();
          click();
        } else if (!props.href) e.preventDefault();
      }}
    />
  );
}
export function DesignButton({
  interaction,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  interaction?: StudioInteraction;
  'data-name'?: string;
  'data-node-id'?: string;
}) {
  const c = useContext(StudioContext);
  const name = props['data-name'] || '';
  if (c && Object.hasOwn(pricingDefaults, name)) {
    const all = Children.toArray(props.children);
    const last = all.at(-1);
    const cls = isValidElement<{ className?: string }>(last) ? last.props.className : '';
    return (
      <div
        className={props.className}
        data-name={name}
        data-node-id={props['data-node-id']}
        style={props.style}
      >
        {all.slice(0, -1)}
        <input
          className={`${cls || ''} ax-number-input`}
          name={name}
          aria-label={name}
          inputMode="decimal"
          value={
            c.values[fieldKey(name)] !== undefined
              ? String(c.values[fieldKey(name)])
              : Number(pricingDefaults[name]).toLocaleString('ko-KR')
          }
          onChange={(e) => {
            if (/^[\d,.]*$/.test(e.target.value)) {
              c.setValue(name, e.target.value);
              c.setValue('pricingDirty', true);
            }
          }}
        />
      </div>
    );
  }
  const raw = textOf(props.children).trim();
  const option =
    c &&
    (name === 'Radio Button' ||
      radioCount(props.children) === 1 ||
      /^(인스타그램|유튜브|네이버 블로그) 선택$/.test(name))
      ? choice(name, raw, c)
      : undefined;
  const click =
    option && c
      ? () => c.setValue(option.key, option.value)
      : c
        ? interaction
          ? () => runInteraction(interaction, c)
          : getHandler(name, raw, c)
        : undefined;
  return (
    <button
      {...props}
      type={props.type || 'button'}
      role={option ? 'radio' : props.role}
      aria-checked={option ? c?.values[option.key] === option.value : undefined}
      data-ax-selected={
        option && c?.values[option.key] !== undefined
          ? c.values[option.key] === option.value
          : undefined
      }
      onClick={
        !props.onClick && click
          ? (e) => {
              e.stopPropagation();
              click();
            }
          : props.onClick
      }
    />
  );
}
export function DesignText(
  props: HTMLAttributes<HTMLParagraphElement> & { 'data-node-id'?: string; 'data-name'?: string },
) {
  const c = useContext(StudioContext);
  let children = props.children;
  const text = textOf(children).trim();
  const id = props['data-node-id'] || text;
  if (c && (text.startsWith('☐') || text.startsWith('☑'))) {
    const key = text.includes('로그인')
      ? 'rememberMe'
      : text.length === 1
        ? 'termsAgreed'
        : 'check:' + id;
    const checked = Boolean(
      c.values[key] ??
      (key === 'termsAgreed' ? c.screen === 'signup_agreed' : text.startsWith('☑')),
    );
    return (
      <p {...props}>
        <label className="ax-check-label">
          <input
            className="ax-checkbox"
            type="checkbox"
            aria-label={
              key === 'rememberMe'
                ? '로그인 상태 유지'
                : key === 'termsAgreed'
                  ? '개인정보 처리방침 동의'
                  : text.slice(1).trim()
            }
            checked={checked}
            onChange={(e) => c.setValue(key, e.target.checked)}
          />
          {text.slice(1).trim()}
        </label>
      </p>
    );
  }
  if (c) {
    if (
      c.values.snsChannel &&
      c.screen.startsWith('sns_') &&
      /^(인스타그램|유튜브|네이버 블로그)(으로|로) 계속하기$/.test(text)
    )
      children = withJosa(String(c.values.snsChannel)) + ' 계속하기';
    if (c.values.snsFormat && c.screen.startsWith('sns_format') && text.endsWith('로 계속하기'))
      children = withJosa(String(c.values.snsFormat)) + ' 계속하기';
    if (c.values.snsCount && c.screen === 'sns_settings' && text === '5장 구성·문구 초안 만들기')
      children = c.values.snsCount + ' 구성·문구 초안 만들기';
    if (c.values.snsSlide && c.screen === 'sns_settings' && text === '4 / 5장')
      children = c.values.snsSlide + ' / ' + (c.values.snsCount || '5장');
    const completed = Object.keys(c.values).filter(
      (k) => /^p[1-7]$/.test(k) && c.values[k] === '완료',
    ).length;
    if (completed && /^\d \/ 7단계 완료$/.test(text)) children = completed + ' / 7단계 완료';
    if (c.values.projectNameEdited && c.values.projectName && text === '시그니처 향수')
      children = c.values.projectName;
  }
  const click = c ? getHandler(props['data-name'] || '', text, c) : undefined;
  return (
    <p
      {...props}
      role={click ? 'button' : props.role}
      tabIndex={click ? 0 : props.tabIndex}
      onClick={
        !props.onClick && click
          ? (e) => {
              e.stopPropagation();
              click();
            }
          : props.onClick
      }
      onKeyDown={
        !props.onClick && click
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                click();
              }
            }
          : props.onKeyDown
      }
    >
      {children}
    </p>
  );
}
function PricingChart({ values, tab }: { values: StudioValues; tab: string }) {
  const r = calculatePricing(values);
  const items =
    tab === 'costs'
      ? [
          ['제작비', r.production],
          ['배송비', r.delivery],
          ['수수료', r.commission],
          ['고정비', r.fixed],
        ]
      : [
          ['매출·배송비 수입', r.revenue],
          ['총 지출', r.expenses],
          ['예상 손익', r.profit],
        ];
  const max = Math.max(1, ...items.map((x) => Math.abs(Number(x[1]))));
  return (
    <section
      className="ax-dynamic-chart"
      aria-label={tab === 'costs' ? '비용 구성' : '매출·비용·손익'}
    >
      <strong>{tab === 'costs' ? '비용 구성' : '매출·비용·손익'}</strong>
      {items.map(([name, value]) => (
        <div key={name} className="ax-chart-row">
          <span>{name}</span>
          <div>
            <i
              style={{
                width: `${(Math.abs(Number(value)) / max) * 100}%`,
                background: name === '예상 손익' ? '#149d78' : '#a6533b',
              }}
            />
          </div>
          <b>{Number(value).toLocaleString('ko-KR')}원</b>
        </div>
      ))}
    </section>
  );
}

function withJosa(value: string) {
  const code = value.charCodeAt(value.length - 1) - 0xac00;
  const last = code >= 0 && code <= 11171 ? code % 28 : 0;
  return value + (last !== 0 && last !== 8 ? '으로' : '로');
}
