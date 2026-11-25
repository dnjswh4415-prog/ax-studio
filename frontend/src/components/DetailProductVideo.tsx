import {useEffect,useRef,useState} from 'react';
import type {OmniVideoJob} from '../omniVideoApi';

const path=(projectId:number)=>'/api/ax/projects/'+projectId+'/detail-page/video';
async function request(projectId:number,suffix:string,method='GET',body?:unknown){
  const token=sessionStorage.getItem('ax_access_token');
  const response=await fetch(path(projectId)+suffix,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok){const err=await response.json().catch(()=>null);throw new Error(err?.detail||err?.message||'영상 요청 실패 (HTTP '+response.status+')');}
  return response;
}
export default function DetailProductVideo({projectId,approvalId}:{projectId:number;approvalId:string}){
  const [job,setJob]=useState<OmniVideoJob|null>(null);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [url,setUrl]=useState('');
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
    <p>실제 상품 대표 사진 기반의 짧은 Gemini 광고 영상입니다. 5초 영상이 자동으로 반복 재생됩니다. PNG와 별도 MP4로 저장되며 상품 외형과 라벨을 직접 확인해주세요.</p>
    {loading?<p>저장된 영상 확인 중...</p>:null}
    {job?.status==='processing'&&<p role="status">5초 영상 제작 중 · 생성 완료 여부를 확인하고 있어요.</p>}
    {error&&<p role="alert">{error}</p>}
    {job?.status==='failed'&&<p role="alert">{job.errorMessage||'영상 생성 실패'}</p>}
    {url&&<><video src={url} autoPlay loop muted playsInline controls preload="auto" style={{width:'100%',borderRadius:8}}/><a href={url} download="ax-detail-product-5s.mp4">MP4 다운로드 ↓</a></>}
    {job?.status==='completed'&&!job.saved&&<button type="button" disabled={busy} className="ax-detail-secondary full" onClick={()=>void save()}>생성된 영상 저장하기</button>}
    <button type="button" className="ax-detail-secondary full" disabled={loading||busy||job?.status==='processing'||(job?.status==='completed'&&!job.saved)} onClick={()=>void generate()}>{busy?'요청 중...':job?.saved?'5초 영상 다시 생성':'5초 AI 상품 영상 생성'}</button>
  </div>;
}
