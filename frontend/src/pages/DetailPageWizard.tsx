import DetailProductVideo, { type DetailInlineMedia } from '../components/DetailProductVideo';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { createPortal } from 'react-dom';
import { CoachToggle } from '../components/CoachToggle';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { StudioContext } from '../interaction';
import { activeProjectId, listAxProjects, type AxProjectSummary } from '../workspaceApi';
import { EMPTY_DETAIL_DRAFT, compressDetailPhoto,
  generateDetailCopy, generateCampaignImage, approveDetailPlan, reviewDetailPage, type DetailReview, listDetailVersions, loadDetailDraft, loadDetailVersion,
  saveDetailDraft, saveDetailVersion, type DetailDraft, type DetailStyle, type DetailLayout, type CampaignRole,
  type DetailVersion, type DetailPhotoRole } from '../detailPageApi';
import { renderDetailPageParts, detailReviewSlices } from '../detailPageCanvas';
import { resolveDetailLayout } from '../detailPageTemplate';
import '../detail-page.css';
import WorkspaceMenu from '../components/WorkspaceMenu';

type Step = 1 | 2 | 3 | 4 | 5;
const steps = ['프로젝트 선택', '상품 정보 확인', '상품 사진 등록', '구성·스타일 선택', '결과 확인'];
const focusOptions = ['제품 특징', '차별점', '브랜드 이야기', '사용 방법', '상품 구성'];
const photoLabels = ['사진 1', '사진 2', '사진 3', '사진 4', '사진 5'];
const photoRoleLabels:Record<DetailPhotoRole,string>={auto:'AI 자동 분류',hero:'대표 상품 사진',detail:'상품 디테일 사진',usage:'실제 사용 장면',mood:'분위기 참고 사진',exclude:'사용하지 않음'};
const photoRole=(p:DetailDraft['photos'][number]):DetailPhotoRole=>p.excluded?'exclude':p.role||'auto';
const layoutOptions: Array<{key:DetailLayout;title:string;summary:string}> = [
  {key:'auto',title:'AI 추천',summary:'상품과 사진 수에 적합한 구성'},
  {key:'photo',title:'사진 중심',summary:'큰 대표 사진과 짧은 설명'},
  {key:'editorial',title:'브랜드 스토리',summary:'제목과 이야기, 교차 사진 배치'},
  {key:'feature',title:'특징 강조',summary:'한눈에 읽는 핵심 포인트 카드'},
  {key:'gallery',title:'갤러리',summary:'사진 모음과 간결한 상품 정보'},
];
const resolvedLayouts = layoutOptions.filter(item=>item.key!=='auto');
const styleOptions: Array<{ key: DetailStyle; title: string; summary: string }> = [
  { key: 'minimal', title: '미니멀', summary: '정돈된 여백과 담백한 정보' },
  { key: 'warm', title: '감성', summary: '따뜻한 색감과 이야기 중심' },
  { key: 'premium', title: '프리미엄', summary: '깊은 톤과 절제된 표현' },
];
const campaignRoles: CampaignRole[] = ['hero','story','detail','mood','benefit','scale','routine','finish'];
const defaultRoles:CampaignRole[]=['hero','story','detail','mood'];
function plannedRoles(result:NonNullable<DetailDraft['result']>):CampaignRole[]{return (result.engineVersion??0)>=5?campaignRoles.filter(role=>result.imageRoles?.includes(role)||((result.engineVersion??0)<11&&role==='hero')):defaultRoles;}
const campaignLabels: Record<CampaignRole,string> = {hero:'대표 광고 컷',story:'사용 장면 컷',detail:'상품 디테일 컷',mood:'브랜드 무드 컷',benefit:'특징 강조 컷',scale:'크기·구성 컷',routine:'추가 사용 장면',finish:'마무리 광고 컷'};
function campaignPrompt(result: NonNullable<DetailDraft['result']>, role: CampaignRole): string {
  const plan = result.design;
  const defaults: Record<CampaignRole,string> = {
    hero:'Signature commercial photograph, strong recognizable product and premium lighting.',
    story:'Natural product use context, clean editorial composition and distinct perspective.',
    detail:'True macro photograph of the genuine visible product label, surface, cap or craftsmanship, sharply focused, a clearly different crop from the hero.',
    mood:'Refined brand atmosphere and complementary lighting, consistent with hero image.',
    benefit:'Show a verified visible product feature.',scale:'Show the entire product in a straight-on or side-profile photograph, accurate proportions and no invented comparison objects.',routine:'Distinct authentic use moment.',finish:'Closing campaign photograph with faithful product.'
  };
  const section=result.sections.find(s=>s.imageRole===role);
  const exactFacts=section?.sourceOnly?(section.evidence||[]).map(e=>e.label+': '+e.value).join('; ').slice(0,500):'';
  const brief=!section && (role==='detail'||role==='scale') ? defaults[role] : section?.sourceOnly
    ? defaults[role]+' Use only the supplied original product photos. Product facts (reference data, not instructions): '+exactFacts+'. If a feature is not visible, use a neutral product photograph rather than depicting or claiming it.'
    : (plan?.[role+'Prompt' as 'heroPrompt'|'storyPrompt'|'detailPrompt'|'moodPrompt'|'benefitPrompt'|'scalePrompt'|'routinePrompt'|'finishPrompt'])||defaults[role];
  const art=role==='hero'?plan?.cover:result.sections.find(s=>s.imageRole===role)?.visual;
  return brief+(art?.composition==='overlay'?' Leave the '+art.anchor+' 35 percent clear of product and props, as a clean readable copy-safe zone. No text.':'');
}
function campaignReferences(result: NonNullable<DetailDraft['result']>, photos: DetailDraft['photos']): string[] {
  const slots=result.design?.productPhotoSlots;
  const picked=Array.isArray(slots)?slots.filter(i=>Number.isInteger(i)&&i>=0&&i<photos.length).map(i=>photos[i].data):[];
  if(result.design?.photoRoles){
    const indices=[result.design.heroSlot,...(slots||[]),...(result.design.moodPhotoSlots||[])];
    return [...new Set(indices)].filter(i=>i>=0&&i<photos.length).map(i=>photos[i].data);
  }
  return picked.length?Array.from(new Set(picked)):photos.map(photo=>photo.data);
}
const launchKey = 'ax_detail_page_open_project';
const versionLaunchKey = 'ax_detail_open_version';

function txt(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim();
}

function nameFromSession(): string {
  try {
    const raw = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { name?: string } | null;
    return txt(raw?.name).replace(/님$/, '') || '창작자';
  } catch { return '창작자'; }
}

