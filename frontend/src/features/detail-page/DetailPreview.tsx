import type { Dispatch, SetStateAction } from 'react';
import type { DetailInlineMedia } from '../../components/DetailProductVideo';
type Props={pngParts:string[];overview:boolean;overviewRatio:number;widePreview:boolean;inlineMedia:DetailInlineMedia|null;setOverview:Dispatch<SetStateAction<boolean>>;setWidePreview:Dispatch<SetStateAction<boolean>>};
export default function DetailPreview({pngParts,overview,overviewRatio,widePreview,inlineMedia,setOverview,setWidePreview}:Props){
 return (<div className="ax-detail-preview-panel">
                <div className="ax-detail-preview-toolbar">
                  <strong>상세페이지 미리보기</strong>
                  <div>
                    <button type="button" className="ax-detail-secondary" aria-pressed={!overview} onClick={()=>setOverview(false)}>너비 맞춤</button>
                    <button type="button" className="ax-detail-secondary" aria-pressed={overview} onClick={()=>setOverview(true)}>전체 보기</button>
                    <button type="button" className="ax-detail-secondary" aria-pressed={widePreview} onClick={()=>setWidePreview(v=>!v)}>{widePreview?'기본 화면':'크게 보기'}</button>
                  </div>
                </div>
                <div className={'ax-detail-preview'+(overview?' ax-detail-preview-overview':'')} aria-label="상세페이지 전체 미리보기">
                  {pngParts.length ? <div className="ax-detail-preview-sheet" style={overview&&overviewRatio>0?{maxWidth:"min(260px, calc(65vh / "+(overviewRatio+(inlineMedia?9/16:0))+"))"}:undefined}>{pngParts.map((part,i)=><div key={i} className="ax-detail-preview-part"><img src={part} alt={"생성된 상품 상세페이지 미리보기 "+(i+1)}/>{i===0&&inlineMedia&&pngParts.length>1&&<figure className="ax-detail-inline-media" aria-label="본문에 삽입된 5초 상품 소개 영상">{inlineMedia.kind==='gif'?<img src={inlineMedia.url} alt="AI 연출 상품 영상, 5초 반복"/>:<video src={inlineMedia.url} autoPlay loop muted playsInline controls preload="auto" aria-label="AI 연출 상품 영상"/>}<figcaption>AI 연출 영상</figcaption></figure>}</div>)}</div> :
                    <div role="status">상세페이지 이미지를 준비하는 중...</div>}
                </div>
                <p className="ax-detail-preview-help">{overview?'전체 구성을 한눈에 확인하세요. 글자를 자세히 보려면 너비 맞춤을 선택하세요.':'모든 지면을 위에서 아래로 이어서 표시합니다. 다운로드 없이 확인하세요.'}</p>
              </div>);
}
