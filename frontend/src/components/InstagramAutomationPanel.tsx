import { useEffect, useRef, useState } from 'react';
import type { InstagramAccount } from '../instagramApi';
import { instagramAutomationRequest as api, listInstagramPublications, createInstagramPublication, uploadInstagramAsset,
  type InstagramPublication, type InstagramCapabilities, type PublicationRequest } from '../instagramAutomationApi';
import { instagramExportIssues, renderInstagramCard, type InstagramCard, type InstagramImage } from '../instagramStudio';
import {instagramQuickTime,instagramScheduleInstant} from '../instagramScheduling';

export type InstagramPublishMode = 'publish'|'schedule'|null;
type Props={project:number;account:InstagramAccount|undefined;mode:InstagramPublishMode;close:()=>void;connect:()=>void;schedule:()=>void;download:()=>void;done:()=>void;
  cards:InstagramCard[];images:InstagramImage[];caption:string;brand:string;color:string;userTags?:string[];collaborators?:string[]};
const statusLabel:Record<string,string>={QUEUED:'게시 대기',UPLOADING:'카드 업로드 중',PROCESSING:'Instagram 미디어 처리 중',PUBLISHING:'Instagram에 게시 중',PUBLISHED:'게시 완료',FAILED:'게시 실패',CANCELLED:'예약 취소',UNKNOWN:'결과 확인 필요'};
const message=(error:unknown)=>error instanceof Error?error.message:'요청을 처리하지 못했습니다.';
export function InstagramAutomationPanel(props:Props){
  const {project,account,mode,close}=props;
  const [jobs,setJobs]=useState<InstagramPublication[]>([]),[capabilities,setCapabilities]=useState<InstagramCapabilities|null>(null);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const [schedule,setSchedule]=useState(()=>instagramQuickTime('tomorrow'));
  const [progress,setProgress]=useState(0);
  const mediaType='IMAGE';
  const [visibleJob,setVisibleJob]=useState<string|null>(null);
  const dialog=useRef<HTMLDialogElement>(null),locked=useRef(false),prepared=useRef<PublicationRequest|null>(null);
  const live=useRef(true),scope=useRef(project);
  const refresh=async()=>{const rows=await listInstagramPublications(project);if(live.current&&scope.current===project)setJobs(rows);};
  useEffect(()=>{live.current=true;scope.current=project;setJobs([]);setError('');
    let disposed=false;
    const load=async()=>{try{const rows=await listInstagramPublications(project);if(!disposed)setJobs(rows);}catch(e){if(!disposed)setError(message(e));}};
    void load();const timer=window.setInterval(()=>void load(),5000);
    return()=>{disposed=true;live.current=false;window.clearInterval(timer);};},[project]);
  useEffect(()=>{setCapabilities(null);
    if(!account)return;let disposed=false;
    void api<InstagramCapabilities>(project,`accounts/${account.id}/capabilities`)
      .then(caps=>{if(!disposed)setCapabilities(caps);}).catch(e=>{if(!disposed)setError(message(e));});
    return()=>{disposed=true;};},[project,account?.id]);
  useEffect(()=>{setError('');setProgress(0);prepared.current=null;if(mode)setVisibleJob(null);},[mode,account?.id,props.caption,JSON.stringify(props.cards),JSON.stringify(props.userTags),JSON.stringify(props.collaborators)]);
  useEffect(()=>{if((mode||visibleJob)&&!dialog.current?.open)dialog.current?.showModal();else if(!mode&&!visibleJob)dialog.current?.close();},[mode,visibleJob]);
  const visiblePublication=jobs.find(job=>job.id===visibleJob);
  const terminal=visiblePublication&&['PUBLISHED','FAILED','UNKNOWN'].includes(visiblePublication.status);
  const resultTitle=visiblePublication?.errorCode==='TOKEN_EXPIRED'?'인스타그램 연결이 끊어졌어요':visiblePublication?.errorCode==='RATE_LIMIT'?'오늘은 더 올릴 수 없어요':visiblePublication?.status==='PUBLISHED'?'인스타그램에 게시했어요':visiblePublication?.status==='FAILED'?'게시하지 못했어요':statusLabel[visiblePublication?.status||'']||'게시 상태';
  const closeDialog=()=>{setVisibleJob(null);close();};
  const task=async(work:()=>Promise<void>)=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');
    try{await work();}catch(e){if(live.current)setError(message(e));}finally{locked.current=false;if(live.current)setBusy(false);}};
  const submit=(date:string|null)=>void task(async()=>{
    if(!account)throw new Error('게시할 Instagram 계정을 먼저 연결해 주세요.');
    if(!capabilities?.serverEnabled || !capabilities.publish)throw new Error('서버의 자동화 설정과 Instagram 게시 권한을 먼저 확인해 주세요.');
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
        snapshot:{cards:props.cards,caption:props.caption,brand:props.brand,color:props.color},idempotencyKey:crypto.randomUUID(),approved:true,scheduledAt,mediaType,userTags:props.userTags,collaborators:props.collaborators};
    }
    const result=await createInstagramPublication(project,prepared.current);
    if(!live.current||scope.current!==project)return;
    setJobs(previous=>[result,...previous.filter(job=>job.id!==result.id)]);setVisibleJob(result.id);close();setNotice(result.scheduledAt?'예약 게시 작업을 접수했습니다.':'게시 작업을 접수했습니다. 진행 상황을 확인해 주세요.');
  });
  const jobAction=(job:InstagramPublication,action:'retry'|'cancel'|'reconcile')=>void task(async()=>{
    const result=await api<{message?:string}>(project,`publications/${job.id}/${action==='cancel'?'schedule':action}`,action==='cancel'?'DELETE':'POST');
    if(result.message)setNotice(result.message);await refresh();});
  return <section className="ig-automation" aria-label="Instagram 게시 상태">
    {error&&!mode&&<p className="ig-alert" role="alert">{error}</p>}{notice&&<p className="ig-notice" role="status">{notice}</p>}
    {account&&capabilities&&!capabilities.serverEnabled&&<p className="ig-tip">현재 실제 게시가 꺼져 있습니다. 서버 게시 설정을 확인해 주세요.</p>}
    {jobs.length>0&&<section className="ig-panel"><h2>게시 상태</h2>{jobs.slice(0,1).map(job=><article key={job.id} className="ig-publication">
      <strong>{statusLabel[job.status]||job.status}</strong><button type="button" className="ig-text-button" onClick={()=>setVisibleJob(job.id)}>상세 보기</button>
      {job.scheduledAt&&<p>예약 시각: {new Date(job.scheduledAt).toLocaleString()}</p>}
      {['UPLOADING','PROCESSING','PUBLISHING'].includes(job.status)&&<><progress max={job.totalItems} value={job.completedItems}/><p>{'카드'} {job.totalItems}개 중 {job.completedItems}개 업로드 준비 완료</p></>}
      {job.errorMessage&&<p role="alert">{job.errorMessage}</p>}
      {job.permalink&&/^https:\/\/www\.instagram\.com\//.test(job.permalink)&&<a href={job.permalink} target="_blank" rel="noreferrer">Instagram에서 게시물 보기</a>}
      {job.status==='PUBLISHED'&&!job.permalink&&<p>게시가 완료됐습니다. Instagram에서 확인해 주세요.</p>}
      {job.status==='FAILED'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'retry')}>다시 시도</button>}
      {job.status==='QUEUED'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'cancel')}>예약·대기 취소</button>}
      {job.status==='UNKNOWN'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'reconcile')}>외부 상태 확인</button>}
    </article>)}</section>}
    <dialog ref={dialog} className={`ig-dialog${terminal?' ig-publication-result':''}`} aria-labelledby="ig-publish-title" onCancel={e=>{if(busy)e.preventDefault();else closeDialog();}}>
      {visiblePublication?<>
        {terminal&&<span className={`ig-dialog-icon ${visiblePublication.status==='PUBLISHED'?'ig-result-success':'ig-result-error'}`} aria-hidden="true">{visiblePublication.status==='PUBLISHED'?'✓':visiblePublication.errorCode==='RATE_LIMIT'?'◷':'!'}</span>}
        <h2 id="ig-publish-title">{visiblePublication.status==='QUEUED'&&visiblePublication.scheduledAt?'예약 게시를 접수했어요':resultTitle}</h2>
        {visiblePublication.scheduledAt&&visiblePublication.status==='QUEUED'&&<p>{new Date(visiblePublication.scheduledAt).toLocaleString()}에 게시합니다.</p>}
        {['QUEUED','UPLOADING','PROCESSING','PUBLISHING'].includes(visiblePublication.status)&&<><progress max={visiblePublication.totalItems} value={visiblePublication.completedItems}/><p>미디어 {visiblePublication.totalItems}개 중 {visiblePublication.completedItems}개 준비 완료</p><p>창을 닫아도 서버에서 작업을 계속합니다.</p></>}
        {visiblePublication.errorMessage&&<p role="alert">{visiblePublication.errorMessage}</p>}
        {visiblePublication.status==='FAILED'&&!visiblePublication.errorCode?.match(/TOKEN_EXPIRED|RATE_LIMIT/)&&<p>작성한 내용은 그대로 남아 있어요.<br/>잠시 후 다시 시도해 주세요.</p>}
        {visiblePublication.errorCode==='RATE_LIMIT'&&<><button type="button" className="ig-secondary" onClick={()=>{closeDialog();props.download();}}>내려받기</button><button type="button" className="ig-primary" onClick={()=>{closeDialog();setSchedule(instagramQuickTime('tomorrow'));props.schedule();}}>내일로 예약하기</button></>}
        {visiblePublication.errorCode==='TOKEN_EXPIRED'&&<button type="button" className="ig-primary" onClick={()=>{closeDialog();props.connect();}}>다시 연결하기</button>}
        {visiblePublication.permalink&&/^https:\/\/www\.instagram\.com\//.test(visiblePublication.permalink)&&<a className="ig-primary" href={visiblePublication.permalink} target="_blank" rel="noreferrer">게시물 보러 가기</a>}
        {visiblePublication.status==='FAILED'&&!['TOKEN_EXPIRED','RATE_LIMIT'].includes(visiblePublication.errorCode||'')&&<button type="button" className="ig-primary" disabled={busy} onClick={()=>jobAction(visiblePublication,'retry')}>다시 시도</button>}
        {visiblePublication.status==='UNKNOWN'&&<button type="button" className="ig-secondary" disabled={busy} onClick={()=>jobAction(visiblePublication,'reconcile')}>외부 상태 확인</button>}
        {visiblePublication.status==='PUBLISHED'&&<><p>게시물을 인스타그램에서 바로 확인할 수 있어요.</p><button type="button" className="ig-primary" onClick={()=>{closeDialog();props.done();}}>판매 계획으로</button></>}{error&&<p role="alert">{error}</p>}{visiblePublication.status!=='PUBLISHED'&&visiblePublication.errorCode!=='RATE_LIMIT'&&<button type="button" className="ig-secondary" onClick={closeDialog}>닫기</button>}
      </>:<>
      <h2 id="ig-publish-title">{busy?'게시물을 준비하고 있어요':mode==='schedule'?'언제 게시할까요?':'이대로 게시해 볼까요?'}</h2>
      {error&&<p role="alert">{error}</p>}
      {account?<p>대상 계정: @{account.username}</p>:<p>연결된 계정이 없습니다. 카드와 캡션을 내려받아 직접 게시하거나 계정을 연결해 주세요.</p>}
      {account&&!capabilities&&<p>게시 권한을 확인하고 있습니다.</p>}
      {capabilities&&!capabilities.publish&&<p>Instagram 게시 권한이 없습니다. 계정을 다시 연결해 주세요.</p>}
      {capabilities&&!capabilities.serverEnabled&&<p>실제 게시가 서버 설정에서 꺼져 있습니다.</p>}
      <p>{`카드 ${props.cards.length}장`} · {mode==='schedule'?'선택한 시각에 자동 게시':'지금 게시'}</p><p className="ig-approval-caption">{props.caption||'캡션 없음'}</p>
      {busy&&<><progress max={props.cards.length} value={progress}/><p>게시 파일 {props.cards.length}개 중 {progress}개 저장 완료</p></>}
      <form onSubmit={e=>{e.preventDefault();try{submit(mode==='schedule'?instagramScheduleInstant(schedule.date,schedule.time):null);}catch(failure){setError(message(failure));}}}>
        {mode==='schedule'&&<><div className="ig-schedule-fields"><label>날짜<input type="date" required value={schedule.date} disabled={busy||prepared.current!==null} onChange={e=>setSchedule({...schedule,date:e.target.value})}/></label><label>시간<input type="time" required value={schedule.time} disabled={busy||prepared.current!==null} onChange={e=>setSchedule({...schedule,time:e.target.value})}/></label></div><p>자주 쓰는 시간</p><div className="ig-quick-times">{(['tonight','tomorrow','weekend'] as const).map((kind,index)=><button type="button" key={kind} disabled={busy||prepared.current!==null} onClick={()=>setSchedule(instagramQuickTime(kind))}>{['오늘 저녁 7시','내일 오전 9시','이번 주말 낮 12시'][index]}</button>)}</div><small>시간은 한국 시간(KST) 기준이에요.</small></>}
        <button type="submit" className="ig-primary" disabled={busy||!account||!capabilities?.publish||!capabilities.serverEnabled}>{mode==='schedule'?'예약하기':'지금 게시'}</button>
        <button type="button" className="ig-secondary" disabled={busy} onClick={closeDialog}>닫기</button>
      </form>
      </>}
    </dialog>
  </section>;
}
