import {useContext,useEffect,useRef,useState} from 'react';
import {StudioContext} from '../interaction';
import {AXCoachPanel} from './AXCoachPanel';
import {instagramAutomationRequest as api,loadInstagramSourceBlob,type InstagramGenerationJob} from '../instagramAutomationApi';
import {instagramResetImageLayout,renderInstagramCard,instagramSize,instagramCardImageId,type InstagramCard} from '../instagramStudio';

export function instagramImageRequest(question:string,total:number):number[]|null {
  if(!/(이미지|배경|색감|색상|아이보리|제품|느낌|브랜드|카드|문구|캡션)/.test(question)||!/(바꿔|변경|수정|만들|생성|통일|크게|배치|강화|강조|밝|어둡|심심|눈에\s*띄)/.test(question))return null;
  const ordinals:Record<string,number>={'첫':0,'두':1,'세':2,'네':3,'다섯':4,'여섯':5,'일곱':6};
  const matches=[...question.matchAll(/(\d+|첫|두|세|네|다섯|여섯|일곱)\s*(?:번째|번)(?:\s*카드)?/g)].map(match=>match[1] in ordinals?ordinals[match[1]]:Number(match[1])-1);
  if(/첫\s*카드/.test(question))matches.push(0);
  if(/마지막\s*카드/.test(question))matches.push(total-1);
  if(matches.some(index=>index<0||index>=total))throw new Error('현재 카드 범위 안의 번호를 알려주세요.');
  return matches.length?[...new Set(matches)]:Array.from({length:total},(_,index)=>index);
}

// The visible coach is the shared drawer. Observe its existing question state only while Instagram is mounted.
export function InstagramImageCoach({request,total}:{request:(question:string,indices:number[])=>void;total:number}){
  const studio=useContext(StudioContext);
  const question=studio?.chat?.pending?.question;
  const handled=useRef('');
  useEffect(()=>{if(!question){handled.current='';return;}if(!total||handled.current===question)return;handled.current=question;
    try{const indices=instagramImageRequest(question,total);if(indices)request(question,indices);}catch(error){studio?.notice(error instanceof Error?error.message:'카드 번호를 확인해 주세요.');}
  },[question,total]);
  return <AXCoachPanel variant="sns_channel"/>;
}

