import type {ArtDirection, DetailSection} from '../../detailPageApi';
const profiles=['journal','campaign','sensory','guide','catalog'] as const;
const variants=['spec-sheet','guide-panel','question-panel','sensory-panel','detail-study','feature-grid','feature-list','statement','story-chapter','standard'] as const;
export function editorialProfile(value:unknown):string{
 return typeof value==='string'&&(profiles as readonly string[]).includes(value)?value:'';
}
export function editorialVariant(value:unknown):string{
 return typeof value==='string'&&(variants as readonly string[]).includes(value)?value:'standard';
}
/** Explicit user layout remains authoritative. No overlaid copy on actual photos. */
export function editorialCover(art:ArtDirection,profile:string,layout:string):ArtDirection{
 if(!profile)return art;
 if(layout==='gallery')return {...art,composition:'stack',anchor:'bottom'};
 if(layout==='feature')return {...art,composition:'inset',anchor:'top'};
 if(profile==='campaign')return {...art,composition:'stack',anchor:'bottom',align:'center'};
 if(profile==='journal')return {...art,composition:'inset',anchor:'top',align:'left'};
 if(profile==='sensory')return {...art,composition:'stack',anchor:'top',align:'center'};
 return {...art,composition:'inset',anchor:'top',align:'left'};
}
export function editorialBoard(art:ArtDirection,section:DetailSection,profile:string,layout:string,hasPicture:boolean,index:number):ArtDirection{
 if(!profile)return art;
 const variant=editorialVariant(section.editorialVariant);
 if(['spec-sheet','guide-panel','question-panel','feature-grid','feature-list','sensory-panel'].includes(variant))
   return {...art,composition:hasPicture?'stack':'statement',tone:variant==='sensory-panel'?'soft':'paper',anchor:'top',align:'left'};
 if(variant==='statement')return {...art,composition:hasPicture?'stack':'statement',tone:'ink',anchor:'top',align:'center'};
 if(variant==='story-chapter')return {...art,composition:hasPicture?(layout==='gallery'?'stack':'inset'):'statement',tone:index%2?'soft':'paper',anchor:index%2?'bottom':'top',align:'left'};
 if(variant==='detail-study'&&hasPicture)return {...art,composition:layout==='gallery'?'stack':'inset',tone:'paper',anchor:'bottom',align:'left'};
 return art;
}
