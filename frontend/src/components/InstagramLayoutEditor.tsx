import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {instagramCardSize,instagramLayout,instagramMoveBox,instagramResizeBox,renderInstagramCard,type InstagramCard,type InstagramImage,type InstagramCardLayout,type InstagramBox} from '../instagramStudio';

type Element='image'|'title'|'body';
const names={image:'사진',title:'제목',body:'본문 / CTA'};
export function InstagramLayoutEditor({card,image,brand,color,size,onChange,done,cancel}:{card:InstagramCard;image:InstagramImage;brand:string;color:string;size:string;onChange:(layout:InstagramCardLayout)=>void;done:()=>void;cancel:()=>void}){
  const [selected,setSelected]=useState<Element>('image'),[url,setUrl]=useState(''),[error,setError]=useState('');
  const stage=useRef<HTMLDivElement>(null),gesture=useRef<{id:number;x:number;y:number;box:InstagramBox;layout:InstagramCardLayout;target:Element;resize:boolean;rect:DOMRect}|null>(null);
  const dimensions=instagramCardSize(card,size),layout=instagramLayout(card,image,size),box=layout[selected]!;
  const update=(value:InstagramBox)=>onChange({...layout,[selected]:{...layout[selected],...value}});
  useEffect(()=>{let active=true,created='';void renderInstagramCard({...card,layout},image,brand,color,size).then(blob=>{if(active){created=URL.createObjectURL(blob);setUrl(created);setError('');}}).catch(()=>{if(active)setError('편집 미리보기를 만들지 못했어요. 다시 시도해 주세요.');});return()=>{active=false;if(created)URL.revokeObjectURL(created);};},[card,image,brand,color,size]);
  const start=(event:PointerEvent<HTMLElement>,target:Element,resize=false)=>{
    if(event.button!==0||!stage.current)return;event.preventDefault();event.stopPropagation();setSelected(target);
    stage.current.setPointerCapture(event.pointerId);gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,box:layout[target]!,layout,target,resize,rect:stage.current.getBoundingClientRect()};
  };
  const move=(event:PointerEvent<HTMLDivElement>)=>{
    const current=gesture.current;if(!current||current.id!==event.pointerId)return;
    const dx=(event.clientX-current.x)/current.rect.width,dy=(event.clientY-current.y)/current.rect.height;
    const next=current.resize?instagramResizeBox(current.box,dx,dy,current.target==='image'):instagramMoveBox(current.box,dx,dy,current.target==='image');
    onChange({...current.layout,[current.target]:{...current.layout[current.target],...next}});
  };
  const stop=()=>{gesture.current=null;};
  return <section className="ig-layout-editor" aria-label="카드 레이아웃 직접 편집">
    <div className="ig-layout-toolbar"><strong>레이아웃 직접 편집</strong><span>{dimensions.width}×{dimensions.height}px</span></div>
    <div className="ig-layout-elements" aria-label="편집할 요소">{(['image','title','body'] as const).map(key=><button key={key} type="button" aria-pressed={selected===key} onClick={()=>setSelected(key)}>{names[key]}</button>)}</div>
    <p>사진 전체(배경 포함)를 편집합니다. 요소를 끌어 이동하고 모서리 핸들로 크기를 조절하세요. 방향키로도 이동할 수 있어요.</p>
    <div ref={stage} className="ig-layout-stage" style={{aspectRatio:`${dimensions.width}/${dimensions.height}`,background:color}} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
      {url&&<img src={url} alt="편집 중인 카드 이미지" draggable={false}/>}
      {(['image','title','body'] as const).map(key=>{const b=layout[key]!,visible=key==='image'?{x:Math.max(0,b.x),y:Math.max(0,b.y),width:Math.min(1,b.x+b.width)-Math.max(0,b.x),height:Math.min(1,b.y+b.height)-Math.max(0,b.y)}:b;return <div key={key} className={`ig-layout-box${key===selected?' selected':''}`} role="button" tabIndex={0} aria-label={`${names[key]} 위치 및 크기`} style={{left:`${visible.x*100}%`,top:`${visible.y*100}%`,width:`${visible.width*100}%`,height:`${visible.height*100}%`}} onFocus={()=>setSelected(key)} onPointerDown={event=>start(event,key)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const step=event.shiftKey?10:1;const next=instagramMoveBox(b,(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0)/dimensions.width,(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)/dimensions.height,key==='image');onChange({...layout,[key]:{...layout[key],...next}});}}>
        {selected===key&&<><span className="ig-layout-box-name">{names[key]}</span><button type="button" className="ig-layout-handle" aria-label={`${names[key]} 크기 조절`} onPointerDown={event=>start(event,key,true)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();event.stopPropagation();const next=instagramResizeBox(b,(event.key==='ArrowLeft'?-10:event.key==='ArrowRight'?10:0)/dimensions.width,(event.key==='ArrowUp'?-10:event.key==='ArrowDown'?10:0)/dimensions.height,key==='image');onChange({...layout,[key]:{...layout[key],...next}});}}/></>}
      </div>;})}
    </div>
    <div className="ig-layout-controls">
      {selected==='image'?<label>사진 크기 <input aria-label="사진 크기" type="range" min="10" max="400" value={Math.round(box.width*100)} onChange={event=>update(instagramResizeBox(box,Number(event.target.value)/100-box.width,0,true))}/><output>{Math.round(box.width*100)}%</output></label>:<>
        <label>글자 크기 <input aria-label="글자 크기" type="number" min="16" max="160" value={layout[selected].fontSize} onChange={event=>{const value=event.target.valueAsNumber;if(Number.isFinite(value))onChange({...layout,[selected]:{...layout[selected],fontSize:Math.max(16,Math.min(160,value))}});}}/> px</label>
        <label>문구 박스 너비 <input aria-label="문구 박스 너비" type="range" min="8" max={Math.round((1-box.x)*100)} value={Math.round(box.width*100)} onChange={event=>update(instagramResizeBox(box,Number(event.target.value)/100-box.width,0))}/></label>
        <label>문구 박스 높이 <input aria-label="문구 박스 높이" type="range" min="3" max={Math.round((1-box.y)*100)} value={Math.round(box.height*100)} onChange={event=>update(instagramResizeBox(box,0,Number(event.target.value)/100-box.height))}/></label>
      </>}
    </div>
    {error&&<p role="alert">{error}</p>}<p>배치 적용 후 ‘저장하고 돌아가기’를 누르면 저장됩니다. 긴 문구는 박스 높이를 늘려 확인해 주세요.</p>
    <div className="ig-layout-footer"><button type="button" className="ig-secondary" onClick={()=>{cancel();}}>편집 취소</button><button type="button" className="ig-secondary" onClick={()=>onChange(instagramLayout({...card,layout:undefined},image,size))}>기본 배치로 초기화</button><button type="button" className="ig-primary" onClick={()=>{onChange(layout);done();}}>배치 적용</button></div>
  </section>;
}
