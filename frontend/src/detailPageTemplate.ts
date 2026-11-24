import type { DetailDraft, DetailLayout, CampaignRole, ArtDirection } from './detailPageApi';

/** V3: an editorial page with real content, intrinsic-size photos and controlled
 * AI art direction. No fixed-height contain boxes, arbitrary HTML or external URLs. */
export const DETAIL_PAGE_WIDTH = 670;
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c] || c));
const safePhoto = (value: unknown): value is string => typeof value==='string' &&
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
const img = (src: string, label: string) => '<img src="'+escape(src)+'" alt="'+escape(label)+'"/>';
const layouts = ['photo','editorial','feature','gallery'] as const;
const roles = ['hero','story','detail','mood'] as const;
const shipping = /배송비|택배비|운송비|배송 안내|shipping fee/i;
const purposeNames: Record<string,string> = {benefit:'CHOICE',use:'IN YOUR DAY',detail:'IN DETAIL',brand:'OUR STORY'};
const roleNames: Record<CampaignRole,string> = {hero:'대표 광고',story:'사용 장면',detail:'상품 디테일',mood:'브랜드 무드'};
export function resolveDetailLayout(draft: DetailDraft): Exclude<DetailLayout,'auto'> {
  const selected = draft.layout === 'auto' || !draft.layout ? draft.result?.layout : draft.layout;
  return layouts.includes(selected as typeof layouts[number])
    ? selected as typeof layouts[number] : draft.photos.length >= 4 ? 'gallery' : 'photo';
}
const color = (value: unknown): value is string => typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
function luminance(hex:string):number {
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4));
  return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
}
function contrast(a:string,b:string):number {
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
function blend(a:string,b:string,ratio:number):string {
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-ratio)+parseInt(b.slice(i,i+2),16)*ratio)
    .toString(16).padStart(2,'0')).join('');
}
function photo(src:string,label:string,cls:string,generated=false):string {
  return '<figure class="v3-photo '+cls+'">'+img(src,label)+
    (generated?'<figcaption>AI 연출 이미지</figcaption>':'')+'</figure>';
}
export function buildDetailPageHtml(draft: DetailDraft, projectName: string): string {
  const result=draft.result;
  if (result?.engineVersion === 4) return buildArtboards(draft,projectName);
  if (!result) throw new Error('상세페이지 문구를 먼저 생성해주세요.');
  const photos=draft.photos.filter(p=>p&&!p.excluded&&safePhoto(p.data)).slice(0,5).map(p=>p.data);
  if (!photos.length) throw new Error('상품 사진이 필요해요.');
  const style=['minimal','warm','premium'].includes(draft.style)?draft.style:'minimal';
  const layout=resolveDetailLayout(draft);
  const plan=result.design;
  let palette='';
  if(plan&&color(plan.paper)&&color(plan.ink)&&color(plan.accent)&&contrast(plan.paper,plan.ink)>=4.5){
    const accent=contrast(plan.paper,plan.accent)>=4.5?plan.accent:plan.ink;
    const muted=blend(plan.ink,plan.paper,.18);
    palette=' style="--paper:'+plan.paper+';--ink:'+plan.ink+';--accent:'+accent+
      ';--muted:'+(contrast(plan.paper,muted)>=4.5?muted:plan.ink)+
      ';--panel:'+blend(plan.paper,plan.ink,.045)+';--line:'+blend(plan.paper,plan.ink,.22)+'"';
  }
  const brand=result.brandName?.trim()||projectName||'상품 소개';
  const facts=(result.facts||[]).filter(f=>f&&f.label?.trim()&&f.value?.trim()&&!/배송|운송|택배|shipping/i.test(f.label));
  const sections=(result.sections||[]).filter(s=>s&&s.title?.trim()&&s.body?.trim()&&!shipping.test(s.title+' '+s.body)).slice(0,5);
  const used=new Set<number>(), usedRoles=new Set<CampaignRole>();
  const campaign=new Map<CampaignRole,string>();
  for(const asset of result.campaignImages||[]){
    if(asset&&roles.includes(asset.role)&&safePhoto(asset.data)&&!campaign.has(asset.role)) campaign.set(asset.role,asset.data);
  }
  const raw=(i:number,cls:string)=>{
    used.add(i);
    return photo(photos[i],'실제 상품 사진 '+(i+1),cls);
  };
  const campaignPhoto=(role:CampaignRole,cls:string)=>{
    const src=campaign.get(role);
    if(!src||usedRoles.has(role))return '';
    usedRoles.add(role);
    return photo(src,'AI '+roleNames[role]+' 이미지',cls,true);
  };
  const primary=plan&&Number.isInteger(plan.heroSlot)&&plan.heroSlot>=0&&plan.heroSlot<photos.length?plan.heroSlot:0;
  const hero=campaignPhoto('hero','v3-campaign-hero')||raw(primary,'v3-original-hero');
  const headline=shipping.test(result.headline)?escape(projectName):escape(result.headline);
  const subheading=result.subheading?.trim()&&!shipping.test(result.subheading)?'<p>'+escape(result.subheading)+'</p>':'';
  const copy='<div class="v3-hero-copy"><div class="v3-eyebrow">'+escape(brand)+'</div><h1>'+headline+'</h1>'+subheading+'</div>';
  const identity='<div class="v3-masthead"><span>'+escape(brand)+'</span><span>PRODUCT EDITION</span></div>';
  const heroMode=plan?.heroMode;
  const header='<header class="v3-hero'+(layout==='editorial'&&heroMode==='split'?' v3-hero-pair':'')+'">'+identity+(layout==='editorial'||layout==='feature'||(layout==='photo'&&heroMode==='poster')?copy+hero:hero+copy)+'</header>';
  const specHighlights=facts.filter(f=>['소재','크기·규격','구성','제품 구성'].includes(f.label)&&f.value.length<=32).slice(0,3);
  const highlights=specHighlights.length?'<div class="v3-essentials">'+specHighlights.map(f=>'<div><span>'+escape(f.label)+'</span><strong>'+escape(f.value)+'</strong></div>').join('')+'</div>':'';
  const blocks=sections.map((s,i)=>{
    const purpose=Object.prototype.hasOwnProperty.call(purposeNames,s.purpose||'')?s.purpose!:'benefit';
    const role=s.imageRole;
    const associated=role&&role!=='none'&&roles.includes(role)?campaignPhoto(role,'v3-section-photo'):'';
    // Legacy plans had no role, so pair their second image with a real use/benefit section.
    const legacy=!associated&&!result.engineVersion&&i===0?campaignPhoto('story','v3-section-photo'):'';
    const slot=Number(s.imageSlot);
    const canUse=!campaign.has('hero')&&Number.isInteger(slot)&&slot>=0&&slot<photos.length&&!used.has(slot);
    const visual=associated||legacy||(canUse&&s.presentation!=='quote'&&s.presentation!=='point'?raw(slot,'v3-section-photo'):'');
    let variant='statement';
    if(visual){
      variant=s.presentation==='split'?'split':s.presentation==='full'?'feature':purpose==='detail'?'split':i%2===0?'feature':'split';
      if(layout==='feature')variant='split';
      if(layout==='gallery')variant='feature';
    } else if(s.presentation==='point'||layout==='feature')variant='point';
    const text='<div class="v3-section-copy"><div class="v3-kicker"><span>'+String(i+1).padStart(2,'0')+'</span><span>'+purposeNames[purpose]+'</span></div><h2>'+escape(s.title)+'</h2><p>'+escape(s.body)+'</p></div>';
    return '<section class="v3-section v3-'+variant+' v3-purpose-'+purpose+(i%2?' v3-reverse':'')+'">'+
      (variant==='split'?visual+text:variant==='feature'?(i%2?visual+text:text+visual):text)+'</section>';
  }).join('');
  // Every generated image is used at most once. Unassigned images are editorial
  // visual interludes, not fabricated claims. All source photos are retained.
  const leftover=(['story','detail','mood'] as const).map(role=>campaignPhoto(role,'v3-campaign-extra v3-extra-'+role)).filter(Boolean);
  const interludes=leftover.length?'<div class="v3-interludes">'+leftover.join('')+'</div>':'';
  const originals=photos.map((_,i)=>used.has(i)?'':raw(i,'v3-real-photo')).filter(Boolean);
  const gallery=originals.length?'<section class="v3-gallery"><div class="v3-section-heading"><span class="v3-eyebrow">ORIGINAL PHOTOGRAPHS</span><h2>실제 상품 사진</h2><p>등록한 원본 상품을 확인하세요.</p></div><div class="v3-original-grid">'+originals.join('')+'</div></section>':'';
  const specs=facts.length?'<section class="v3-spec"><div class="v3-section-heading"><span class="v3-eyebrow">PRODUCT INFORMATION</span><h2>상품 정보</h2></div><dl>'+facts.map(f=>'<div><dt>'+escape(f.label)+'</dt><dd>'+escape(f.value)+'</dd></div>').join('')+'</dl></section>':'';
  const body=layout==='gallery'?gallery+blocks+interludes:layout==='feature'?blocks+interludes+gallery:blocks+interludes+gallery;
  return '<article class="ppa-page v3-page ppa-'+style+' ppa-layout-'+layout+'" lang="ko"'+palette+'>'+header+highlights+body+specs+
    '<footer class="v3-footer"><span>'+escape(brand)+'</span><span>PRODUCT COLLECTION</span></footer></article>';
}

