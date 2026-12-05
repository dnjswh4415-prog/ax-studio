import { useContext, useEffect, useRef, useState } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import {InstagramImageCoach,InstagramImageRevision} from '../components/InstagramImageRevision';
import { InstagramConnection } from '../components/InstagramConnection';
import { InstagramAutomationPanel, type InstagramPublishMode } from '../components/InstagramAutomationPanel';
import {InstagramPreview,InstagramCardThumbnail} from '../components/InstagramPreview';
import {InstagramCaptionRewrite} from '../components/InstagramCaptionRewrite';
import {InstagramLayoutEditor} from '../components/InstagramLayoutEditor';
import {InstagramCardImagePicker} from '../components/InstagramCardImagePicker';
import { currentCoachWriting } from '../coachWriting';
import { instagramAutomationRequest, loadInstagramSourceBlob, type InstagramGenerationJob } from '../instagramAutomationApi';
import { activeProjectId } from '../workspaceApi';
import { loadBranding, type BrandingRecord } from '../brandingApi';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { disconnectInstagram, getInstagramStatus, type InstagramStatus } from '../instagramApi';
import { instagramResetImageLayout, instagramCardImageId, instagramFormats, instagramSizes, instagramSize, instagramAutoPublishSupported, instagramImageLimit, instagramGoals, instagramViews, loadInstagramImages,
  saveInstagramImages, validateInstagramImage, readCards, renderInstagramCard, instagramZip, instagramExportIssues,
  type InstagramView, type InstagramImage, type InstagramCard } from '../instagramStudio';
import instagramIcon from '../assets/73f5fc55-788d-447b-bb27-60a62f24d935.svg';
import '../instagram-studio.css';
import '../youtube-sns.css';

const labels: Record<InstagramView, string> = { connect:'계정 연결', format:'홍보 형식', content:'내용 입력', settings:'구성·분량', review:'결과 확인' };
const intro: Record<InstagramView, [string, string]> = {
  connect:['인스타그램 계정을 연결해 주세요', '연결하면 콘텐츠를 올릴 계정을 바로 확인할 수 있어요.'],
  format:['어떤 방식으로 이야기를 전할까요?', '방식에 따라 다음 화면에서 준비할 제목과 이미지가 달라져요.'],
  content:['카드에 들어갈 제목과 이미지를 넣어 볼까요?', '입력한 내용은 미리보기에 바로 반영돼요. 나중에 언제든 바꿀 수 있어요.'],
  settings:['장수와 메시지를 정해 볼까요?', '전하고 싶은 이야기의 깊이와 마지막 장에서 이끌 행동을 선택하세요.'],
  review:['이대로 내려받을까요?', '카드별 문구와 캡션을 확인하고, 이미지를 내려받아 Instagram에 직접 올려 주세요.'],
};
type Dialog = 'guide' | 'ai' | 'downloaded' | 'caption' | null;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : '작업을 완료하지 못했습니다.';

