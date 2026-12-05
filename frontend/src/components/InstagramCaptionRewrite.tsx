import {useEffect,useRef,useState} from 'react';
import {instagramAutomationRequest} from '../instagramAutomationApi';
export function InstagramCaptionRewrite({project,caption,close,apply,target='caption'}:{project:number;caption:string;close:()=>void;apply:(caption:string)=>void;target?:'card'|'caption'}){
  const dialog=useRef<HTMLDialogElement>(null),locked=useRef(false),live=useRef(true);
  const [style,setStyle]=useState('감성적으로'),[candidates,setCandidates]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const request=async(tone=style)=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');try{
    const result=await instagramAutomationRequest<{captions:string[]}>(project,'caption-revisions','POST',{caption,style:tone,target,idempotencyKey:crypto.randomUUID()});
    if(!Array.isArray(result.captions)||result.captions.length!==2||result.captions.some(value=>typeof value!=='string'||!value.trim()||value.length>(target==='card'?60:2200)))throw new Error('문구 수정안을 확인하지 못했어요. 다시 시도해 주세요.');
    if(live.current)setCandidates(result.captions);
  }catch(e){if(live.current)setError(e instanceof Error?e.message:'수정안을 만들지 못했어요.');}finally{locked.current=false;if(live.current)setBusy(false);}};
  useEffect(()=>{live.current=true;dialog.current?.showModal();void request();return()=>{live.current=false;};},[]);
  return <dialog ref={dialog} className="ig-dialog ig-caption-dialog" aria-labelledby="ig-caption-rewrite-title" onCancel={close} onClose={close}>
    <h2 id="ig-caption-rewrite-title">{target==='card'?'카드 문구를 다시 써 볼게요':'캡션을 다시 써 볼게요'}</h2><p>말투를 고르면 거기에 맞춰 후보를 보여 드려요.</p>
    <div className="ig-tone-options">{['담백하게','감성적으로','짧고 굵게','친근하게'].map(tone=><button type="button" key={tone} className={tone===style?'selected':''} disabled={busy} onClick={()=>{setStyle(tone);void request(tone);}}>{tone}</button>)}</div>
    <label htmlFor="ig-caption-instruction">글 수정 요청</label><textarea id="ig-caption-instruction" maxLength={120} rows={2} value={style} disabled={busy} onChange={event=>setStyle(event.target.value)} placeholder="예: 설명을 짧게 하고 제품 차별점을 강조해 주세요."/>
    {busy&&<p role="status">프로젝트 정보를 바탕으로 캡션을 다듬고 있어요…</p>}{error&&<p role="alert">{error}</p>}
    {candidates.map((value,i)=><article className="ig-caption-candidate" key={i}><p>{value}</p><button type="button" className="ig-primary" disabled={busy} onClick={()=>apply(value)}>사용하기</button></article>)}
    <div className="ig-dialog-actions"><button type="button" className="ig-secondary" onClick={close}>닫기</button><button type="button" className="ig-secondary" disabled={busy||!style.trim()} onClick={()=>void request()}>글 수정안 만들기</button></div>
  </dialog>;
}
