import { useRef } from 'react';
import type { DetailDraft, DetailPhotoRole } from '../../detailPageApi';
import { photoLabels, photoRoleLabels, photoRole } from './detailOptions';
type Props={draft:DetailDraft; busy:boolean; hasProductPhotos:boolean; mutate:(change:Partial<DetailDraft>)=>void; addPhoto:(index:number,file:File|undefined)=>Promise<void>; removePhoto:(index:number)=>void; back:()=>void; next:()=>void};
export default function DetailPhotoUpload({draft,busy,hasProductPhotos,mutate,addPhoto,removePhoto,back,next}:Props){
 const fileInputs=useRef<Array<HTMLInputElement|null>>([]);
 return (<>
            <div className="ax-detail-heading">
              <span>STEP 03 / 05 · 상품 사진 등록</span>
              <h1>실제 상품 사진을 등록해 주세요</h1>
              <p>대표 사진 1장부터 최대 5장까지 순서대로 등록할 수 있어요. JPG·PNG·WebP, 파일당 7MB 이하입니다.</p>
            </div>
            <div className="ax-detail-photo-grid">
              {photoLabels.map((label, index) => {
                const photo = draft.photos[index];
                return <div className="ax-detail-photo-card" key={label}>
                  <strong>{label}</strong>
                  <button type="button" className="ax-detail-photo-picker" disabled={busy || index > draft.photos.length}
                    onClick={() => fileInputs.current[index]?.click()}>
                    {photo ? <img src={photo.data} alt={label}/> : <span><b>＋</b>사진 등록하기</span>}
                  </button>
                  <small>{photo?.name || (index > draft.photos.length ? '앞 사진부터 등록해 주세요' : '이미지를 선택해 주세요')}</small>
                  {photo?.width&&photo?.height&&<small>저장 해상도 {photo.width} × {photo.height}px{Math.max(photo.width,photo.height)<1340?' · 작은 원본은 확대 시 선명도가 떨어질 수 있어요.':''}</small>}
                  {photo && <button type="button" className="ax-detail-link"
                    disabled={busy} onClick={() => removePhoto(index)}>사진 제거</button>}
                  {photo && <div className="ax-detail-photo-role">
                    <label>사진 역할<select aria-label={label+' 역할'} disabled={busy} value={photoRole(photo)} onChange={e=>{
                      const role=e.target.value as DetailPhotoRole;
                      mutate({photos:draft.photos.map((p,i)=>i===index?{...p,role,excluded:role==='exclude',requiredOriginal:role==='exclude'?false:role==='info'?true:p.requiredOriginal,preserveProduct:['hero','detail','usage'].includes(role)?p.preserveProduct:false}:role==='hero'&&photoRole(p)==='hero'?{...p,role:'detail'}:p)});
                    }}>{Object.entries(photoRoleLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
                    {photoRole(photo)!=='exclude'&&photoRole(photo)!=='auto'&&<label className="ax-detail-exclude-photo"><input type="checkbox" checked={!!photo.requiredOriginal} disabled={busy} onChange={e=>mutate({photos:draft.photos.map((p,i)=>i===index?{...p,requiredOriginal:e.target.checked}:p)})}/> 원본을 상세페이지에 반드시 포함</label>}
                    {['hero','detail','usage'].includes(photoRole(photo))&&<label className="ax-detail-exclude-photo"><input type="checkbox" checked={!!photo.preserveProduct} disabled={busy} onChange={e=>mutate({photos:draft.photos.map((p,i)=>i===index?{...p,preserveProduct:e.target.checked}:p)})}/> 단색 배경 상품 원본 보존 합성 (불투명 상품만)</label>}
                    {photo.preserveProduct&&['hero','detail','usage'].includes(photoRole(photo))&&<small>상품을 다시 그리지 않고 단색 배경을 분리해 AI 배경에 합성해요. AI 배경을 만들 수 없으면 로컬 스튜디오 배경을 사용해요. 분리가 어려우면 원본을 유지합니다. 투명·반사 상품은 선택하지 마세요.</small>}
                    {photoRole(photo)==='info'&&<small>상품 형태나 광고 생성 참고로 사용하지 않고, 등록한 설명 이미지를 본문과 구분해 넓게 표시해요. 게시할 정보의 정확성은 직접 확인해 주세요.</small>}
                    {photoRole(photo)==='mood'&&<small>색감·배경·소품 참고용이며 향료나 성분의 근거로 사용하지 않아요.</small>}
                  </div>}
                  <input type="file" hidden accept="image/jpeg,image/png,image/webp"
                    ref={node => { fileInputs.current[index] = node; }}
                    onChange={e => {
                      void addPhoto(index, e.currentTarget.files?.[0]);
                      e.currentTarget.value = '';
                    }}/>
                </div>;
              })}
            </div>
            <div className="ax-detail-tip">
              <strong>원본 상품 사진을 활용해요</strong>
              <p>사진은 최대 2,400px까지 선명도를 우선하여 저장해요. 기존 작은 사진은 자동으로 복원되지 않으므로 고해상도 원본을 다시 등록해 주세요. 실제 상품 사진을 최소 한 장 등록하고, 과일·꽃·배경은 분위기 참고 사진으로, 원료 설명 카드·인포그래픽은 상품 설명 이미지로 지정하세요. 지정한 역할의 사진은 AI 참조에 전달됩니다. 반드시 보여줄 원본은 별도로 체크하고, 문서나 불필요한 사진은 사용하지 않음으로 지정하세요.</p>
            </div>
            <div className="ax-detail-actions">
              <button type="button" onClick={back} className="ax-detail-secondary">← 이전 단계</button>
              <button type="button" onClick={next} className="ax-detail-primary"
                disabled={busy || !hasProductPhotos}>사진 등록 완료 →</button>
            </div>
          </>);
}
