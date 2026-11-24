import {useEffect,useState} from 'react';
import {renderInstagramCard,type InstagramCard,type InstagramImage} from '../instagramStudio';

/** The screen and the exported card share one renderer, including image fit. */
export function InstagramPreview({card,image,brand,color,index,total,onMove,post=false}:{card:InstagramCard;image?:InstagramImage;brand:string;color:string;index:number;total:number;onMove:(index:number)=>void;post?:boolean}){
  const [url,setUrl]=useState(''),[error,setError]=useState('');
  useEffect(()=>{let disposed=false,created='';setError('');
    void renderInstagramCard(card,image,brand,color).then(blob=>{if(!disposed){created=URL.createObjectURL(blob);setUrl(created);}}).catch(()=>{if(!disposed)setError('미리보기를 만들지 못했어요. 이미지와 문구를 확인해 주세요.');});
    return()=>{disposed=true;if(created)URL.revokeObjectURL(created);};
  },[card.title,card.body,card.imageId,image,brand,color]);
  return <div className={`ig-preview${post?' ig-post-art':''}`} aria-label="카드 미리보기">
    {!post&&<div className="ig-preview-heading"><strong>구성 미리보기</strong><span>입력 내용 반영</span></div>}
    <div className="ig-card-art" style={{backgroundColor:color}}>{url?<img src={url} alt="현재 카드 이미지"/>:<p role="status">{error||'미리보기를 준비하고 있어요.'}</p>}</div>
    <div className="ig-preview-navigation"><span>{index+1} / {total}장</span><button type="button" aria-label="이전 카드" disabled={index===0} onClick={()=>onMove(index-1)}>‹</button><button type="button" aria-label="다음 카드" disabled={index>=total-1} onClick={()=>onMove(index+1)}>›</button></div>
  </div>;
}

export function InstagramCardThumbnail({card,image,brand,color}:{card:InstagramCard;image?:InstagramImage;brand:string;color:string}){
  const [url,setUrl]=useState('');
  useEffect(()=>{let disposed=false,created='';
    void renderInstagramCard(card,image,brand,color).then(blob=>{if(!disposed){created=URL.createObjectURL(blob);setUrl(created);}}).catch(()=>{if(!disposed)setUrl('');});
    return()=>{disposed=true;if(created)URL.revokeObjectURL(created);};
  },[card.title,card.body,card.imageId,image,brand,color]);
  return url?<img className="ig-card-thumbnail" src={url} alt=""/>:<span className="ig-card-thumbnail-pending"/>;
}