/** V4 artboards. Layout is chosen per section rather than for the page as a whole. */
function buildArtboards(draft: DetailDraft, projectName: string): string {
  const result=draft.result!;
  const plan=result.design;
  const layout=resolveDetailLayout(draft);
  const originals=draft.photos.filter(p=>p&&!p.excluded&&safePhoto(p.data)).slice(0,5).map(p=>p.data);
  if(!originals.length)throw new Error('상품 사진이 필요해요.');
  const slots=(values:number[]|undefined,limit:number)=>(Array.isArray(values)?values:[]).filter((i,n,all)=>Number.isInteger(i)&&i>=0&&i<originals.length&&all.indexOf(i)===n).slice(0,limit);
  const selected=slots(plan?.productPhotoSlots,5);
  const product=selected.length?selected:originals.map((_,i)=>i);
  const primary=product.includes(plan?.heroSlot??-1)?plan!.heroSlot:product[0];
  const gallerySlots=slots(plan?.galleryPhotoSlots,2).filter(i=>product.includes(i));
  const gallery=gallerySlots.length?gallerySlots:[primary];
  const brand=result.brandName?.trim()||projectName||'상품 소개';
  const style=['minimal','warm','premium'].includes(draft.style)?draft.style:'minimal';
  const base=style==='premium'?['#202622','#fff9ee','#d5bb8d']:style==='warm'?['#fff8ee','#3e2921','#99512b']:['#faf9f5','#202820','#51654e'];
  const paper=plan&&color(plan.paper)&&color(plan.ink)&&contrast(plan.paper,plan.ink)>=4.5?plan.paper:base[0];
  const ink=plan&&color(plan.paper)&&color(plan.ink)&&contrast(plan.paper,plan.ink)>=4.5?plan.ink:base[1];
  const accent=plan&&color(plan.accent)?plan.accent:base[2];
  const soft=blend(paper,ink,.055);
  const onAccent=contrast(accent,'#ffffff')>=4.5?'#ffffff':'#111111';
  const onInk=contrast(ink,'#ffffff')>=4.5?'#ffffff':'#111111';
  const textAccent=contrast(paper,accent)>=4.5?accent:ink;
  const palette=' style="--paper:'+paper+';--ink:'+ink+';--accent:'+accent+';--muted:'+blend(ink,paper,.12)+';--panel:'+soft+';--line:'+blend(paper,ink,.20)+';--text-accent:'+textAccent+';--on-accent:'+onAccent+';--on-ink:'+onInk+'"';
  const typography=['editorial','modern','soft'].includes(plan?.typography||'')?plan!.typography:'modern';
  const motif=['line','curve','none'].includes(plan?.motif||'')?plan!.motif:'line';
  const assets=new Map<CampaignRole,string>();
  for(const asset of result.campaignImages||[])if(asset&&roles.includes(asset.role)&&safePhoto(asset.data)&&!assets.has(asset.role))assets.set(asset.role,asset.data);
  const used=new Set<CampaignRole>();
  const take=(role:CampaignRole|undefined)=>{
    if(!role||used.has(role)||!assets.has(role))return '';
    used.add(role);
    return photo(assets.get(role)!,'AI '+roleNames[role]+' 이미지','v4-visual',true);
  };
  const text=(value:string|undefined)=>typeof value==='string'&&!shipping.test(value)?escape(value):'';
  const visual=(v:ArtDirection|undefined,fallback:ArtDirection):ArtDirection=>({
    composition:v&&['overlay','inset','split','stack','statement'].includes(v.composition)?v.composition:fallback.composition,
    tone:v&&['paper','ink','accent','soft'].includes(v.tone)?v.tone:fallback.tone,
    anchor:v?.anchor==='top'||v?.anchor==='bottom'?v.anchor:fallback.anchor,
    align:v?.align==='center'?'center':v?.align==='left'?'left':fallback.align
  });
  const board=(className:string,art:ArtDirection,visualHtml:string,copy:string)=>{
    let composition=visualHtml?art.composition:'statement';
    if(composition==='statement'&&visualHtml)composition='stack';
    const markup='<div class="v4-copy">'+copy+'</div>';
    return '<section class="v4-board '+className+' v4-'+composition+' v4-tone-'+art.tone+' v4-anchor-'+art.anchor+' v4-align-'+art.align+'">'+
      (art.anchor==='top'&&composition!=='overlay'?markup+visualHtml:visualHtml+markup)+'</section>';
  };
  let cover=visual(plan?.cover,{composition:'inset',tone:'paper',anchor:'top',align:'left'});
  if(layout==='gallery')cover={...cover,composition:'stack',anchor:'bottom'};
  if(layout==='feature')cover={...cover,composition:'inset',anchor:'top'};
  if(layout==='editorial'&&draft.layout==='editorial'&&result.layout!=='editorial')cover={...cover,composition:'inset'};
  const hero=take('hero')||photo(originals[primary],'실제 상품 사진','v4-visual');
  const heroCopy='<div class="v4-brand">'+escape(brand)+'</div><h1>'+(text(result.headline)||escape(projectName))+'</h1>'+(text(result.subheading)?'<p>'+text(result.subheading)+'</p>':'')+'<div class="v4-motif" aria-hidden="true"></div>';
  const coverHtml=board('v4-cover',cover,hero,heroCopy);
  const sections=(result.sections||[]).filter(s=>s&&s.title?.trim()&&s.body?.trim()&&!shipping.test(s.title+' '+s.body)).slice(0,5);
  const sectionHtml=sections.map((s,i)=>{
    const role=s.imageRole&&s.imageRole!=='none'?s.imageRole:undefined;
    const picture=take(role);
    let art=visual(s.visual,{composition:i%2===0?'inset':'stack',tone:i%2===0?'paper':'soft',anchor:i%2===0?'bottom':'top',align:'left'});
    if(layout==='feature'&&picture)art={...art,composition:'inset',anchor:'top'};
    if(layout==='gallery'&&picture)art={...art,composition:'stack',anchor:'bottom'};
    const copy='<div class="v4-motif" aria-hidden="true"></div><h2>'+text(s.title)+'</h2><p>'+text(s.body)+'</p>';
    return board('v4-story',art,picture,copy);
  }).join('');
  // Missing or unassigned AI imagery does not create empty advertising sections.
  // Only show an unassigned campaign photo as a deliberate closing visual, not an endless gallery.
  const closing=text(plan?.closing);
  const unused=closing?(take('mood')||take('story')||take('detail')):'';
  const ending=closing?board('v4-ending',{composition:unused?'stack':'statement',tone:'ink',anchor:'bottom',align:'center'},unused,'<h2>'+closing+'</h2>'):'';
  const galleryHtml='<section class="v4-trust"><div class="v4-small-title">실제 상품 확인</div><div class="v4-original-row">'+gallery.map(i=>photo(originals[i],'실제 상품 사진','v4-original')).join('')+'</div></section>';
  const facts=(result.facts||[]).filter(f=>f&&f.label?.trim()&&f.value?.trim()&&!/배송|운송|택배|shipping/i.test(f.label));
  const specs=facts.length?'<section class="v4-spec"><h2>상품 정보</h2><dl>'+facts.map(f=>'<div><dt>'+escape(f.label)+'</dt><dd>'+escape(f.value)+'</dd></div>').join('')+'</dl></section>':'';
  return '<article class="ppa-page v4-page ppa-'+style+' ppa-layout-'+layout+' v4-type-'+typography+' v4-motif-'+motif+'" lang="ko"'+palette+'>'+coverHtml+sectionHtml+ending+galleryHtml+specs+'<footer class="v4-footer">'+escape(brand)+'</footer></article>';
}
