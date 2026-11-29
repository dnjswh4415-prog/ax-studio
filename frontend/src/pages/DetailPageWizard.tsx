import DetailProductVideo from '../components/DetailProductVideo';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { createPortal } from 'react-dom';
import { CoachToggle } from '../components/CoachToggle';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { StudioContext } from '../interaction';
import { activeProjectId, listAxProjects, type AxProjectSummary } from '../workspaceApi';
import { EMPTY_DETAIL_DRAFT, compressDetailPhoto,
  generateDetailCopy, generateCampaignImage, approveDetailPlan, reviewDetailPage, listDetailVersions, loadDetailDraft, loadDetailVersion,
  saveDetailDraft, saveDetailVersion, type DetailDraft, type CampaignRole,
  type DetailVersion } from '../detailPageApi';
import { detailReviewSlices, renderDetailPageParts } from '../detailPageCanvas';
import { resolveDetailLayout } from '../detailPageTemplate';
import '../detail-page.css';
import WorkspaceMenu from '../components/WorkspaceMenu';
import { photoRole, resolvedLayouts, plannedRoles, campaignLabels, campaignPrompt, campaignReferences } from '../features/detail-page/detailOptions';
import DetailPhotoUpload from '../features/detail-page/DetailPhotoUpload';
import DetailStyleForm from '../features/detail-page/DetailStyleForm';
import DetailPlanApproval from '../features/detail-page/DetailPlanApproval';
import DetailPreview from '../features/detail-page/DetailPreview';
import DetailProductionStatus from '../features/detail-page/DetailProductionStatus';
import {campaignRetryBudget,withCampaignRetry} from '../features/detail-page/detailCampaignRetry';
import {productionInventory} from '../features/detail-page/detailProduction';
import { reviewReferences, combineReviews } from '../features/detail-page/detailQuality';
import { repairCampaignAssets, qualityReady } from '../features/detail-page/detailAutoQuality';
import {useDetailPreview} from '../features/detail-page/useDetailPreview';
import {useDetailAutosave} from '../features/detail-page/useDetailAutosave';

// A completed AI review with suggestions is not a failed API request.
class CampaignReviewRejection extends Error {}

