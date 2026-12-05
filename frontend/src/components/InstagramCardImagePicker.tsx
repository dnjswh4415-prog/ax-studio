import {useEffect,useRef,useState} from 'react';
import {instagramAutomationRequest as api,loadInstagramSourceBlob} from '../instagramAutomationApi';
import {instagramResetImageLayout,instagramSize,validateInstagramImage,type InstagramCard,type InstagramImage} from '../instagramStudio';
import {InstagramPreview} from './InstagramPreview';

type SavedImage={id:string;cardIndex:number;sourceJobId:string;width:number;height:number;size:string;createdAt:string};
export function InstagramCardImagePicker({project,baseJobId,card,index,cards,kind,brand,color,apply,close}:{project:number;baseJobId:string;card:InstagramCard;index:number;cards:InstagramCard[];kind:'restore'|'replace';brand:string;color:string;apply:(changes:Record<string,string>,cardId:string)=>void;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),locked=useRef(false),alive=useRef(true),snapshot=useRef({cards,baseJobId}),picker=useRef<HTMLInputElement>(null);
  const [images,setImages]=useState<(InstagramImage&{cardIndex?:number})[]>([]),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[urls,setUrls]=useState<Record<string,string>>({});
  const size=instagramSize(card.size||'feed-portrait');
  useEffect(()=>{alive.current=true;dialog.current?.showModal();if(kind==='restore'){
    setBusy(true);void api<{images:SavedImage[];recommendedAssetId:string}>(project,`generation-jobs/${baseJobId}/original-images?cardId=${encodeURIComponent(card.id)}`).then(async result=>{
      const loaded=await Promise.all(result.images.map(async image=>({...image,name:`카드 ${image.cardIndex+1} 최초 AI 이미지`,blob:await loadInstagramSourceBlob(project,image.id,true)})));
      if(alive.current){setImages(loaded);setSelected(result.recommendedAssetId||loaded[0]?.id||'');}
    }).catch(e=>{if(alive.current)setError(e instanceof Error?e.message:'보관된 이미지를 불러오지 못했어요.');}).finally(()=>{if(alive.current)setBusy(false);});
  }return()=>{alive.current=false;};},[project,baseJobId,card.id,kind]);
  useEffect(()=>{const next=Object.fromEntries(images.map(image=>[image.id,URL.createObjectURL(image.blob)]));setUrls(next);return()=>Object.values(next).forEach(URL.revokeObjectURL);},[images]);
  const run=async(work:()=>Promise<void>)=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');try{await work();}catch(e){if(alive.current)setError(e instanceof Error?e.message:'이미지를 적용하지 못했어요.');}finally{locked.current=false;if(alive.current)setBusy(false);}};
  const upload=(file:File)=>void run(async()=>{const checked=await validateInstagramImage(file);const form=new FormData();form.append('file',file);const stored=await api<{id:string}>(project,'card-images','POST',form);if(alive.current){setImages([{...checked,id:stored.id}]);setSelected(stored.id);}});
  const candidate=images.find(image=>image.id===selected);
  const previewCard:InstagramCard={...instagramResetImageLayout(card),size:size.key,replacementImageId:undefined,...(kind==='restore'?{generatedImageId:selected,usesOriginal:false}:{imageId:selected,usesOriginal:true})};
  return <dialog ref={dialog} className="ig-dialog ig-card-image-dialog" aria-labelledby="ig-card-image-title" onCancel={event=>{if(busy)event.preventDefault();else close();}}>
    <h2 id="ig-card-image-title">{index+1}번 카드 · {kind==='restore'?'생성 이미지 가져오기':'이미지 교체'}</h2>
    <p>{kind==='restore'?'이 콘텐츠에서 최초 생성한 이미지를 불러옵니다. 이미지 생성 API는 호출하지 않습니다.':'교체할 사진을 선택하세요. 최초 AI 이미지와 원본 제품 사진은 보존됩니다.'}</p>
    {kind==='replace'&&<><input ref={picker} type="file" accept="image/png,image/jpeg" aria-label="카드 교체 이미지" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)upload(file);}} disabled={busy}/><p>JPG·PNG, 15MB 이하 · 적용 규격 {size.width}×{size.height}px</p></>}
    {kind==='restore'&&<div className="ig-saved-image-list">{images.map(image=><button key={image.id} type="button" aria-pressed={selected===image.id} disabled={busy} onClick={()=>setSelected(image.id)}><img src={urls[image.id]} alt={`카드 ${(image.cardIndex||0)+1} 최초 AI 이미지`}/><span>카드 {(image.cardIndex||0)+1}</span></button>)}</div>}
    {busy&&<p role="status">이미지를 준비하고 있어요…</p>}{candidate&&<InstagramPreview card={previewCard} image={candidate} brand={brand} color={kind==='replace'?'#ffffff':color} size={size.key} index={0} total={1} onMove={()=>{}}/>}
    {error&&<p role="alert">{error}</p>}<div className="ig-dialog-actions"><button type="button" className="ig-secondary" disabled={busy} onClick={close}>취소</button><button type="button" className="ig-primary" disabled={busy||!candidate} onClick={()=>void run(async()=>{const changes=await api<Record<string,string>>(project,'card-images/apply','POST',{baseJobId:snapshot.current.baseJobId,cardId:card.id,kind:kind==='restore'?'AI':'UPLOAD',assetId:selected,expectedCards:snapshot.current.cards,approved:true});if(alive.current)apply(changes,card.id);})}>선택한 이미지 적용</button></div>
  </dialog>;
}
