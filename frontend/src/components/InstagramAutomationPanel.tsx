import { useEffect, useRef, useState } from 'react';
import type { InstagramAccount } from '../instagramApi';
import { instagramAutomationRequest as api, listInstagramPublications, createInstagramPublication, uploadInstagramAsset,
  type InstagramPublication, type InstagramCapabilities, type PublicationRequest } from '../instagramAutomationApi';
import { instagramExportIssues, renderInstagramCard, type InstagramCard, type InstagramImage } from '../instagramStudio';

export type InstagramPublishMode = 'publish'|'schedule'|null;
type Props={project:number;account:InstagramAccount|undefined;mode:InstagramPublishMode;close:()=>void;connect:()=>void;schedule:()=>void;
  cards:InstagramCard[];images:InstagramImage[];caption:string;brand:string;color:string;userTags:PublicationRequest['userTags'];collaborators:string[]};
const statusLabel:Record<string,string>={QUEUED:'게시 대기',UPLOADING:'카드 업로드 중',PROCESSING:'Instagram 미디어 처리 중',PUBLISHING:'Instagram에 게시 중',PUBLISHED:'게시 완료',FAILED:'게시 실패',CANCELLED:'예약 취소',UNKNOWN:'결과 확인 필요'};
const message=(error:unknown)=>error instanceof Error?error.message:'요청을 처리하지 못했습니다.';
export function InstagramAutomationPanel(props:Props){
  const {project,account,mode,close}=props;
  const [jobs,setJobs]=useState<InstagramPublication[]>([]),[capabilities,setCapabilities]=useState<InstagramCapabilities|null>(null);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[approved,setApproved]=useState(false);
  const [progress,setProgress]=useState(0);
  const [visibleJob,setVisibleJob]=useState<string|null>(null);
  const dialog=useRef<HTMLDialogElement>(null),locked=useRef(false),prepared=useRef<PublicationRequest|null>(null);
  const live=useRef(true),scope=useRef(project),restored=useRef(false);
  const refresh=async()=>{const rows=await listInstagramPublications(project);if(live.current&&scope.current===project)setJobs(rows);};
  useEffect(()=>{live.current=true;scope.current=project;restored.current=false;setJobs([]);setError('');
    let disposed=false;
    const load=async()=>{try{const rows=await listInstagramPublications(project);if(!disposed){setJobs(rows);if(!restored.current){const active=rows.find(job=>['QUEUED','UPLOADING','PROCESSING','PUBLISHING'].includes(job.status));if(active)setVisibleJob(current=>current||active.id);restored.current=true;}}}catch(e){if(!disposed)setError(message(e));}};
    void load();const timer=window.setInterval(()=>void load(),5000);
    return()=>{disposed=true;live.current=false;window.clearInterval(timer);};},[project]);
  useEffect(()=>{setCapabilities(null);
    if(!account)return;let disposed=false;
    void api<InstagramCapabilities>(project,`accounts/${account.id}/capabilities`).then(caps=>{if(!disposed)setCapabilities(caps);}).catch(e=>{if(!disposed)setError(message(e));});
    return()=>{disposed=true;};},[project,account?.id]);
  useEffect(()=>{setError('');setApproved(false);setProgress(0);prepared.current=null;if(mode)setVisibleJob(null);},[mode]);
  useEffect(()=>{if((mode||visibleJob)&&!dialog.current?.open)dialog.current?.showModal();else if(!mode&&!visibleJob)dialog.current?.close();},[mode,visibleJob]);
  const visiblePublication=jobs.find(job=>job.id===visibleJob);
  const closeDialog=()=>{setVisibleJob(null);close();};
  const task=async(work:()=>Promise<void>)=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');
    try{await work();}catch(e){if(live.current)setError(message(e));}finally{locked.current=false;if(live.current)setBusy(false);}};
  const submit=(date:string|null)=>void task(async()=>{
    if(!account)throw new Error('게시할 Instagram 계정을 먼저 연결해 주세요.');
    if(!approved)throw new Error('대상 계정·캡션·이미지·게시 시각을 확인하고 승인해 주세요.');
    if(!capabilities?.serverEnabled || !capabilities.publish)throw new Error('서버의 게시 설정과 Instagram 게시 권한을 먼저 확인해 주세요.');
    const issues=instagramExportIssues(props.cards,props.images);if(issues.length)throw new Error(issues.join(' '));
    if(!prepared.current){
      const scheduledAt=date?new Date(date).toISOString():null;
      if(date&&(!Number.isFinite(new Date(date).getTime())||new Date(date).getTime()<Date.now()+30_000))throw new Error('예약 시각은 현재 30초 이후로 선택해 주세요.');
      const ids:string[]=[];
      for(const [i,card] of props.cards.entries()){
        const blob=await renderInstagramCard(card,props.images.find(image=>image.id===card.imageId),props.brand,props.color);
        ids.push(await uploadInstagramAsset(project,blob,i));if(!live.current)return;setProgress(i+1);
      }
      prepared.current={accountId:account.id,assetIds:ids,caption:props.caption,
        snapshot:{cards:props.cards,caption:props.caption,brand:props.brand,color:props.color},idempotencyKey:crypto.randomUUID(),approved:true,scheduledAt,userTags:props.userTags,collaborators:props.collaborators};
    }
    const result=await createInstagramPublication(project,prepared.current);
    if(!live.current||scope.current!==project)return;
    setJobs(previous=>[result,...previous.filter(job=>job.id!==result.id)]);setVisibleJob(result.id);close();setNotice(result.scheduledAt?'예약 게시 작업을 접수했습니다.':'게시 작업을 접수했습니다. 진행 상황을 확인해 주세요.');
  });
  const jobAction=(job:InstagramPublication)=>void task(async()=>{
    await api(project,`publications/${job.id}/retry`,'POST');await refresh();});
  return <section className="ig-automation" aria-label="Instagram 게시 상태">
    {error&&!mode&&<p className="ig-alert" role="alert">{error}</p>}
    <dialog ref={dialog} className="ig-dialog" aria-labelledby="ig-publish-title" onCancel={e=>{if(busy)e.preventDefault();else closeDialog();}}>
      {visiblePublication?<>
        <h2 id="ig-publish-title">{visiblePublication.status==='QUEUED'&&visiblePublication.scheduledAt?'예약 게시를 접수했어요':statusLabel[visiblePublication.status]||'게시 상태'}</h2>
        {visiblePublication.scheduledAt&&<p>{new Date(visiblePublication.scheduledAt).toLocaleString()}에 게시합니다.</p>}
        {['QUEUED','UPLOADING','PROCESSING','PUBLISHING'].includes(visiblePublication.status)&&<><progress max={visiblePublication.totalItems} value={visiblePublication.completedItems}/><p>미디어 {visiblePublication.totalItems}개 중 {visiblePublication.completedItems}개 준비 완료</p><p>창을 닫아도 서버에서 작업을 계속합니다.</p></>}
        {visiblePublication.errorMessage&&<p role="alert">{visiblePublication.errorMessage}</p>}
        {visiblePublication.errorCode==='RATE_LIMIT'&&<button type="button" className="ig-primary" onClick={()=>{closeDialog();props.schedule();}}>다른 시각으로 예약</button>}
        {visiblePublication.errorCode==='TOKEN_EXPIRED'&&<button type="button" className="ig-primary" onClick={()=>{closeDialog();props.connect();}}>계정 다시 연결</button>}
        {visiblePublication.permalink&&/^https:\/\/www\.instagram\.com\//.test(visiblePublication.permalink)&&<a className="ig-primary" href={visiblePublication.permalink} target="_blank" rel="noreferrer">게시물 보러 가기</a>}
        {visiblePublication.status==='FAILED'&&<button type="button" className="ig-primary" disabled={busy} onClick={()=>jobAction(visiblePublication)}>다시 시도</button>}
        {visiblePublication.status==='UNKNOWN'&&<p>중복 게시를 막기 위해 Instagram에서 게시 여부를 먼저 확인해 주세요.</p>}
        {visiblePublication.status==='PUBLISHED'?<p>콘텐츠가 게시됐습니다. 게시물 링크에서 확인해 주세요.</p>:notice&&visiblePublication.status!=='FAILED'&&<p>{notice}</p>}{error&&<p role="alert">{error}</p>}<button type="button" className="ig-secondary" onClick={closeDialog}>닫기</button>
      </>:<>
      <h2 id="ig-publish-title">{busy?'게시물을 준비하고 있어요':mode==='schedule'?'언제 게시할까요?':'이대로 게시해 볼까요?'}</h2>
      {error&&<p role="alert">{error}</p>}
      {account?<p>대상 계정: @{account.username}</p>:<p>연결된 계정이 없습니다. 카드와 캡션을 내려받아 직접 게시하거나 계정을 연결해 주세요.</p>}
      {account&&!capabilities&&<p>게시 권한을 확인하고 있습니다.</p>}
      {capabilities&&!capabilities.publish&&<p>Instagram 게시 권한이 없습니다. 계정을 다시 연결해 주세요.</p>}
      {capabilities&&!capabilities.serverEnabled&&<p>실제 게시가 서버 설정에서 꺼져 있습니다.</p>}
      <p>카드 {props.cards.length}장 · {mode==='schedule'?'선택한 시각에 게시':'지금 게시'}</p><p className="ig-approval-caption">{props.caption||'캡션 없음'}</p>
      {(props.userTags?.length||props.collaborators.length)>0&&<p>인물 태그 {props.userTags?.length||0}명 · 공동 작업자 {props.collaborators.join(', ')||'없음'}</p>}
      {busy&&<><progress max={props.cards.length} value={progress}/><p>게시 파일 {props.cards.length}개 중 {progress}개 저장 완료</p></>}
      <form onSubmit={e=>{e.preventDefault();const date=mode==='schedule'?String(new FormData(e.currentTarget).get('scheduledAt')||''):null;submit(date);}}>
        {mode==='schedule'&&<label>게시 시각 (현재 기기의 시간대)<input name="scheduledAt" type="datetime-local" required disabled={busy||prepared.current!==null}/></label>}
        <label className="ig-approval"><input type="checkbox" checked={approved} disabled={busy} onChange={e=>setApproved(e.target.checked)}/> 계정·콘텐츠·게시 시각을 확인했고 게시를 승인합니다.</label>
        <button type="submit" className="ig-primary" disabled={busy||!approved||!account||!capabilities?.publish||!capabilities.serverEnabled}>{mode==='schedule'?'승인하고 예약하기':'승인하고 지금 게시'}</button>
        <button type="button" className="ig-secondary" disabled={busy} onClick={closeDialog}>닫기</button>
      </form>
      </>}
    </dialog>
  </section>;
}
