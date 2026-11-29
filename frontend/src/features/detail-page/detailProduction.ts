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

const categoryStyles=['fragrance','beauty','food','craft','fashion','electronics','living','other'] as const;
export function productionCategory(value:unknown):string{
 return typeof value==='string'&&(categoryStyles as readonly string[]).includes(value)?value:'other';
}
export function enhancedProductionArt(art:ArtDirection,section:DetailSection|undefined,category:string,profile:string,layout:string,hasPicture:boolean,index=0):ArtDirection{
 // Never override explicit feature/gallery layout geometry or restore overlays.
 const next=section?productionBoard(art,section,layout,hasPicture):productionCover(art,layout);
 if(!section){
   return {...next,align:category==='fragrance'||category==='fashion'||profile==='campaign'?'center':'left',
      tone:category==='electronics'||category==='beauty'?'paper':next.tone};
 }
 const dense=(section.evidence?.length||0)>2||section.body.length>95||['specs','measure','faq','steps','guide'].includes(section.module||'');
 if(dense)return {...next,tone:'paper',align:'left'};
 if(category==='fragrance')return {...next,tone:section.module==='sensory'?'soft':section.purpose==='brand'?'ink':'paper',align:section.purpose==='brand'?'center':'left'};
 if(category==='craft')return {...next,tone:section.purpose==='detail'?'soft':'paper',anchor:section.purpose==='brand'?'top':next.anchor};
 if(category==='fashion')return {...next,tone:section.purpose==='brand'?'ink':'paper',anchor:hasPicture&&layout!=='feature'?'bottom':next.anchor,align:section.purpose==='brand'?'center':'left'};
 if(category==='food')return {...next,tone:section.module==='sensory'?'soft':'paper',anchor:section.purpose==='use'?'top':next.anchor};
 if(category==='beauty'||category==='electronics')return {...next,tone:section.purpose==='benefit'?'soft':'paper',align:'left'};
 if(category==='living')return {...next,tone:index%2?'soft':'paper',anchor:section.purpose==='use'?'top':next.anchor};
 return next;
}
