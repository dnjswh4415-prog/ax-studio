import type {ArtDirection, CampaignRole, DetailCopy, DetailDraft, DetailSection} from '../../detailPageApi';

/** A selected role is completed only when its verified asset is actually renderable. */
export function productionInventory(result:DetailCopy,approved:CampaignRole[]=[]){
  const selected=[...new Set(approved)].filter(role=>result.imageRoles?.includes(role));
  const ready=new Set((result.campaignImages||[]).filter(asset=>
    selected.includes(asset.role)&&asset.qualityStatus==='ready'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(asset.data)).map(asset=>asset.role));
  const missing=selected.filter(role=>!ready.has(role));
  return {selected,ready:[...ready],missing,complete:missing.length===0};
}

export function productionCover(art:ArtDirection,layout:string):ArtDirection{
  // A full product photograph leads the photo/gallery layout, with separate readable copy.
  return {...art,composition:layout==='photo'||layout==='gallery'?'stack':'inset',
    anchor:layout==='photo'||layout==='gallery'?'bottom':'top'};
}
export function productionBoard(art:ArtDirection,section:DetailSection,layout:string,hasPicture:boolean):ArtDirection{
  if(!hasPicture)return {...art,composition:'statement'};
  const dense=(section.evidence?.length||0)>2||section.body.length>95;
  if(layout==='feature'||['detail','scale'].includes(section.imageRole||''))return {...art,composition:'inset',anchor:'bottom'};
  return {...art,composition:'stack',anchor:dense?'top':'bottom'};
}
export function productionPictureClass(layout:string,role:string|undefined,cover=false):string{
  return (cover?(layout==='photo'||layout==='gallery'):layout!=='feature'&&!['detail','scale'].includes(role||''))
    ?'v16-full-bleed':'v16-inset';
}
export function failedProductionRoles(draft:DetailDraft){
  const inventory=draft.result?productionInventory(draft.result,draft.approvedRoles):null;
  return (draft.productionStatus?.failed||[]).filter(item=>inventory?.missing.includes(item.role));
}