export function InstagramImageRevision({project,jobId,instruction,indices,cards,baseJobId,brand,color,caption,onJob,apply,close,mode='AUTO'}:{project:number;jobId:string;instruction:string;indices:number[];cards:InstagramCard[];baseJobId:string;brand:string;color:string;caption:string;onJob:(id:string)=>Promise<void>;apply:(id:string)=>Promise<void>;close:()=>void;mode?:'AUTO'|'IMAGE'}){
  const dialog=useRef<HTMLDialogElement>(null),key=useRef(crypto.randomUUID()),locked=useRef(false);
  const [job,setJob]=useState<InstagramGenerationJob|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[previews,setPreviews]=useState<string[]>([]);
  const [requestText,setRequestText]=useState(instruction);
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{if(!jobId)return;let active=true,timer:number|undefined;
    const load=async()=>{try{const next=await api<InstagramGenerationJob>(project,`generation-jobs/${jobId}`);if(!active)return;setJob(next);if(['QUEUED','PROCESSING'].includes(next.status))timer=window.setTimeout(()=>void load(),2500);}catch(e){if(active)setError(e instanceof Error?e.message:'상태를 조회하지 못했어요.');}};
    void load();return()=>{active=false;window.clearTimeout(timer);};
  },[project,jobId,busy]);
  useEffect(()=>{if(job?.status!=='COMPLETED'||!job.result)return;let active=true;const urls:string[]=[];
    void Promise.all(job.result.cards.map(async(card,index)=>{if(!card.generatedImageId)throw new Error('완성된 이미지가 없습니다.');const candidate={...cards[index],...card,replacementImageId:card.replacementImageId};const merged=card.generatedImageId!==cards[index].generatedImageId?instagramResetImageLayout(candidate):candidate;const refId=instagramCardImageId(merged);const blob=await loadInstagramSourceBlob(project,refId,Boolean(card.replacementImageId)||!card.usesOriginal);
      const dimensions=instagramSize(job.configuration.size||cards[index].size||'feed-portrait');
      const output=await renderInstagramCard({...merged,generatedImageId:card.generatedImageId,size:dimensions.key},{id:refId,name:'홍보 이미지',blob,width:dimensions.width,height:dimensions.height},brand,color,dimensions.key);
      const url=URL.createObjectURL(output);urls.push(url);return url;})).then(items=>{if(active)setPreviews(items);else urls.forEach(url=>URL.revokeObjectURL(url));}).catch(e=>{if(active)setError(e instanceof Error?e.message:'이미지 조회 실패');});
    return()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url));};
  },[project,job?.id,job?.status]);
  const run=async(work:()=>Promise<void>)=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');try{await work();}catch(e){setError(e instanceof Error?e.message:'이미지를 수정하지 못했어요.');}finally{locked.current=false;setBusy(false);}};
  return <dialog ref={dialog} className={`ig-dialog ig-image-revision${mode==='IMAGE'?' ig-single-image-revision':''}`} onCancel={e=>{if(busy)e.preventDefault();else close();}}>
    <h2>{mode==='IMAGE'?`${(indices[0]||0)+1}번 카드 · 이미지 다시 만들기`:'AI 홍보 콘텐츠 수정안'}</h2>
    {!jobId&&<><p>{mode==='IMAGE'?'선택한 카드 이미지만 수정합니다. 캡션과 카드 문구는 유지됩니다.':'GPT가 수정할 카드와 문구·이미지 작업을 구분합니다. 원본과 현재 결과는 유지됩니다.'}</p><label htmlFor="ig-image-instruction">이미지 수정 요청</label><textarea id="ig-image-instruction" rows={3} maxLength={1000} value={requestText} onChange={event=>setRequestText(event.target.value)} placeholder="예: 배경을 밝은 아이보리로 바꿔 주세요." disabled={busy}/><button type="button" className="ig-primary" disabled={busy||!requestText.trim()} onClick={()=>void run(async()=>{const next=await api<InstagramGenerationJob>(project,'image-revisions','POST',{baseJobId,cards:indices,instruction:requestText,mode,idempotencyKey:key.current,currentCards:cards,currentCaption:caption});setJob(next);await onJob(next.id);})}>수정안 기획하기</button></>}
    {job&&['QUEUED','PROCESSING'].includes(job.status)&&<p role="status">{job.result?.revisionPlanned?'필요한 카드 이미지를 제작하고 있어요.':'GPT가 수정 요청을 분석하고 있어요.'} 창을 닫아도 작업은 계속됩니다.</p>}
    {job?.result?.revisionSummary&&<p>{job.result.revisionSummary}</p>}
    {job?.result?.revisionKind==='COPY'&&<p>문구만 수정하여 이미지 생성 API는 호출하지 않았습니다.</p>}
    {job?.result?.changeCaption&&<p className="ig-approval-caption">수정 캡션: {job.result.caption}</p>}
    {job?.status==='FAILED'&&<><p role="alert">{job.errorMessage}</p><button type="button" className="ig-secondary" disabled={busy} onClick={()=>void run(async()=>{setJob(await api(project,`generation-jobs/${jobId}/retry`,'POST'));})}>실패한 카드 다시 만들기</button></>}
    {!!previews.length&&<><p>제품 외형·라벨과 문구를 확인한 뒤 적용해 주세요.</p><div className="ig-image-revision-previews">{previews.map((url,index)=>mode==='IMAGE'&&!indices.includes(index)?null:<figure key={url}><img src={url} style={{aspectRatio:`${instagramSize(job?.configuration.size||cards[index].size||'feed-portrait').width}/${instagramSize(job?.configuration.size||cards[index].size||'feed-portrait').height}`}} alt={`${index+1}번 카드 수정안`}/><figcaption>{index+1}번 카드</figcaption></figure>)}</div><button type="button" className="ig-primary" disabled={busy||previews.length!==cards.length} onClick={()=>void run(()=>apply(jobId))}>확인하고 적용하기</button></>}
    {jobId&&<button type="button" className="ig-secondary" disabled={busy} onClick={()=>void run(async()=>{if(job&&['QUEUED','PROCESSING'].includes(job.status))await api(project,`generation-jobs/${jobId}/cancel`,'POST');await onJob('');close();})}>수정안 사용하지 않기</button>}
    {error&&<p role="alert">{error}</p>}<button type="button" className="ig-secondary" disabled={busy} onClick={close}>닫기</button>
  </dialog>;
}
