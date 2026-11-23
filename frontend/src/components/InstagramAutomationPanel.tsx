import { useEffect, useRef, useState } from 'react';
import type { InstagramAccount } from '../instagramApi';
import { instagramAutomationRequest as api, listInstagramPublications, createInstagramPublication, uploadInstagramAsset,
  type InstagramPublication, type InstagramCapabilities, type PublicationRequest, type AutomationRules, type CachedMedia, type AutomationEvent } from '../instagramAutomationApi';
import { instagramExportIssues, renderInstagramCard, type InstagramCard, type InstagramImage } from '../instagramStudio';

export type InstagramPublishMode = 'publish'|'schedule'|null;
type Props={project:number;account:InstagramAccount|undefined;mode:InstagramPublishMode;close:()=>void;connect:()=>void;schedule:()=>void;
  cards:InstagramCard[];images:InstagramImage[];caption:string;brand:string;color:string};
const statusLabel:Record<string,string>={QUEUED:'게시 대기',UPLOADING:'카드 업로드 중',PROCESSING:'Instagram 미디어 처리 중',PUBLISHING:'Instagram에 게시 중',PUBLISHED:'게시 완료',FAILED:'게시 실패',CANCELLED:'예약 취소',UNKNOWN:'결과 확인 필요'};
const replyLabel:Record<string,string>={QUEUED:'대기',SENDING:'발송 중',SENT:'발송 완료',FAILED:'발송 실패',UNKNOWN:'결과 확인 필요',SKIPPED:'조건 미충족'};
const message=(error:unknown)=>error instanceof Error?error.message:'요청을 처리하지 못했습니다.';
function MetricList({value}:{value:unknown}){
  const data=(value as {data?:{name?:string;values?:{value?:number}[];total_value?:{value?:number}}[]})?.data;
  const labels:Record<string,string>={reach:'도달',saved:'저장',total_interactions:'총 반응'};
  return <dl>{Array.isArray(data)?data.map((metric,index)=><div key={index}><dt>{labels[metric.name||'']||metric.name||'통계'}</dt><dd>{metric.total_value?.value??metric.values?.at(-1)?.value??'미제공'}</dd></div>):<p>아직 제공된 통계가 없습니다.</p>}</dl>;
}
export function InstagramAutomationPanel(props:Props){
  const {project,account,mode,close}=props;
  const [jobs,setJobs]=useState<InstagramPublication[]>([]),[capabilities,setCapabilities]=useState<InstagramCapabilities|null>(null);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[approved,setApproved]=useState(false);
  const [progress,setProgress]=useState(0),[rules,setRules]=useState<AutomationRules>({comment_enabled:false,dm_enabled:false,keyword:'',reply_text:''});
  const [mediaType,setMediaType]=useState<'IMAGE'|'REELS'>('IMAGE'),[reelFile,setReelFile]=useState<File|null>(null);
  const [visibleJob,setVisibleJob]=useState<string|null>(null);
  const [ruleApproval,setRuleApproval]=useState(false),[feed,setFeed]=useState<CachedMedia|null>(null),[events,setEvents]=useState<AutomationEvent[]>([]);
  const dialog=useRef<HTMLDialogElement>(null),locked=useRef(false),prepared=useRef<PublicationRequest|null>(null);
  const live=useRef(true),scope=useRef(project);
  const refresh=async()=>{const rows=await listInstagramPublications(project);if(live.current&&scope.current===project)setJobs(rows);};
  useEffect(()=>{live.current=true;scope.current=project;setJobs([]);setError('');
    let disposed=false;
    const load=async()=>{try{const rows=await listInstagramPublications(project);if(!disposed)setJobs(rows);}catch(e){if(!disposed)setError(message(e));}};
    void load();const timer=window.setInterval(()=>void load(),5000);
    return()=>{disposed=true;live.current=false;window.clearInterval(timer);};},[project]);
  useEffect(()=>{setCapabilities(null);setFeed(null);setEvents([]);setRuleApproval(false);
    if(!account)return;let disposed=false;
    void Promise.all([api<InstagramCapabilities>(project,`accounts/${account.id}/capabilities`),api<AutomationRules>(project,`accounts/${account.id}/rules`)])
      .then(([caps,saved])=>{if(!disposed){setCapabilities(caps);setRules(saved);}}).catch(e=>{if(!disposed)setError(message(e));});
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
    if(!capabilities?.serverEnabled || !capabilities.publish)throw new Error('서버의 자동화 설정과 Instagram 게시 권한을 먼저 확인해 주세요.');
    if(mediaType==='IMAGE'){const issues=instagramExportIssues(props.cards,props.images);if(issues.length)throw new Error(issues.join(' '));}
    if(mediaType==='REELS'&&(!reelFile||reelFile.type!=='video/mp4'||reelFile.size>1024*1024*1024))throw new Error('1GB 이하 MP4 릴스 영상을 선택해 주세요.');
    if(!prepared.current){
      const scheduledAt=date?new Date(date).toISOString():null;
      if(date&&(!Number.isFinite(new Date(date).getTime())||new Date(date).getTime()<Date.now()+30_000))throw new Error('예약 시각은 현재 30초 이후로 선택해 주세요.');
      const ids:string[]=[];
      if(mediaType==='REELS'&&reelFile){ids.push(await uploadInstagramAsset(project,reelFile,0));setProgress(1);}
      else for(const [i,card] of props.cards.entries()){
        const blob=await renderInstagramCard(card,props.images.find(image=>image.id===card.imageId),props.brand,props.color);
        ids.push(await uploadInstagramAsset(project,blob,i));if(!live.current)return;setProgress(i+1);
      }
      prepared.current={accountId:account.id,assetIds:ids,caption:props.caption,
        snapshot:{cards:mediaType==='IMAGE'?props.cards:[],videoFileName:reelFile?.name,caption:props.caption,brand:props.brand,color:props.color},idempotencyKey:crypto.randomUUID(),approved:true,scheduledAt,mediaType};
    }
    const result=await createInstagramPublication(project,prepared.current);
    if(!live.current||scope.current!==project)return;
    setJobs(previous=>[result,...previous.filter(job=>job.id!==result.id)]);setVisibleJob(result.id);close();setNotice(result.scheduledAt?'예약 게시 작업을 접수했습니다.':'게시 작업을 접수했습니다. 진행 상황을 확인해 주세요.');
  });
  const jobAction=(job:InstagramPublication,action:'retry'|'cancel'|'reconcile')=>void task(async()=>{
    const result=await api<{message?:string}>(project,`publications/${job.id}/${action==='cancel'?'schedule':action}`,action==='cancel'?'DELETE':'POST');
    if(result.message)setNotice(result.message);await refresh();});
  const loadFeed=()=>void task(async()=>{if(!account)return;setFeed(await api<CachedMedia>(project,`accounts/${account.id}/media`));});
  const syncFeed=()=>void task(async()=>{if(!account)return;const result=await api<{message:string}>(project,`accounts/${account.id}/sync`,'POST');setNotice(result.message);});
  const saveRules=()=>void task(async()=>{if(!account)return;
    const result=await api<AutomationRules>(project,`accounts/${account.id}/rules`,'PUT',{commentEnabled:Boolean(rules.comment_enabled),dmEnabled:Boolean(rules.dm_enabled),keyword:rules.keyword,replyText:rules.reply_text,approved:ruleApproval});
    setRules(result);setRuleApproval(false);setNotice('자동 응답 규칙을 저장했습니다.');});
  return <section className="ig-automation" aria-label="Instagram 게시 및 자동화">
    {error&&!mode&&<p className="ig-alert" role="alert">{error}</p>}{notice&&<p className="ig-notice" role="status">{notice}</p>}
    {account&&capabilities&&!capabilities.serverEnabled&&<p className="ig-tip">현재 실제 게시·자동 응답은 꺼져 있습니다. 운영자가 자동화를 활성화한 뒤 사용할 수 있습니다.</p>}
    {jobs.length>0&&<section className="ig-panel"><h2>게시 이력·예약 관리</h2>{jobs.map(job=><article key={job.id} className="ig-publication">
      <strong>{statusLabel[job.status]||job.status}</strong><button type="button" className="ig-text-button" onClick={()=>setVisibleJob(job.id)}>상세 보기</button>
      {job.scheduledAt&&<p>예약 시각: {new Date(job.scheduledAt).toLocaleString()}</p>}
      {['UPLOADING','PROCESSING','PUBLISHING'].includes(job.status)&&<><progress max={job.totalItems} value={job.completedItems}/><p>{job.mediaType==='REELS'?'릴스 영상':'카드'} {job.totalItems}개 중 {job.completedItems}개 업로드 준비 완료</p></>}
      {job.errorMessage&&<p role="alert">{job.errorMessage}</p>}
      {job.permalink&&/^https:\/\/www\.instagram\.com\//.test(job.permalink)&&<a href={job.permalink} target="_blank" rel="noreferrer">Instagram에서 게시물 보기</a>}
      {job.status==='PUBLISHED'&&!job.permalink&&<p>게시가 완료됐습니다. Instagram에서 확인해 주세요.</p>}
      {job.status==='FAILED'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'retry')}>다시 시도</button>}
      {job.status==='QUEUED'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'cancel')}>예약·대기 취소</button>}
      {job.status==='UNKNOWN'&&<button type="button" disabled={busy} className="ig-secondary" onClick={()=>jobAction(job,'reconcile')}>외부 상태 확인</button>}
    </article>)}</section>}
    {account&&<details className="ig-panel"><summary>피드·인사이트·댓글·DM 자동화</summary>
      <p>@{account.username} · Meta에서 승인된 권한 범위에서 동작합니다.</p>
      <div className="ig-automation-actions"><button type="button" className="ig-secondary" disabled={busy} onClick={syncFeed}>피드·통계 동기화</button><button type="button" className="ig-secondary" disabled={busy} onClick={loadFeed}>저장된 결과 보기</button></div>
      {feed&&<section><h3>최근 피드·통계</h3>{feed.sync.map((sync,index)=><p key={index}>{sync.synced_at||'동기화 대기'} {sync.error_message}</p>)}
        {!feed.items.length&&<p>아직 수집된 게시물이 없습니다.</p>}{feed.items.map(item=><article key={item.media.id} className="ig-publication"><p>{item.media.caption||'캡션 없음'}</p><p>좋아요 {item.media.like_count??'미제공'} · 댓글 {item.media.comments_count??'미제공'}</p>
          {item.media.permalink&&/^https:\/\/www\.instagram\.com\//.test(item.media.permalink)&&<a href={item.media.permalink} target="_blank" rel="noreferrer">게시물 보기</a>}
          {item.insightsError&&<p>{item.insightsError}</p>}{item.insights!=null&&<MetricList value={item.insights}/>}</article>)}</section>}
      <h3>키워드 자동 응답</h3><p>설정한 키워드를 포함한 새 댓글·DM에 승인한 문구로 응답합니다. 계정당 시간당 최대 20회, 동일 DM 수신자에게는 1시간 내 중복 응답하지 않습니다.</p>
      <label><input type="checkbox" checked={Boolean(rules.comment_enabled)} onChange={e=>{setRules({...rules,comment_enabled:e.target.checked});setRuleApproval(false);}}/> 댓글 자동 답글</label>
      <label><input type="checkbox" checked={Boolean(rules.dm_enabled)} onChange={e=>{setRules({...rules,dm_enabled:e.target.checked});setRuleApproval(false);}}/> DM 자동 응답</label>
      <label>응답 키워드<input value={rules.keyword} maxLength={80} onChange={e=>{setRules({...rules,keyword:e.target.value});setRuleApproval(false);}}/></label>
      <label>자동 응답 문구<textarea value={rules.reply_text} maxLength={1000} onChange={e=>{setRules({...rules,reply_text:e.target.value});setRuleApproval(false);}}/></label>
      <p>{new TextEncoder().encode(rules.reply_text).length} / 1,000바이트</p>
      <label><input type="checkbox" checked={ruleApproval} onChange={e=>setRuleApproval(e.target.checked)}/> 위 문구의 자동 발송을 승인합니다.</label>
      <div className="ig-automation-actions"><button type="button" className="ig-secondary" disabled={busy} onClick={saveRules}>자동 응답 규칙 저장</button><button type="button" className="ig-secondary" disabled={busy} onClick={()=>void task(async()=>setEvents(await api<AutomationEvent[]>(project,`accounts/${account.id}/events`)))}>댓글·DM 수신 이력</button></div>
      {events.map(event=><article key={event.id} className="ig-publication"><strong>{event.event_type==='DM'?'DM':'댓글'} · {replyLabel[event.status]||event.status}</strong><p>{event.event_text}</p>{event.response_text&&<p>응답: {event.response_text}</p>}{event.error_message&&<p>{event.error_message}</p>}</article>)}
    </details>}
    <dialog ref={dialog} className="ig-dialog" aria-labelledby="ig-publish-title" onCancel={e=>{if(busy)e.preventDefault();else closeDialog();}}>
      {visiblePublication?<>
        <h2 id="ig-publish-title">{visiblePublication.status==='QUEUED'&&visiblePublication.scheduledAt?'예약 게시를 접수했어요':statusLabel[visiblePublication.status]||'게시 상태'}</h2>
        {visiblePublication.scheduledAt&&<p>{new Date(visiblePublication.scheduledAt).toLocaleString()}에 게시합니다.</p>}
        {['QUEUED','UPLOADING','PROCESSING','PUBLISHING'].includes(visiblePublication.status)&&<><progress max={visiblePublication.totalItems} value={visiblePublication.completedItems}/><p>미디어 {visiblePublication.totalItems}개 중 {visiblePublication.completedItems}개 준비 완료</p><p>창을 닫아도 서버에서 작업을 계속합니다.</p></>}
        {visiblePublication.errorMessage&&<p role="alert">{visiblePublication.errorMessage}</p>}
        {visiblePublication.errorCode==='RATE_LIMIT'&&<button type="button" className="ig-primary" onClick={()=>{closeDialog();props.schedule();}}>다른 시각으로 예약</button>}
        {visiblePublication.errorCode==='TOKEN_EXPIRED'&&<button type="button" className="ig-primary" onClick={()=>{closeDialog();props.connect();}}>계정 다시 연결</button>}
        {visiblePublication.permalink&&/^https:\/\/www\.instagram\.com\//.test(visiblePublication.permalink)&&<a className="ig-primary" href={visiblePublication.permalink} target="_blank" rel="noreferrer">게시물 보러 가기</a>}
        {visiblePublication.status==='FAILED'&&<button type="button" className="ig-primary" disabled={busy} onClick={()=>jobAction(visiblePublication,'retry')}>다시 시도</button>}
        {visiblePublication.status==='UNKNOWN'&&<button type="button" className="ig-secondary" disabled={busy} onClick={()=>jobAction(visiblePublication,'reconcile')}>외부 상태 확인</button>}
        {visiblePublication.status==='PUBLISHED'?<p>콘텐츠가 게시됐습니다. 게시물 링크에서 확인해 주세요.</p>:notice&&visiblePublication.status!=='FAILED'&&<p>{notice}</p>}{error&&<p role="alert">{error}</p>}<button type="button" className="ig-secondary" onClick={closeDialog}>닫기</button>
      </>:<>
      <h2 id="ig-publish-title">{busy?'게시물을 준비하고 있어요':mode==='schedule'?'언제 게시할까요?':'이대로 게시해 볼까요?'}</h2>
      {error&&<p role="alert">{error}</p>}
      {account?<p>대상 계정: @{account.username}</p>:<p>연결된 계정이 없습니다. 카드와 캡션을 내려받아 직접 게시하거나 계정을 연결해 주세요.</p>}
      {account&&!capabilities&&<p>게시 권한을 확인하고 있습니다.</p>}
      {capabilities&&!capabilities.publish&&<p>Instagram 게시 권한이 없습니다. 계정을 다시 연결해 주세요.</p>}
      {capabilities&&!capabilities.serverEnabled&&<p>실제 게시가 서버 설정에서 꺼져 있습니다.</p>}
      <label>게시 형식<select value={mediaType} disabled={busy||prepared.current!==null} onChange={e=>{setMediaType(e.target.value as 'IMAGE'|'REELS');setApproved(false);}}><option value="IMAGE">카드 게시물 {props.cards.length}장</option><option value="REELS">릴스 영상</option></select></label>
      {mediaType==='REELS'&&<label>릴스 MP4 영상<input type="file" accept="video/mp4" disabled={busy||prepared.current!==null} onChange={e=>{setReelFile(e.target.files?.[0]||null);setApproved(false);}}/><small>H.264·AAC, 3초~15분, 최대 1GB</small></label>}
      <p>{mediaType==='REELS'?`릴스: ${reelFile?.name||'영상 미선택'}`:`카드 ${props.cards.length}장`} · {mode==='schedule'?'선택한 시각에 자동 게시':'지금 게시'}</p><p className="ig-approval-caption">{props.caption||'캡션 없음'}</p>
      {busy&&<><progress max={mediaType==='REELS'?1:props.cards.length} value={progress}/><p>게시 파일 {mediaType==='REELS'?1:props.cards.length}개 중 {progress}개 저장 완료</p></>}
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