type Step = 1 | 2 | 3 | 4 | 5;
const steps = ['프로젝트 선택', '상품 정보 확인', '상품 사진 등록', '구성·스타일 선택', '결과 확인'];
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
  const [qualityNotice,setQualityNotice]=useState('');
  const [busy, setBusy] = useState(false);
  const [aiProgress,setAiProgress]=useState<{title:string;detail:string}|null>(null);
  const [selectedRoles,setSelectedRoles]=useState<CampaignRole[]|null>(null);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState<DetailDraft>(EMPTY_DETAIL_DRAFT);
  const [autoQuality,setAutoQuality]=useState<{draft:DetailDraft;summary:string;issues:string[]}|null>(null);
  const approved = draft.planApproved === true && Boolean(draft.approvalId && draft.result?.aiGenerated);
  const actionPending = useRef(false);
  const [versions, setVersions] = useState<DetailVersion[]>([]);
  const {previewRendering,inlineMedia,setInlineMedia,pngParts,setPngParts,reviewPart,setReviewPart,widePreview,setWidePreview,overview,setOverview,overviewRatio,png,review,setReview}=useDetailPreview(draft,step,projectId,txt(studio?.values?.productName)||projects.find(p=>p.id===projectId)?.title||'내 상품',setError);
  const lastSavedRef=useDetailAutosave(projectId,draft,dirty,loadingDraft,setDirty,setError);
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
    setQualityNotice('');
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

  const selected = projects.find(p => p.id === selectedId);
  const current = projects.find(p => p.id === projectId);
  const values = studio?.values || {};
  const productPhotos = draft.photos.filter(photo=>photoRole(photo)!=='exclude');
  const hasProductPhotos=productPhotos.some(photo=>!['mood','info'].includes(photoRole(photo)));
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
    setNotice('');setQualityNotice('');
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
      const updated = { ...draft, result, productionStatus:undefined, planApproved:false, approvalId:undefined, approvedRoles:undefined };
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
      const pending={...draft,productionStatus:undefined,planApproved:false,approvalId:undefined,approvedRoles:undefined};
      await saveDetailDraft(projectId,pending);
      const {approvalId}=await approveDetailPlan(projectId,pending,chosen);
      const updated={...pending,planApproved:true,approvalId,approvedRoles:chosen};
      lastSavedRef.current=JSON.stringify(updated);setDraft(updated);setDirty(false);setNotice('기획안 승인 완료. 하단에서 미리보기 또는 AI 이미지 제작을 선택해주세요.');
    }
    catch(err){setError(err instanceof Error?err.message:'기획안 승인 저장 실패');}
    finally{actionPending.current=false;setBusy(false);}
  }

  // Keep the image request and its visual review as separate HTTP requests.
  // A slow image gateway must not add its timeout to the review timeout.
  async function createVerifiedAsset(id:number,role:CampaignRole,result:NonNullable<DetailDraft['result']>,token:string,feedback=''){
    const asset=await generateCampaignImage(id,role,campaignPrompt(result,role,feedback),campaignReferences(result,productPhotos),token);
    if((result.engineVersion??0)<15)return asset;
    const refs=reviewReferences(result,productPhotos);
    if(!refs.length)throw new Error('실제 상품 참고 사진이 필요해요.');
    setAiProgress({title:'광고 이미지 검수 중',detail:campaignLabels[role]+' · 실제 상품 및 문구와 대조'});
    const assessment=await reviewDetailPage(id,[asset.data],refs[0],refs,role);
    if(!qualityReady(assessment))throw new CampaignReviewRejection('검수 미통과: '+(assessment.issues.join(' / ')||assessment.summary||'상품 확인 필요'));
    return {...asset,qualityStatus:'ready' as const};
  }

  async function createCampaign(){
    if(!projectId||busy||actionPending.current||!approved||!draft.result||!hasProductPhotos)return;
    const result=draft.result;
    const chosen=(draft.approvedRoles||[]).filter(role=>plannedRoles(result).includes(role));
    let working={...draft,productionStatus:(result.engineVersion??0)>=16?{failed:[] as {role:CampaignRole;message:string}[]}:draft.productionStatus,result:{...result,campaignImages:(result.campaignImages||[]).filter(a=>chosen.includes(a.role))}};
    actionPending.current=true;setBusy(true);setError('');setQualityNotice('');
    setAiProgress({title:'상세페이지를 제작 중입니다',detail:'승인한 기획안과 사진을 준비하고 있어요.'});
    try {
      const v15=(result.engineVersion??0)>=15;
      const enhanced=result.design?.production?.enhancementVersion==='1.1';
      const retryBudget=campaignRetryBudget();
      const rejected:string[]=[];
      const reviewNotes:string[]=[];
      const operationalErrors:string[]=[];
      const remaining=(result.engineVersion??0)>=16?productionInventory(working.result,chosen).missing:
        chosen.filter(role=>!working.result?.campaignImages?.some(a=>a.role===role&&(!v15||a.qualityStatus==='ready')));
      for(const [index,role] of remaining.entries()){
        setNotice('광고 이미지 '+(index+1)+'/'+remaining.length+' · '+campaignLabels[role]+' 제작 중');
        setAiProgress({title:'이미지를 생성 중입니다',detail:'새 이미지 '+index+' / '+remaining.length+'장 완료 · '+campaignLabels[role]+' 생성 중'});
        try{
          const asset=enhanced?await withCampaignRetry(
            feedback=>createVerifiedAsset(projectId,role,result,draft.approvalId!,feedback),retryBudget,
            err=>err instanceof CampaignReviewRejection?err.message.replace(/^검수 미통과: /,''):null,
            ()=>{setNotice(campaignLabels[role]+' · 검수 의견 반영 재제작');setAiProgress({title:'광고 컷 자동 재제작 중',detail:campaignLabels[role]+' · 추가 제작 '+(2-retryBudget.remaining)+' / 2회'});}
          ):await createVerifiedAsset(projectId,role,result,draft.approvalId!);
          const next={...working,result:{...result,campaignImages:[...(working.result?.campaignImages||[]).filter(a=>a.role!==role),asset]}};
          await saveDetailDraft(projectId,next);
          working=next;lastSavedRef.current=JSON.stringify(next);setDraft(next);setDirty(false);
        }catch(err){
          const reason=err instanceof Error?err.message:'학교 AI 오류';
          const message=campaignLabels[role]+': '+reason;
          if((result.engineVersion??0)>=16)working={...working,productionStatus:{failed:[...(working.productionStatus?.failed||[]),{role,message:reason.slice(0,300)}]}};
          if(v15){
            rejected.push(message);
            if(err instanceof CampaignReviewRejection)reviewNotes.push(message);
            else operationalErrors.push(message);
            continue;
          }
          setError('일부 광고 이미지 제작 실패: '+message+' · 결과에서 해당 이미지부터 다시 생성해 주세요.');
          break;
        }
      }
      setAiProgress({title:'상세페이지를 제작 중입니다',detail:'완료된 이미지를 배치하고 결과를 저장하고 있어요.'});
      await saveDetailDraft(projectId,working);
      lastSavedRef.current=JSON.stringify(working);setDraft(working);setDirty(false);
      setStep(5);
      if(rejected.length){
        setNotice('');
        setQualityNotice('현재 '+(working.result.campaignImages?.length||0)+'장의 광고 컷을 배치했어요. '+rejected.length+'장은 아직 미포함 상태입니다. '+((result.engineVersion??0)>=16?'아래 제작 현황에서 확인하고 필요한 사진을 다시 제작할 수 있어요.':reviewNotes.join(' / ')));
        if(operationalErrors.length)setError(operationalErrors.join(' / '));
      }else if(v15||!remaining.length)setNotice('상세페이지를 준비했어요. '+(enhanced&&retryBudget.remaining<2?'검수 의견을 반영해 '+(2-retryBudget.remaining)+'회 추가 제작했어요. ':'')+'생성된 사진과 실제 상품 정보가 일치하는지 확인해 주세요.');
    }catch(err){setError(err instanceof Error?err.message:'상세페이지 저장 실패');}
    finally{actionPending.current=false;setBusy(false);setAiProgress(null);}
  }

  async function regenerateCampaign(role: CampaignRole) {
    if (!projectId || busy || actionPending.current || !draft.result?.aiGenerated || !hasProductPhotos) return;
    if(!approved||!draft.approvedRoles?.includes(role)){setStep(4);setNotice('현재 기획안에서 해당 이미지 역할을 선택하고 다시 승인해주세요.');return;}
    actionPending.current=true;setBusy(true); setError('');setQualityNotice(''); setNotice('학교 이미지 AI에서 광고 사진을 생성하고 있어요.');
    setAiProgress({title:'이미지를 생성 중입니다',detail:campaignLabels[role]+' 다시 생성 중 · 0 / 1장 완료'});
    try {
      const asset = await createVerifiedAsset(projectId,role,draft.result,draft.approvalId!);
      const updated={...draft,productionStatus:draft.productionStatus?{failed:draft.productionStatus.failed.filter(item=>item.role!==role)}:undefined,result:{...draft.result,campaignImages:[...(draft.result.campaignImages||[]).filter(item=>item.role!==role),asset]}};
      await saveDetailDraft(projectId,updated);
      lastSavedRef.current=JSON.stringify(updated);
      setDraft(updated);setDirty(false);
      setNotice('광고 이미지 생성 완료. 원본 제품의 형태, 색상, 라벨과 일치하는지 확인해주세요.');
    } catch(err) {
      setNotice('');
      if(err instanceof CampaignReviewRejection)setQualityNotice(campaignLabels[role]+' · AI 검수 참고 의견: '+err.message.replace(/^검수 미통과: /,'')+' 기존 결과는 그대로 유지했어요. 필요하면 다시 생성해 주세요.');
      else setError(err instanceof Error?err.message:'광고 이미지 생성 실패');
    }
    finally{actionPending.current=false;setBusy(false);setAiProgress(null);}
  }

  function createBasicPreview() {
    if(busy||actionPending.current||!approved||!draft.result)return;
    setError('');setQualityNotice('');
    setStep(5);
    setNotice('승인한 기획안으로 미리봅니다. 추가 AI 이미지 호출 없이 등록한 사진과 기존 결과를 사용해요.');
  }

  async function inspectDesign(all=false){
    if(!projectId||!png||busy||actionPending.current||!draft.result||!hasProductPhotos)return;
    actionPending.current=true;setBusy(true);setError('');setReview(null);
    const parts=all?[...pngParts]:[png];
    try{
      const refs=reviewReferences(draft.result,productPhotos);
      if(!refs.length)throw new Error('상품 동일성 검수에 사용할 실제 사진을 선택해 주세요.');
      const assessments=[];
      for(const [i,part] of parts.entries()){
        setNotice('디자인 검수 '+(i+1)+' / '+parts.length+' 구간 · 원본 상품 '+refs.length+'장 대조');
        assessments.push(await reviewDetailPage(projectId,await detailReviewSlices(part),refs[0],refs));
      }
      setReview(combineReviews(assessments));setNotice((all?'전체':'선택 구간')+' 디자인 검수 완료. 확인하기 어려운 내용은 직접 검토해 주세요.');
    }catch(err){setError(err instanceof Error?err.message:'디자인 검수 실패');}
    finally{actionPending.current=false;setBusy(false);}
  }

  async function improveQuality(){
    if(!projectId||!approved||busy||actionPending.current||!draft.result||!png)return;
    actionPending.current=true;setBusy(true);setError('');setReview(null);setAutoQuality(null);
    const original=draft.result;
    const productName=txt(studio?.values?.productName)||projects.find(p=>p.id===projectId)?.title||'내 상품';
    try{
      const refs=reviewReferences(original,productPhotos);
      if(!refs.length)throw new Error('검수에 사용할 실제 상품 사진이 필요해요.');
      // Verify each approved existing asset directly; never guess which asset a
      // full-page screenshot is referring to. Keep old images until the new ones pass.
      const report=await repairCampaignAssets(original.campaignImages||[],draft.approvedRoles||[],
        asset=>reviewDetailPage(projectId,[asset.data],refs[0],refs,asset.role),
        (asset,assessment)=>generateCampaignImage(projectId,asset.role,
          campaignPrompt(original,asset.role).slice(0,650)+' Correct the observed fidelity/clarity problems: '+(assessment.issues.join('; ')||assessment.summary).slice(0,190),
          campaignReferences(original,productPhotos),draft.approvalId!),
        message=>{setNotice(message);setAiProgress({title:'상세페이지 품질 개선 중',detail:message});});
      const updated:DetailDraft=report.replaced.length?{...draft,result:{...original,campaignImages:report.assets.map(asset=>(original.engineVersion??0)>=15&&report.replaced.includes(asset.role)?{...asset,qualityStatus:'ready' as const}:asset)}}:draft;
      const parts=report.replaced.length?await renderDetailPageParts(updated,productName,Boolean(inlineMedia)):pngParts;
      const assessments=[];
      for(const [i,part] of parts.entries()){
        const detail='최종 지면 재검수 '+(i+1)+' / '+parts.length;
        setNotice(detail);setAiProgress({title:'상세페이지 품질 개선 중',detail});
        assessments.push(await reviewDetailPage(projectId,await detailReviewSlices(part),refs[0],refs));
      }
      const final=combineReviews(assessments);
      const issues=[...report.unresolved,...final.issues];
      if(!qualityReady(final)&&!final.issues.length)issues.push(final.summary||'최종 지면 확인이 필요해요.');
      if(activeProjectId()!==projectId)throw new Error('프로젝트가 변경되어 자동 개선 결과를 저장하지 않았어요.');
      if(report.replaced.length){
        await saveDetailDraft(projectId,updated);
        lastSavedRef.current=JSON.stringify(updated);setDraft(updated);setDirty(false);
      }
      const summary='광고 컷 '+report.replaced.length+'장 교체 · 재생성 '+report.attempts+'회 · 지면 '+parts.length+'구간 검수. '+(issues.length?'남은 항목은 직접 검토해 주세요.':'검수에서 큰 문제를 찾지 못했어요.');
      setAutoQuality({draft:updated,summary,issues});setNotice(summary);
    }catch(err){setError(err instanceof Error?err.message:'자동 품질 개선 실패');}
    finally{actionPending.current=false;setBusy(false);setAiProgress(null);}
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
    setBusy(true); setError('');setQualityNotice('');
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

  async function download(index=0, format:'png'|'svg'='png') {
    if (!pngParts[index] || !draft.result) return;
    const anchor = document.createElement('a');
    if(format==='svg'){
      setBusy(true);setError('');
      try{
        const parts=await renderDetailPageParts(draft,txt(studio?.values?.productName)||projects.find(p=>p.id===projectId)?.title||'내 상품',Boolean(inlineMedia),'svg');
        if(!parts[index])throw new Error('SVG 지면을 찾지 못했어요.');
        anchor.href=parts[index];
      }catch(err){setError(err instanceof Error?err.message:'SVG 생성 실패');return;}
      finally{setBusy(false);}
    }else anchor.href = pngParts[index];
    anchor.download = (txt(values.productName) || current?.title || '상세페이지')
      .replace(/[\\/:*?"<>|]/g, '_').slice(0, 50) + (pngParts.length>1?'-detail-'+String(index+1).padStart(2,'0'):'-detail')+'.'+format;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  const back = () => setStep(old => Math.max(1, old - 1) as Step);
  const next = () => setStep(old => Math.min(5, old + 1) as Step);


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
          {step===5&&qualityNotice&&<div className="ax-detail-alert neutral" role="status"><strong>제작 결과 안내</strong><p>{qualityNotice}</p></div>}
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

          {step === 3 && <DetailPhotoUpload draft={draft} busy={busy} hasProductPhotos={hasProductPhotos} mutate={mutate} addPhoto={addPhoto} removePhoto={removePhoto} back={back} next={next}/>}
          {step === 4 && <>
            <DetailStyleForm draft={draft} busy={busy} loadingDraft={loadingDraft} hasProductPhotos={hasProductPhotos} mutate={mutate} createAiCopy={createAiCopy}/>
            {draft.result?.aiGenerated&&<DetailPlanApproval result={draft.result} productPhotos={productPhotos} selectedRoles={selectedRoles} busy={busy} approved={approved} approvePlan={approvePlan} onToggle={(role,checked)=>{
              setSelectedRoles(old=>{const current=old||plannedRoles(draft.result!);return checked?[...current,role]:current.filter(r=>r!==role);});
              setDraft(prev=>({...prev,planApproved:false,approvalId:undefined,approvedRoles:undefined}));setDirty(true);
            }}/>}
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
            <DetailProductionStatus draft={draft} busy={busy} retry={()=>{void createCampaign();}}/>
            <div className={'ax-detail-result-grid'+(widePreview?' ax-detail-wide-preview':'')}>
              <DetailPreview pngParts={pngParts} overview={overview} overviewRatio={overviewRatio} widePreview={widePreview} inlineMedia={inlineMedia} setOverview={setOverview} setWidePreview={setWidePreview}/>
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
                        {asset?.qualityStatus==='ready'&&<small>상품 및 문구 일치 AI 검수 통과</small>}
                        {asset?.preservation&&<small>{asset.preservation==='original-fallback'?'원본 사진 유지':'원본 상품 영역 합성'} · {asset.preservationNote}</small>}
                        {!!asset?.referenceSlots?.length&&<small>{asset.preservation?'합성에 사용한 원본: ':'AI에 전달한 사진: '}{asset.referenceSlots.map(i=>productPhotos[i]?.name||('사진 '+(i+1))).join(', ')}</small>}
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
                  <p>실제 PNG와 선택된 원본 상품 사진을 대조해 가독성·구성·제품 일관성을 검토합니다. 구간당 AI 호출 1회이며 학교 크레딧을 추가 사용합니다.</p>
                  {pngParts.length>1&&<label>검수할 구간 <select disabled={busy} value={reviewPart} onChange={e=>setReviewPart(Number(e.target.value))}>
                    {pngParts.map((_,i)=><option key={i} value={i}>{i+1} / {pngParts.length} 구간</option>)}</select></label>}
                  <button type="button" className="ax-detail-secondary full" disabled={!png||busy} onClick={()=>{void inspectDesign();}}>AI 품질 검수하기</button>
                  {pngParts.length>1&&<button type="button" className="ax-detail-secondary full" disabled={!png||busy} onClick={()=>{void inspectDesign(true);}}>전체 {pngParts.length}구간 검수하기</button>}
                  {approved&&<button type="button" className="ax-detail-secondary full" disabled={!png||busy||previewRendering} onClick={()=>{void improveQuality();}}>AI 자동 품질 개선 · 최대 2회 재생성</button>}
                  {approved&&<small>승인한 광고 컷을 원본과 대조하고 문제 컷만 재생성해요. 재검수에 통과한 컷만 교체하며 전체 지면도 다시 검토합니다. 추가 학교 크레딧을 사용해요.</small>}
                  {autoQuality?.draft===draft&&<div className="ax-detail-review" role="status"><strong>자동 개선 결과</strong><p>{autoQuality.summary}</p>{autoQuality.issues.map((issue,i)=><p key={i}>{issue}</p>)}</div>}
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
                {(pngParts.length?pngParts:['']).map((part,i)=><button type="button" key={'svg-'+i} onClick={()=>void download(i,'svg')} className="ax-detail-secondary full"
                  disabled={!part||busy}>{pngParts.length>1?'SVG '+(i+1)+' / '+pngParts.length+' 다운로드 ↓':'SVG 이미지 다운로드 ↓'}</button>)}
                <p>SVG는 브라우저용 HTML 레이아웃과 사진을 포함합니다. 일부 디자인 도구·판매처는 SVG를 지원하지 않을 수 있어요.</p>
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
