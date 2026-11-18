'use client';
import { fieldKey, normalizeValues, isSensitiveField, projectValues } from './fields';
import { saveAxGoal } from './goalApi';
import { saveSalesPlanDraft, type SalesPlanInputs } from './salesPlanApi';
import { saveProduct } from './productApi';
import { validateProductData } from './productValidation';
import { getOrGenerateTargetSuggestions } from './targetAiApi';
import { saveBranding, loadBranding, type BrandingConcept } from './brandingApi';
import { saveAxDraft, loadAxDraft } from './draftApi';
import { activeProjectId, clearActiveProject, selectActiveProject, listAxProjects, loadSavedWorkspace, saveProductTarget, type AxProjectSummary } from './workspaceApi';
import { BrandingDecision } from './components/BrandingDecision';
import { handleAXPageClick, type DraftStatus } from './components/AXPageFixes';
import { useCoachChat } from './useCoachChat';
import { currentCoachWriting } from './coachWriting';
import { GlobalStageBar } from './components/StageProgress';
import { workflowSteps, workflowStepForScreen, type WorkflowStep } from './workflow';
import { workflowStatus } from './workflowStatus';
import { useState, useRef, useLayoutEffect, useEffect, Suspense } from 'react';
import { screenRoutes, pageComponents, type StudioScreen } from './routing';
import './ax-layout-fixes.css';
import './setup-ui-fixes.css';
import manifest from './screen-manifest.json';
import defaults from './input-defaults.json';
import { StudioContext, type StudioValues, type StudioAction } from './interaction';
import './design.css';
import './interaction.css';
import './ax-layout-fixes.css';
export type { StudioScreen } from './routing';
export type { StudioValues, StudioAction } from './interaction';
export interface StudioActionResult {
  message?: string;
  fields?: StudioValues;
  nextScreen?: StudioScreen;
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
  goal: 'channel',
  goal_selected: 'channel',
  brand_goal: 'channel',
  results: 'document',
  marketing: 'sns_channel',
  sns_format: 'sns_youtube',
  sns_settings: 'sns_youtube',
  sns_preview: 'sns_youtube',
  sns_format_variant_a: 'sns_youtube',
  sns_format_variant_b: 'sns_youtube',
  export_done: 'document_export',
  save: 'save_dialog',
  copied: 'copied_dialog',
  keypad: 'number_keypad',
  upgrade: 'feature_dialog',
};
const screenMeta = Object.fromEntries(manifest.map((m) => [m.key, m]));
// Figma example copy is display-only. Never hydrate real user data from design samples.
const getDefaults = (_screen: string): StudioValues => ({});
const coachSamples = normalizeValues(Object.assign({}, ...Object.values(defaults)));
export default function StudioFlow({
  initialScreen = 'landing',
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
  const [draftStatus, setDraftStatus] = useState<DraftStatus>('idle');
  const [restoring, setRestoring] = useState(false);
  const projectId = activeProjectId();
  const [coachProject, setCoachProject] = useState<Pick<AxProjectSummary, 'id' | 'title'> | null>(null);
  const chat = useCoachChat(restoring ? null : projectId, sessionStorage.getItem('ax_access_token'));
  const [showBrandingDecision, setShowBrandingDecision] = useState(false);
  const targetSavePending = useRef(false);
  const brandingSavePending = useRef(false);
  const draftRevision = useRef(0);
  const goalSelectionPending = useRef(false);
  const productSavePending = useRef(false);
  const host = useRef<HTMLDivElement>(null),
    files = useRef<HTMLInputElement>(null);
  const [width, setWidth] = useState(1709);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: window.devicePixelRatio || 1,
  }));
  // 브라우저 Ctrl +/- 확대 시 CSS viewport는 작아지고 DPR은 증가합니다.
  // 초기 DPR을 기준으로 보정해 Figma 화면 자동 맞춤이 브라우저 확대를 상쇄하지 않게 합니다.
  const initialDpr = useRef(window.devicePixelRatio || 1);
  const meta = screenMeta[screen];
  const zoomRatio = viewport.dpr / initialDpr.current;
  const usableWidth = Math.min(width, viewport.width);
  const scale = fit
    ? Math.max(0.1, Math.min(
        usableWidth * zoomRatio / meta.width,
        Math.max(120, viewport.height - 8) * zoomRatio / meta.height,
      ))
    : 1;
  // 기본 확대는 화면 높이 안에서 제한하고, 빈 가로 공간은 작업 영역으로 분배합니다.
  // 사이드바 폭(200px)은 그대로 두고 AX 코치가 오른쪽 끝에 붙도록 합니다.
  const extraDesignWidth = fit ? Math.max(0, usableWidth / scale - meta.width) : 0;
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
    const onResize = () => setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
    });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useEffect(() => {
    onValuesChange?.(values);
  }, [values, onValuesChange]);
  useEffect(() => {
    if (!projectId || coachProject?.id === projectId) return;
    let active = true;
    void listAxProjects().then((projects) => {
      if (active) setCoachProject(projects.find((project) => project.id === projectId) ?? null);
    }).catch(() => { /* Existing project chooser handles list errors. */ });
    return () => { active = false; };
  }, [projectId, coachProject?.id]);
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
      // Browser History API: /goal, /plan 등 일반 경로에서 화면을 복원합니다.
      const key = decodeURIComponent(window.location.pathname.replace(/^\/+|\/+$/g, '')) || 'landing';
      if (key in screenRoutes) {
        const step = workflowStepForScreen(key);
        const state = workflowStatus(values);
        const order = Object.keys(workflowSteps) as WorkflowStep[];
        const blocked = step && order.slice(0, order.indexOf(step)).some(s => state[s] === 'pending');
        if (blocked) {
          setNotice('앞 단계를 먼저 완료해주세요. 이전 단계의 정보를 바탕으로 AI가 작업해요.');
          window.history.replaceState({}, '', '/plan');
          setInternal('plan');
          return;
        }
        setInternal(key as StudioScreen);
      }
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [values]);
  const setValue = (key: string, value: string | number | boolean) => {
    const canonical = fieldKey(key);
    if (values[canonical] === value) return; // hydration of an unchanged saved value is not an edit
    if (key !== 'coachQuestion') {
      draftRevision.current += 1;
      setDraftStatus('idle');
    }
    // Editing a confirmed earlier stage invalidates its dependent results.
    // Users can re-confirm in sequence; stale AI outputs must not count as completion.
    const productFields = ['productName','material','productContents','dimensions',
      'usageInstructions','creativeIntent','targetCustomer','useCase','differentiation'];
    const brandFields = ['brandName','slogan','tone','brandTone','brandingConcept'];
    const priceFields = ['unitCost','productionQuantity','expectedSales','unitPrice',
      'shippingCost','shippingCharged','fixedCost','salesFeePercent'];
    const shippingFields = ['shippingDailyCapacity','shippingBufferDays','shippingPackingDays',
      'shippingSampleCount','shippingDefectCount','shippingStartDate','productionMethod'];
    const changed = productFields.includes(canonical)
      ? { p1:'',p2:'',p4:'',p5:'',p3:'',brandingDirty:'YES' }
      : brandFields.includes(canonical)
        ? { p2:'',p4:'',p5:'',p3:'',brandingDirty:'YES' }
        : priceFields.includes(canonical) ? { p4:'',p5:'',p3:'' }
        : shippingFields.includes(canonical) ? { p5:'',p3:'' }
        : ['youtubeTitle','youtubeDescription','youtubeTags','youtubePrivacy',
            'youtubeTopic','youtubeObjective'].includes(canonical) ? { p3:'' } : {};
    setValues((v) => ({
      ...v,
      ...changed,
      [canonical]: value,
      ...(canonical === 'projectName' ? { projectNameEdited: true } : {}),
      ...(key === 'snsCount' ? { snsSlide: 1 } : {}),
    }));
  };

  const navigate = (target: string, set?: StudioValues) => {
    target = aliases[target] || target;
    if (!(target in screenRoutes)) {
      setNotice('연결된 화면을 찾을 수 없어요.');
      return;
    }

    // Do not let a stage jump use placeholder data from an unfinished predecessor.
    const desiredStep = workflowStepForScreen(target);
    if (desiredStep) {
      const order = Object.keys(workflowSteps) as WorkflowStep[];
      const status = workflowStatus({ ...values, ...normalizeValues(set ?? {}) });
      const previousIncomplete = order.slice(0, order.indexOf(desiredStep))
        .find(step => status[step] === 'pending');
      const fromProductTargetToBrand = desiredStep === 'brand' &&
        ['target', 'target_applied', 'target_proposal', 'target_edit', 'target_revised'].includes(screen);
      const confirmingEditedBrand = desiredStep === 'pricing' &&
        screen.startsWith('naming') && target === 'pricing';
      if (previousIncomplete && !fromProductTargetToBrand && !confirmingEditedBrand) {
        setNotice(`${workflowSteps[previousIncomplete].label} 단계를 먼저 완료해주세요. 이후 단계는 확정된 정보를 활용합니다.`);
        return;
      }
    }

    // 목표 선택 화면에서만 서버에 저장한다. 저장 중 재클릭은 무시한다.
    if ((screen === 'channel' && (target === 'channel_selected' || target === 'store_goal')) ||
        (screen === 'goal' && (target === 'goal_selected' || target === 'brand_goal'))) {
      if (goalSelectionPending.current) return;
      goalSelectionPending.current = true;
      setBusy(true);
      const goalType = target === 'brand_goal' ? 'BRANDING' : 'ONLINE_FUNDING';
      const salesChannel = target === 'store_goal' ? 'ONLINE_STORE' :
        target === 'channel_selected' ? 'FUNDING' : undefined;
      void saveAxGoal(goalType, salesChannel)
        .then(() => {
          // 판매 방법을 저장하고 바로 준비 정보 입력 단계로 진입한다.
          completeNavigation(salesChannel ? 'setup' : target as StudioScreen,
            { ...set, ...(salesChannel ? { salesChannel: salesChannel === 'FUNDING' ? '펀딩 판매' : '온라인 스토어', goal: '온라인 판매' } : {}) });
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
    // The two product actions share strict validation and must persist real DB values.
    // Save -> target (2/3). AI review -> target_applied with current DB-based suggestions.
    if (screen === 'product' && (target === 'target' || target === 'target_applied')) {
      if (productSavePending.current) return;
      const check = validateProductData(values);
      if (!check.ok) {
        setNotice(check.message);
        // Show the first missing field instead of silently moving to another page.
        const firstInputName: Record<string, string> = {
          productName: '상품명 · 필수', material: '소재 · 필수',
          productContents: '상품 구성', dimensions: '크기',
          usageInstructions: '사용 방법', creativeIntent: '작품에 담은 의도',
        };
        const first = firstInputName[check.firstKey];
        document.querySelectorAll<HTMLInputElement>('input.ax-native-input').forEach(input => {
          if (input.name === first) input.focus();
        });
        return;
      }
      const revision = draftRevision.current;
      const to = target as StudioScreen;
      const snapshot = projectValues(values);
      productSavePending.current = true;
      setBusy(true);
      setDraftStatus('saving');
      void (async () => {
        await saveProduct(check.data);
        if (to === 'target_applied') {
          // AI reads ax_product_details from MySQL; never the sample text in the UI.
          await getOrGenerateTargetSuggestions();
        }
        // Commit the next screen only after successful AI generation (if requested).
        await saveAxDraft(to, snapshot);
        if (draftRevision.current !== revision) {
          setDraftStatus('idle');
          setNotice('저장 중 내용이 변경되었습니다. 최신 내용으로 다시 저장해주세요.');
          return;
        }
        setDraftStatus('saved');
        completeNavigation(to, set);
      })().catch((error: unknown) => {
        setDraftStatus('error');
        setNotice(error instanceof Error ? error.message : '상품 정보를 저장하지 못했습니다.');
      }).finally(() => {
        productSavePending.current = false;
        setBusy(false);
      });
      return;
    }
    // 타깃 확정: 저장 성공 후에만 브랜딩 단계로 이동한다.
    const finishingTarget = ['target_edit', 'target_revised', 'target_applied', 'target_proposal'].includes(screen)
      && ['target_revised', 'brand', 'brand_a', 'brand_b'].includes(target);
    if (finishingTarget) {
      if (targetSavePending.current) return;
      const targetCustomer = String(values.targetCustomer ?? '').trim();
      const useCase = String(values.useCase ?? '').trim();
      const differentiation = String(values.differentiation ?? '').trim();
      if (!targetCustomer || !useCase || !differentiation) {
        setNotice('타깃 고객, 사용 상황, 차별점을 모두 작성해주세요.');
        return;
      }
      targetSavePending.current = true;
      setBusy(true);
      void saveProductTarget({ targetCustomer, useCase, differentiation })
        .then(() => completeNavigation(target as StudioScreen, set))
        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : '타깃 저장에 실패했어요.'))
        .finally(() => { targetSavePending.current = false; setBusy(false); });
      return;
    }
    // 2단계 콘셉트 카드 A/B: 선택 즉시 DB 저장 후 화면 전환.
    if (screen === 'brand' && (target === 'brand_a' || target === 'brand_b')) {
      if (brandingSavePending.current) return;
      const conceptCode: BrandingConcept = target === 'brand_a' ? 'A' : 'B';
      brandingSavePending.current = true;
      setBusy(true);
      void saveBranding({ conceptCode, status: 'CONCEPT_SELECTED' })
        .then(() => {
          setValues(v => ({
            ...v,
            brandingConcept: conceptCode,
            brandName: '', slogan: '', tone: '',
            brandingDirty: 'YES', p2: '', p4: '', p5: '', p3: '',
          }));
          completeNavigation(target as StudioScreen, set);
        })
        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : '브랜딩 선택 저장에 실패했습니다.'))
        .finally(() => { brandingSavePending.current = false; setBusy(false); });
      return;
    }
    // 최종 브랜드 확정: 이름/슬로건을 DB에 저장한 후 3단계 판매 계획으로 이동.
    if (screen.startsWith('naming') && target === 'pricing') {
      if (brandingSavePending.current) return;
      const brandName = String(set?.brandName ?? values.brandName ?? '').trim();
      const conceptCode: BrandingConcept = values.brandingConcept === 'B' || screen === 'naming_b' ? 'B' : 'A';
      // 하드코딩된 예시 슬로건을 사용하지 않습니다. AI 추천 또는 사용자 입력만 확정합니다.
      const slogan = String(set?.slogan ?? values.slogan ?? '').trim();
      const tone = String(set?.tone ?? values.tone ?? '').trim();
      if (!brandName || !slogan) {
        setNotice('브랜드명과 슬로건을 입력해주세요.');
        return;
      }
      brandingSavePending.current = true;
      setBusy(true);
      void saveBranding({ conceptCode, brandName, slogan, tone, status: 'CONFIRMED' })
        .then(async () => {
          const confirmedValues = {
            ...values, ...set, brandName, slogan, tone,
            brandingConcept: conceptCode, p2: '완료', brandingDirty: 'NO',
          };
          // Persist the re-confirmation so a subsequent reload cannot revive a stale dirty flag.
          await saveAxDraft('pricing', projectValues(confirmedValues));
          completeNavigation('pricing', confirmedValues);
        })
        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : '브랜딩 확정 저장에 실패했습니다.'))
        .finally(() => { brandingSavePending.current = false; setBusy(false); });
      return;
    }
    if (targetSavePending.current || brandingSavePending.current) return;
    if (goalSelectionPending.current || productSavePending.current) return;
    completeNavigation(target as StudioScreen, set);
  };

  const completeNavigation = (next: StudioScreen, set?: StudioValues, bypassBrandingQuestion = false) => {
    // 상품기획 확정 후 기존 브랜딩 보유 시 3단계 판매 계획으로, 미보유 시 2단계 브랜딩으로 이동.
    if (!bypassBrandingQuestion && next === 'brand' &&
        ['target', 'target_applied', 'target_proposal', 'target_edit', 'target_revised'].includes(screen)) {
      setShowBrandingDecision(true);
      return;
    }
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
    window.history.pushState({}, '', next === 'landing' ? '/' : `/${next}`);
  };

  const chooseBranding = async (hasBrand: boolean) => {
    const nextScreen: StudioScreen = hasBrand ? 'pricing' : 'brand';
    const brandingExists = hasBrand ? 'YES' : 'NO';
    const nextValues: StudioValues = {
      ...values,
      brandingExists,
      status: hasBrand ? '상품기획 완료 · 기존 브랜딩 보유' : '상품기획 완료 · 브랜딩 준비 중',
      next: hasBrand ? '판매 가격과 예상 수익을 계획해요' : '브랜드 콘셉트와 이름을 정해요',
      p1: '완료',
      ...(hasBrand ? { p2: '보유 · 생략' } : { p2: '진행 중' }),
    };
    // 결정 내용을 기존 임시저장 DB에 보관하여 이어하기에서도 경로가 복원됩니다.
    await saveAxDraft(nextScreen, projectValues(nextValues));
    setValues(nextValues);
    setDraftStatus('saved');
    setShowBrandingDecision(false);
    completeNavigation(nextScreen, undefined, true);
  };

  const beginNewProject = () => {
    try { clearActiveProject(); }
    catch (e) { setNotice(e instanceof Error ? e.message : '로그인 상태를 확인해주세요.'); return; }
    setCoachProject(null);
    setShowBrandingDecision(false);
    setDraftStatus('idle');
    setValues({ goal: '온라인 판매', projectNameEdited: false });
    setInternal('channel');
    onScreenChange?.('channel');
    window.history.pushState({}, '', '/channel');
  };

  const continueProject = async (project: Pick<AxProjectSummary, 'id' | 'title' | 'lastScreen' | 'goalType' | 'fullyCompleted'>, target?: string) => {
    if (restoring) return;
    setRestoring(true);
    try {
      // 정식 저장된 브랜딩 정보도 이어하기에서 복원합니다.
      const [persisted, brand, snapshot] = await Promise.all([
        loadSavedWorkspace(project.id), loadBranding(project.id), loadAxDraft(project.id),
      ]);
      const brandValues: StudioValues = brand ? {
        brandingConcept: brand.conceptCode,
        ...(brand.brandName ? { brandName: brand.brandName } : {}),
        ...(brand.slogan ? { slogan: brand.slogan } : {}),
        ...(brand.tone ? { tone: brand.tone } : {}),
      } : {};
      // 임시저장은 최신 미확정 변경사항이므로 정식 데이터보다 나중에 덮어씌운다.
      const recovered = { ...persisted, ...projectValues(snapshot?.values ?? {}), ...brandValues };
      // Legacy drafts may contain exported Figma sample copy. Ignore exact demo values.
      for (const [sampleKey, sampleValue] of Object.entries(coachSamples)) {
        if (recovered[sampleKey] === sampleValue) delete recovered[sampleKey];
      }
      // Completed projects open at the editable stage list, not a locked result screen.
      const savedStatus = workflowStatus(recovered);
      const finished = project.fullyCompleted === true ||
        (['product','brand','pricing','shipping','sns_channel'] as WorkflowStep[])
          .every(step => savedStatus[step] !== 'pending');
      const current = target || (finished ? 'plan' : snapshot?.screen || project.lastScreen || 'setup');
      const normalizedScreen = aliases[current] || current;
      let safeScreen: StudioScreen = normalizedScreen in screenRoutes && !screenMeta[normalizedScreen]?.overlay
        ? normalizedScreen as StudioScreen : 'plan';
      const requestedStep = workflowStepForScreen(safeScreen);
      if (requestedStep) {
        const status = workflowStatus(recovered);
        const order = Object.keys(workflowSteps) as WorkflowStep[];
        const preceding = order.slice(0, order.indexOf(requestedStep));
        if (preceding.some(step => status[step] === 'pending')) {
          safeScreen = workflowSteps[preceding.find(step => status[step] === 'pending')!].screen;
        }
      }
      selectActiveProject(project.id);
      setCoachProject(project);
      setValues({ ...getDefaults(safeScreen), ...normalizeValues(recovered),
        projectNameEdited: Boolean(String(recovered.projectName ?? '').trim()) });
      setDraftStatus('saved');
      setInternal(safeScreen);
      onScreenChange?.(safeScreen);
      window.history.pushState({}, '', `/${safeScreen}`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '프로젝트를 불러오지 못했어요.');
    } finally { setRestoring(false); }
  };

  const save = () => {
    if (draftStatus === 'saving' || productSavePending.current) return;
    if (screen === 'product') {
      navigate('target');
      return;
    }
    const draft = projectValues(values);
    const revision = draftRevision.current;
    setDraftStatus('saving');

    void (async () => {
      let stageRecordSaved = false;
      if (screen === 'pricing') {
        // Partial input remains savable; complete valid input also updates ax_sales_plans.
        const keys: Array<keyof SalesPlanInputs> = [
          'unitCost', 'productionQuantity', 'expectedSales', 'unitPrice',
          'shippingCost', 'shippingCharged', 'fixedCost', 'salesFeePercent',
        ];
        const filled = keys.every(key => String(draft[key] ?? '').trim().length > 0);
        if (filled) {
          const numbers = Object.fromEntries(keys.map(key =>
            [key, Number(String(draft[key]).replaceAll(',', ''))])) as unknown as SalesPlanInputs;
          const validNumbers = keys.every(key => Number.isFinite(numbers[key]) && numbers[key] >= 0);
          if (validNumbers && numbers.expectedSales <= numbers.productionQuantity) {
            await saveSalesPlanDraft(numbers);
            stageRecordSaved = true;
          }
        }
      }
      await saveAxDraft(screen, draft);
      if (draftRevision.current === revision) setDraftStatus('saved');
      else setDraftStatus('idle');
      try {
        localStorage.setItem(draftKey,
          JSON.stringify({ savedAt: new Date().toISOString(), screen, values: draft }));
      } catch { /* Server is already authoritative. */ }
      setNotice(screen === 'pricing'
        ? stageRecordSaved ? '판매 계획이 DB에 저장되었습니다.' : '입력 중인 판매 계획을 임시저장했습니다. 8개 값과 수량 조건을 확인해주세요.'
        : '임시 작업이 저장되었습니다.');
    })().catch((error: unknown) => {
      setDraftStatus('error');
      setNotice(error instanceof Error ? error.message : '저장에 실패했습니다.');
    });
  };
  const execute = async (
    action: StudioAction,
    payload?: StudioValues,
    upload?: readonly File[],
  ) => {
    if (action === 'askCoach') {
      const question = String(payload?.coachQuestion ?? values.coachQuestion ?? '');
      const page = meta.name.split(' / ').at(-1) ?? meta.name;
      const writing = currentCoachWriting(screen, values, { ...coachSamples, ...getDefaults(screen) });
      const sent = await chat.send(question, screen, page, writing);
      if (sent && chat.projectId === activeProjectId()) {
        setValues((current) => current.coachQuestion === question ? { ...current, coachQuestion: '' } : current);
      }
      return;
    }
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
    if (!onAction) {
      setNotice('현재 이 기능을 사용할 수 없어요. 잠시 후 다시 시도해주세요.');
      return;
    }
    setBusy(true);
    try {
      const result = await onAction(action, data, upload);
      const resultFields = result?.fields;
      if (resultFields) setValues((v) => ({ ...v, ...normalizeValues(resultFields) }));
      if (result?.message) setNotice(result.message);
      if (result?.nextScreen) navigate(result.nextScreen);
      else if (action === 'login' || action === 'signup') {
        setValues((v) => ({ ...v, password: '', passwordConfirmation: '' }));
        navigate('home');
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
    chat,
    coachProjectName: chat.projectId
      ? (values.projectNameEdited ? String(values.projectName ?? '').trim() : '') ||
        (coachProject?.id === chat.projectId ? coachProject?.title : undefined)
      : undefined,
    setValue,
    hydratePageValues: (loaded: StudioValues) => {
      const examples = getDefaults(screen);
      setValues((current) => {
        const missing = Object.entries(loaded).filter(([key]) =>
          current[key] === undefined || current[key] === examples[key]);
        return missing.length ? { ...current, ...Object.fromEntries(missing) } : current;
      });
    },
    navigate,
    newProject: beginNewProject,
    openProject: (project: AxProjectSummary, target?: string) => { void continueProject(project, target); },
    action: (name: StudioAction, payload?: StudioValues) => void execute(name, payload),
    notice: setNotice,
    save,
    closeOverlay: () => setOverlay(null),
  };
  return (
    <StudioContext.Provider value={context}>
      {showBrandingDecision && (
        <BrandingDecision
          onExisting={() => chooseBranding(true)}
          onCreate={() => chooseBranding(false)}
          onCancel={() => setShowBrandingDecision(false)}
        />
      )}
      {restoring && <div role="status" style={{ position: 'fixed', zIndex: 1300, bottom: 20, left: 20, background: '#302d2a', color: 'white', padding: 14, borderRadius: 10 }}>프로젝트 복원 중...</div>}

      <div
        ref={host}
        style={{ width: '100%', overflow: fit ? 'hidden' : 'auto', height: meta.height * scale }}
      >
        <main
          className={`ax-entry-root ${screen.startsWith('sns_') ? 'ax-screen-sns' : ''}`}
          data-ax-sns-channel={String(values.snsChannel ?? '')}
          aria-busy={busy}
          style={{
            width: meta.width + extraDesignWidth,
            height: meta.height,
            overflow: 'hidden',
            // Workspace 폭은 자동 확장하지만 AX 코치 자체 크기와 기존 색상은 보존합니다.
            ['--ax-extra-design-width' as string]: `${extraDesignWidth}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          onClickCapture={(e) => handleAXPageClick(e, {
            screen,
            onNavigate: (next) => navigate(next),
            onSetValue: (key, value) => setValue(key, value),
          })}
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
            <Screen key={`${route.page}:${projectId ?? ''}`} variant={route.variant} />
          </Suspense>
          {screen !== 'home' && <GlobalStageBar />}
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
