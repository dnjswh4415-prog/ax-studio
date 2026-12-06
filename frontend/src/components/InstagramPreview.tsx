import {useEffect,useState,type ReactNode} from 'react';
import {renderInstagramCard,instagramCardSize,type InstagramCard,type InstagramImage} from '../instagramStudio';

function FeedIcon({kind}:{kind:'heart'|'comment'|'send'|'save'}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind==='heart'?<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>:kind==='comment'?<path d="M21 11.5a9 9 0 0 1-13.2 8L3 21l1.5-4.8A9 9 0 1 1 21 11.5Z"/>:kind==='send'?<><path d="m22 2-7 20-4-9L2 9 22 2Z"/><path d="m22 2-11 11"/></>:<path d="M5 3h14v19l-7-5-7 5V3Z"/>}</svg>;
}

/** Preview-only full-bleed presentation leaves export and publication rendering unchanged. */
export function InstagramPreview({card,image,brand,color,size,index,total,onMove,post=false,username,caption='',accountControl}:{card:InstagramCard;image?:InstagramImage;brand:string;color:string;size?:string;index:number;total:number;onMove:(index:number)=>void;post?:boolean;username?:string;caption?:string;accountControl?:ReactNode}){
  const [url,setUrl]=useState(''),[error,setError]=useState('');
  useEffect(()=>{let disposed=false,created='';setError('');setUrl('');
    void renderInstagramCard(card,image,brand,color,size,'preview').then(blob=>{if(!disposed){created=URL.createObjectURL(blob);setUrl(created);}}).catch(()=>{if(!disposed)setError('미리보기를 만들지 못했어요. 이미지와 문구를 확인해 주세요.');});
    return()=>{disposed=true;if(created)URL.revokeObjectURL(created);};
  },[card.title,card.body,card.imageId,card.generatedImageId,card.usesOriginal,card.size,card.replacementImageId,card.layout,image,brand,color,size]);
  const dimensions=instagramCardSize(card,size);
  const identity=username||brand||'현재 프로젝트';
  return <div className={`ig-preview${post?' ig-post-art':''}`} aria-label="카드 미리보기">
    {!post&&<div className="ig-preview-heading"><strong>구성 미리보기</strong><span>Instagram 피드</span></div>}
    <div className="ig-feed-post" aria-label="Instagram 게시물 미리보기">
      <header className="ig-feed-header"><span className="ig-feed-avatar" aria-hidden="true">{Array.from(identity)[0].toUpperCase()}</span><strong>{identity}</strong>{accountControl||<span className="ig-feed-more" aria-hidden="true">•••</span>}</header>
      <div className="ig-feed-media"><div className="ig-card-art" style={{backgroundColor:color,aspectRatio:`${dimensions.width}/${dimensions.height}`}}>{url?<img src={url} alt={`현재 카드 이미지 ${index+1} / ${total}`}/>:<p role="status">{error||'미리보기를 준비하고 있어요.'}</p>}</div><span className="ig-feed-count">{index+1}/{total}</span>
        <button type="button" className="ig-feed-arrow ig-feed-previous" aria-label="이전 카드" disabled={index===0} onClick={()=>onMove(index-1)}>‹</button><button type="button" className="ig-feed-arrow ig-feed-next" aria-label="다음 카드" disabled={index>=total-1} onClick={()=>onMove(index+1)}>›</button>
      </div>
      <div className="ig-feed-toolbar"><div className="ig-feed-actions" aria-label="게시물 아이콘 미리보기"><FeedIcon kind="heart"/><FeedIcon kind="comment"/><FeedIcon kind="send"/></div><div className="ig-feed-dots" aria-label="카드 페이지">{Array.from({length:total},(_,page)=><button key={page} type="button" aria-label={`${page+1}번 카드 보기`} aria-current={page===index?'true':undefined} onClick={()=>onMove(page)}/>)}</div><span className="ig-feed-bookmark"><FeedIcon kind="save"/></span></div>
      <p className="ig-feed-caption"><strong>{identity}</strong> {caption||'입력한 캡션이 여기에 표시돼요.'}</p>
    </div>
  </div>;
}

export function InstagramCardThumbnail({card,image,brand,color,size}:{card:InstagramCard;image?:InstagramImage;brand:string;color:string;size?:string}){
  const [url,setUrl]=useState('');
  useEffect(()=>{let disposed=false,created='';setUrl('');
    void renderInstagramCard(card,image,brand,color,size,'preview').then(blob=>{if(!disposed){created=URL.createObjectURL(blob);setUrl(created);}}).catch(()=>{if(!disposed)setUrl('');});
    return()=>{disposed=true;if(created)URL.revokeObjectURL(created);};
  },[card.title,card.body,card.imageId,card.generatedImageId,card.usesOriginal,card.size,card.replacementImageId,card.layout,image,brand,color,size]);
  const dimensions=instagramCardSize(card,size);
  return url?<img className="ig-card-thumbnail" src={url} alt=""/>:<span className="ig-card-thumbnail-pending" style={{aspectRatio:`${dimensions.width}/${dimensions.height}`}}/>;
}
