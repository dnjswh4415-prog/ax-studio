import {useEffect,useRef,useState} from 'react';
import type {OmniVideoJob} from '../omniVideoApi';

const path=(projectId:number)=>'/api/ax/projects/'+projectId+'/detail-page/video';
async function request(projectId:number,suffix:string,method='GET',body?:unknown){
  const token=sessionStorage.getItem('ax_access_token');
  const response=await fetch(path(projectId)+suffix,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok){const err=await response.json().catch(()=>null);throw new Error(err?.detail||err?.message||'영상 요청 실패 (HTTP '+response.status+')');}
  return response;
}
export type DetailInlineMedia={url:string;kind:'gif'|'video'};
export default function DetailProductVideo({projectId,approvalId,onPreviewChange}:{projectId:number;approvalId:string;onPreviewChange:(media:DetailInlineMedia|null)=>void}){
  const [job,setJob]=useState<OmniVideoJob|null>(null);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [url,setUrl]=useState('');
  const [gifUrl,setGifUrl]=useState('');
  const [gifError,setGifError]=useState('');
  const autoSaved=useRef<number|null>(null);
  const pending=useRef(false);
  useEffect(()=>{
    let alive=true;
    setLoading(true);setJob(null);setError('');
    void request(projectId,'/latest?approvalId='+encodeURIComponent(approvalId)).then(r=>r.json()).then(async data=>{
      if(data.found){const j=await (await request(projectId,'/'+data.jobId)).json();if(alive)setJob(j);}
    }).catch(e=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setLoading(false);});
    return()=>{alive=false;};
  },[projectId,approvalId]);
  useEffect(()=>{
    if(!job||job.status!=='processing')return;
    let alive=true,inFlight=false;
    const poll=async()=>{if(inFlight)return;inFlight=true;try{const j=await (await request(projectId,'/'+job.id)).json();if(alive){setJob(j);setError('');}}catch(e){if(alive)setError(e instanceof Error?e.message:'영상 상태 확인 실패');}finally{inFlight=false;}};
    const timer=setInterval(()=>{void poll();},10000);
    return()=>{alive=false;clearInterval(timer);};
  },[projectId,job?.id,job?.status]);
  useEffect(()=>{
    setUrl('');
    if(!job?.saved)return;
    let alive=true,objectUrl='';
    void request(projectId,'/'+job.id+'/download').then(r=>r.blob()).then(blob=>{if(alive){objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);}}).catch(e=>{if(alive)setError(e.message);});
    return()=>{alive=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[projectId,job?.id,job?.saved]);
  useEffect(()=>{
    setGifUrl('');setGifError('');
    if(!job?.saved)return;
    let alive=true,objectUrl='';
    void request(projectId,'/'+job.id+'/gif').then(r=>r.blob()).then(blob=>{
      if(blob.type!=='image/gif')throw new Error('GIF 파일 형식을 확인하지 못했어요.');
      if(alive){objectUrl=URL.createObjectURL(blob);setGifUrl(objectUrl);}
    }).catch(e=>{if(alive)setGifError(e instanceof Error?e.message:'GIF 변환 실패');});
    return()=>{alive=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[projectId,job?.id,job?.saved]);
  useEffect(()=>{
    onPreviewChange(gifUrl?{url:gifUrl,kind:'gif'}:url?{url,kind:'video'}:null);
    return()=>onPreviewChange(null);
  },[gifUrl,url,onPreviewChange]);
  // Save finished jobs automatically; manual button remains available after a failure.
  useEffect(()=>{
    if(!job||job.status!=='completed'||job.saved||pending.current||autoSaved.current===job.id)return;
    autoSaved.current=job.id;
    void save();
  },[job,busy]);
  async function generate(){
    if(pending.current||busy||loading||job?.status==='processing'||!window.confirm('실제 상품 사진으로 5초 광고 영상을 생성할까요? 학교 AI 크레딧이 사용됩니다.'))return;
    pending.current=true;setBusy(true);setError('');
    try{setJob(await (await request(projectId,'','POST',{approvalId})).json());}
    catch(e){setError(e instanceof Error?e.message:'영상 생성 실패');}
    finally{pending.current=false;setBusy(false);}
  }
  async function save(){
    if(!job||pending.current)return;pending.current=true;setBusy(true);setError('');
    try{setJob(await (await request(projectId,'/'+job.id+'/save','POST')).json());}
    catch(e){setError(e instanceof Error?e.message:'영상 저장 실패');}
    finally{pending.current=false;setBusy(false);}
  }
  return <div className="ax-detail-note">
    <strong>상품 소개 영상 · 5초</strong>
    <p>실제 상품 대표 사진 기반의 짧은 Gemini 광고 영상입니다. 5초 영상이 자동으로 반복 재생됩니다. 대표 상품 이미지 바로 아래에 자동 삽입됩니다. 원본 MP4 및 판매처 업로드용 GIF는 별도로 내려받을 수 있어요.</p>
    {loading?<p>저장된 영상 확인 중...</p>:null}
    {job?.status==='processing'&&<p role="status">5초 영상 제작 중 · 생성 완료 여부를 확인하고 있어요.</p>}
    {error&&<p role="alert">{error}</p>}
    {job?.status==='failed'&&<p role="alert">{job.errorMessage||'영상 생성 실패'}</p>}
    {url&&<p>본문에 자동 재생 영상이 적용됐어요. <a href={url} download="ax-detail-product-5s.mp4">MP4 다운로드 ↓</a></p>}
    {job?.saved&&!gifUrl&&!gifError&&<p role="status">판매처 등록용 GIF 변환 중...</p>}
    {gifUrl&&<p><a href={gifUrl} download="ax-detail-product-5s.gif">GIF 다운로드 ↓</a> · 5초 반복 재생</p>}
    {gifError&&<p role="status">GIF 변환에 실패했어요. 본문에서는 MP4 자동 재생을 유지합니다. {gifError}</p>}
    {job?.status==='completed'&&!job.saved&&<button type="button" disabled={busy} className="ax-detail-secondary full" onClick={()=>void save()}>생성된 영상 저장하기</button>}
    <button type="button" className="ax-detail-secondary full" disabled={loading||busy||job?.status==='processing'||(job?.status==='completed'&&!job.saved)} onClick={()=>void generate()}>{busy?'요청 중...':job?.saved?'5초 영상 다시 생성':'5초 AI 상품 영상 생성'}</button>
  </div>;
}
