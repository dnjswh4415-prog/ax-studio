'use client';
import './ax-tokens.css';
import { fieldKey, normalizeValues, isSensitiveField, projectValues, hydrateMissingFields } from './fields';
import { saveAxGoal } from './goalApi';
import { saveSalesPlanDraft, loadSalesPlan, salesPlanToStudioValues, type SalesPlanInputs } from './salesPlanApi';
import { loadShippingPlan, shippingPlanToStudioValues } from './shippingPlanApi';
import { saveProduct } from './productApi';
import { validateProductData } from './productValidation';
import { getOrGenerateTargetSuggestions } from './targetAiApi';
import { saveBranding, loadBranding, type BrandingConcept } from './brandingApi';
import { saveAxDraft, loadAxDraft } from './draftApi';
import { activeProjectId, selectActiveProject, listAxProjects, loadSavedWorkspace, saveProductTarget, type AxProjectSummary } from './workspaceApi';
import { BrandingDecision } from './components/BrandingDecision';
import { handleAXPageClick, type DraftStatus } from './components/AXPageFixes';
import { useCoachChat } from './useCoachChat';
import { currentCoachWriting } from './coachWriting';
import { GlobalStageBar } from './components/StageProgress';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { AXCoachPanel } from './components/AXCoachPanel';
import { StageCoachmarks } from './components/StageCoachmarks';
import { WorkflowFooterNav } from './components/WorkflowFooterNav';
import './ax-unified-coach-ui.css';
import { workflowSteps, workflowStepForScreen, workflowOrder, isProjectWorkspaceScreen, brandNamingScreen, type WorkflowStep } from './workflow';
import { workflowStatus, firstIncompletePrerequisite, stageEntryBlocker } from './workflowStatus';
import { applyWorkflowEdit, applyStageConfirmation, impactedStagesForEdit, applyBrandConceptSelection } from './workflowEdits';
import { restoreWorkspaceValues, reconcileOfficialStages } from './workspaceRestore';
import { applyCoachPatch } from './coachApply';
import { useState, useRef, useEffect, useCallback, Suspense, type CSSProperties } from 'react';
import { screenRoutes, pageComponents, type StudioScreen } from './routing';
import './ax-layout-fixes.css';
import './setup-ui-fixes.css';
import manifest from './screen-manifest.json';
import defaults from './input-defaults.json';
import { StudioContext, type StudioValues, type StudioAction } from './interaction';
import './design.css';
import './interaction.css';
import './ax-workspace-fixes.css';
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
  initialCoachOpen?: boolean;
  initialRestoreScreen?: StudioScreen;
}
const aliases: Record<string, string> = {
  goal: 'setup',
  goal_selected: 'setup',
  brand_goal: 'setup',
  channel: 'setup',
  channel_selected: 'setup',
  store_goal: 'setup',
  results: 'document',
  marketing: 'sns_channel',
  sns_format: 'sns_instagram',
  sns_settings: 'sns_instagram',
  sns_preview: 'sns_instagram',
  sns_format_variant_a: 'sns_instagram',
  sns_format_variant_b: 'sns_instagram',
  export_done: 'document_export',
  save: 'save_dialog',
  copied: 'copied_dialog',
  keypad: 'number_keypad',
  upgrade: 'feature_dialog',
};
const screenMeta = Object.fromEntries(manifest.map((m) => [m.key, m]));
// Figma example text is display-only. It must never initialize form values.
const coachSamples = normalizeValues(Object.assign({}, ...Object.values(defaults)));
function brandEntry(values: StudioValues, returning: StudioScreen | null = null): StudioScreen {
  if (values.brandingExists === 'YES' || (values.brandingExists !== 'NO' && values.brandingConcept === 'MANUAL')) return 'naming_manual';
  const concept = values.brandingConcept;
  if (concept !== 'A' && concept !== 'B') return 'brand';
  if (returning?.startsWith('naming') && returning !== 'naming_manual') return brandNamingScreen(values);
  return concept === 'B' ? 'brand_b' : 'brand_a';
}

