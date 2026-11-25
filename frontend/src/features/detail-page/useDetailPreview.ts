import {useEffect,useState} from 'react';
import type { DetailDraft, DetailReview } from '../../detailPageApi';
import type { DetailInlineMedia } from '../../components/DetailProductVideo';
import {renderDetailPageParts} from '../../detailPageCanvas';

export function useDetailPreview(draft:DetailDraft,step:number,projectId:number|null,productName:string,setError:(message:string)=>void){
  const [previewRendering,setPreviewRendering]=useState(false);
  const [inlineMedia,setInlineMedia]=useState<DetailInlineMedia|null>(null);
  const splitCover=Boolean(inlineMedia);
  const [pngParts,setPngParts]=useState<string[]>([]);
  const [reviewPart,setReviewPart]=useState(0);
  const [widePreview,setWidePreview]=useState(false);
  const [overview,setOverview]=useState(false);
  const [overviewRatio,setOverviewRatio]=useState(0);
  useEffect(()=>{
    let active=true;setOverviewRatio(0);
    void Promise.all(pngParts.map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalHeight/img.naturalWidth;})).then(ratios=>{if(active)setOverviewRatio(ratios.reduce((a,b)=>a+b,0));}).catch(()=>{});
    return()=>{active=false;};
  },[pngParts]);
  const png=pngParts[reviewPart]||pngParts[0]||'';
  const [review,setReview]=useState<DetailReview|null>(null);
  useEffect(()=>{setReview(null);setReviewPart(0);},[pngParts]);
  useEffect(()=>{setReview(null);},[reviewPart]);
  // Re-render precisely the version shown. PNG bytes are not stored in the DB.
  useEffect(() => {
    if (!draft.result || !draft.photos.length || step !== 5) { setPngParts([]);setPreviewRendering(false);return; }
    let alive = true;
    setPngParts([]);setPreviewRendering(true);
    void renderDetailPageParts(draft, productName,splitCover).then(result => {
      if (alive) setPngParts(result);
    }).catch(err => { if (alive) setError(err instanceof Error ? err.message : '미리보기 생성 실패'); })
      .finally(()=>{if(alive)setPreviewRendering(false);});
    return () => { alive = false; };
  }, [step,draft,productName,projectId,splitCover,setError]);


  return {previewRendering,inlineMedia,setInlineMedia,pngParts,setPngParts,reviewPart,setReviewPart,widePreview,setWidePreview,overview,setOverview,overviewRatio,png,review,setReview};
}
