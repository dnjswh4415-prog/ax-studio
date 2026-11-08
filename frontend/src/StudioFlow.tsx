'use client';
import { fieldKey, normalizeValues, isSensitiveField, projectValues } from './fields';
import { saveAxGoal } from './goalApi';
import { saveProduct } from './productApi';
import { useState, useRef, useLayoutEffect, useEffect, Suspense } from 'react';
import { screenRoutes, pageComponents, type StudioScreen } from './routing';
import manifest from './screen-manifest.json';
import defaults from './input-defaults.json';
import { StudioContext, type StudioValues, type StudioAction } from './interaction';
import './design.css';
import './interaction.css';
export type { StudioScreen } from './routing';
export type { StudioValues, StudioAction } from './interaction';
export interface StudioActionResult {
  message?: string;
  fields?: StudioValues;
  nextScreen?: StudioScreen;
  coachAnswer?: string;
}
export interface StudioFlowProps {
  initialScreen?: StudioScreen;
  screen?: StudioScreen;
  initialValues?: StudioValues;
  onScreenChange?: (screen: StudioScreen) => void;
  onValuesChange?: (values: Readonly<StudioValues>) => void;
  onAction?: (
    action: StudioAction,
    values: Readonly<StudioValues>,
    files?: readonly File[],
  ) => Promise<StudioActionResult | void> | StudioActionResult | void;
  /** Preserve the design proportions at narrower container widths. */
  fit?: boolean;
  /** Optional session draft key. No password or authentication data is persisted. */
  draftKey?: string;
}
const aliases: Record<string, string> = {
  home: 'plan',
  results: 'document',
  marketing: 'sns_channel',
  export_done: 'document_export',
  save: 'save_dialog',
  copied: 'copied_dialog',
  keypad: 'number_keypad',
  upgrade: 'feature_dialog',
};
const screenMeta = Object.fromEntries(manifest.map((m) => [m.key, m]));
const getDefaults = (screen: string): StudioValues =>
  normalizeValues((defaults as Record<string, StudioValues>)[screen] || {});