export default function StudioFlow({
  initialScreen = 'landing',
  screen: controlled,
  initialValues = {},
  onScreenChange,
  onValuesChange,
  onAction,
  fit = true,
  draftKey = 'ax-studio-project-draft',
  initialCoachOpen = true,
  initialRestoreScreen,
}: StudioFlowProps) {
  const [internal, setInternal] = useState<StudioScreen>(initialScreen);
  const screen = controlled ?? internal;
  const [values, setValues] = useState<StudioValues>({
    showPassword: initialScreen === 'login_visible',
    termsAgreed: initialScreen === 'signup_agreed',
    ...normalizeValues(initialValues),
    projectNameEdited:
      initialValues.projectName !== undefined ||
      initialValues['프로젝트 이름 · 필수'] !== undefined,
  });
  const latestValuesRef = useRef<StudioValues>(values);
  latestValuesRef.current = values;
  const [overlay, setOverlay] = useState<StudioScreen | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>('idle');
  const [draftTick, setDraftTick] = useState(0);
  const [returnToScreen, setReturnToScreen] = useState<StudioScreen | null>(null);
  const savedRevision = useRef(0);

  const [restoring, setRestoring] = useState(false);
  const restorePending = useRef(false);
  const initialRestoreStarted = useRef(false);
  const [coachSession,setCoachSession] = useState(0);
  const youtubeReturn = useRef(initialScreen === 'sns_youtube' && ['connected','cancelled'].includes(new URLSearchParams(window.location.search).get('youtube') || '') ? window.location.search : '');
  const [oauthRestoring, setOauthRestoring] = useState(Boolean(youtubeReturn.current));
  const oauthStarted = useRef(false);
  const projectId = activeProjectId();
  const coachPageWriting = useRef<{screen:string;projectId:number;writing:StudioValues}|null>(null);
  const registerCoachWriting = useCallback((screen:string,projectId:number,writing:StudioValues)=>{
    const entry={screen,projectId,writing};
    coachPageWriting.current=entry;
    return ()=>{if(coachPageWriting.current===entry)coachPageWriting.current=null;};
  },[]);
  const [coachProject, setCoachProject] = useState<Pick<AxProjectSummary, 'id' | 'title'> | null>(null);
  // Home/index are not a hydrated project workspace. Never reuse a stale
  // project conversation there; entering a project creates a fresh chat scope.
  const coachProjectId = !restoring && !oauthRestoring && (isProjectWorkspaceScreen(screen)||screen==='detail_page') ? projectId : null;
  const chat = useCoachChat(coachProjectId, sessionStorage.getItem('ax_access_token'), initialCoachOpen, coachSession);
  const [showBrandingDecision, setShowBrandingDecision] = useState(false);
  const targetSavePending = useRef(false);
  const brandingSavePending = useRef(false);
  const draftRevision = useRef(0);
  const goalSelectionPending = useRef(false);
  const productSavePending = useRef(false);
  const pendingNavigation = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: window.devicePixelRatio || 1,
  }));
  const meta = screenMeta[screen];
  const landing = screen === 'landing';
  const detailScreen = screen === 'detail_page';
  const workspaceScreen = isProjectWorkspaceScreen(screen);
  const viewportScreen = landing || workspaceScreen || screen === 'home' || detailScreen;
  // Only real work screens reserve space for the non-modal coach.
  const coachAvailable = workspaceScreen || detailScreen || screen === 'home';
  const coachVisible = coachAvailable && chat.open && !restoring && !oauthRestoring;
  // Keep the workspace at real CSS-pixel scale when the coach opens.
  // Previously the 1709px Figma canvas shrank to fit the remaining width,
  // making every stage/header/button abruptly smaller (e.g. 1709 -> 1327).
  // Dock only when the remaining task area is comfortably usable.
  const coachDocked = coachVisible && viewport.width >= 1200;
  const availableWidth = Math.max(1, viewport.width - (coachDocked ? 382 : 0));
  const centeredTask = screen === 'plan' || Boolean(workflowStepForScreen(screen));
  const taskWidth = Math.min(1230, viewport.width - 200 - (viewport.width >= 1200 ? 382 : 0));
  const designWidth = workspaceScreen ? 1709 : meta.width;
  const fluidWorkspace = workspaceScreen;
  const homeScreen=screen==='home';
  const publicScreen=['landing','login','login_error','login_visible','signup','signup_agreed','signup_error','forgot','reset_sent'].includes(screen);
  const legacySidebar=!publicScreen&&!homeScreen&&!detailScreen&&meta.width>=1700;
  // Native Home/Detail use the exact same 200px sidebar. Legacy layouts retain
  // their original design dimensions, but only the task area is scaled.
  const scale = landing || homeScreen || detailScreen || !fit || fluidWorkspace ? 1
    : legacySidebar ? Math.min(1, Math.max(1,availableWidth-200)/(designWidth-200))
    : Math.min(1, availableWidth / designWidth);
  const canvasWidth = landing || homeScreen || detailScreen || fluidWorkspace ? availableWidth
    : Math.max(designWidth, legacySidebar?200+(availableWidth-200)/scale:availableWidth/scale);
  const sidebarOffset=legacySidebar?200*(1-scale):0;
  const canvasHeight = viewportScreen ? viewport.height / scale : meta.height;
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
      ...v,
      showPassword: screen === 'login_visible',
      ...(screen === 'signup_agreed' ? { termsAgreed: true } : {}),
    }));
  }, [screen]);
  const returnKey = (id: number) => `ax_return_to_screen_${id}`;
  const updateReturnTarget = (target: StudioScreen | null) => {
    setReturnToScreen(target);
    const id = activeProjectId();
    if (id) {
      if (target) sessionStorage.setItem(returnKey(id), target);
      else sessionStorage.removeItem(returnKey(id));
    }
  };
  useEffect(() => {
    if (!projectId) { setReturnToScreen(null); return; }
    const stored = sessionStorage.getItem(returnKey(projectId));
    setReturnToScreen(stored && stored in screenRoutes ? stored as StudioScreen : null);
  }, [projectId]);
  /**
   * Every writer passes through the same per-project draft queue (draftApi).
   * Older saves cannot overtake a stage confirmation or newer autosave.
   */
  const persistDraftNow = async (
    showNotice = false,
    source: string = screen,
    snapshot = latestValuesRef.current,
    revision = draftRevision.current,
  ): Promise<boolean> => {
    const id = activeProjectId();
    if (!id) return false;
    if (autosaveTimer.current) {
      window.clearTimeout(autosaveTimer.current);
      autosaveTimer.current = null;
    }
    setDraftStatus('saving');
    try {
      await saveAxDraft(source, projectValues(snapshot));
      if (activeProjectId() !== id) return false;
      savedRevision.current = Math.max(savedRevision.current, revision);
      setDraftStatus(draftRevision.current === revision ? 'saved' : 'idle');
      if (showNotice) setNotice('현재 작성 내용이 저장됐어요.');
      return true;
    } catch (error) {
      if (activeProjectId() === id) {
        setDraftStatus('error');
        setNotice(error instanceof Error ? error.message : '자동저장에 실패했어요. 저장 버튼으로 다시 시도해주세요.');
      }
      return false;
    }
  };
  // Debounced autosave only runs for real project inputs, never for auth fields,
  // screen visits, UI micro-progress, or freshly hydrated DB state.
  useEffect(() => {
    if (!projectId || restoring || draftRevision.current <= savedRevision.current) return;
    if (screen !== 'setup' && !workflowStepForScreen(screen)) return;
    const timer = window.setTimeout(() => { void persistDraftNow(); }, 1400);
    autosaveTimer.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (autosaveTimer.current === timer) autosaveTimer.current = null;
    };
    // Draft version is the edit trigger; hydration and confirmations do not count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftTick, projectId, screen, restoring]);
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (draftRevision.current <= savedRevision.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);
  useEffect(() => {
    const back = () => {
      // Browser History API: /goal, /plan 등 일반 경로에서 화면을 복원합니다.
      if (goalSelectionPending.current || brandingSavePending.current || productSavePending.current || targetSavePending.current) {
        window.history.replaceState({}, '', screen === 'landing' ? '/' : `/${screen}`);
        return;
      }
      const requested = decodeURIComponent(window.location.pathname.replace(/^\/+|\/+$/g, '')) || 'landing';
      const mapped = aliases[requested] || requested;
      const resolved = mapped === 'brand' ? brandEntry(latestValuesRef.current) :
        mapped === 'naming' || mapped === 'naming_b' ? brandNamingScreen(latestValuesRef.current) : mapped;
      const key = resolved === 'setup' && !activeProjectId() ? 'home' : resolved;
      if (key !== requested) window.history.replaceState({}, '', `/${key}`);
      if (key in screenRoutes) {
        const step = workflowStepForScreen(key);
        const blocked = step && stageEntryBlocker(step, latestValuesRef.current, !key.startsWith('sns_') || key==='sns_channel') !== undefined;
        if (blocked) {
          setNotice('앞 단계를 먼저 완료해주세요. 이전 단계의 정보를 바탕으로 AI가 작업해요.');
          window.history.replaceState({}, '', '/plan');
          if (projectId) void persistDraftNow(false, 'plan').then(ok=>{
            if(ok) { setInternal('plan'); onScreenChange?.('plan'); }
            else window.history.replaceState({}, '', '/'+screen);
          });
          else setInternal('plan');
          return;
        }
        const enter = () => {
          const fromStep = workflowStepForScreen(screen);
          const toStep = workflowStepForScreen(key);
          if (returnToScreen === key) updateReturnTarget(null);
          else if (!returnToScreen && screen==='plan' && toStep && (workflowStatus(latestValuesRef.current)[toStep]!=='pending' || String(latestValuesRef.current.reviewSteps??'').split('|').includes(toStep))) updateReturnTarget('plan');
          else if (!returnToScreen && fromStep && toStep &&
            workflowOrder.indexOf(toStep) < workflowOrder.indexOf(fromStep)) updateReturnTarget(screen);
          setInternal(key as StudioScreen);
          onScreenChange?.(key as StudioScreen);
        };
        if (projectId && draftRevision.current > savedRevision.current) {
          // Browser back is a navigation too: save the source screen first.
          void persistDraftNow(false, key).then(ok => {
            if (ok) enter();
            else window.history.pushState({}, '', screen === 'landing' ? '/' : `/${screen}`);
          });
          return;
        }
        enter();
      }
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [values, screen, projectId, returnToScreen]);
  const setValue = (key: string, value: string | number | boolean) => {
    const canonical = fieldKey(key);
    if (brandingSavePending.current) return;
    const previous = latestValuesRef.current;
    const next = applyWorkflowEdit(previous, canonical, value);
    if (next === previous || (previous[canonical]===value && previous.reviewOrigins===next.reviewOrigins && previous.reviewSteps===next.reviewSteps && previous.advisorySteps===next.advisorySteps)) return;
    latestValuesRef.current = next;
    setValues(next);
    // Completion flags are written only after the dedicated stage API succeeds.
    if (/^p[1-5]$/.test(canonical) && value === '완료') {
      savedRevision.current = draftRevision.current;
      setDraftStatus('saved');
      return;
    }
    const transient = /^(coachQuestion|pricingSubstep|shippingSubstep|snsSlide|showPassword|termsAgreed|rememberMe|check:)/.test(canonical);
    if (activeProjectId() && (screen === 'setup' || workflowStepForScreen(screen)) &&
      !transient && !isSensitiveField(canonical) && !['email','name','phone','passwordConfirmation'].includes(canonical)) {
      const affected = impactedStagesForEdit(canonical);
      const review = affected.filter(step => {
        const flag = {product:'p1',brand:'p2',pricing:'p4',shipping:'p5',sns_channel:'p3'}[step];
        return previous[flag] === '완료';
      });
      if (review.length) setNotice(`변경된 내용을 저장하고 ${review.map(step => workflowSteps[step].label).join(', ')} 단계의 관련 내용을 다시 확인해주세요. 기존 입력값은 유지됩니다.`);
      draftRevision.current += 1;
      setDraftTick(v => v + 1);
      setDraftStatus('idle');
    }
  };

  const navigate = (target: string, set?: StudioValues) => {
    if (goalSelectionPending.current || brandingSavePending.current || productSavePending.current || targetSavePending.current || restoring) return;
    target = aliases[target] || target;
    if (target === 'naming' || target === 'naming_b') {
      target = brandNamingScreen(latestValuesRef.current);
    }
    if (target === 'setup' && !activeProjectId()) target = 'home';
    const currentValues = latestValuesRef.current;
    if (!(target in screenRoutes)) {
      setNotice('연결된 화면을 찾을 수 없어요.');
      return;
    }

    // Do not let a stage jump use placeholder data from an unfinished predecessor.
    const desiredStep = workflowStepForScreen(target);
    if (desiredStep) {
      const previousIncomplete = stageEntryBlocker(desiredStep, { ...currentValues, ...normalizeValues(set ?? {}) },
        !target.startsWith('sns_') || target==='sns_channel');
      const fromProductTargetToBrand = desiredStep === 'brand' &&
        ['target', 'target_applied', 'target_proposal', 'target_edit', 'target_revised'].includes(screen);
      const confirmingEditedBrand = previousIncomplete === 'brand' && desiredStep === 'pricing' &&
        screen.startsWith('naming') && target === 'pricing';
      if (previousIncomplete && !fromProductTargetToBrand && !confirmingEditedBrand) {
        setNotice(`${workflowSteps[previousIncomplete].label} 단계를 먼저 완료해주세요. 이후 단계는 확정된 정보를 활용합니다.`);
        return;
      }
    }

    // No screen transition is allowed to silently abandon an edited draft.
    if (projectId && draftRevision.current > savedRevision.current && !pendingNavigation.current) {
      pendingNavigation.current = true;
      void persistDraftNow(false, screen).then(ok => {
        pendingNavigation.current = false;
        if (ok) navigate(target, set);
      });
      return;
    }
    if (pendingNavigation.current) return;
    if (target==='plan' && screen!=='plan' && projectId) {
      pendingNavigation.current=true;
      void persistDraftNow(false,'plan').then(ok=>{
        pendingNavigation.current=false;
        if(ok) completeNavigation('plan');
      });
      return;
    }
    // The two product actions share strict validation and must persist real DB values.
    // Save -> target (2/3). AI review -> target_applied with current DB-based suggestions.
    if (screen === 'product' && (target === 'target' || target === 'target_applied')) {
      if (productSavePending.current) return;
      const check = validateProductData(currentValues);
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
      const snapshot = projectValues(currentValues.p1==='완료'?currentValues:applyWorkflowEdit(currentValues,'p1',''));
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
        savedRevision.current = Math.max(savedRevision.current, revision);
        latestValuesRef.current={...latestValuesRef.current,...snapshot};
        setValues(latestValuesRef.current);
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
    const finishingTarget = ['target', 'target_edit', 'target_revised', 'target_applied', 'target_proposal'].includes(screen)
      && ['target_revised', 'brand', 'brand_a', 'brand_b'].includes(target);
    if (finishingTarget) {
      if (targetSavePending.current) return;
      const targetCustomer = String(currentValues.targetCustomer ?? '').trim();
      const useCase = String(currentValues.useCase ?? '').trim();
      const differentiation = String(currentValues.differentiation ?? '').trim();
      if (!targetCustomer || !useCase || !differentiation) {
        setNotice('타깃 고객, 사용 상황, 차별점을 모두 작성해주세요.');
        return;
      }
      targetSavePending.current = true;
      setBusy(true);
      const revision = draftRevision.current;
      void saveProductTarget({ targetCustomer, useCase, differentiation })
        .then(() => {
          if (draftRevision.current!==revision) { setNotice('저장 중 수정된 내용이 있어 다시 확정해주세요.'); return; }
          completeNavigation(target as StudioScreen, set);
        })
        .catch((e: unknown) => setNotice(e instanceof Error ? e.message : '타깃 저장에 실패했어요.'))
        .finally(() => { targetSavePending.current = false; setBusy(false); });
      return;
    }
    // 2단계 콘셉트 카드 A/B: 선택 즉시 DB 저장 후 화면 전환.
    if (['brand', 'brand_a', 'brand_b'].includes(screen) && (target === 'brand_a' || target === 'brand_b')) {
      if (brandingSavePending.current) return;
      const conceptCode: BrandingConcept = target === 'brand_a' ? 'A' : 'B';
      brandingSavePending.current = true;
      setBusy(true);
      setDraftStatus('saving');
      void saveBranding({ conceptCode, status: 'CONCEPT_SELECTED' })
        .then(async record => {
          // Apply the server's actual selection before writing the draft.
          const selected = applyBrandConceptSelection(latestValuesRef.current, record);
          await saveAxDraft(target, projectValues(selected));
          savedRevision.current = draftRevision.current;
          latestValuesRef.current = selected;
          setValues(selected);
          setDraftStatus('saved');
          // Selecting a card changes the draft, not the number of pages in browser history.
          setInternal(target as StudioScreen);
          onScreenChange?.(target as StudioScreen);
          window.history.replaceState({}, '', '/' + target);
        })
        .catch((e: unknown) => {
          setDraftStatus('error');
          setNotice(e instanceof Error ? e.message : '브랜딩 선택 저장에 실패했습니다.');
        })
        .finally(() => { brandingSavePending.current = false; setBusy(false); });
      return;
    }
    // 최종 브랜드 확정: 이름/슬로건을 DB에 저장한 후 3단계 판매 계획으로 이동.
    if (screen.startsWith('naming') && target === 'pricing') {
      if (brandingSavePending.current) return;
      const brandName = String(set?.brandName ?? currentValues.brandName ?? '').trim();
      const selectedConcept = currentValues.brandingConcept;
      const conceptCode: BrandingConcept | undefined = screen === 'naming_manual' ? 'MANUAL' :
        selectedConcept === 'A' || selectedConcept === 'B' ? selectedConcept : undefined;
      if (!conceptCode) {
        setNotice('브랜드 방향을 먼저 선택해주세요.');
        completeNavigation('brand');
        return;
      }
      // 하드코딩된 예시 슬로건을 사용하지 않습니다. AI 추천 또는 사용자 입력만 확정합니다.
      const slogan = String(set?.slogan ?? currentValues.slogan ?? '').trim();
      const tone = String(set?.tone ?? currentValues.tone ?? '').trim();
      if (!brandName) {
        setNotice('브랜드명을 입력해주세요.');
        return;
      }
      brandingSavePending.current = true;
      setBusy(true);
      setDraftStatus('saving');
      void saveBranding({ conceptCode, brandName, slogan, tone, status: 'CONFIRMED' })
        .then(async record => {
          const confirmedValues = applyStageConfirmation({
            ...latestValuesRef.current, ...set, brandName, slogan, tone,
            brandingConcept: record.conceptCode, brandingConceptName: record.conceptName,
          }, 'brand');
          // Persist the re-confirmation so a subsequent reload cannot revive a stale dirty flag.
          const destination = returnToScreen === 'plan' ? 'plan' :
            returnToScreen && !stageEntryBlocker(workflowStepForScreen(returnToScreen) || 'sns_channel', confirmedValues, !returnToScreen.startsWith('sns_')) ? returnToScreen : 'pricing';
          await saveAxDraft(destination, projectValues(confirmedValues));
          latestValuesRef.current = confirmedValues;
          savedRevision.current = draftRevision.current;
          setDraftStatus('saved');
          completeNavigation(destination, confirmedValues);
        })
        .catch((e: unknown) => {
          setDraftStatus('error');
          setNotice(e instanceof Error ? e.message : '브랜딩 확정 저장에 실패했습니다.');
        })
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
      // First-time creators choose whether an existing brand can be reused.
      // Returning editors keep their former selection and are not asked again.
      if (['YES','NO'].includes(String(latestValuesRef.current.brandingExists))) {
        const previous = latestValuesRef.current;
        const confirmed = applyStageConfirmation(previous, 'product');
        const brandDone = workflowStatus(confirmed).brand !== 'pending';
        const nextEditor: StudioScreen = returnToScreen === 'plan' ? 'plan' :
          brandDone && returnToScreen && !stageEntryBlocker(workflowStepForScreen(returnToScreen) || 'sns_channel',confirmed,!returnToScreen.startsWith('sns_')) ? returnToScreen :
          brandDone ? 'plan' : brandEntry(previous, returnToScreen);
        void saveAxDraft(nextEditor, projectValues(confirmed)).then(() => {
          savedRevision.current = draftRevision.current;
          setDraftStatus('saved');
          latestValuesRef.current = confirmed;
          setValues(confirmed);
          completeNavigation(nextEditor, confirmed, true);
        }).catch(error => {
          setNotice(error instanceof Error ? error.message : '수정한 상품기획 정보를 저장하지 못했어요.');
        });
        return;
      }
      setShowBrandingDecision(true);
      return;
    }
    if (next === 'brand' && workflowStepForScreen(screen) !== 'brand') {
      next = brandEntry(latestValuesRef.current, returnToScreen);
    }
    if (set) setValues((v) => ({ ...v, ...normalizeValues(set) }));
    if (screenMeta[next].overlay) {
      setOverlay(next);
      return;
    }
    const fromStep = workflowStepForScreen(screen);
    const toStep = workflowStepForScreen(next);
    if (returnToScreen === next) updateReturnTarget(null);
    else if (!returnToScreen && screen==='plan' && toStep && (workflowStatus(latestValuesRef.current)[toStep]!=='pending' || String(latestValuesRef.current.reviewSteps??'').split('|').includes(toStep))) updateReturnTarget('plan');
    else if (!returnToScreen && fromStep && toStep &&
      workflowOrder.indexOf(toStep) < workflowOrder.indexOf(fromStep)) {
      updateReturnTarget(screen);
    }
    setOverlay(null);
    setInternal(next);
    onScreenChange?.(next);
    window.history.pushState({}, '', next === 'landing' ? '/' : `/${next}`);
  };

  const chooseBranding = async (hasBrand: boolean) => {
    const nextScreen: StudioScreen = hasBrand ? 'naming_manual' : 'brand';
    const brandingExists = hasBrand ? 'YES' : 'NO';
    const nextValues: StudioValues = {
      ...applyStageConfirmation(latestValuesRef.current, 'product'),
      brandingExists,
      status: hasBrand ? '상품기획 완료 · 기존 브랜드 등록' : '상품기획 완료 · 브랜딩 준비 중',
      next: hasBrand ? '기존 브랜드명을 입력해요' : '브랜드 콘셉트와 이름을 정해요',
      p1: '완료',
      p2: '진행 중', brandingDirty: 'YES',
    };
    // 결정 내용을 기존 임시저장 DB에 보관하여 이어하기에서도 경로가 복원됩니다.
    await saveAxDraft(nextScreen, projectValues(nextValues));
    savedRevision.current = draftRevision.current;
    latestValuesRef.current = nextValues;
    setValues(nextValues);
    setDraftStatus('saved');
    setShowBrandingDecision(false);
    completeNavigation(nextScreen, undefined, true);
  };

  const beginNewProject = () => {
    if (goalSelectionPending.current || restoring || brandingSavePending.current) return;
    goalSelectionPending.current = true;
    setBusy(true);
    // Sales-channel selection is no longer a user-facing step.
    // Keep the existing DB contract and use online store as the neutral default.
    // Explicit createNew prevents accidentally updating the currently open project.
    void saveAxGoal('ONLINE_FUNDING', 'ONLINE_STORE', true).then(created => {
      setCoachProject({ id: created.projectId, title: '새 프로젝트' });
      updateReturnTarget(null);
      draftRevision.current = 0;
      savedRevision.current = 0;
      setShowBrandingDecision(false);
      setDraftStatus('idle');
      const fresh: StudioValues = {
        goal: '온라인 판매', salesChannel: '온라인 스토어', projectNameEdited: false,
      };
      latestValuesRef.current = fresh;
      setValues(fresh);
      setOverlay(null);
      setInternal('setup');
      onScreenChange?.('setup');
      window.history.pushState({}, '', '/setup');
    }).catch((error: unknown) => {
      setNotice(error instanceof Error ? error.message : '새 프로젝트를 만들지 못했어요. 다시 시도해주세요.');
    }).finally(() => {
      goalSelectionPending.current = false;
      setBusy(false);
    });
  };

  const continueProject = async (project: Pick<AxProjectSummary, 'id' | 'title' | 'lastScreen' | 'goalType' | 'fullyCompleted'>, target?: string, oauthQuery?: string) => {
    if (restorePending.current || goalSelectionPending.current || brandingSavePending.current || productSavePending.current || targetSavePending.current) return false;
    restorePending.current=true;
    setRestoring(true);
    try {
      // 정식 저장된 브랜딩 정보도 이어하기에서 복원합니다.
      const [persisted, brand, snapshot, sales, shipping] = await Promise.all([
        loadSavedWorkspace(project.id), loadBranding(project.id), loadAxDraft(project.id),
        loadSalesPlan(project.id).catch(()=>null), loadShippingPlan(project.id).catch(()=>null),
      ]);
      const brandValues: StudioValues = brand ? {
        brandingConcept: brand.conceptCode, brandingConceptName: brand.conceptName,
        brandName: brand.brandName ?? '', slogan: brand.slogan ?? '', tone: brand.tone ?? '',
      } : {};
      // 임시저장은 최신 미확정 변경사항이므로 정식 데이터보다 나중에 덮어씌운다.
      const restored = restoreWorkspaceValues(persisted, brandValues, snapshot?.values);
      const official: Parameters<typeof reconcileOfficialStages>[1][number][]=[];
      if(brand && ['CONFIRMED','CONCEPT_SELECTED'].includes(brand.status))official.push({step:'brand',confirmed:brand.status==='CONFIRMED',fields:brandValues});
      if(sales?.inputs && ['CONFIRMED','DRAFT'].includes(sales.status))official.push({step:'pricing',confirmed:sales.status==='CONFIRMED',fields:salesPlanToStudioValues(sales.inputs)});
      if(shipping?.inputs && shipping.calculation && ['CONFIRMED','DRAFT'].includes(shipping.status))official.push({step:'shipping',confirmed:shipping.status==='CONFIRMED'&&!shipping.salesPlanChanged,
        canRestore:shipping.salesPlanConfirmed,fields:shippingPlanToStudioValues(shipping.inputs),dependencies:{productionQuantity:shipping.calculation.productionQuantity,expectedSales:shipping.calculation.expectedSales,shippingCost:shipping.calculation.shippingCost}});
      const recovered = reconcileOfficialStages(restored,official);
      const repaired=JSON.stringify(recovered)!==JSON.stringify(restored);
      // DB and draft are actual stored inputs, including values that happen to match a design example.
      // Completed projects open at the editable stage list, not a locked result screen.
      const savedStatus = workflowStatus(recovered);
      const finished = (['product','brand','pricing','shipping','sns_channel'] as WorkflowStep[])
          .every(step => savedStatus[step] !== 'pending');
      const current = target || (finished ? 'plan' : snapshot?.screen || project.lastScreen || 'setup');
      const normalizedScreen = aliases[current] || current;
      let safeScreen: StudioScreen = normalizedScreen in screenRoutes && !screenMeta[normalizedScreen]?.overlay
        ? normalizedScreen as StudioScreen : 'plan';
      if (safeScreen === 'brand') safeScreen = brandEntry(recovered);
      if (safeScreen === 'naming' || safeScreen === 'naming_b') safeScreen = brandNamingScreen(recovered);
      const requestedStep = workflowStepForScreen(safeScreen);
      if (requestedStep) {
        const missing = stageEntryBlocker(requestedStep,recovered,!safeScreen.startsWith('sns_') || safeScreen==='sns_channel');
        if (missing) safeScreen = workflowSteps[missing].screen;
      }
      selectActiveProject(project.id);
      setCoachProject(project);
      setCoachSession(n=>n+1);
      savedRevision.current = draftRevision.current;
      const restoredValues={ ...normalizeValues(recovered),
        projectNameEdited: Boolean(String(recovered.projectName ?? '').trim()) };
      latestValuesRef.current=restoredValues;
      setValues(restoredValues);
      setDraftStatus('saved');
      if(repaired){
        const revision=++draftRevision.current;
        void persistDraftNow(false,safeScreen,restoredValues,revision);
      }
      setInternal(safeScreen);
      onScreenChange?.(safeScreen);
      if (oauthQuery) window.history.replaceState({}, '', `/${safeScreen}` + (safeScreen === 'sns_youtube' ? oauthQuery : ''));
      else window.history.pushState({}, '', `/${safeScreen}`);
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '프로젝트를 불러오지 못했어요.');
      return false;
    } finally { restorePending.current=false; setRestoring(false); }
  };

  useEffect(() => {
    if (!youtubeReturn.current || oauthStarted.current) return;
    oauthStarted.current = true;
    const restore = async () => {
      try {
        const query = new URLSearchParams(youtubeReturn.current);
        const id = query.has('projectId') ? Number(query.get('projectId')) : activeProjectId();
        const project = (await listAxProjects()).find(item => item.id === id);
        if (!project || !await continueProject(project, 'sns_youtube', youtubeReturn.current))
          throw new Error('연결한 프로젝트를 복원하지 못했어요. 작업 공간에서 다시 열어주세요.');
      } catch (error) {
        setNotice(error instanceof Error ? error.message : '프로젝트 복원 실패');
        setInternal('home');
        window.history.replaceState({}, '', '/home');
      } finally { setOauthRestoring(false); }
    };
    void restore();
    // One OAuth return per mount; the ref prevents StrictMode double requests.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An authenticated reload of /pricing (or another workflow route) restores
  // the owned project and its prerequisites, instead of silently losing the route.
  useEffect(()=>{
    if(!initialRestoreScreen||initialRestoreStarted.current||youtubeReturn.current)return;
    initialRestoreStarted.current=true;
    const id=activeProjectId();
    if(!id)return;
    void listAxProjects().then(projects=>{
      const project=projects.find(item=>item.id===id);
      if(project)return continueProject(project,initialRestoreScreen);
      setNotice('프로젝트를 다시 선택해주세요.');
    }).catch(()=>setNotice('프로젝트 복원에 실패했어요. 작업 목록에서 다시 열어주세요.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const save = () => {
    if (!projectId || draftStatus === 'saving' || productSavePending.current || brandingSavePending.current) return;
    const draft = projectValues(latestValuesRef.current);
    const revision = draftRevision.current;
    void (async () => {
      // Partial input is always saveable; a complete valid sales form also
      // updates the dedicated server record, without confirming the step.
      if (screen === 'pricing') {
        const keys: Array<keyof SalesPlanInputs> = [
          'unitCost', 'productionQuantity', 'expectedSales', 'unitPrice',
          'shippingCost', 'shippingCharged', 'fixedCost', 'salesFeePercent',
        ];
        const filled = keys.every(key => String(draft[key] ?? '').trim() !== '');
        if (filled) {
          const numbers = Object.fromEntries(keys.map(key =>
            [key, Number(String(draft[key]).replaceAll(',', ''))])) as unknown as SalesPlanInputs;
          if (keys.every(key => Number.isFinite(numbers[key]) && numbers[key] >= 0) &&
            numbers.expectedSales <= numbers.productionQuantity) {
              const record=await saveSalesPlanDraft(numbers);
              if(activeProjectId()!==projectId)return;
              if(record.status!=='CONFIRMED') {
                const next=applyWorkflowEdit(latestValuesRef.current,'p4','');
                latestValuesRef.current=next;setValues(next);
                return persistDraftNow(true,screen,next,draftRevision.current);
              }
            }
        }
      }
      return persistDraftNow(true, screen, draft, revision);
    })().catch(error => {
      setDraftStatus('error');
      setNotice(error instanceof Error ? error.message : '저장에 실패했어요.');
    });
  };
  const returnToWork = () => {
    if (!returnToScreen) return;
    const destination = returnToScreen;
    const destinationStep=workflowStepForScreen(destination);
    const missing = destinationStep ? (destination.startsWith('sns_')&&destination!=='sns_channel'
      ? firstIncompletePrerequisite(destinationStep,workflowStatus(latestValuesRef.current))
      : stageEntryBlocker(destinationStep,latestValuesRef.current)) : undefined;
    if (missing) {
      setNotice(`${workflowSteps[missing].label}의 수정 내용을 먼저 확정해주세요. 기존 작성값은 그대로 유지돼요.`);
      return;
    }
    void persistDraftNow(false, destination).then(ok => {
      if (ok) {
        navigate(destination);
      }
    });
  };
  const applyCoachChanges = async (changes: Record<string, string>): Promise<boolean> => {
    if (!projectId || !chat.ready) {
      setNotice('작업 중인 프로젝트와 AX 코치 연결을 확인해주세요.');
      return false;
    }
    if(brandingSavePending.current || productSavePending.current || targetSavePending.current || restoring)return false;
    const { next, applied } = applyCoachPatch(screen, latestValuesRef.current, changes);
    if (!applied.length) {
      setNotice('현재 화면에서 적용 가능한 수정 항목이 없어요.');
      return false;
    }
    // Immediately update the visible form before the server request.
    latestValuesRef.current = next;
    setValues(next);
    const revision = ++draftRevision.current;
    setDraftStatus('saving');
    try {
      await saveAxDraft(screen, projectValues(next));
      if (activeProjectId() !== projectId) return false;
      savedRevision.current = Math.max(savedRevision.current, revision);
      setDraftStatus(draftRevision.current === revision ? 'saved' : 'idle');
      setNotice(`AX 코치의 제안 ${applied.length}개를 화면에 반영하고 임시저장했어요. 내용을 확인한 뒤 단계를 다시 확정해주세요.`);
      return true;
    } catch (error) {
      setDraftStatus('error');
      setNotice(error instanceof Error ? error.message : '추천 항목은 화면에 반영됐지만 임시저장에 실패했어요. 저장을 다시 시도해주세요.');
      return false;
    }
  };
  const execute = async (
    action: StudioAction,
    payload?: StudioValues,
    upload?: readonly File[],
  ) => {
    if (action === 'askCoach') {
      const question = String(payload?.coachQuestion ?? values.coachQuestion ?? '');
      const page = meta.name.split(' / ').at(-1) ?? meta.name;
      const visibleWriting=coachPageWriting.current;
      const writing = {...currentCoachWriting(screen, values, coachSamples),
        ...(visibleWriting?.screen===screen && visibleWriting.projectId===chat.projectId?visibleWriting.writing:{})};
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
    draftStatus,
    chat,
    registerCoachWriting,
    coachProjectName: chat.projectId
      ? (values.projectNameEdited ? String(values.projectName ?? '').trim() : '') ||
        (coachProject?.id === chat.projectId ? coachProject?.title : undefined)
      : undefined,
    setValue,
    hydratePageValues: (loaded: StudioValues) =>
      setValues(current => hydrateMissingFields(current, loaded)),
    navigate,
    newProject: beginNewProject,
    openProject: (project: AxProjectSummary, target?: string) => { void continueProject(project, target); },
    action: (name: StudioAction, payload?: StudioValues) => void execute(name, payload),
    notice: setNotice,
    save,
    returnToScreen,
    returnToWork,
    applyCoachChanges,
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
      {(restoring || oauthRestoring) && <div role="status" style={{ position: 'fixed', zIndex: 1300, bottom: 20, left: 20, background: '#302d2a', color: 'white', padding: 14, borderRadius: 10 }}>프로젝트 복원 중...</div>}

      <div
        className={'ax-studio-host' + (viewportScreen ? ' ax-viewport-host' : '') + (coachDocked ? ' ax-coach-docked' : '')}
        style={{
          width: availableWidth,
          height: viewport.height,
          overflow: viewportScreen ? 'hidden' : 'auto',
        }}
      >
        <main
          className={`ax-entry-root ${screen.startsWith('sns_') ? 'ax-screen-sns' : ''}${screen === 'sns_instagram' ? ' ax-instagram-screen' : ''}${workspaceScreen ? ' ax-workspace-screen' : ''}${screen === 'setup' ? ' ax-setup-screen' : ''}${landing ? ' ax-landing-screen' : ''}${screen === 'home' ? ' ax-home-screen' : ''}${detailScreen ? ' ax-detail-screen' : ''}`}
          data-centered-task={centeredTask || undefined}
          data-ax-sns-channel={String(values.snsChannel ?? '')}
          aria-busy={busy}
          style={{
            '--ax-task-width': Math.max(0, taskWidth) + 'px',
            width: canvasWidth,
            height: canvasHeight,
            position: 'relative',
            overflow: 'hidden',
            transform: landing ? 'none' : `translateX(${sidebarOffset}px) scale(${scale})`,
            '--ax-auth-unit': `${1/scale}px`,
            transformOrigin: 'top left',
          } as CSSProperties}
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
            {!oauthRestoring && <Screen key={`${route.page}:${projectId ?? ''}`} variant={route.variant} />}
          </Suspense>
          {workspaceScreen && <WorkspaceHeader />}
          {screen !== 'home' && !detailScreen && <GlobalStageBar />}
          <WorkflowFooterNav />
        </main>
      </div>
      {coachVisible && (
        <aside className="ax-coach-drawer" role="complementary" aria-label="AX 코치 채팅">
          <AXCoachPanel />
        </aside>
      )}
      <StageCoachmarks introEligible={workspaceScreen || screen==='setup'} enabled={!restoring && !oauthRestoring && !overlay && !showBrandingDecision && !busy} />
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
