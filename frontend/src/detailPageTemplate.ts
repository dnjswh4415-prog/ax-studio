import type { DetailDraft, DetailLayout, CampaignRole, ArtDirection, DetailSection } from './detailPageApi';
import {editorialProfile,editorialVariant,editorialCover,editorialBoard} from './features/detail-page/detailEditorial';
import {productionCover,productionBoard,productionPictureClass,productionCategory,enhancedProductionArt} from './features/detail-page/detailProduction';

/** V3: an editorial page with real content, intrinsic-size photos and controlled
 * AI art direction. No fixed-height contain boxes, arbitrary HTML or external URLs. */
export const DETAIL_PAGE_WIDTH = 670;
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c] || c));
const safePhoto = (value: unknown): value is string => typeof value==='string' &&
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
const img = (src: string, label: string) => '<img src="'+escape(src)+'" alt="'+escape(label)+'"/>';
const layouts = ['photo','editorial','feature','gallery'] as const;
const roles:CampaignRole[] = ['hero','story','detail','mood','benefit','scale','routine','finish'];
const shipping = /배송비|택배비|운송비|배송 안내|shipping fee/i;
const purposeNames: Record<string,string> = {benefit:'CHOICE',use:'IN YOUR DAY',detail:'IN DETAIL',brand:'OUR STORY'};
const roleNames: Record<CampaignRole,string> = {hero:'대표 광고',story:'사용 장면',detail:'상품 디테일',mood:'브랜드 무드',benefit:'특징 강조',scale:'크기·구성',routine:'추가 사용 장면',finish:'마무리 광고'};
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
  if (result?.engineVersion === 4 || result?.engineVersion === 5 || result?.engineVersion === 6 || result?.engineVersion === 7 || result?.engineVersion === 8 || result?.engineVersion === 9 || result?.engineVersion === 10 || result?.engineVersion === 11 || result?.engineVersion === 12 || result?.engineVersion === 13 || result?.engineVersion === 14 || result?.engineVersion === 15 || result?.engineVersion === 16) return buildArtboards(draft,projectName);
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
  const visualRetail=(result.engineVersion??0)>=7;
  const enhanced=(result.engineVersion??0)>=8;
  const sourceFirst=(result.engineVersion??0)>=9;
  const retailEditorial=(result.engineVersion??0)>=10;
  const skillV2=(result.engineVersion??0)>=11;
  const commercial=(result.engineVersion??0)>=12;
  const v16=result.engineVersion===16&&plan?.production?.version==='1.0';
  const v15=(result.engineVersion===15&&plan?.visualQualityVersion==='1.0')||v16;
  const v13=result.engineVersion===13||result.engineVersion===14||v15;
  const profile=v13&&plan?.editorialVersion==='1.0'?editorialProfile(plan.editorialProfile):'';
  const consistent=v13&&plan?.consistencyVersion==='1.0';
  const pattern=String(plan?.patternId||'other');
  const enhancedProduction=v16&&plan?.production?.enhancementVersion==='1.1';
  const productionCat=productionCategory(pattern);
  const patternClass=v13&&['fragrance','beauty','food','craft','fashion','electronics','living','other'].includes(pattern)?' v13-pattern-'+pattern:'';
  const layout=resolveDetailLayout(draft);
  const sourcePhotos=draft.photos.filter(p=>p&&!p.excluded&&p.role!=='exclude'&&safePhoto(p.data)).slice(0,5);
  const originals=sourcePhotos.map(p=>p.data);
  if(!originals.length)throw new Error('상품 사진이 필요해요.');
  const slots=(values:number[]|undefined,limit:number)=>(Array.isArray(values)?values:[]).filter((i,n,all)=>Number.isInteger(i)&&i>=0&&i<originals.length&&all.indexOf(i)===n).slice(0,limit);
  const selected=slots(plan?.productPhotoSlots,5);
  const roleAware=Array.isArray(plan?.photoRoles);
  const eligible=originals.map((_,i)=>i).filter(i=>(!roleAware&&!v15)||!['mood','info'].includes(sourcePhotos[i].role||'auto'));
  const product=(selected.length?selected:eligible).filter(i=>eligible.includes(i));
  if(!product.length)throw new Error('실제 상품 사진이 필요해요.');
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
  for(const asset of result.campaignImages||[])if(asset&&roles.includes(asset.role)&&safePhoto(asset.data)&&(!v15||asset.qualityStatus==='ready')&&!assets.has(asset.role))assets.set(asset.role,asset.data);
  const used=new Set<CampaignRole>();
  const usedOriginal=new Set<number>(retailEditorial?[]:gallery);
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
  const board=(className:string,art:ArtDirection,visualHtml:string,copy:string,role?:string)=>{
    let composition=visualHtml?art.composition:'statement';
    if(composition==='statement'&&visualHtml)composition='stack';
    if((consistent||(v15&&!v16))&&visualHtml&&['overlay','split'].includes(composition))composition='stack';
    const markup='<div class="v4-copy">'+copy+'</div>';
    return '<section class="v4-board '+className+(v16&&visualHtml?' '+productionPictureClass(layout,role,className==='v4-cover'):'')+' v4-'+composition+' v4-tone-'+art.tone+' v4-anchor-'+art.anchor+' v4-align-'+art.align+'">'+
      (art.anchor==='top'&&composition!=='overlay'?markup+visualHtml:visualHtml+markup)+'</section>';
  };
  let cover=visual(plan?.cover,{composition:'inset',tone:'paper',anchor:'top',align:'left'});
  if(layout==='gallery')cover={...cover,composition:'stack',anchor:'bottom'};
  if(layout==='feature')cover={...cover,composition:'inset',anchor:'top'};
  if(layout==='editorial'&&draft.layout==='editorial'&&result.layout!=='editorial')cover={...cover,composition:'inset'};
  const generatedHero=sourceFirst?'':take('hero');
  const hero=generatedHero||photo(originals[primary],'실제 상품 사진','v4-visual');
  if(!generatedHero)usedOriginal.add(primary);
  const exactName=(result.facts||[]).find(f=>f.label==='제품명')?.value?.trim()||'';
  const identity=commercial&&exactName&&!([result.headline,result.subheading,brand].join(' ').includes(exactName))?'<div class="v12-product-name">'+escape(exactName)+'</div>':'';
  const heroCopy='<div class="v4-brand">'+escape(brand)+'</div>'+identity+'<h1>'+(text(result.headline)||escape(projectName))+'</h1>'+(text(result.subheading)?'<p>'+text(result.subheading)+'</p>':'')+'<div class="v4-motif" aria-hidden="true"></div>';
  if(retailEditorial&&!skillV2)cover={...cover,composition:'stack',anchor:'top',align:'left'};
  if(v13&&cover.composition==='overlay')cover={...cover,composition:'stack',anchor:'top'};
  if(skillV2&&cover.composition==='split'&&((result.headline||'').length+(result.subheading||'').length>48))cover={...cover,composition:'stack',anchor:'top'};
  if(profile)cover=editorialCover(cover,profile,layout);
  if(v16)cover=enhancedProduction?enhancedProductionArt(cover,undefined,productionCat,profile,layout,true):productionCover(cover,layout);
  const coverHtml=board('v4-cover',cover,hero,heroCopy);
  const sections=(result.sections||[]).filter(s=>s&&s.title?.trim()&&s.body?.trim()&&!shipping.test(s.title+' '+s.body)).slice(0,(result.engineVersion??0)>=5?16:5);
  const sectionHtml=sections.map((s,i)=>{
    const role=s.imageRole&&s.imageRole!=='none'?s.imageRole:undefined;
    let picture='';
    const compatibleOriginal=(v16&&s.purpose==='detail'&&sourcePhotos[s.imageSlot]?.role==='auto')||!v15||(sourcePhotos[s.imageSlot]?.role==='detail'&&(s.purpose==='detail'||s.purpose==='benefit'&&!['sensory','recommend','story'].includes(s.module||'')))||(sourcePhotos[s.imageSlot]?.role==='usage'&&s.purpose==='use');
    if(compatibleOriginal&&sourceFirst&&(s.purpose==='detail'||(v13&&s.purpose==='use'&&sourcePhotos[s.imageSlot]?.role==='usage')||(roleAware&&sourcePhotos[s.imageSlot]?.requiredOriginal))&&s.imageSlot>=0&&product.includes(s.imageSlot)&&!usedOriginal.has(s.imageSlot)){
      picture=photo(originals[s.imageSlot],'실제 상품 디테일','v4-visual');usedOriginal.add(s.imageSlot);
    }
    const compatibleAsset=!v15||(role==='detail'||role==='scale'?s.purpose==='detail':role==='story'||role==='routine'?s.purpose==='use':role==='benefit'?s.purpose==='benefit':role==='mood'?s.purpose==='brand'||s.module==='sensory':role==='finish'?s.purpose==='brand':false);
    if(!picture&&compatibleAsset)picture=take(role);
    // Place an unused image only where it supports the approved purpose, never as filler.
    if(retailEditorial&&!commercial&&!picture&&s.purpose==='detail')picture=take('detail')||take('scale');
    if(retailEditorial&&!commercial&&!picture&&s.purpose==='use')picture=take('story')||take('routine');
    if(compatibleOriginal&&(result.engineVersion===6||visualRetail)&&!picture&&s.imageSlot>=0&&product.includes(s.imageSlot)&&!usedOriginal.has(s.imageSlot)){
      picture=photo(originals[s.imageSlot],'실제 상품 사진','v4-visual');usedOriginal.add(s.imageSlot);
    }
    let art=visual(s.visual,{composition:i%2===0?'inset':'stack',tone:i%2===0?'paper':'soft',anchor:i%2===0?'bottom':'top',align:'left'});
    if(v13&&picture.includes('실제 상품')&&art.composition==='overlay')art={...art,composition:'stack',anchor:'top'};
    if(layout==='feature'&&picture)art={...art,composition:'inset',anchor:'top'};
    if(layout==='gallery'&&picture)art={...art,composition:'stack',anchor:'bottom'};
    if((result.engineVersion??0)>=5){
      const variant=profile?editorialVariant(s.editorialVariant):'';
      const module=buildV5Module(s,result.engineVersion===6||visualRetail,visualRetail,commercial,variant);
      if(module){
        // Dense factual content is never placed over a photo.
        const factual=['benefits','steps','faq','specs','recommend','comparison','factstory','guide','measure'].includes(s.module||'');
        if(factual||(commercial&&(s.body||'').length>80&&['split','overlay'].includes(art.composition)))art={...art,composition:picture?'stack':'statement',anchor:'top',align:'left'};
        if(visualRetail&&picture&&!skillV2){
          const brief=(s.body||'').length<=65;
          const simple=!factual&&brief;
          // Keep the model's copy-safe overlay only when explicitly planned.
          // Other sections alternate full bleed and inset editorial compositions.
          const composition=simple&&art.composition==='overlay'?'overlay':
            simple&&art.composition==='split'&&(!retailEditorial||(s.body||'').length<=35)?'split':i%3===1?'inset':'stack';
          art={...art,composition,anchor:composition==='overlay'?art.anchor:'bottom',align:composition==='overlay'?art.align:'left'};
        }
        if(profile)art=editorialBoard(art,s,profile,layout,Boolean(picture),i);
        if(v16)art=enhancedProduction?enhancedProductionArt(art,s,productionCat,profile,layout,Boolean(picture),i):productionBoard(art,s,layout,Boolean(picture));
        return board('v4-story v5-module v5-'+module.kind+(variant?' v13-editorial-'+variant:''),art,picture,module.html,role);
      }
    }
    const copy='<div class="v4-motif" aria-hidden="true"></div><h2>'+text(s.title)+'</h2><p>'+text(s.body)+'</p>';
    if(v16)art=enhancedProduction?enhancedProductionArt(art,s,productionCat,profile,layout,Boolean(picture),i):productionBoard(art,s,layout,Boolean(picture));
    return board('v4-story',art,picture,copy,role);
  }).join('');
  // Missing or unassigned AI imagery does not create empty advertising sections.
  // Only show an unassigned campaign photo as a deliberate closing visual, not an endless gallery.
  const closing=text(plan?.closing);
  const unused=closing?(skillV2?take('finish'):(take('finish')||take('mood')||take('story')||take('detail'))):'';
  const ending=closing?board('v4-ending',{composition:unused?'stack':'statement',tone:'ink',anchor:'bottom',align:'center'},unused,'<h2>'+closing+'</h2>','finish'):'';
  const supplemental=skillV2?'':retailEditorial?(()=>{
    const detail=take('detail'),scale=take('scale');
    const pair=[detail,scale].filter(Boolean);
    const remaining=(['hero','benefit','story','routine','mood','finish'] as CampaignRole[]).map(take).filter(Boolean);
    // No internal asset-role headings. Group secondary campaign shots instead of repeating full-page title/photo boards.
    return (pair.length?'<section class="v4-board v10-photo-group"><div class="v10-photo-grid">'+pair.join('')+'</div></section>':'')+
      (remaining.length?'<section class="v4-board v10-photo-group"><div class="v10-photo-grid">'+remaining.join('')+'</div></section>':'');
  })():enhanced?(['hero','detail','scale','benefit','story','routine','mood','finish'] as CampaignRole[]).map(role=>{
    const picture=take(role);
    if(!picture)return '';
    const heading=role==='detail'?'가까이 보는 상품 디테일':role==='scale'?'상품의 전체 모습':roleNames[role];
    return board('v4-story v8-detail-board',{composition:'inset',tone:role==='detail'?'soft':'paper',anchor:'bottom',align:'left'},picture,'<h2>'+escape(heading)+'</h2>');
  }).join(''):'';
  const requiredProduct=roleAware?eligible.filter(i=>sourcePhotos[i].requiredOriginal):[];
  const actualGallery=retailEditorial?[...new Set([...requiredProduct,...gallery,...product])].filter(i=>!usedOriginal.has(i)).slice(0,v13?5:4):gallery;
  const moodGallery=roleAware?sourcePhotos.map((p,i)=>p.role==='mood'&&p.requiredOriginal?photo(originals[i],'분위기 참고 사진','v4-original'):'').filter(Boolean):[];
  const moodHtml=moodGallery.length?'<section class="v4-trust"><div class="v4-small-title">분위기 연출 참고 · 실제 구성품이 아닙니다</div><div class="v4-original-row">'+moodGallery.join('')+'</div></section>':'';
  const infoHtml=v15?sourcePhotos.filter(p=>p.role==='info').map(p=>'<section class="v4-trust v15-information"><div class="v4-small-title">상품 설명 이미지</div>'+photo(p.data,'창작자가 등록한 상품 설명 이미지','v4-original')+'</section>').join(''):'';
  const galleryRows=v15?actualGallery.map(i=>[i]):v13?Array.from({length:Math.ceil(actualGallery.length/2)},(_,i)=>actualGallery.slice(i*2,i*2+2)): [actualGallery];
  const galleryHtml=actualGallery.length?'<section class="v4-trust"><div class="v4-small-title">실제 상품 확인</div>'+galleryRows.map(row=>'<div class="v4-original-row">'+row.map(i=>photo(originals[i],'실제 상품 사진','v4-original')).join('')+'</div>').join('')+'</section>':'';
  const facts=(result.facts||[]).filter(f=>f&&f.label?.trim()&&f.value?.trim()&&!/배송|운송|택배|shipping/i.test(f.label));
  const purchase=!skillV2&&(result.engineVersion===6||visualRetail)?buildPurchasePanel(facts,projectName):'';
  const specs=facts.length?'<section class="v4-spec"><h2>상품 정보</h2><dl>'+facts.map(f=>'<div><dt>'+escape(f.label)+'</dt><dd>'+escape(f.value)+'</dd></div>').join('')+'</dl></section>':'';
  return '<article class="ppa-page v4-page '+((result.engineVersion??0)>=5?'v5-page '+((result.engineVersion??0)>=6?'v6-page ':'')+(visualRetail?'v7-page ':'')+(enhanced?'v8-page ':'')+(sourceFirst?'v9-page ':'')+(retailEditorial?'v10-page ':'')+(skillV2?'v11-page ':'')+(commercial?'v12-page ':'')+(v13?'v13-page ':'')+patternClass+(profile?' v13-profile-'+profile:'')+(consistent?' v13-consistent':'')+(v15?' v15-quality':'')+(v16?' v16-production':'')+(enhancedProduction?' v16-enhanced v16-category-'+productionCat:'')+' ':'')+'ppa-'+style+' ppa-layout-'+layout+' v4-type-'+typography+' v4-motif-'+motif+'" lang="ko"'+palette+'>'+coverHtml+purchase+sectionHtml+supplemental +(v15?infoHtml:'')+ending+galleryHtml+moodHtml+specs+'<footer class="v4-footer">'+escape(brand)+'</footer></article>';
}


