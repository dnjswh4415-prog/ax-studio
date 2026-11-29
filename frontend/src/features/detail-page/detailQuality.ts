import type { DetailDraft, DetailCopy, DetailReview } from '../../detailPageApi';
export function reviewReferences(result:DetailCopy,photos:DetailDraft['photos']):string[]{
  const selected=result.design?.productPhotoSlots;
  const eligible=photos.map((p,i)=>({p,i})).filter(({p,i})=>!p.excluded&&p.role!=='exclude'&&p.role!=='mood'&&p.role!=='info'&&(!selected?.length||selected.includes(i)));
  const hero=result.design?.heroSlot;
  eligible.sort((a,b)=>Number(b.i===hero)-Number(a.i===hero));
  return [...new Set(eligible.map(({p})=>p.data))].slice(0,5);
}
export function combineReviews(parts:DetailReview[]):DetailReview{
  const issues=parts.flatMap((part,i)=>part.issues.map(issue=>(parts.length>1?'구간 '+(i+1)+' · ':'')+issue));
  return {verdict:parts.length>0&&parts.every(p=>p.verdict==='ready'&&!p.issues.length)?'ready':'revise',
    summary:parts.length===1?parts[0].summary:parts.map((p,i)=>'구간 '+(i+1)+': '+p.summary).join(' / '),issues,checkedParts:parts.length};
}