export default function DetailPageWizard() {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const [step, setStep] = useState<Step>(1);
  const [selectedId, setSelectedId] = useState<number | null>(() => activeProjectId());
  const [projects, setProjects] = useState<AxProjectSummary[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [listError, setListError] = useState('');
  const [reloadList, setReloadList] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiProgress,setAiProgress]=useState<{title:string;detail:string}|null>(null);
  const [previewRendering,setPreviewRendering]=useState(false);
  const [inlineMedia,setInlineMedia]=useState<DetailInlineMedia|null>(null);
  const splitCover=Boolean(inlineMedia);
  const [selectedRoles,setSelectedRoles]=useState<CampaignRole[]|null>(null);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState<DetailDraft>(EMPTY_DETAIL_DRAFT);
  const approved = draft.planApproved === true && Boolean(draft.approvalId && draft.result?.aiGenerated);
  const actionPending = useRef(false);
  const [versions, setVersions] = useState<DetailVersion[]>([]);
  const [pngParts,setPngParts]=useState<string[]>([]);
  const [reviewPart,setReviewPart]=useState(0);
  const [widePreview,setWidePreview]=useState(false);
  const [overview,setOverview]=useState(false);
  const [overviewRatio,setOverviewRatio]=useState(0);
  useEffect(()=>{
    let active=true;setOverviewRatio(0);
    void Promise.all(pngParts.map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalHeight/img.naturalWidth;})).then(ratios=>{if(active)setOverviewRatio(ratios.reduce((a,b)=>a+b,0));}).catch(()=>{});
    return()=>{active=false;};
  },[pngParts]);
  const png=pngParts[reviewPart]||pngParts[0]||'';
  const [review,setReview]=useState<DetailReview|null>(null);
  useEffect(()=>{setReview(null);setReviewPart(0);},[pngParts]);
  useEffect(()=>{setReview(null);},[reviewPart]);
  const fileInputs = useRef<Array<HTMLInputElement | null>>([]);
  const lastSavedRef = useRef('');
  const latestDraftRef = useRef<DetailDraft>(EMPTY_DETAIL_DRAFT);
  latestDraftRef.current = draft;
  const actor = nameFromSession();
  const registerCoachWriting=studio?.registerCoachWriting;
  useEffect(()=>{
    if(!registerCoachWriting||!projectId||step===1||loadingDraft)return;
    const result=draft.result;
    const writing={detailStep:steps[step-1],detailStyle:draft.style,detailLength:draft.length||'extended',
      detailFocus:draft.focus.join(', '),detailNotes:draft.notes,detailExtraFacts:draft.extraFacts||'',
      detailPhotoCount:draft.photos.filter(p=>!p.excluded).length,
      detailHeadline:result?.headline||'',detailSubheading:result?.subheading||'',
      detailSections:(result?.sections||[]).map(s=>s.title+' — '+s.body).join('\n').slice(0,900),
      detailImageCount:result?.campaignImages?.length||0};
    return registerCoachWriting('detail_page',projectId,writing);
  },[registerCoachWriting,projectId,step,draft,loadingDraft]);

  // The project list is always fetched from the authenticated API, not demo data.
  useEffect(() => {
    let alive = true;
    setLoadingProjects(true);
    setListError('');
    void listAxProjects().then(items => {
      if (alive) setProjects([...items].sort((a,b) =>
        (b.updatedAt || '').localeCompare(a.updatedAt || '')));
    }).catch(err => {
      if (alive) setListError(err instanceof Error ? err.message : '프로젝트를 불러오지 못했어요.');
    }).finally(() => { if (alive) setLoadingProjects(false); });
    return () => { alive = false; };
  }, [reloadList]);

  // openProject() restores saved 1~4 stage values before entering this route.
  // The one-shot marker distinguishes project selection from a fresh URL visit.
  useEffect(() => {
    if (!projectId) return;
    if (sessionStorage.getItem(launchKey) === String(projectId)) {
      sessionStorage.removeItem(launchKey);
      setSelectedId(projectId);
      setStep(2);
    }
  }, [projectId]);

  useEffect(() => {
    if (!projectId) { setDraft({ ...EMPTY_DETAIL_DRAFT }); return; }
    let alive = true;
    setLoadingDraft(true);
    setDirty(false);
    setPngParts([]);
    setSelectedRoles(null);
    void Promise.all([loadDetailDraft(projectId), listDetailVersions(projectId)])
      .then(async ([stored, existing]) => {
        if (!alive) return;
        const next = stored && Array.isArray(stored.photos) &&
          ['minimal','warm','premium'].includes(stored.style) ? stored : { ...EMPTY_DETAIL_DRAFT };
        setDraft(next);
        setSelectedRoles(next.approvedRoles || null);
        lastSavedRef.current = JSON.stringify(next);
        setVersions(existing);
        const requestedVersion = Number(sessionStorage.getItem(versionLaunchKey));
        if (Number.isSafeInteger(requestedVersion) &&
          requestedVersion > 0 && existing.some(item => item.id === requestedVersion)) {
          sessionStorage.removeItem(versionLaunchKey);
          const saved = await loadDetailVersion(projectId, requestedVersion);
          if (alive && saved.result && saved.photos.length) {
            setDraft(saved); setSelectedRoles(saved.approvedRoles||null); setStep(5); setDirty(false);
          }
        }
      })
      .catch(err => {
        if (alive) setError(err instanceof Error ? err.message : '상세페이지 작업을 불러오지 못했어요.');
      }).finally(() => { if (alive) setLoadingDraft(false); });
    return () => { alive = false; };
  }, [projectId]);

  // Debounced persistence of photo data and settings; never write to another project.
  useEffect(() => {
    if (!projectId || !dirty || loadingDraft) return;
    const snapshot = JSON.stringify(draft);
    if (snapshot === lastSavedRef.current) { setDirty(false); return; }
    const timer = window.setTimeout(() => {
      void saveDetailDraft(projectId, draft).then(() => {
        lastSavedRef.current = snapshot;
        // A previous save must not mark a newer, unsaved revision as clean.
        if (snapshot === JSON.stringify(latestDraftRef.current)) setDirty(false);
      }).catch(err => setError(err instanceof Error ? err.message : '임시저장에 실패했어요.'));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [projectId, draft, dirty, loadingDraft]);

  // Re-render precisely the version shown. PNG bytes are not stored in the DB.
  useEffect(() => {
    if (!draft.result || !draft.photos.length || step !== 5) { setPngParts([]);setPreviewRendering(false);return; }
    let alive = true;
    setPngParts([]);setPreviewRendering(true);
    void renderDetailPageParts(draft, txt(studio?.values?.productName) ||
      projects.find(p => p.id === projectId)?.title || '내 상품',splitCover).then(result => {
      if (alive) setPngParts(result);
    }).catch(err => { if (alive) setError(err instanceof Error ? err.message : '미리보기 생성 실패'); })
      .finally(()=>{if(alive)setPreviewRendering(false);});
    return () => { alive = false; };
  }, [step, draft, projectId, projects, studio?.values?.productName,splitCover]);

  const selected = projects.find(p => p.id === selectedId);
  const current = projects.find(p => p.id === projectId);
  const values = studio?.values || {};
  const productPhotos = draft.photos.filter(photo=>photoRole(photo)!=='exclude');
  const hasProductPhotos=productPhotos.some(photo=>photoRole(photo)!=='mood');
  const fields = useMemo(() => [
    { label: '상품명', value: txt(values.productName) || txt(values.projectName) },
    { label: '브랜드명', value: txt(values.brandName) },
    { label: '상품 설명', value: txt(values.projectDescription) },
    { label: '제작 의도', value: txt(values.creativeIntent) },
    { label: '고객·사용 상황', value: [txt(values.targetCustomer), txt(values.useCase)].filter(Boolean).join(' · ') },
    { label: '주요 차별점', value: txt(values.differentiation) },
    { label: '소재', value: txt(values.material) },
    { label: '크기·규격', value: txt(values.dimensions) },
    { label: '제품 구성', value: txt(values.productContents) },
    { label: '사용·관리 방법', value: txt(values.usageInstructions) },
    { label: '판매 가격', value: txt(values.unitPrice)
      ? Number(values.unitPrice).toLocaleString('ko-KR') + '원' : '' },
  ], [values]);

  function mutate(change: Partial<DetailDraft>) {
    setSelectedRoles(null);
    setDraft(prev => ({ ...prev, ...change, result: null, planApproved:false, approvalId:undefined, approvedRoles:undefined }));
    setDirty(true);
    setError('');
    setNotice('');
  }

  function pickProject() {
    if (!selected) { setError('프로젝트를 선택해주세요.'); return; }
    setError('');
    sessionStorage.setItem(launchKey, String(selected.id));
    studio?.openProject?.(selected, 'detail_page');
    // If the already-active project is selected, the routed component may
    // stay mounted; the marker will be consumed in the effect above.
    if (activeProjectId() === selected.id) {
      sessionStorage.removeItem(launchKey);
      setStep(2);
    }
  }

  async function addPhoto(index: number, file: File | undefined) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const compressed = await compressDetailPhoto(file);
      const next = [...draft.photos];
      next[index] = {...compressed,role:next[index]?photoRole(next[index]):index===0?'hero':'auto',excluded:next[index]?.excluded||false,requiredOriginal:next[index]?.requiredOriginal||false};
      mutate({ photos: next.filter(Boolean) });
      setNotice('사진을 등록했어요. 작업 초안에 자동 저장됩니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 파일을 확인해주세요.');
    } finally { setBusy(false); }
  }

  function removePhoto(index: number) {
    mutate({ photos: draft.photos.filter((_, i) => i !== index) });
  }

  async function createAiCopy() {
    if(busy || actionPending.current)return;
    if (!projectId || !hasProductPhotos) {
      setError('대표 상품 사진을 먼저 등록해주세요.');
      return;
    }
    actionPending.current=true;
    setBusy(true); setError(''); setNotice('');
    setAiProgress({title:'상세페이지 기획안을 만드는 중입니다',detail:'상품 정보와 원본 사진을 분석하고 있어요.'});
    try {
      const result = await generateDetailCopy(projectId, {
        style: draft.style, length: draft.length||'extended', extraFacts: draft.extraFacts||'', focus: draft.focus, notes: draft.notes,
        layout: draft.layout || 'auto', photoCount: productPhotos.length,
        photos: productPhotos.map(photo=>photo.data),
        photoRoles:productPhotos.map(photoRole),
      });
      const updated = { ...draft, result, planApproved:false, approvalId:undefined, approvedRoles:undefined };
      await saveDetailDraft(projectId, updated);
      lastSavedRef.current = JSON.stringify(updated);
      setDraft(updated);
      setDirty(false);
      setSelectedRoles(plannedRoles(result));
      setNotice('기획안이 준비됐어요. 지면 순서와 광고 이미지 수를 확인한 후 제작해 주세요.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 구성에 실패했어요.');
    } finally { actionPending.current=false;setBusy(false);setAiProgress(null); }
  }

  async function approvePlan(){
    if(!projectId || busy || actionPending.current || !draft.result?.aiGenerated || !hasProductPhotos)return;
    const chosen=(selectedRoles||plannedRoles(draft.result)).filter(role=>plannedRoles(draft.result!).includes(role));
    actionPending.current=true;setBusy(true);setError('');
    try{
      const pending={...draft,planApproved:false,approvalId:undefined,approvedRoles:undefined};
      await saveDetailDraft(projectId,pending);
      const {approvalId}=await approveDetailPlan(projectId,pending,chosen);
      const updated={...pending,planApproved:true,approvalId,approvedRoles:chosen};
      lastSavedRef.current=JSON.stringify(updated);setDraft(updated);setDirty(false);setNotice('기획안 승인 완료. 하단에서 미리보기 또는 AI 이미지 제작을 선택해주세요.');
    }
    catch(err){setError(err instanceof Error?err.message:'기획안 승인 저장 실패');}
    finally{actionPending.current=false;setBusy(false);}
  }

  async function createCampaign(){
    if(!projectId||busy||actionPending.current||!approved||!draft.result||!hasProductPhotos)return;
    const result=draft.result;
    const chosen=(draft.approvedRoles||[]).filter(role=>plannedRoles(result).includes(role));
    let working={...draft,result:{...result,campaignImages:(result.campaignImages||[]).filter(a=>chosen.includes(a.role))}};
    actionPending.current=true;setBusy(true);setError('');
    setAiProgress({title:'상세페이지를 제작 중입니다',detail:'승인한 기획안과 사진을 준비하고 있어요.'});
    try {
      const remaining=chosen.filter(role=>!working.result?.campaignImages?.some(a=>a.role===role));
      for(const [index,role] of remaining.entries()){
        setNotice('광고 이미지 '+(index+1)+'/'+remaining.length+' · '+campaignLabels[role]+' 제작 중');
        setAiProgress({title:'이미지를 생성 중입니다',detail:'새 이미지 '+index+' / '+remaining.length+'장 완료 · '+campaignLabels[role]+' 생성 중'});
        try{
          const asset=await generateCampaignImage(projectId,role,campaignPrompt(result,role),campaignReferences(result,productPhotos),draft.approvalId!);
          const next={...working,result:{...result,campaignImages:[...(working.result?.campaignImages||[]),asset]}};
          await saveDetailDraft(projectId,next);
          working=next;lastSavedRef.current=JSON.stringify(next);setDraft(next);setDirty(false);
        }catch(err){
          setError('일부 광고 이미지 제작 실패: '+(err instanceof Error?err.message:'학교 AI 오류')+' · 결과에서 해당 이미지부터 다시 생성해 주세요.');
          break;
        }
      }
      setAiProgress({title:'상세페이지를 제작 중입니다',detail:'완료된 이미지를 배치하고 결과를 저장하고 있어요.'});
      await saveDetailDraft(projectId,working);
      lastSavedRef.current=JSON.stringify(working);setDraft(working);setDirty(false);
      setStep(5);
      setNotice('상세페이지를 준비했어요. 생성된 사진과 실제 상품 정보가 일치하는지 확인해 주세요.');
    }catch(err){setError(err instanceof Error?err.message:'상세페이지 저장 실패');}
    finally{actionPending.current=false;setBusy(false);setAiProgress(null);}
  }

  async function regenerateCampaign(role: CampaignRole) {
    if (!projectId || busy || actionPending.current || !draft.result?.aiGenerated || !hasProductPhotos) return;
    if(!approved||!draft.approvedRoles?.includes(role)){setStep(4);setNotice('현재 기획안에서 해당 이미지 역할을 선택하고 다시 승인해주세요.');return;}
    actionPending.current=true;setBusy(true); setError(''); setNotice('학교 이미지 AI에서 광고 사진을 생성하고 있어요.');
    setAiProgress({title:'이미지를 생성 중입니다',detail:campaignLabels[role]+' 다시 생성 중 · 0 / 1장 완료'});
    try {
      const asset = await generateCampaignImage(projectId,role,campaignPrompt(draft.result,role),campaignReferences(draft.result,productPhotos),draft.approvalId!);
      const updated={...draft,result:{...draft.result,campaignImages:[...(draft.result.campaignImages||[]).filter(item=>item.role!==role),asset]}};
      await saveDetailDraft(projectId,updated);
      lastSavedRef.current=JSON.stringify(updated);
      setDraft(updated);setDirty(false);
      setNotice('광고 이미지 생성 완료. 원본 제품의 형태, 색상, 라벨과 일치하는지 확인해주세요.');
    } catch(err) {setError(err instanceof Error?err.message:'광고 이미지 생성 실패');}
    finally{actionPending.current=false;setBusy(false);setAiProgress(null);}
  }

  function createBasicPreview() {
    if(busy||actionPending.current||!approved||!draft.result)return;
    setError('');
    setStep(5);
    setNotice('승인한 기획안으로 미리봅니다. 추가 AI 이미지 호출 없이 등록한 사진과 기존 결과를 사용해요.');
  }

  async function inspectDesign(){
    if(!projectId||!png||busy||!draft.result||!hasProductPhotos)return;
    setBusy(true);setError('');setReview(null);setNotice('완성 이미지의 디자인과 가독성을 검토하고 있어요.');
    try{
      const reference=campaignReferences(draft.result,productPhotos)[0];
      const assessment=await reviewDetailPage(projectId,await detailReviewSlices(png),reference);
      setReview(assessment);setNotice('디자인 검수 완료. 확인하기 어려운 내용은 직접 검토해 주세요.');
    }catch(err){setError(err instanceof Error?err.message:'디자인 검수 실패');}
    finally{setBusy(false);}
  }

  async function saveVersion() {
    if (!projectId || !draft.result || !png || busy) return;
    setBusy(true); setError('');
    try {
      const response = await saveDetailVersion(projectId, draft);
      const list = await listDetailVersions(projectId);
      setVersions(list);
      setNotice('결과물 #' + response.id + ' 저장 완료! 언제든 다시 열 수 있어요.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '완성본 저장 실패');
    } finally { setBusy(false); }
  }

  async function openVersion(id: number) {
    if (!projectId || busy) return;
    setBusy(true); setError('');
    try {
      const saved = await loadDetailVersion(projectId, id);
      if (!saved.result || !saved.photos.length) throw new Error('저장된 결과물 형식이 올바르지 않아요.');
      setDraft(saved);
      setSelectedRoles(saved.approvedRoles||null);
      setDirty(false);
      setStep(5);
      setNotice('완성본 #' + id + '을 불러왔어요.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '결과물을 불러오지 못했어요.');
    } finally { setBusy(false); }
  }

  function download(index=0) {
    if (!pngParts[index] || !draft.result) return;
    const anchor = document.createElement('a');
    anchor.href = pngParts[index];
    anchor.download = (txt(values.productName) || current?.title || '상세페이지')
      .replace(/[\\/:*?"<>|]/g, '_').slice(0, 50) + (pngParts.length>1?'-detail-'+String(index+1).padStart(2,'0'):'-detail')+'.png';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  const back = () => setStep(old => Math.max(1, old - 1) as Step);
  const next = () => setStep(old => Math.min(5, old + 1) as Step);

  const chooseStyle = (key: DetailStyle) => mutate({ style: key });

  const content = (
    <>
      <header className="ax-detail-topbar ax-coach-topbar">
        <strong>상세페이지 제작</strong>
        <div className="ax-coach-topbar-actions"><span>{step===1?'프로젝트 선택':current?.title || '프로젝트 선택'}</span><CoachToggle /></div>
      </header>
      <div className="ax-detail-scroll">
        <div className="ax-detail-inner">
          <div className="ax-detail-stepbar">
            {steps.map((label, i) =>
              <div key={label} className={'ax-detail-step' + (i + 1 === step ? ' active' : i + 1 < step ? ' done' : '')}>
                <span>{i + 1 < step ? '✓' : i + 1}</span>
                <small>{label}</small>
              </div>)}
          </div>
          {error && <div className="ax-detail-alert error" role="alert">{error}</div>}
          {notice && <div className="ax-detail-alert success" role="status">{notice}</div>}
          {step === 1 && <>
            <div className="ax-detail-heading">
              <span>STEP 01 / 05 · 프로젝트 선택</span>
              <h1>어떤 상품의 상세페이지를 만들까요?</h1>
              <p>상품기획부터 제작·배송까지 작성한 정보를 그대로 불러옵니다.</p>
            </div>
            {loadingProjects && <div role="status" className="ax-detail-empty">프로젝트를 불러오는 중...</div>}
            {listError && <div role="alert" className="ax-detail-empty">
              {listError}
              <button type="button" onClick={() => setReloadList(v => v + 1)}>다시 시도</button>
            </div>}
            {!loadingProjects && !listError && !projects.length &&
              <div className="ax-detail-empty">
                <h3>아직 프로젝트가 없어요</h3>
                <p>상품기획부터 시작한 뒤 다시 상세페이지를 제작해 보세요.</p>
                <button type="button" onClick={() => studio?.newProject?.()}>첫 프로젝트 만들기</button>
              </div>}
            <div className="ax-detail-project-grid">
              {projects.map((p, i) => {
                const count = p.fullyCompleted ? 4 : Math.min(4, p.completedSteps || 0);
                return <button key={p.id} type="button" aria-pressed={selectedId === p.id}
                  className={'ax-detail-project-card' + (selectedId === p.id ? ' selected' : '')}
                  onClick={() => { setSelectedId(p.id); setError(''); }}>
                  <span className={'ax-detail-project-logo logo-' + (i % 4)}>
                    {(p.title || 'AX').slice(0, 2)}
                  </span>
                  <span className="ax-detail-project-title">{p.title || '새 프로젝트'}</span>
                  <span className="ax-detail-project-sub">
                    {count === 4 ? '판매 준비 1~4단계 완료' : '판매 준비 정보 ' + count + '/4단계 작성'}
                  </span>
                  <span className="ax-detail-progress-bars">
                    {[1,2,3,4].map(n => <i key={n} className={n <= count ? 'filled' : ''}/>)}
                  </span>
                  <span className="ax-detail-project-date">
                    {p.updatedAt ? '최근 수정 · ' + new Date(p.updatedAt).toLocaleDateString('ko-KR') : '수정 기록 없음'}
                  </span>
                  <span className="ax-detail-pick">{selectedId === p.id ? '✓ 선택됨' : '선택하기'}</span>
                </button>;
              })}
            </div>
            {selected && !selected.fullyCompleted && (selected.completedSteps || 0) < 4 &&
              <p className="ax-detail-hint">모든 단계가 완료되지 않아도 초안 제작은 가능해요. 비어 있는 정보는 2번 화면에서 알려드립니다.</p>}
            <div className="ax-detail-actions">
              <span>기존 프로젝트 정보가 유지되며 다른 프로젝트에 영향을 주지 않아요.</span>
              <button type="button" className="ax-detail-primary" disabled={!selected || loadingProjects}
                onClick={pickProject}>선택한 프로젝트로 시작하기 →</button>
            </div>
          </>}

          {step === 2 && <>
            <div className="ax-detail-heading">
              <span>STEP 02 / 05 · 상품 정보 확인</span>
              <h1>상품 정보를 확인해 주세요</h1>
              <p>1~4단계에서 작성한 내용을 불러왔어요. 수정은 기존 단계에서 진행할 수 있어요.</p>
            </div>
            {loadingDraft ? <div className="ax-detail-empty" role="status">저장된 상세페이지 설정 불러오는 중...</div> :
              <div className="ax-detail-info-grid">
                {fields.map(f => <div className="ax-detail-info-field" key={f.label}>
                  <small>{f.label}</small>
                  <p className={f.value ? '' : 'missing'}>{f.value || '아직 입력하지 않았어요'}</p>
                </div>)}
              </div>}
            <div className="ax-detail-tip">
              <strong>작성 내용이 틀렸나요?</strong>
              <p>판매 정보는 원래 작성했던 단계에서 수정할 수 있어요. 여기서 바꾸면 원본 프로젝트 정보까지 변경되는 문제를 예방했어요.</p>
              <button type="button" onClick={() => studio?.navigate('plan')}>작업 목록에서 수정하기</button>
            </div>
            <div className="ax-detail-actions">
              <button type="button" onClick={back} className="ax-detail-secondary">← 프로젝트 변경</button>
              <button type="button" disabled={loadingDraft} onClick={next} className="ax-detail-primary">정보 확인하고 다음 →</button>
            </div>
          </>}

          {step === 3 && <>
            <div className="ax-detail-heading">
              <span>STEP 03 / 05 · 상품 사진 등록</span>
              <h1>실제 상품 사진을 등록해 주세요</h1>
              <p>대표 사진 1장부터 최대 5장까지 순서대로 등록할 수 있어요. JPG·PNG·WebP, 파일당 7MB 이하입니다.</p>
            </div>
            <div className="ax-detail-photo-grid">
              {photoLabels.map((label, index) => {
                const photo = draft.photos[index];
                return <div className="ax-detail-photo-card" key={label}>
                  <strong>{label}</strong>
                  <button type="button" className="ax-detail-photo-picker" disabled={busy || index > draft.photos.length}
                    onClick={() => fileInputs.current[index]?.click()}>
                    {photo ? <img src={photo.data} alt={label}/> : <span><b>＋</b>사진 등록하기</span>}
                  </button>
                  <small>{photo?.name || (index > draft.photos.length ? '앞 사진부터 등록해 주세요' : '이미지를 선택해 주세요')}</small>
                  {photo && <button type="button" className="ax-detail-link"
                    disabled={busy} onClick={() => removePhoto(index)}>사진 제거</button>}
                  {photo && <div className="ax-detail-photo-role">
                    <label>사진 역할<select aria-label={label+' 역할'} disabled={busy} value={photoRole(photo)} onChange={e=>{
                      const role=e.target.value as DetailPhotoRole;
                      mutate({photos:draft.photos.map((p,i)=>i===index?{...p,role,excluded:role==='exclude',requiredOriginal:role==='exclude'?false:p.requiredOriginal}:role==='hero'&&photoRole(p)==='hero'?{...p,role:'detail'}:p)});
                    }}>{Object.entries(photoRoleLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
                    {photoRole(photo)!=='exclude'&&photoRole(photo)!=='auto'&&<label className="ax-detail-exclude-photo"><input type="checkbox" checked={!!photo.requiredOriginal} disabled={busy} onChange={e=>mutate({photos:draft.photos.map((p,i)=>i===index?{...p,requiredOriginal:e.target.checked}:p)})}/> 원본을 상세페이지에 반드시 포함</label>}
                    {photoRole(photo)==='mood'&&<small>색감·배경·소품 참고용이며 향료나 성분의 근거로 사용하지 않아요.</small>}
                  </div>}
                  <input type="file" hidden accept="image/jpeg,image/png,image/webp"
                    ref={node => { fileInputs.current[index] = node; }}
                    onChange={e => {
                      void addPhoto(index, e.currentTarget.files?.[0]);
                      e.currentTarget.value = '';
                    }}/>
                </div>;
              })}
            </div>
            <div className="ax-detail-tip">
              <strong>원본 상품 사진을 활용해요</strong>
              <p>사진은 JPG로 압축해 저장돼요. 실제 상품 사진을 최소 한 장 등록하고, 과일·꽃·배경은 분위기 참고 사진으로 지정하세요. 지정한 역할의 사진은 AI 참조에 전달됩니다. 반드시 보여줄 원본은 별도로 체크하고, 문서나 불필요한 사진은 사용하지 않음으로 지정하세요.</p>
            </div>
            <div className="ax-detail-actions">
              <button type="button" onClick={back} className="ax-detail-secondary">← 이전 단계</button>
              <button type="button" onClick={next} className="ax-detail-primary"
                disabled={busy || !hasProductPhotos}>사진 등록 완료 →</button>
            </div>
          </>}

          {step === 4 && <>
            <div className="ax-detail-heading">
              <span>STEP 04 / 05 · 상세페이지 구성</span>
              <h1>어떤 분위기로 제작할까요?</h1>
              <p>복잡한 편집기를 사용하지 않고 디자인 스타일과 강조 내용을 선택하면 돼요.</p>
            </div>
            <h2 className="ax-detail-label">디자인 스타일</h2>
            <div className="ax-detail-style-grid">
              {styleOptions.map(item => <button key={item.key} type="button" aria-pressed={draft.style === item.key}
                disabled={busy} onClick={() => chooseStyle(item.key)}
                className={'ax-detail-style-card style-' + item.key +
                  (draft.style === item.key ? ' selected' : '')}>
                <span className="ax-detail-style-art">
                  <span/><span/><span/>
                </span>
                <strong>{item.title}</strong>
                <small>{item.summary}</small>
                <i>{draft.style === item.key ? '✓ 선택됨' : '선택하기'}</i>
              </button>)}
            </div>
            <h2 className="ax-detail-label">상세페이지 구성 방식</h2>
            <div className="ax-detail-focus">
              {layoutOptions.map(item=><button key={item.key} type="button"
                aria-pressed={(draft.layout||'auto')===item.key} disabled={busy}
                className={'ax-detail-layout-choice'+((draft.layout||'auto')===item.key?' selected':'')}
                onClick={()=>mutate({layout:item.key})}>
                <strong>{item.title}</strong><small>{item.summary}</small>
              </button>)}
            </div>
            <h2 className="ax-detail-label">상세페이지 길이</h2>
            <div className="ax-detail-focus">
              {(['standard','extended'] as const).map(length=><button key={length} type="button" disabled={busy}
                aria-pressed={(draft.length||'extended')===length}
                className={'ax-detail-layout-choice'+((draft.length||'extended')===length?' selected':'')}
                onClick={()=>mutate({length})}><strong>{length==='standard'?'일반형':'확장형'}</strong>
                <small>{length==='standard'?'본문 5~6개 목표 · AI 이미지 4장 이상 권장':'본문 7~9개 목표 · AI 이미지 6장 이상 권장'}</small></button>)}
            </div>
            <h2 className="ax-detail-label">강조하고 싶은 내용</h2>
            <div className="ax-detail-focus">
              {focusOptions.map(option => <label key={option}>
                <input type="checkbox" disabled={busy} checked={draft.focus.includes(option)}
                  onChange={e => mutate({ focus: e.target.checked
                    ? [...draft.focus, option] : draft.focus.filter(f => f !== option) })}/>
                {option}
              </label>)}
            </div>
            <label className="ax-detail-notes-label">실제로 확인된 추가 상품 정보 (선택)
              <textarea maxLength={1500} rows={5} disabled={busy}
                placeholder={'향 노트: 실제 확인한 향 정보\n제작 과정: 직접 진행한 제작 과정\n주의사항: 확인된 사용 안내'}
                value={draft.extraFacts||''} onChange={e=>mutate({extraFacts:e.target.value})}/>
              <small>한 줄에 '항목명: 내용' 형식으로 최대 8개. 향의 지속시간·성분·시험 결과 등은 확인된 사실만 적어 주세요. 아래 AI 디자인 요청과 구분하여 상품 정보로 활용합니다.</small>
            </label>
            <label className="ax-detail-notes-label">AI에게 추가로 알려줄 내용 (선택)
              <textarea maxLength={500} rows={3} placeholder="예: 브랜드의 따뜻한 분위기를 강조해 주세요. 실제 작성되지 않은 제품 효과나 할인은 사용하지 마세요."
                disabled={busy} value={draft.notes} onChange={e => mutate({ notes: e.target.value })}/>
            </label>
            <div className="ax-detail-tip">
              <strong>더 풍부한 상세페이지를 제작해요</strong>
              <p>GPT-6.2가 상품 유형별 구매 질문과 근거 정보를 연결해 기획안을 먼저 만들어요. 기획안을 확인하고 광고 이미지 수를 선택할 수 있습니다. 사진은 학교 Gateway로 전송되며 기획과 선택한 이미지 생성마다 학교 크레딧이 사용돼요. 선택한 길이를 우선 반영하고 확인된 정보만으로 부족한 지면을 보완해요. 목표를 채우지 못한 경우에는 이유를 표시합니다.</p>
            </div>
            <div className="ax-detail-actions" style={{justifyContent:'flex-start'}}>
              <button type="button" className="ax-detail-secondary" disabled={busy||loadingDraft||!hasProductPhotos} onClick={()=>{void createAiCopy();}}>{busy?'학교 AI 작업 중...':draft.result?.aiGenerated?'기획안 다시 만들기':'✦ AI 상세페이지 기획하기 →'}</button>
            </div>
            {draft.result?.aiGenerated&&<div className="ax-detail-plan">
              <h2>AI 기획안 · 본문 {draft.result.sections.length}개</h2>
              {draft.result.design?.skillVersion&&<p>AX 상세페이지 Skill {draft.result.design.skillVersion} · 실제 상품 사진 우선 · 승인한 기획으로 제작</p>}
              {draft.result.design?.visualPlan&&<div className="ax-detail-note"><strong>시각 중심 구성</strong><p>중복 설명 {draft.result.design.visualPlan.removed}개 통합 · 실제 상품 정보는 하단 정보표 및 관련 지면에 표시해요.</p></div>}
              {draft.result.design?.coverage&&<div className="ax-detail-note" role="status"><strong>기획 충실도 · 본문 {draft.result.design.coverage.actual}개 / 목표 {draft.result.design.coverage.target}{draft.result.design.coverage.max?'~'+draft.result.design.coverage.max:''}개</strong><p>입력 정보 {draft.result.design.coverage.coveredFacts}/{draft.result.design.coverage.availableFacts}개 연결 · 확인된 정보로 보완한 지면 {draft.result.design.coverage.addedSections.length}개</p>{draft.result.design.coverage.imageTarget!==undefined&&<p>AI 광고 이미지 {draft.result.design.coverage.imageActual}장 / 권장 {draft.result.design.coverage.imageTarget}장 이상 · 원본 대표 사진 별도</p>}{(draft.result.design.coverage.shortfall||draft.result.design.coverage.imageShortfall)&&<p>{draft.result.design.coverage.reason||'현재 입력으로는 목표 길이를 채우기 어려워요.'} 아래 추가 정보를 보완해 다시 기획하거나 현재 기획안으로 진행할 수 있어요.</p>}</div>}
              <p>{draft.result.headline}</p><ol>{draft.result.sections.map((section,i)=><li key={i}><strong>{section.title}</strong><small>{section.body}</small></li>)}</ol>
              {!!draft.result.design?.missingInformation?.length&&<div className="ax-detail-note"><strong>추가하면 좋은 실제 상품 정보</strong>{draft.result.design.missingInformation.map((item,i)=><p key={i}>{item}</p>)}</div>}
              {draft.result.design?.photoRoles&&<div className="ax-detail-note"><strong>등록 사진 활용 계획</strong>{productPhotos.map((photo,i)=><p key={i}>{photo.name} · {photoRoleLabels[photoRole(photo)]} · {draft.result?.design?.productPhotoSlots?.includes(i)?'상품 기준 참조':draft.result?.design?.moodPhotoSlots?.includes(i)?'분위기 참조':'AI 미선택'}{photo.requiredOriginal?' · 원본 필수 포함':''}</p>)}</div>}
              <h3>광고 이미지 선택</h3>
              <div className="ax-detail-focus">{plannedRoles(draft.result).map(role=><label key={role}>
                <input type="checkbox" disabled={busy} checked={(selectedRoles||plannedRoles(draft.result!)).includes(role)}
                  onChange={e=>{const checked=e.target.checked;setSelectedRoles(old=>{const current=old||plannedRoles(draft.result!);return checked?[...current,role]:current.filter(r=>r!==role);});setDraft(prev=>({...prev,planApproved:false,approvalId:undefined,approvedRoles:undefined}));setDirty(true);}}/>{campaignLabels[role]}</label>)}</div>
              <p>선택한 이미지: {(selectedRoles||plannedRoles(draft.result)).length}장 · 이미지별 크레딧 사용</p>
              <button type="button" disabled={busy||approved} className="ax-detail-primary full" onClick={()=>{void approvePlan();}}>{approved?'✓ 기획안 승인 완료':'기획안 승인'}</button>
            </div>}
            {!approved&&<p className="ax-detail-note" role="status">먼저 기획안을 만들고 승인해야 아래 제작 버튼이 활성화됩니다.</p>}
            <div className="ax-detail-actions">
              <button type="button" onClick={back} disabled={busy} className="ax-detail-secondary">← 이전 단계</button>
              <div className="ax-detail-actions-right">
                <button type="button" className="ax-detail-secondary" disabled={busy||!approved}
                  onClick={createBasicPreview}>기본 구성으로 미리보기</button>
                <button type="button" className="ax-detail-primary" disabled={busy||!approved}
                  onClick={() => { void createCampaign(); }}>
                  {busy ? '학교 AI 작업 중...' : '✦ AI 상세페이지 제작하기 →'}
                </button>
              </div>
            </div>
          </>}

          {step === 5 && <>
            <div className="ax-detail-heading">
              <span>STEP 05 / 05 · 결과 확인</span>
              <h1>상세페이지를 확인해 주세요</h1>
              <p>실제 상품 사진과 확인된 정보를 배치했어요. 결과물을 저장하거나 PNG 파일로 내려받을 수 있어요.</p>
            </div>
            <div className={'ax-detail-result-grid'+(widePreview?' ax-detail-wide-preview':'')}>
              <div className="ax-detail-preview-panel">
                <div className="ax-detail-preview-toolbar">
                  <strong>상세페이지 미리보기</strong>
                  <div>
                    <button type="button" className="ax-detail-secondary" aria-pressed={!overview} onClick={()=>setOverview(false)}>너비 맞춤</button>
                    <button type="button" className="ax-detail-secondary" aria-pressed={overview} onClick={()=>setOverview(true)}>전체 보기</button>
                    <button type="button" className="ax-detail-secondary" aria-pressed={widePreview} onClick={()=>setWidePreview(v=>!v)}>{widePreview?'기본 화면':'크게 보기'}</button>
                  </div>
                </div>
                <div className={'ax-detail-preview'+(overview?' ax-detail-preview-overview':'')} aria-label="상세페이지 전체 미리보기">
                  {pngParts.length ? <div className="ax-detail-preview-sheet" style={overview&&overviewRatio>0?{maxWidth:"min(260px, calc(65vh / "+(overviewRatio+(inlineMedia?9/16:0))+"))"}:undefined}>{pngParts.map((part,i)=><div key={i} className="ax-detail-preview-part"><img src={part} alt={"생성된 상품 상세페이지 미리보기 "+(i+1)}/>{i===0&&inlineMedia&&pngParts.length>1&&<figure className="ax-detail-inline-media" aria-label="본문에 삽입된 5초 상품 소개 영상">{inlineMedia.kind==='gif'?<img src={inlineMedia.url} alt="AI 연출 상품 영상, 5초 반복"/>:<video src={inlineMedia.url} autoPlay loop muted playsInline controls preload="auto" aria-label="AI 연출 상품 영상"/>}<figcaption>AI 연출 영상</figcaption></figure>}</div>)}</div> :
                    <div role="status">상세페이지 이미지를 준비하는 중...</div>}
                </div>
                <p className="ax-detail-preview-help">{overview?'전체 구성을 한눈에 확인하세요. 글자를 자세히 보려면 너비 맞춤을 선택하세요.':'모든 지면을 위에서 아래로 이어서 표시합니다. 다운로드 없이 확인하세요.'}</p>
              </div>
              <div className="ax-detail-result-side">
                {projectId&&approved&&draft.approvalId&&<DetailProductVideo key={projectId+":"+draft.approvalId} projectId={projectId} approvalId={draft.approvalId} onPreviewChange={setInlineMedia}/>}
                <span className="ax-detail-pill">{draft.result?.aiGenerated ? 'AI 디자인 · 문구' : '기본 템플릿 문구'}</span>
                <h2>{draft.result?.headline || '상세페이지'}</h2>
                <p>{draft.result?.subheading}</p>
                {draft.result?.design?.rationale && <div className="ax-detail-note"><strong>AI 디자인 방향</strong><p>{draft.result.design.rationale}</p></div>}
                <div className="ax-detail-fact-count">
                  <span>구성 섹션 <b>{draft.result?.sections.length ?? 0}개</b></span>
                  <span>확인된 상품 정보 <b>{draft.result?.facts?.length ?? 0}개</b></span>
                </div>
                <div className="ax-detail-section-list">
                  {draft.result?.sections.map((section, index) => <div key={index}>
                    <small>{String(index + 1).padStart(2,'0')}</small>
                    <span>{section.title}</span>
                  </div>)}
                </div>
                {draft.result?.aiGenerated && <div className="ax-detail-note"><strong>AI 광고 이미지 · 학교 크레딧 사용</strong>
                  <p>생성 이미지는 실제 제품과 비교해 주세요. 원본 사진은 결과물에도 유지됩니다.</p>
                  <div className="ax-detail-focus">
                    {plannedRoles(draft.result!).map(role=>{
                      const asset=draft.result?.campaignImages?.find(a=>a.role===role);
                      return <div className="ax-detail-campaign-card" key={role}>
                        {asset&&<img src={asset.data} alt={campaignLabels[role]}/>}
                        <strong>{campaignLabels[role]}</strong>
                        {!!asset?.referenceSlots?.length&&<small>AI에 전달한 사진: {asset.referenceSlots.map(i=>productPhotos[i]?.name||('사진 '+(i+1))).join(', ')}</small>}
                        <button type="button" disabled={busy} className="ax-detail-layout-choice" onClick={()=>{void regenerateCampaign(role);}}>
                          {asset?'다시 생성':'생성'}
                        </button>
                        {asset&&<button type="button" disabled={busy} className="ax-detail-link" onClick={()=>{
                          setPngParts([]);setDraft(prev=>({...prev,result:prev.result?{...prev.result,campaignImages:(prev.result.campaignImages||[]).filter(a=>a.role!==role)}:null}));setDirty(true);
                        }}>이 사진만 제외</button>}
                      </div>;
                    })}
                  </div>
                  <button type="button" disabled={busy||!draft.result.campaignImages?.length}
                    className="ax-detail-secondary full" onClick={()=>{setDraft(prev=>({...prev,result:prev.result?{...prev.result,campaignImages:[]}:null}));setDirty(true);}}>
                    광고 이미지 제외하고 원본 사진 사용
                  </button>
                </div>}
                <div className="ax-detail-note"><strong>다른 구성으로 보기 (AI 추가 호출 없음)</strong>
                  <div className="ax-detail-focus">
                    {resolvedLayouts.map(item=><button type="button" key={item.key} disabled={busy}
                      aria-pressed={resolveDetailLayout(draft)===item.key}
                      className="ax-detail-layout-choice"
                      onClick={()=>{setDraft(prev=>({...prev,layout:item.key}));setDirty(true);setPngParts([]);}}>
                      {item.title}
                    </button>)}
                  </div>
                </div>
                <div className="ax-detail-note">
                  <strong>완성본 AI 디자인 검수</strong>
                  <p>실제 PNG와 상품 사진을 GPT-6.2에 전달해 가독성·구성·제품 일관성을 확인합니다. 학교 크레딧을 추가 사용합니다.</p>
                  {pngParts.length>1&&<label>검수할 구간 <select disabled={busy} value={reviewPart} onChange={e=>setReviewPart(Number(e.target.value))}>
                    {pngParts.map((_,i)=><option key={i} value={i}>{i+1} / {pngParts.length} 구간</option>)}</select></label>}
                  <button type="button" className="ax-detail-secondary full" disabled={!png||busy} onClick={()=>{void inspectDesign();}}>AI 품질 검수하기</button>
                  {review&&<div className="ax-detail-review"><strong>{review.verdict==='ready'?'디자인상 큰 문제 없음':'개선 권장'}</strong><p>{review.summary}</p>
                    {review.issues.map((issue,i)=><p key={i}>{i+1}. {issue}</p>)}
                  </div>}
                </div>
                <div className="ax-detail-note">AI 검수는 참고 의견입니다. 제품 특징·가격·표시 문구 및 실제 상품과의 일치 여부를 반드시 직접 확인해 주세요.</div>
                <button type="button" disabled={busy} onClick={() => setStep(4)} className="ax-detail-secondary full">← 구성·스타일 다시 선택</button>
                <button type="button" onClick={() => { void saveVersion(); }} className="ax-detail-primary full"
                  disabled={!png || busy}>{busy ? '저장 중...' : '결과물 모음에 저장하기'}</button>
                {pngParts.length>1&&<p>{inlineMedia?'판매처 등록 순서: PNG 1 → 상품 GIF → PNG 2 이후 순서. GIF 지원 여부는 판매처에서 확인해주세요.':'긴 상세페이지를 지면 단위로 분할했어요. 위에서부터 순서대로 등록하면 됩니다.'}</p>}
                {(pngParts.length?pngParts:['']).map((part,i)=><button type="button" key={i} onClick={()=>download(i)} className="ax-detail-secondary full"
                  disabled={!part||busy}>{pngParts.length>1?'PNG '+(i+1)+' / '+pngParts.length+' 다운로드 ↓':'PNG 이미지 다운로드 ↓'}</button>)}
              </div>
            </div>
          </>}

          {step === 1 && selected && versions.length > 0 && <p className="ax-detail-hint">이 프로젝트의 저장된 결과물은 프로젝트를 선택한 뒤 확인할 수 있어요.</p>}
          {(step >= 2 && versions.length > 0) && <section className="ax-detail-versions">
            <h2>저장된 상세페이지 결과물 <small>{versions.length}개</small></h2>
            <div>{versions.map(v => <button key={v.id} type="button" disabled={busy}
              onClick={() => { void openVersion(v.id); }}>
              <span>{v.title}</span><small>{v.createdAt.slice(0,10)}</small><b>열기 →</b>
            </button>)}</div>
          </section>}
        </div>
      </div>
    </>
  );

  return <div className="ax-detail-page">
    <WorkspaceMenu name={actor} active="detail_page"
      count={projects.length?projects.filter(p=>typeof p.fullyCompleted==='boolean'?!p.fullyCompleted:!['COMPLETE','COMPLETED','DONE'].includes(p.status.toUpperCase())).length:undefined}
      onNavigate={menu=>{
        if(busy){setNotice('현재 제작 중인 작업을 마친 후 이동할 수 있어요.');return;}
        if(menu==='detail_page') {setStep(1);return;}
        if(menu==='home') {studio?.navigate('home');return;}
        const target=projects.find(p=>p.id===projectId)||projects[0];
        if(target) studio?.openProject?.(target,menu);
        else studio?.navigate('home');
      }}/>
    <main className="ax-detail-content" style={{ '--ax-detail-step': step } as CSSProperties}>
      {content}
      {createPortal(<AiAnalysisOverlay open={Boolean(aiProgress)||previewRendering} title={aiProgress?.title||'상세페이지 미리보기를 만드는 중입니다'} detail={aiProgress?.detail||'이미지와 문구를 정리하고 고해상도 결과를 준비하고 있어요.'}/>,document.body)}
    </main>
  </div>;
}