export default function SnsInstagramPage() {
  const studio = useContext(StudioContext);
  const values = studio?.values ?? {};
  const project = activeProjectId();
  const view: InstagramView = instagramViews.includes(values.instagramView as InstagramView) ? values.instagramView as InstagramView : 'connect';
  const text = (key: string) => String(values[key] ?? '');
  const title = text('instagramTitle'), description = text('instagramDescription');
  const format = text('snsFormat'), count = Number(values.snsCount) || 5, goal = text('snsGoal');
  const size=instagramSize(values.instagramSize);
  const autoPublish=instagramAutoPublishSupported(size.key);
  const cards = readCards(values.instagramCards);
  const imageLimit=instagramImageLimit(count);
  const color = /^#[0-9a-f]{6}$/i.test(text('instagramColor')) ? text('instagramColor') : '#f3e7df';
  const [images, setImages] = useState<InstagramImage[]>([]);
  const [generated,setGenerated]=useState<{project:number|null;images:InstagramImage[]}>({project:null,images:[]});
  const generatedImages=generated.project===project?generated.images:[];
  const [imageRevision,setImageRevision]=useState<{instruction:string;indices:number[];mode?:'AUTO'|'IMAGE'}|null>(null);
  const renderImages=[...images,...generatedImages];
  const [cardImagePicker,setCardImagePicker]=useState<{kind:'restore'|'replace';cardId:string}|null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [imagesReady, setImagesReady] = useState(false);
  const [branding, setBranding] = useState<BrandingRecord | null>(null);
  const [account, setAccount] = useState<InstagramStatus | null>(null);
  const [connectionWaiting,setConnectionWaiting]=useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [publishMode, setPublishMode] = useState<InstagramPublishMode>(null);
  const [generationJob,setGenerationJob]=useState<InstagramGenerationJob|null>(null);
  const generationKey=useRef<string|null>(null);
  const [slide, setSlide] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [rendered, setRendered] = useState(0);
  const [scope, setScope] = useState('');
  const [editingCards,setEditingCards]=useState<InstagramCard[]|null>(null);
  const [layoutEditing,setLayoutEditing]=useState(false);
  const layoutBefore=useRef<InstagramCard['layout']>(undefined);
  useEffect(()=>setLayoutEditing(false),[view,project]);
  const appliedJob=useRef('');
  const picker = useRef<HTMLInputElement>(null);
  const replaceIndex = useRef<number | null>(null);
  const mounted = useRef(true);
  const locked = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  useEffect(()=>{workspaceRef.current?.closest('[data-name="Task content"]')?.scrollTo({top:0});},[view]);
  const brand = branding?.brandName || text('brandName') || text('projectName');
  const connected = account?.accounts.filter(item => item.status === 'CONNECTED') || [];
  const selectedAccount = connected.find(item => String(item.id) === text('instagramAccountId')) || connected[0];
  const caption = text('instagramCaption');
  const generationId=text('instagramGenerationJobId');
  const generatedIds=cards.flatMap(card=>[card.generatedImageId,card.replacementImageId]).filter((id):id is string=>!!id).join(',');
  useEffect(()=>{if(!project)return;let active=true;
    const ids=[...new Set(generatedIds.split(',').filter(Boolean))];
    void Promise.all(ids.map(async id=>{
      const cached=generatedImages.find(image=>image.id===id);if(cached)return cached;
      const blob=await loadInstagramSourceBlob(project,id,true),bitmap=await createImageBitmap(blob);
      const dimensions={width:bitmap.width,height:bitmap.height};bitmap.close();
      return {id,name:'AI 홍보 이미지',blob,...dimensions,serverStored:true};
    }))
      .then(items=>{if(active)setGenerated({project,images:items});}).catch(e=>{if(active)setError(errorMessage(e));});
    return()=>{active=false;};
  },[project,generatedIds]);
  useEffect(()=>{setImageRevision(null);},[project]);
  const generating=generationJob?.status==='QUEUED'||generationJob?.status==='PROCESSING';
  useEffect(()=>{generationKey.current=null;},[project,format,count,goal,size.key]);
  useEffect(()=>{
    setGenerationJob(null);if(!project||!generationId)return;
    let disposed=false,timer:number|undefined;
    const load=async()=>{try{const job=await instagramAutomationRequest<InstagramGenerationJob>(project,`generation-jobs/${generationId}`);
      if(disposed)return;setGenerationJob(job);if(job.status==='QUEUED'||job.status==='PROCESSING'){setDialog('ai');studio?.setValue('instagramView','content');}else if(view==='content'&&(job.status==='FAILED'||job.status==='COMPLETED'&&text('instagramAppliedGenerationJobId')!==job.id&&(!readCards(values.instagramCards).length||Boolean(text('instagramAppliedGenerationJobId')))))setDialog('ai');if(job.status==='QUEUED'||job.status==='PROCESSING')timer=window.setTimeout(()=>void load(),2500);
    }catch(failure){if(!disposed)setError(errorMessage(failure));}};
    void load();return()=>{disposed=true;window.clearTimeout(timer);};
  },[project,generationId,view]);
  const exportIssues = instagramExportIssues(cards, renderImages);
  const activeCard = view === 'review' ? (editingCards||cards)[Math.min(slide, (editingCards||cards).length - 1)] : undefined;
  const displayedCards=editingCards||cards;
  const previewCount = view === 'review' ? displayedCards.length || count : count;

  useEffect(() => {
    mounted.current = true;
    let alive = true;
    setImagesReady(false);
    try {
      const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
      if (!user?.id || !project) throw new Error('로그인 후 프로젝트를 선택해 주세요.');
      const namespace = `${user.id}:${project}`;
      setScope(namespace);
      void (async()=>{
        const cached=await loadInstagramImages(namespace);
        const stored=await instagramAutomationRequest<{id:string;width:number;height:number}[]>(project,'assets');
        const server=await Promise.all(stored.map(async(item,index)=>({...item,serverStored:true,name:cached.find(image=>image.id===item.id)?.name||`이미지 ${index+1}.jpg`,blob:await loadInstagramSourceBlob(project,item.id)})));
        const legacy=cached.filter(image=>!image.serverStored&&!stored.some(item=>item.id===image.id));
        let order:string[]=[];try{order=JSON.parse(text('instagramImageOrder')||'[]');}catch{}
        const list=[...server,...legacy].sort((a,b)=>{const ai=order.indexOf(a.id),bi=order.indexOf(b.id);return (ai<0?999:ai)-(bi<0?999:bi);});
        await saveInstagramImages(namespace,list);if(alive)setImages(list);
      })()
        .catch(failure => { if (alive) setError(errorMessage(failure)); })
        .finally(() => { if (alive) setImagesReady(true); });
      void loadBranding(project).then(record => { if (alive) setBranding(record); })
        .catch(failure => { if (alive) setError(errorMessage(failure)); });
    } catch (failure) { setError(errorMessage(failure)); setImagesReady(true); }
    return () => { alive = false; mounted.current = false; };
  }, [project]);

  useEffect(() => {
    const next = Object.fromEntries(images.map(image => [image.id, URL.createObjectURL(image.blob)]));
    setUrls(next);
    return () => Object.values(next).forEach(url => URL.revokeObjectURL(url));
  }, [images]);

  useEffect(() => {
    if (!project) return;
    let alive = true;
    const refresh = () => void getInstagramStatus(project).then(status => { if (alive) setAccount(status); })
      .catch(failure => { if (alive && view !== 'connect') setError(errorMessage(failure)); });
    refresh(); window.addEventListener('focus', refresh);
    return () => { alive = false; window.removeEventListener('focus', refresh); };
  }, [project, view]);

  useEffect(() => { setSlide(0); }, [view, cards.length, count]);
  useEffect(() => {
    if (dialog && !['caption'].includes(dialog) && (dialog!=='ai'||generationJob?.status==='FAILED'||Boolean(error)) && !dialogRef.current?.open) dialogRef.current?.showModal();
    else if (!dialog||['caption'].includes(dialog)||(dialog==='ai'&&generationJob?.status!=='FAILED'&&!error)) dialogRef.current?.close();
  }, [dialog,generationJob?.status,error]);

  const set = (key: string, value: string | number | boolean) => studio?.setValue(key, value);
  const change = (key: string, value: string | number | boolean) => { set(key, value); setNotice(''); };
  const persist = async (changes: Record<string, string | number | boolean> = {}) => {
    if (!project) throw new Error('프로젝트를 먼저 선택해 주세요.');
    await saveAxDraft('sns_instagram', projectValues({ ...values, ...changes, snsChannel:'인스타그램' }));
    if (mounted.current) Object.entries(changes).forEach(([key, value]) => set(key, value));
  };
  const task = async (work: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError(''); setNotice('');
    try { await work(); }
    catch (failure) { if (mounted.current) setError(errorMessage(failure)); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  };
  const resizeSelection=async(number:number)=>{
    if(!project||!imagesReady)throw new Error('이미지를 불러온 뒤 다시 시도해 주세요.');
    await persist();
    const changes=await instagramAutomationRequest<Record<string,string|number>>(project,'assets/selection','POST',{count:number,imageIds:images.filter(image=>image.serverStored).map(image=>image.id)});
    const kept=images.slice(0,number);await saveInstagramImages(scope,kept);setImages(kept);Object.entries(changes).forEach(([key,value])=>set(key,value));
    return changes;
  };
  const changeCount=(number:number)=>void task(async()=>{await resizeSelection(number);setNotice(`카드 ${number}장에 맞춰 앞의 이미지 ${Math.min(images.length,number)}장을 유지했습니다.`);});
  const go = (next: InstagramView) => void task(async () => {
    if(next==='content'&&images.length>imageLimit)await resizeSelection(count);
    await persist({ instagramView:next });
    if (mounted.current) { setDialog(null); }
  });
  const previous = () => {
    if (view === 'connect') studio?.navigate('sns_channel');
    else go(instagramViews[instagramViews.indexOf(view) - 1]);
  };
  const importBrand = () => void task(async () => {
    if (!project) return;
    const record = await loadBranding(project);
    if (!record?.brandName && !record?.slogan) throw new Error('저장된 브랜드명·슬로건이 없습니다. 브랜딩 단계에서 먼저 작성해 주세요.');
    if (!mounted.current) return;
    setBranding(record);
    change('instagramTitle', (record?.slogan || record?.brandName || '').slice(0, 30));
    change('instagramDescription', (record?.brandName || '').slice(0, 50));
    setNotice('저장된 브랜딩 정보를 불러왔습니다.');
  });
  const chooseImage = (index: number | null) => {
    replaceIndex.current = index;
    if (picker.current) { picker.current.multiple = index === null; picker.current.click(); }
  };
  const addImages = (files: File[]) => void task(async () => {
    if (!scope || !imagesReady) throw new Error('프로젝트 이미지 저장소를 확인해 주세요.');
    if (!files.length) return;
    const replacing = replaceIndex.current; replaceIndex.current = null;
    if (replacing === null && images.length + files.length > imageLimit) throw new Error(`선택한 카드 ${imageLimit}장에 맞춰 이미지는 최대 ${imageLimit}장까지 추가할 수 있습니다.`);
    if (replacing !== null && files.length !== 1) throw new Error('교체할 이미지는 한 장만 선택해 주세요.');
    if(!project)throw new Error('프로젝트를 먼저 열어 주세요.');
    const added:InstagramImage[]=[];
    for(const file of files)added.push(await validateInstagramImage(file));
    await persist({snsCount:count});
    for(const [index,image] of added.entries()){
      const form=new FormData();form.append('file',files[index]);
      const old=replacing!==null?images[replacing]:undefined;
      const stored=await instagramAutomationRequest<{id:string}>(project,`assets?source=true${old?.serverStored?'&replace='+encodeURIComponent(old.id):''}`,'POST',form);
      image.id=stored.id;image.serverStored=true;
    }
    const next = [...images];
    if (replacing !== null && next[replacing]) next[replacing] = added[0];
    else next.push(...added);
    await saveInstagramImages(scope, next);
    if (mounted.current) { setImages(next); change('instagramImageCount',next.length); setNotice('이미지를 저장했습니다.'); }
    const updatedCards=replacing!==null?cards.map(card=>card.imageId===images[replacing]?.id?{...card,imageId:added[0].id}:card):cards;
    await persist({instagramImageCount:next.length,instagramImageOrder:JSON.stringify(next.map(image=>image.id)),...(replacing!==null?{instagramCards:JSON.stringify(updatedCards)}:{})});
  });
  const updateImages = (next: InstagramImage[]) => void task(async () => {
    if(!project)return;
    const nextCards=cards.map(card=>next.some(image=>image.id===card.imageId)?card:{...card,imageId:next[0]?.id||''});
    await persist({instagramImageCount:next.length,instagramImageOrder:JSON.stringify(next.map(image=>image.id)),instagramCards:JSON.stringify(nextCards)});
    for(const removed of images.filter(image=>image.serverStored&&!next.some(item=>item.id===image.id)))await instagramAutomationRequest(project,`assets/${removed.id}`,'DELETE');
    await saveInstagramImages(scope, next);
    if (mounted.current) { setImages(next); change('instagramImageCount',next.length); }
  });
  useEffect(()=>{if(view==='content'&&imagesReady&&images.length>imageLimit&&!busy)void task(async()=>{await resizeSelection(count);setNotice(`선택한 ${count}장에 맞춰 초과 이미지를 제외했습니다.`);});},[view,imagesReady,images.length,imageLimit]);
  const moveImage = (from: number, to: number) => {
    if (from < 0 || to < 0 || from >= images.length || to >= images.length || from === to) return;
    const next = [...images]; next.splice(to, 0, next.splice(from, 1)[0]); updateImages(next);
  };
  const generatePlan=()=>void task(async()=>{
    if(!project)throw new Error('프로젝트를 먼저 열어 주세요.');
    if(!title.trim()||!images.length)throw new Error('제목과 이미지를 먼저 입력해 주세요.');
    if(images.length>imageLimit)throw new Error(`선택한 카드 장수에 맞춰 이미지를 ${imageLimit}장 이하로 정리해 주세요.`);
    setDialog('ai');setGenerationJob(null);appliedJob.current='';
    generationKey.current ||= crypto.randomUUID();
    const job=await instagramAutomationRequest<InstagramGenerationJob>(project,'contents/generate','POST',{
      count,format,goal,size:size.key,sourceImageIds:images.map(image=>image.id),writing:{...currentCoachWriting('sns_instagram',values,{}),...(text('instagramColor')?{instagramColor:text('instagramColor')}:{})},idempotencyKey:generationKey.current});
    setGenerationJob(job);set('instagramGenerationJobId',job.id);setDialog('ai');
    await persist({instagramGenerationJobId:job.id});generationKey.current=null;
  });
  const applyPlan=()=>void task(async()=>{
    if(!generationJob?.result)throw new Error('완료된 구성안을 먼저 확인해 주세요.');
    if(generationJob.configuration.count!==count||generationJob.configuration.format!==format||generationJob.configuration.goal!==goal||(generationJob.configuration.size||'feed-portrait')!==size.key)
      throw new Error('생성 이후 장수·형식·목표·규격이 바뀌었습니다. 현재 설정으로 구성안을 다시 요청해 주세요.');
    if(generationJob.status!=='COMPLETED'||generationJob.result.cards.some(card=>!card.generatedImageId))throw new Error('모든 카드의 AI 이미지가 완성되어야 결과를 확인할 수 있습니다.');
    const next=generationJob.result.cards.map((card,index)=>({id:card.cardId||crypto.randomUUID(),role:card.role,title:card.title,body:card.body,imageId:images.length?images[index%images.length].id:'',generatedImageId:card.generatedImageId,generationJobId:generationJob.id,size:generationJob.configuration.size||'feed-portrait',initialGeneratedImageId:card.initialGeneratedImageId||card.generatedImageId,initialGenerationJobId:card.initialGenerationJobId||generationJob.id,initialCardIndex:card.initialCardIndex??index}));
    await persist({instagramPreviousComposition:JSON.stringify({cards,caption,source:text('instagramSource')}),
      instagramCards:JSON.stringify(next),instagramCaption:generationJob.result.caption,instagramAppliedGenerationJobId:generationJob.id,instagramView:'review',instagramComposition:'ai-images',instagramSize:generationJob.configuration.size||'feed-portrait',
      instagramSource:JSON.stringify([title,description,format,count,goal,size.key])});
    setDialog(null);setNotice('AI 홍보 이미지를 만들었습니다. 게시 전 제품 외형·라벨과 문구를 검토해 주세요.');
  });
  const editCard = (changes: Partial<InstagramCard>) => {
    if (!activeCard) return;
    if(editingCards)setEditingCards(editingCards.map(card=>card.id===activeCard.id?{...card,...changes}:card));
  };
  const startCardImageRevision=()=>void task(async()=>{
    if(!activeCard)return;
    if(text('instagramRevisionJobId'))throw new Error('기존 이미지 수정 작업을 먼저 확인하거나 사용하지 않기로 닫아 주세요.');
    if(editingCards)await persist({instagramCards:JSON.stringify(editingCards)});
    setEditingCards(null);setImageRevision({instruction:'',indices:[slide],mode:'IMAGE'});
  });
  const applyCardImage=(changes:Record<string,string>,cardId:string)=>{
    const changed=readCards(changes.instagramCards).find(card=>card.id===cardId);
    Object.entries(changes).forEach(([key,value])=>set(key,value));
    if(changed)setEditingCards(current=>current?.map(card=>card.id===cardId?{...instagramResetImageLayout({...changed,layout:card.layout||changed.layout}),title:card.title,body:card.body,role:card.role}:card)||null);
    setCardImagePicker(null);setNotice('선택한 카드에 이미지를 적용했습니다. 다른 카드와 캡션은 유지됩니다.');
  };
  useEffect(()=>{if(dialog==='ai'&&generationJob?.status==='COMPLETED'&&generationJob.result&&!busy&&text('instagramAppliedGenerationJobId')!==generationJob.id&&appliedJob.current!==generationJob.id){appliedJob.current=generationJob.id;applyPlan();}},[generationJob,busy,dialog]);
  const cancelGeneration=()=>void task(async()=>{appliedJob.current=generationId;if(project&&generationId&&generating)await instagramAutomationRequest(project,`generation-jobs/${generationId}/cancel`,'POST');await persist({instagramGenerationJobId:''});setGenerationJob(null);setDialog(null);});
  const retryGeneration=()=>void task(async()=>{if(!project||!generationId)return;setGenerationJob(await instagramAutomationRequest<InstagramGenerationJob>(project,`generation-jobs/${generationId}/retry`,'POST'));setDialog('ai');});
  const saveCard=()=>void task(async()=>{if(editingCards){await persist({instagramCards:JSON.stringify(editingCards)});setLayoutEditing(false);setEditingCards(null);}});
  const moveCard = (from: number, to: number) => {
    setLayoutEditing(false);
    if (to < 0 || to >= displayedCards.length) return;
    const next = [...displayedCards]; next.splice(to, 0, next.splice(from, 1)[0]);
    if(editingCards)setEditingCards(next);else change('instagramCards', JSON.stringify(next)); setSlide(to);
  };
  const copyCaption = () => void task(async () => {
    if (!caption.trim()) throw new Error('복사할 캡션을 먼저 입력해 주세요.');
    await navigator.clipboard.writeText(caption); setNotice('캡션을 복사했습니다.');
  });
  const exportCards = () => void task(async () => {
    if (exportIssues.length) throw new Error(exportIssues.join(' '));
    await persist(); setRendered(0);
    const files: { name: string; blob: Blob }[] = [];
    for (const [index, card] of cards.entries()) {
      if (!mounted.current) return;
      files.push({ name:`card-${String(index + 1).padStart(2, '0')}.png`, blob:await renderInstagramCard(card, renderImages.find(image => image.id === instagramCardImageId(card)), brand, color, size.key) });
      if (mounted.current) setRendered(index + 1);
    }
    files.push({ name:'caption.txt', blob:new Blob([caption], { type:'text/plain;charset=utf-8' }) });
    const archive = await instagramZip(files);
    if (!mounted.current) return;
    const url = URL.createObjectURL(archive), anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'instagram-cards.zip'; document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000); setDialog('downloaded');
  });
  const stale = cards.length > 0 && text('instagramSource') !== JSON.stringify([title,description,format,count,goal,size.key]) && !(cards.every(card=>!card.size)&&size.key==='feed-portrait'&&text('instagramSource')===JSON.stringify([title,description,format,count,goal]));
  const previewCard=activeCard||{id:'preview',role:'표지',title:title||'제목을 입력해 주세요',body:description||'한 줄 설명을 입력해 주세요',imageId:images.length?images[slide%images.length].id:''};
  const preview=<InstagramPreview card={previewCard} image={renderImages.find(image=>image.id===instagramCardImageId(previewCard))} brand={brand} color={color} size={size.key} index={Math.min(slide,previewCount-1)} total={previewCount} onMove={setSlide} post={view==='review'&&!editingCards} username={selectedAccount?.username} caption={view==='review'?caption:description}/>;

  return <DesignNode className="ax-c617493620 ig-studio" data-name="5단계 · 홍보 및 SNS / Instagram">
    <DesignNode className="ax-6540ca6d95" data-name="Workspace">
      <DesignNode className="ax-ae02c86c7b" data-name="Main workspace"><DesignNode className="ax-b8d0d3aabf" data-name="Task content">
        <section ref={workspaceRef} className={`ig-workspace ig-view-${view}${editingCards?' ig-editing':''}`} aria-label="Instagram 홍보 콘텐츠">
          <div className="ig-step-row"><ol aria-label="Instagram 작업 순서">{instagramViews.map((step,index) => <li key={step} className={index <= instagramViews.indexOf(view) ? 'is-active' : ''}><i /></li>)}</ol>
            <span>{labels[view]}</span><span className="ig-channel-badge"><img src={instagramIcon} alt="" /> 인스타그램{format && view !== 'connect' ? ` · ${format}` : ''}</span></div>
          <header className="ig-heading"><h1>{view==='connect'&&connectionWaiting?'연결을 진행하고 있어요':view==='connect'&&selectedAccount?'인스타그램 계정을 연결했어요':editingCards?`카드 ${slide+1}을 다듬어 볼까요?`:view==='review'&&selectedAccount?'이대로 게시해 볼까요?':intro[view][0]}</h1><p>{editingCards?'문구와 이미지를 고치면 미리보기에 바로 반영돼요.':view==='review'&&selectedAccount?'인스타그램에서는 이렇게 보여요. 필요한 캡션을 고쳐 주세요.':intro[view][1]}</p></header>
          {error && dialog!=='ai' && <div className="ig-alert" role="alert">{error}<button type="button" aria-label="오류 닫기" onClick={() => setError('')}>×</button></div>}
          {notice && <p className="ig-notice" role="status">{notice}</p>}
          <fieldset className="ig-fields" disabled={busy}>
          {view === 'connect' && <>
            <InstagramConnection projectId={project} onStatus={setAccount} onWaitingChange={setConnectionWaiting}/>
            <aside className="ig-tip"><strong>비즈니스 또는 크리에이터 계정이 필요해요</strong><p>개인 계정은 연결 없이 콘텐츠를 준비하고 내려받아 직접 게시할 수 있어요.</p>
              <button type="button" className="ig-text-button" onClick={() => setDialog('guide')}>계정 전환 방법 보기</button></aside>
          </>}
          {view === 'format' && <div className="ig-format-grid">{instagramFormats.map((item,index) => <button type="button" key={item} className={'ig-format-card' + (format === item ? ' selected' : '')}
            aria-pressed={format === item} onClick={() => change('snsFormat',item)}>
            <span className={`ig-format-art ig-format-art-${index}`}>{index===0?<><i>01</i><i>02</i><i>03</i></>:index===1?<i>▷</i>:<i>Q &amp; A</i>}</span>
            <strong>{item}<span className="ig-radio" /></strong><p>{['브랜드와 제품을 차근차근 소개해요.','브랜드가 시작된 이유와 가치를 전해요.','사용 순서와 유용한 정보를 정리해요.'][index]}</p>
            <small>필요한 것</small><span className="ig-pill">사진</span><span className="ig-pill">{['브랜드 소개','브랜드 이야기','사용 정보'][index]}</span>
          </button>)}</div>}
          {view === 'content' && !(dialog==='ai'&&(generating||busy)) && <div className="ig-two-columns"><section className="ig-panel">
            <div className="ig-label-row"><label htmlFor="ig-title">제목 <em>필수</em></label><button type="button" className="ig-small-button" onClick={importBrand}>✦ 브랜드 문구 불러오기</button></div>
            <input id="ig-title" maxLength={30} value={title} onChange={event => change('instagramTitle',event.target.value)} placeholder="첫 장에 들어갈 제목을 입력해 주세요" /><small className="ig-counter">{title.length} / 30</small>
            <label htmlFor="ig-description">한 줄 설명</label><input id="ig-description" maxLength={50} value={description} onChange={event => change('instagramDescription',event.target.value)} placeholder="전하고 싶은 내용을 한 줄로 적어 주세요" /><small className="ig-counter">{description.length} / 50</small>
            <div className="ig-label-row"><strong>원본 제품 사진 <em>필수</em></strong><span>{images.length} / {imageLimit}장</span></div>
            <div className="ig-drop-zone" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (event.dataTransfer.files.length && !locked.current) { replaceIndex.current = null; addImages(Array.from(event.dataTransfer.files)); } }}>
              <div className="ig-image-list">{images.map((image,index) => <div className="ig-image-item" key={image.id} draggable={!busy} onDragStart={() => setDragging(index)}
                onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); event.stopPropagation(); if (dragging !== null) moveImage(dragging,index); setDragging(null); }}>
                <img src={urls[image.id]} alt={image.name} /><span>{index === 0 ? '대표' : index + 1}</span>
                <button type="button" className="ig-remove-image" aria-label={`${index + 1}번 이미지 삭제`} onClick={() => updateImages(images.filter(item => item.id !== image.id))}>×</button>
                <div><button type="button" aria-label={`${index + 1}번 이미지 앞으로`} disabled={index === 0} onClick={() => moveImage(index,index - 1)}>‹</button><button type="button" onClick={() => chooseImage(index)}>교체</button><button type="button" aria-label={`${index + 1}번 이미지 뒤로`} disabled={index === images.length - 1} onClick={() => moveImage(index,index + 1)}>›</button></div>
              </div>)}<button type="button" className="ig-add-image" disabled={!imagesReady || images.length >= imageLimit} onClick={() => chooseImage(null)} aria-label="이미지 추가">＋</button></div>
              <p>선택한 카드 {count}장에 맞춰 최대 {imageLimit}장까지 추가할 수 있어요.</p><p>JPG · PNG, 장당 15MB 이하. 끌거나 화살표로 순서를 바꿀 수 있어요.</p></div>
            {images.length>imageLimit&&<p className="ig-alert" role="alert">선택한 카드 수보다 사진이 {images.length-imageLimit}장 많아요. 사용할 사진을 남기고 직접 삭제해 주세요.</p>}<p className="ig-muted">원본 사진은 보존되며 AI 홍보 이미지 제작의 참조 자료로 사용됩니다.</p>

          </section>{preview}</div>}
          {view==='content'&&dialog==='ai'&&(generating||busy)&&<section className="ig-generation-progress" role="status"><span className="ig-spinner"/><h2>카드 {count}장을 만들고 있어요</h2><p>프로젝트 정보를 바탕으로 제품 사진으로 AI 홍보 이미지와 캡션을 준비해요.</p><ol><li>프로젝트·브랜딩 확인 <span>{generationJob?'확인됨':'요청 중'}</span></li><li>홍보 문구·디자인 구성 <span>{generationJob?.result?'완료':generationJob?.status==='PROCESSING'?'진행 중':'대기'}</span></li><li>AI 홍보 이미지 생성 <span>{generationJob?.result?`${generationJob.result.cards.filter(card=>card.generatedImageId).length} / ${count}장 저장됨`:'대기'}</span></li><li>최종 결과 저장 <span>{generationJob?.status==='COMPLETED'?'완료':'대기'}</span></li></ol><button type="button" className="ig-text-button" disabled={busy} onClick={cancelGeneration}>취소하고 돌아가기</button></section>}
          {view === 'settings' && <div className="ig-two-columns"><div className="ig-settings">
            <section><h2>게시 용도 및 이미지 규격</h2><p>선택한 규격을 미리보기와 PNG 다운로드에 적용해요. 피드는 자동 게시할 수 있고 스토리는 다운로드 후 직접 게시해 주세요.</p><div className="ig-options" role="radiogroup" aria-label="이미지 규격">{instagramSizes.map(item=><button type="button" key={item.key} role="radio" aria-checked={size.key===item.key} className={size.key===item.key?'selected':''} onClick={()=>change('instagramSize',item.key)}><strong>{item.label}<span className="ig-radio"/></strong><small>{item.width} × {item.height}px</small></button>)}</div></section>
            <section><h2>카드 장수 <small>한 가지 선택</small></h2><p>이야기를 얼마나 자세히 전할까요?</p><div className="ig-options" role="radiogroup" aria-label="카드 장수">{[3,5,7].map((number,index) => <button type="button" key={number} role="radio" aria-checked={Number(values.snsCount) === number} className={Number(values.snsCount) === number ? 'selected' : ''} disabled={!imagesReady} onClick={() => changeCount(number)}><strong>{number}장<span className="ig-radio" /></strong><small>{['핵심만 간결하게','이야기의 흐름을 담아','제품을 더 자세하게'][index]}</small></button>)}</div></section>
            <section><h2>마지막 장의 목표 <small>한 가지 선택</small></h2><p>게시물을 본 뒤 어떤 행동을 바라나요?</p><div className="ig-options" role="radiogroup" aria-label="홍보 목표">{instagramGoals.map((item,index) => <button type="button" key={item} role="radio" aria-checked={goal === item} className={goal === item ? 'selected' : ''} onClick={() => change('snsGoal',item)}><strong>{item}<span className="ig-radio" /></strong><small>{['다시 보고 싶은 정보로 기억에 남겨요.','질문으로 생각을 나눠요.','자세한 상품 정보를 확인해요.'][index]}</small></button>)}</div></section>
          </div>{preview}</div>}
          {view === 'review' && <>
            {!cards.length ? <div className="ig-empty"><h2>아직 구성된 카드가 없습니다.</h2><button type="button" className="ig-primary" onClick={() => go('settings')}>구성·분량으로 돌아가기</button></div> : <>
              {stale && <aside className="ig-alert">제목·형식·구성 설정이 변경됐습니다. 현재 편집본을 확인하고 그대로 내려받거나 구성을 다시 만들 수 있습니다.<button type="button" onClick={() => go('settings')}>구성 다시 만들기</button></aside>}
              {!editingCards&&<div className="ig-label-row"><strong>카드 게시물 · {cards.length}장 · {size.width}×{size.height}px</strong><small>카드를 클릭하면 제목·본문·사진을 직접 수정할 수 있어요. 끌어서 순서도 바꿀 수 있어요.</small></div>}
              <div className={`ig-two-columns ig-review${editingCards?' ig-card-edit-layout':''}`}><div className="ig-review-editor" style={{minHeight:displayedCards.length*58-8}}>
                <section className={`ig-panel${!editingCards?' ig-card-list-only':''}`}>
                  <div className="ig-card-strip">{displayedCards.map((card,index) => <button type="button" key={card.id} className={slide === index ? 'selected' : ''} aria-label={`${index + 1}번 카드 편집`} draggable={!editingCards} onDragStart={()=>setDragging(index)} onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();if(dragging!==null)moveCard(dragging,index);setDragging(null);}} onKeyDown={event=>{if((event.key==='ArrowLeft'||event.key==='ArrowUp'))moveCard(index,index-1);if((event.key==='ArrowRight'||event.key==='ArrowDown'))moveCard(index,index+1);}} onClick={() => {setLayoutEditing(false);if(!editingCards)setEditingCards([...cards]);setSlide(index);}}><InstagramCardThumbnail card={card} image={renderImages.find(image=>image.id===instagramCardImageId(card))} brand={brand} color={color} size={size.key}/><span className="ig-card-number">{index + 1}</span></button>)}</div>
                  {editingCards&&<>                  <div className="ig-label-row"><strong>{slide + 1}번 카드 · {activeCard?.role}</strong><div><button type="button" className="ig-small-button" disabled={slide === 0} onClick={() => moveCard(slide,slide - 1)}>앞으로</button><button type="button" className="ig-small-button" disabled={slide === cards.length - 1} onClick={() => moveCard(slide,slide + 1)}>뒤로</button></div></div>
                  <label htmlFor="ig-card-title">카드 제목</label><input id="ig-card-title" maxLength={20} value={activeCard?.title || ''} onChange={event => editCard({ title:event.target.value })} />
                  <small className="ig-counter">{activeCard?.title.length||0} / 20</small><label htmlFor="ig-card-body">본문</label><textarea id="ig-card-body" rows={3} maxLength={60} value={activeCard?.body || ''} onChange={event => editCard({ body:event.target.value })} placeholder="확인된 상품 정보와 전달할 내용을 적어 주세요" />
                  <div className="ig-label-row"><button type="button" className="ig-text-button" onClick={()=>setDialog('caption')}>✦ 글 다시쓰기</button><small>{activeCard?.body.length||0} / 60</small></div><label>카드 이미지</label><div className="ig-card-image-actions"><button type="button" className="ig-secondary" disabled={busy||!activeCard||!renderImages.some(image=>image.id===instagramCardImageId(activeCard))} onClick={()=>{layoutBefore.current=activeCard?.layout;setLayoutEditing(true);}}>레이아웃 직접 편집</button><button type="button" className="ig-secondary" disabled={busy} onClick={()=>activeCard&&setCardImagePicker({kind:'replace',cardId:activeCard.id})}>이미지 교체</button><button type="button" className="ig-secondary" disabled={busy||generating||!activeCard?.generatedImageId} onClick={startCardImageRevision}>이미지 다시 만들기</button><button type="button" className="ig-secondary" disabled={busy||!activeCard?.generatedImageId} onClick={()=>activeCard&&setCardImagePicker({kind:'restore',cardId:activeCard.id})}>생성 이미지 가져오기</button></div>
</>}
                </section>
                {!editingCards&&<section className="ig-panel ig-caption-editor"><label htmlFor="ig-caption">캡션</label><textarea id="ig-caption" rows={5} maxLength={2200} value={caption} onChange={event => change('instagramCaption',event.target.value)} placeholder="게시물 설명과 해시태그를 입력해 주세요" />
                  <div className="ig-label-row"><button type="button" className="ig-text-button" disabled={busy || Boolean(studio?.chat?.pending)} onClick={() => setDialog('caption')}>✦ 글 다시쓰기</button><small>{caption.length} / 2200</small></div></section>}
                {!editingCards&&text('instagramRevisionJobId')&&<button type="button" className="ig-text-button" onClick={()=>setImageRevision({instruction:'',indices:[]})}>이미지 수정 작업 확인</button>}
              </div><div className="ig-review-preview">{layoutEditing&&editingCards&&activeCard&&renderImages.find(image=>image.id===instagramCardImageId(activeCard))?<InstagramLayoutEditor key={activeCard.id} card={activeCard} image={renderImages.find(image=>image.id===instagramCardImageId(activeCard))!} brand={brand} color={color} size={size.key} onChange={layout=>editCard({layout})} done={()=>setLayoutEditing(false)} cancel={()=>{editCard({layout:layoutBefore.current});setLayoutEditing(false);}}/>:<InstagramPreview card={previewCard} image={renderImages.find(image=>image.id===instagramCardImageId(previewCard))} brand={brand} username={selectedAccount?.username} color={color} size={size.key} index={Math.min(slide,previewCount-1)} total={previewCount} onMove={setSlide} post caption={caption} accountControl={!editingCards?<details className="ig-account-menu"><summary>계정 변경⌄</summary><div>{connected.map(item=><button type="button" key={item.id} onClick={event=>{change('instagramAccountId',String(item.id));const menu=event.currentTarget.closest('details');if(menu)menu.open=false;}}>@{item.username} {item.id===selectedAccount?.id?'✓':''}</button>)}<button type="button" onClick={()=>go('connect')}>＋ 다른 계정 연결하기</button>{selectedAccount&&<button type="button" onClick={()=>void task(async()=>{if(project){await disconnectInstagram(project,selectedAccount.id);setAccount(await getInstagramStatus(project));}})}>연결 해제</button>}</div></details>:undefined}/>}
                {connected.length > 1 && <label>대상 계정<select value={selectedAccount?.id || ''} onChange={event => change('instagramAccountId',event.target.value)}>{connected.map(item => <option key={item.id} value={item.id}>@{item.username}</option>)}</select></label>}
              </div></div>
              {exportIssues.length > 0 && <aside className="ig-tip" aria-label="내려받기 준비 상태"><strong>내려받기 전 확인</strong>{exportIssues.map(issue => <p key={issue}>{issue}</p>)}</aside>}
              {!autoPublish&&<aside className="ig-tip">스토리는 1080×1920 PNG를 내려받아 Instagram 앱에서 직접 게시해 주세요. 자동 게시 및 예약은 피드에서만 지원해요.</aside>}
              {!selectedAccount&&<aside className="ig-tip">계정을 연결하지 않아도 카드와 캡션을 내려받아 직접 게시할 수 있습니다.</aside>}
            </>}
          </>}
          </fieldset>
          {view==='review'&&project&&autoPublish&&<InstagramAutomationPanel key={`${project}:${selectedAccount?.id||0}`} project={project} account={selectedAccount}
            mode={publishMode} close={()=>setPublishMode(null)} connect={()=>go('connect')} schedule={()=>setPublishMode('schedule')} download={exportCards} prepareNext={()=>go('format')} cards={cards} images={renderImages} caption={caption} brand={brand} color={color} size={size.key}/>}
          <footer className="ig-footer"><button type="button" className="ig-secondary" disabled={busy} onClick={editingCards?()=>{setLayoutEditing(false);setEditingCards(null);}:previous}>{editingCards?'취소':'이전 단계'}</button><div>
            {view === 'connect' && <><button type="button" className="ig-text-button" disabled={busy} onClick={() => go('format')}>연결 없이 직접 올릴게요</button><button type="button" className="ig-primary" disabled={busy||connectionWaiting||!selectedAccount} onClick={() => go('format')}>다음 →</button></>}
            {view === 'format' && <button type="button" className="ig-primary" disabled={!format || busy} onClick={() => go('settings')}>{format || '형식 선택 후'}로 계속하기 →</button>}
            {view === 'content' && <>{cards.length>0&&stale&&<button type="button" className="ig-secondary" disabled={busy||generating} onClick={()=>go('review')}>기존 결과 보기</button>}<button type="button" className="ig-primary" disabled={!title.trim()||!images.length||busy||!imagesReady||generating||images.length>imageLimit} onClick={cards.length&&!stale?()=>go('review'):generatePlan}>{cards.length&&!stale?'결과 확인하기 →':'AI 홍보 이미지 만들기 →'}</button>{cards.length>0&&!stale&&<button type="button" className="ig-secondary" disabled={!title.trim()||!images.length||busy||!imagesReady||generating||images.length>imageLimit} onClick={generatePlan}>다시 만들기</button>}</>}
            {view === 'settings' && <button type="button" className="ig-primary" disabled={![3,5,7].includes(Number(values.snsCount)) || !goal || busy || !imagesReady} onClick={()=>go('content')}>내용 입력하기 →</button>}
            {view==='review'&&editingCards&&<><button type="button" className="ig-text-button" disabled={busy||editingCards.length<=1} onClick={()=>{setEditingCards(editingCards.filter((_,index)=>index!==slide));setSlide(Math.max(0,slide-1));}}>이 카드 삭제</button><button type="button" className="ig-primary" disabled={busy} onClick={saveCard}>저장하고 돌아가기</button></>}
            {view === 'review' && !editingCards && cards.length > 0 && <>{(!selectedAccount||!autoPublish)&&<button type="button" className="ig-secondary" disabled={busy} onClick={copyCaption}>캡션 복사</button>}{selectedAccount&&autoPublish&&<><button type="button" className="ig-secondary" disabled={busy} onClick={()=>setPublishMode('schedule')}>예약하기</button><button type="button" className="ig-primary" disabled={busy} onClick={()=>setPublishMode('publish')}>지금 게시</button></>}<button type="button" className="ig-secondary" disabled={busy || !imagesReady} onClick={exportCards}>{busy ? `${rendered} / ${cards.length}장 처리 중…` : '카드 내려받기'}</button></>}
          </div></footer>
        </section>
      </DesignNode></DesignNode>
      <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing"><InstagramImageCoach total={cards.every(card=>card.generatedImageId)?cards.length:0} request={(instruction,indices)=>{if(!generating)setImageRevision({instruction,indices});}}/></DesignNode>
    </DesignNode><WorkspaceSidebar /><ProjectHeader variant="sns_channel" />
    <input ref={picker} type="file" accept="image/jpeg,image/png" multiple={replaceIndex.current === null} hidden onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; addImages(files); }} />
    {project&&cardImagePicker&&displayedCards.find(card=>card.id===cardImagePicker.cardId)&&<InstagramCardImagePicker project={project} baseJobId={text('instagramAppliedGenerationJobId')} card={displayedCards.find(card=>card.id===cardImagePicker.cardId)!} index={displayedCards.findIndex(card=>card.id===cardImagePicker.cardId)} cards={cards} kind={cardImagePicker.kind} brand={brand} color={color} apply={applyCardImage} close={()=>setCardImagePicker(null)}/>}
    {dialog==='caption'&&project&&<InstagramCaptionRewrite project={project} target={editingCards?'card':'caption'} caption={editingCards?activeCard?.body||'':caption} close={()=>setDialog(null)} apply={value=>{if(editingCards)editCard({body:value});else change('instagramCaption',value);setDialog(null);}}/>}
    {project&&imageRevision&&<InstagramImageRevision project={project} jobId={text('instagramRevisionJobId')} instruction={imageRevision.instruction} indices={imageRevision.indices} cards={cards} baseJobId={text('instagramAppliedGenerationJobId')} brand={brand} color={color} caption={caption} mode={imageRevision.mode}
      onJob={async id=>{await persist({instagramRevisionJobId:id});}}
      apply={async id=>{await persist();const changes=await instagramAutomationRequest<Record<string,string>>(project,`generation-jobs/${id}/apply`,'POST');Object.entries(changes).forEach(([key,value])=>set(key,value));setImageRevision(null);setNotice('확인한 이미지 수정안을 적용했습니다.');}}
      close={()=>setImageRevision(null)}/>}
    <dialog ref={dialogRef} className={`ig-dialog${dialog==='guide'?' ig-guide-dialog':dialog==='ai'?' ig-generation-error':''}`} aria-labelledby="ig-dialog-title" onCancel={() => setDialog(null)} onClose={() => setDialog(null)}>
      <button type="button" className="ig-dialog-close" aria-label="안내 닫기" onClick={() => setDialog(null)}>×</button>
      <span className="ig-dialog-icon">{dialog === 'downloaded' ? '✓' : '◎'}</span>
      <h2 id="ig-dialog-title">{dialog === 'guide' ? '프로페셔널 계정 연결 안내' : dialog === 'ai' ? '앗, 결과물을 만들지 못했어요' : dialog === 'downloaded' ? '카드 파일을 준비했어요' : 'Instagram 게시 안내'}</h2>
      {error && <p role="alert">{error}</p>}
      {dialog === 'guide' && <><p>인스타그램 앱에서 바꿀 수 있어요. 바꾼 뒤 이 화면으로 돌아와 다시 연결해 주세요.</p><ol className="ig-account-guide"><li><strong>프로페셔널 설정 메뉴 열기</strong><p>프로필 오른쪽 위 메뉴에서 설정을 눌러요.</p></li><li><strong>계정 유형 바꾸기</strong><p>계정 유형 및 도구에서 프로페셔널 계정으로 전환을 눌러요.</p></li><li><strong>비즈니스 또는 크리에이터 고르기</strong><p>브랜드를 운영한다면 비즈니스를 추천해요.</p></li></ol></>}
      {dialog === 'ai' && <>
        {Boolean(error)&&!generationJob&&<button type="button" className="ig-primary" disabled={busy} onClick={generatePlan}>다시 시도</button>}
        {generating&&<><progress/><p>프로젝트 정보를 바탕으로 카드 {count}장과 캡션을 구성하고 있어요. 창을 닫아도 작업 상태를 다시 확인할 수 있습니다.</p></>}
        {generationJob?.status==='FAILED'&&<><p role="alert">{generationJob.errorMessage||'AI 구성안 생성에 실패했습니다. 기존 편집 내용은 유지됩니다.'}</p><button type="button" className="ig-primary" disabled={busy} onClick={retryGeneration}>실패한 카드 다시 만들기</button></>}
      </>}
            {dialog === 'downloaded' && <><p>카드 {cards.length}장과 caption.txt가 담긴 ZIP 다운로드를 요청했습니다. 브라우저 다운로드 목록을 확인해 주세요.</p><p>Instagram에 직접 게시할 때 카드 순서와 캡션을 한 번 더 확인해 주세요.</p><button type="button" className="ig-secondary" onClick={copyCaption}>캡션 복사</button></>}
      <button type="button" className="ig-secondary" onClick={() => setDialog(null)}>확인했어요</button>
    </dialog>
  </DesignNode>;
}