export default function StudioFlow({
  initialScreen = 'login',
  screen: controlled,
  initialValues = {},
  onScreenChange,
  onValuesChange,
  onAction,
  fit = true,
  draftKey = 'ax-studio-project-draft',
}: StudioFlowProps) {
  const [internal, setInternal] = useState<StudioScreen>(initialScreen);
  const screen = controlled ?? internal;
  const [values, setValues] = useState<StudioValues>({
    ...getDefaults(initialScreen),
    showPassword: initialScreen === 'login_visible',
    termsAgreed: initialScreen === 'signup_agreed',
    ...normalizeValues(initialValues),
    projectNameEdited:
      initialValues.projectName !== undefined ||
      initialValues['프로젝트 이름 · 필수'] !== undefined,
  });
  const [overlay, setOverlay] = useState<StudioScreen | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const goalSelectionPending = useRef(false);
  const productSavePending = useRef(false);
  const host = useRef<HTMLDivElement>(null),
    files = useRef<HTMLInputElement>(null);
  const [width, setWidth] = useState(1709);
  const meta = screenMeta[screen];
  const scale = fit ? Math.min(1, width / meta.width) : 1;
  useLayoutEffect(() => {
    if (!host.current) return;
    const el = host.current;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    onValuesChange?.(values);
  }, [values, onValuesChange]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 5500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    setValues((v) => ({
      ...getDefaults(screen),
      ...v,
      showPassword: screen === 'login_visible',
      ...(screen === 'signup_agreed' ? { termsAgreed: true } : {}),
    }));
  }, [screen]);
  useEffect(() => {
    const back = () => {
      const key = decodeURIComponent(location.hash.replace(/^#\//, ''));
      if (key in screenRoutes) setInternal(key as StudioScreen);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const setValue = (key: string, value: string | number | boolean) =>
    setValues((v) => ({
      ...v,
      [fieldKey(key)]: value,
      ...(fieldKey(key) === 'projectName' ? { projectNameEdited: true } : {}),
      ...(key === 'snsCount' ? { snsSlide: 1 } : {}),
    }));

  const navigate = (target: string, set?: StudioValues) => {
    target = aliases[target] || target;
    if (!(target in screenRoutes)) {
      setNotice('연결된 화면을 찾을 수 없어요.');
      return;
    }

    // 목표 선택 화면에서만 서버에 저장한다. 저장 중 재클릭은 무시한다.
    if (screen === 'goal' && (target === 'goal_selected' || target === 'brand_goal')) {
      if (goalSelectionPending.current) return;
      goalSelectionPending.current = true;
      setBusy(true);
      const goalType = target === 'goal_selected' ? 'ONLINE_FUNDING' : 'BRANDING';
      void saveAxGoal(goalType)
        .then(() => {
          // 저장 성공 후 기존 화면 전환 로직과 동일하게 처리한다.
          completeNavigation(target as StudioScreen, set);
        })
        .catch((error: unknown) => {
          setNotice(error instanceof Error ? error.message : '목표를 저장하지 못했어요.');
        })
        .finally(() => {
          goalSelectionPending.current = false;
          setBusy(false);
        });
      return;
    }
    // 상품기획 기본 정보 완료 -> 타깃 고객 화면: 저장 성공 후 이동.
    if (screen === 'product' && target === 'target') {
      if (productSavePending.current) return;
      const productName = String(values.productName ?? '').trim();
      const material = String(values.material ?? '').trim();
      if (!productName || !material) {
        setNotice('상품명과 소재를 입력해주세요.');
        return;
      }
      productSavePending.current = true;
      setBusy(true);
      void saveProduct({
        productName,
        material,
        productContents: String(values.productContents ?? ''),
        dimensions: String(values.dimensions ?? ''),
        usageInstructions: String(values.usageInstructions ?? ''),
        creativeIntent: String(values.creativeIntent ?? ''),
      }).then(() => {
        completeNavigation('target', set);
      }).catch((error: unknown) => {
        setNotice(error instanceof Error ? error.message : '상품 정보를 저장하지 못했습니다.');
      }).finally(() => {
        productSavePending.current = false;
        setBusy(false);
      });
      return;
    }
    if (goalSelectionPending.current || productSavePending.current) return;
    completeNavigation(target as StudioScreen, set);
  };

  const completeNavigation = (next: StudioScreen, set?: StudioValues) => {
    if (set) setValues((v) => ({ ...v, ...normalizeValues(set) }));
    if (screenMeta[next].overlay) {
      setOverlay(next);
      return;
    }
    if (next === 'goal_selected') setValue('goal', '온라인 판매');
    if (next === 'brand_goal') setValue('goal', '브랜드 정리');
    if (next === 'channel_selected') setValue('salesChannel', '펀딩 판매');
    if (next === 'store_goal') setValue('salesChannel', '온라인 스토어');
    setValues((v) => ({ ...getDefaults(next), ...v }));
    setOverlay(null);
    setInternal(next);
    onScreenChange?.(next);
    window.history.pushState({}, '', `#/${next}`);
  };

  const save = () => {
    const draft = projectValues(values);
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ savedAt: new Date().toISOString(), screen, values: draft }),
      );
      setOverlay('save_dialog');
    } catch {
      setNotice('이 브라우저에 저장할 수 없어요.');
      return;
    }
    if (onAction)
      void Promise.resolve(onAction('saveProject', draft)).catch(() =>
        setNotice('브라우저에는 저장했지만 서버 저장은 완료하지 못했어요.'),
      );
  };
  const execute = async (
    action: StudioAction,
    payload?: StudioValues,
    upload?: readonly File[],
  ) => {
    if (busy) return;
    if (action === 'uploadImages' && !upload) {
      files.current?.click();
      return;
    }
    const authActions = ['login', 'signup', 'checkEmail', 'resetPassword', 'kakao', 'naver'];
    const safeValues = authActions.includes(action)
      ? values
      : Object.fromEntries(Object.entries(values).filter(([key]) => !isSensitiveField(key)));
    const data = normalizeValues({ ...safeValues, ...payload });
    const email = String(data.email || '').trim();
    if (
      ['login', 'signup', 'checkEmail', 'resetPassword'].includes(action) &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setNotice('올바른 이메일을 입력해주세요.');
      return;
    }
    if (['login', 'signup'].includes(action) && !data.password) {
      setNotice('비밀번호를 입력해주세요.');
      return;
    }
    if (
      action === 'signup' &&
      (!data.name ||
        !data.phone ||
        data.password !== data.passwordConfirmation ||
        !data.termsAgreed)
    ) {
      navigate('signup_error');
      setNotice('필수 정보, 비밀번호 확인, 개인정보 동의를 확인해주세요.');
      return;
    }
    if (action === 'resetPassword' && !data.name) {
      setNotice('이름을 입력해주세요.');
      return;
    }
    if (action === 'askCoach' && !String(data.coachQuestion || '').trim()) {
      setNotice('질문을 입력해주세요.');
      return;
    }
    if (!onAction) {
      setNotice('현재 이 기능을 사용할 수 없어요. 잠시 후 다시 시도해주세요.');
      return;
    }
    setBusy(true);
    try {
      const result = await onAction(action, data, upload);
      const resultFields = result?.fields;
      if (resultFields) setValues((v) => ({ ...v, ...normalizeValues(resultFields) }));
      if (result?.coachAnswer) setValue('coachAnswer', result.coachAnswer);
      if (result?.message) setNotice(result.message);
      if (result?.nextScreen) navigate(result.nextScreen);
      else if (action === 'login' || action === 'signup') {
        setValues((v) => ({ ...v, password: '', passwordConfirmation: '' }));
        navigate('goal');
      } else if (action === 'resetPassword') navigate('reset_sent');
      else if (action === 'checkEmail') setNotice('이메일 확인이 완료되었어요.');
      else if (action === 'generateContent') navigate('sns_preview');
      else if (action === 'uploadImages') setNotice(`${upload?.length || 0}개 파일을 등록했어요.`);
    } catch (e) {
      if (action === 'login') navigate('login_error');
      if (action === 'signup') navigate('signup_error');
      setNotice(e instanceof Error ? e.message : '처리하지 못했어요. 다시 시도해주세요.');
    } finally {
      setBusy(false);
    }
  };
  const route = screenRoutes[screen];
  const Screen = pageComponents[route.page];
  const overlayRoute = overlay ? screenRoutes[overlay] : null;
  const Overlay = overlayRoute ? pageComponents[overlayRoute.page] : null;
  const popup = overlay ? screenMeta[overlay] : null;
  const context = {
    screen,
    values,
    setValue,
    navigate,
    action: (name: StudioAction, payload?: StudioValues) => void execute(name, payload),
    notice: setNotice,
    save,
    closeOverlay: () => setOverlay(null),
  };
  return (
    <StudioContext.Provider value={context}>
      <div
        ref={host}
        style={{ width: '100%', overflow: fit ? 'hidden' : 'auto', height: meta.height * scale }}
      >
        <main
          className="ax-entry-root"
          aria-busy={busy}
          style={{
            width: meta.width,
            height: meta.height,
            overflow: 'hidden',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              e.target instanceof HTMLInputElement &&
              e.target.type !== 'checkbox' &&
              [
                'login',
                'login_error',
                'signup',
                'signup_agreed',
                'signup_error',
                'forgot',
              ].includes(screen)
            ) {
              e.preventDefault();
              void execute(
                screen === 'forgot'
                  ? 'resetPassword'
                  : screen.startsWith('signup')
                    ? 'signup'
                    : 'login',
              );
            }
          }}
        >
          <Suspense fallback={null}>
            <Screen key={route.page} variant={route.variant} />
          </Suspense>
        </main>
      </div>
      {Overlay && popup && (
        <div
          className="ax-overlay-backdrop"
          onClick={() => setOverlay(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOverlay(null);
          }}
        >
          <section
            className="ax-entry-root ax-overlay-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={popup.name}
            style={{ width: popup.width, height: popup.height, maxWidth: '95vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <StudioContext.Provider value={{ ...context, screen: overlay! }}>
              <Suspense fallback={null}>
                <Overlay variant={overlayRoute!.variant} />
              </Suspense>
            </StudioContext.Provider>
          </section>
        </div>
      )}
      <input
        ref={files}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length)
            void execute('uploadImages', undefined, Array.from(e.target.files));
          e.target.value = '';
        }}
      />
      {notice && (
        <div className="ax-entry-notice" role="status">
          {notice}
        </div>
      )}
    </StudioContext.Provider>
  );
}