/** Exact evidence is supplied by the server, never invented by the browser.
 * Marketing copy is distinct from factual modules; no made-up measurements,
 * procedures, performance comparison or customer reviews. */
function buildV5Module(section:DetailSection,retail=false,visualRetail=false,commercial=false,variant=''):{kind:string;html:string}|null{
  const kind=section.module||'story';
  const valid=['story','benefits','steps','faq','specs','recommend','sensory','zoom','quote','comparison','factstory','guide','measure'];
  if(!valid.includes(kind))return null;
  const items=(section.evidence||[]).filter(e=>e&&typeof e.label==='string'&&typeof e.value==='string'&&e.value.trim()&&!shipping.test(e.label+' '+e.value)).slice(0,4);
  const title='<h2>'+escape(section.title)+'</h2>';
  const norm=(s:string)=>s.replace(/\s+/g,'').replace(/[.!?。]/g,'');
  const repeatsFact=commercial&&items.some(e=>norm(e.value)===norm(section.body));
  const intro=section.sourceOnly||repeatsFact?'':'<p>'+escape(section.body)+'</p>';
  const label=(item:{label:string})=>escape(item.label);
  const value=(item:{value:string})=>escape(item.value);
  const glyph='<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M15 24l6 6 12-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const base=(visualRetail?'':'<div class="v5-rule"></div>')+title;
  if(!items.length)return {kind:'story',html:base+intro};
  // Presentation variants reuse only the original evidence values. Long entries
  // remain a single column rather than being squeezed into decorative cards.
  if(variant==='spec-sheet')return {kind,html:base+'<dl class="v13-spec-sheet">'+items.map(e=>'<div><dt>'+label(e)+'</dt><dd>'+value(e)+'</dd></div>').join('')+'</dl>'};
  if(variant==='feature-grid'||variant==='feature-list'){
    const details=kind==='recommend'?items.filter(e=>['target_customer','use_case'].includes(e.key)):items;
    if(details.length)return {kind,html:base+intro+'<div class="v13-feature-'+(variant==='feature-grid'&&details.length>=2&&details.every(e=>e.value.length<=55&&!e.value.includes('\n'))?'grid':'list')+'">'+details.map(e=>'<div><h3>'+label(e)+'</h3><p>'+value(e)+'</p></div>').join('')+'</div>'};
  }
  if(variant==='guide-panel'&&kind==='guide')return {kind,html:base+'<div class="v13-guide-panel">'+items.map(e=>'<div><h3>'+label(e)+'</h3><p>'+value(e)+'</p></div>').join('')+'</div>'};
  if(kind==='factstory'||kind==='guide'){
    const cards=items.map(e=>'<div class="v6-source-item"><h3>'+label(e)+'</h3><p>'+value(e)+'</p></div>').join('');
    return {kind,html:base+'<div class="v6-source-list">'+cards+'</div>'};
  }
  if(kind==='measure'){
    const cards=items.map(e=>'<div class="v6-metric'+(e.key==='dimensions'&&e.value.length<=24?' v6-metric-large':'')+'"><span>'+label(e)+'</span><strong>'+value(e)+'</strong></div>').join('');
    return {kind,html:base+'<div class="v6-metric-grid">'+cards+'</div>'};
  }
  if(visualRetail&&['benefits','comparison','recommend','specs','measure'].includes(kind)){
    const details=items.filter(e=>kind!=='recommend'||['target_customer','use_case'].includes(e.key));
    return {kind,html:title+(details.length?(commercial?intro:'')+'<div class="v7-feature-list">'+details.map(e=>'<div><span>'+label(e)+'</span><strong>'+value(e)+'</strong></div>').join('')+'</div>':intro)};
  }
  if(kind==='benefits'||kind==='comparison'){
    const cards=items.map(e=>'<div class="v5-feature">'+glyph+'<h3>'+label(e)+'</h3><p>'+value(e)+'</p></div>').join('');
    return {kind,html:base+intro+'<div class="v5-feature-grid">'+cards+'</div>'};
  }
  if(kind==='steps'){
    // Only creator-entered usage instructions; numbered steps require explicit
    // numbered input. Do not extrapolate a sequence from one sentence.
    const source=items.filter(e=>e.key==='usage_instructions');
    if(!source.length)return {kind:'story',html:base+intro};
    const lines=source[0].value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const numbered=lines.length>1&&lines.every(x=>/^\d+[.)]\s*/.test(x));
    const steps=numbered?lines.slice(0,6).map(x=>x.replace(/^\d+[.)]\s*/,'')):[source[0].value];
    return {kind,html:base+(commercial?intro:'')+'<div class="v5-step-list">'+steps.map((step,i)=>'<div>'+(numbered?'<span>'+String(i+1).padStart(2,'0')+'</span>':'')+'<p>'+escape(step)+'</p></div>').join('')+'</div>'};
  }
  if(kind==='faq'){
    const questions:Record<string,string>={material:'어떤 소재로 만들었나요?',product_contents:'제품 구성은 어떻게 되나요?',dimensions:'크기와 규격은 어떻게 되나요?',usage_instructions:'어떻게 사용하거나 관리하나요?',target_customer:'어떤 분께 적합한가요?',use_case:'어떤 상황에서 사용할 수 있나요?',differentiation:'어떤 특징이 있나요?',creative_intent:'어떤 의도로 제작했나요?',project_description:'어떤 상품인가요?',slogan:'브랜드가 전하는 메시지는 무엇인가요?'};
    return {kind,html:base+(commercial?intro:'')+'<div class="v5-faq-list">'+items.map(e=>'<div><h3><span>Q</span>'+escape(questions[e.key]||e.label)+'</h3><p>'+value(e)+'</p></div>').join('')+'</div>'};
  }
  if(kind==='specs')return {kind,html:base+'<dl class="v5-fact-list">'+items.map(e=>'<div><dt>'+label(e)+'</dt><dd>'+value(e)+'</dd></div>').join('')+'</dl>'};
  if(kind==='recommend'){
    const source=items.filter(e=>['target_customer','use_case'].includes(e.key));
    if(!source.length)return {kind:'story',html:base+intro};
    return {kind,html:base+'<div class="v5-recommend-list">'+source.map(e=>'<div>'+glyph+'<div><h3>'+label(e)+'</h3><p>'+value(e)+'</p></div></div>').join('')+'</div>'};
  }
  if(kind==='quote')return {kind,html:(visualRetail?'':'<div class="v5-quote-mark" aria-hidden="true">“</div>')+title+intro};
  if(retail&&kind==='sensory'){
    const sensory=items.filter(e=>/향|노트|풍미|맛|제형|질감|원료|성분/.test(e.label));
    return {kind,html:'<div class="v6-sensory-title">'+title+'</div>'+intro+(sensory.length?'<div class="v6-sensory-facts">'+sensory.map(e=>'<div><span>'+label(e)+'</span><strong>'+value(e)+'</strong></div>').join('')+'</div>':'')};
  }
  if(retail&&kind==='zoom'){
    const visible=items.filter(e=>['dimensions','material','product_contents'].includes(e.key));
    return {kind,html:base+intro+(visible.length?'<div class="v6-detail-facts">'+visible.map(e=>'<div><span>'+label(e)+'</span><strong>'+value(e)+'</strong></div>').join('')+'</div>':'')};
  }
  if(kind==='sensory')return {kind,html:'<div class="v5-sensory-mark" aria-hidden="true"><i></i><i></i><i></i></div>'+title+intro};
  if(kind==='zoom')return {kind,html:'<div class="v5-detail-mark" aria-hidden="true"><span>+</span><span></span></div>'+title+intro};
  return {kind:'story',html:base+intro};
}

/** A real product purchase summary. No fake discount, CTA button, review or
 * scarcity counter. All facts are creator-entered and server-supplied. */
function buildPurchasePanel(facts:{label:string;value:string}[],fallback:string):string{
  const get=(label:string)=>facts.find(f=>f.label===label)?.value?.trim()||'';
  const product=get('제품명')||fallback;
  const price=get('판매 가격');
  const size=get('크기·규격');
  const contents=get('제품 구성')||get('구성');
  if(!price&&!size&&!contents)return '';
  const name='<div class="v6-purchase-name">'+escape(product)+'</div>';
  const specs=[size?'<div><span>크기 · 규격</span><strong>'+escape(size)+'</strong></div>':'',contents?'<div><span>제품 구성</span><strong>'+escape(contents)+'</strong></div>':''].join('');
  return '<section class="v6-purchase">'+name+(price?'<div class="v6-price"><span>판매 가격</span><strong>'+escape(price)+'</strong></div>':'')+
    (specs?'<div class="v6-purchase-specs">'+specs+'</div>':'')+'</section>';
}
