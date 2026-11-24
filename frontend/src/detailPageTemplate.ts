import type { DetailDraft, DetailLayout } from './detailPageApi';

/** Original AX templates inspired by photo-led ecommerce product pages.
 * AI chooses only a validated composition enum, not executable HTML/CSS.
 */
export const DETAIL_PAGE_WIDTH = 670;
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c] || c));
const safePhoto = (value: string) => /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
const image = (src: string, label: string) => '<img src="' + escape(src) + '" alt="' + escape(label) + '" />';
const count = (i: number) => String(i + 1).padStart(2, '0');
const layouts = ['photo','editorial','feature','gallery'] as const;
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
export function buildDetailPageHtml(draft: DetailDraft, projectName: string): string {
  const result = draft.result;
  if (!result) throw new Error('상세페이지 문구를 먼저 생성해주세요.');
  const photos = draft.photos.filter(p => p && safePhoto(p.data)).slice(0,5).map(p => p.data);
  if (!photos.length) throw new Error('상품 사진이 필요해요.');
  const style = ['minimal','warm','premium'].includes(draft.style) ? draft.style : 'minimal';
  const layout = resolveDetailLayout(draft);
  const plan = result.design && (!draft.layout || draft.layout==='auto'||draft.layout===result.layout) ? result.design : undefined;
  const primary = plan && Number.isInteger(plan.heroSlot) && plan.heroSlot>=0 && plan.heroSlot<photos.length ? plan.heroSlot : 0;
  const alternate = photos.findIndex((_,i)=>i!==primary);
  const heroMode = plan && ['wide','split','poster'].includes(plan.heroMode) ? plan.heroMode : '';
  let palette = '';
  if (plan && color(plan.paper) && color(plan.ink) && color(plan.accent) && contrast(plan.paper,plan.ink)>=4.5) {
    const accent=contrast(plan.paper,plan.accent)>=4.5?plan.accent:plan.ink;
    palette=' style="--paper:'+plan.paper+';--ink:'+plan.ink+';--accent:'+accent+
      ';--muted:'+blend(plan.ink,plan.paper,.22)+';--panel:'+blend(plan.paper,plan.ink,.055)+
      ';--line:'+blend(plan.paper,plan.ink,.18)+';--photo:'+blend(plan.paper,plan.ink,.075)+'"';
  }
  const campaign = (result.campaignImages||[]).filter(a=>a && safePhoto(a.data));
  const heroAsset = campaign.find(a=>a.role==='hero');
  const storyAsset = campaign.find(a=>a.role==='story');
  const brand = result.brandName?.trim() || projectName || '상품 소개';
  // Also suppress shipping fees from versions created before this change.
  const facts = (result.facts || []).filter(f => f && f.label?.trim() && f.value?.trim() &&
    !/배송|운송|택배|shipping/i.test(f.label));
  const sections = result.sections.filter(s => s && s.title?.trim() && s.body?.trim() &&
    !/배송비|택배비|운송비|배송 안내|shipping fee/i.test(s.title+' '+s.body)).slice(0,5);
  const badges = facts.filter(f => ['소재','크기·규격','구성','제품 구성'].includes(f.label) && f.value.length<=45).slice(0,3);
  const used = new Set<number>();
  const shot = (i:number, label='상품 사진') => {
    used.add(i);
    return image(photos[i],label);
  };
  const masthead = '<div class="ppa-masthead"><span>'+escape(brand)+'</span><span>PRODUCT COLLECTION</span></div>';
  const heroCopy = '<div class="ppa-hero-copy"><h1>'+escape(result.headline)+'</h1>'+
    (result.subheading?.trim()?'<p>'+escape(result.subheading)+'</p>':'')+'</div>';
  let heroPhotos: string;
  if (heroAsset) {
    heroPhotos = '<figure class="ppa-campaign-hero">'+image(heroAsset.data,'AI 연출 대표 상품 사진')+
      '<figcaption>AI 연출 이미지</figcaption></figure>';
  } else if (!heroMode && layout === 'gallery' && photos.length > 1) {
    heroPhotos = '<div class="ppa-hero-mosaic"><div class="ppa-mosaic-primary">'+shot(primary,'대표 상품 사진')+'</div>'+
      '<div class="ppa-mosaic-side">'+photos.slice(1,3).map((_,i)=>'<div>'+shot(i+1)+'</div>').join('')+'</div></div>';
  } else if (!heroMode && layout === 'editorial' && photos.length > 1) {
    heroPhotos = '<div class="ppa-hero-photos ppa-duo"><div class="ppa-hero-main">'+shot(primary,'대표 상품 사진')+
      '</div><div class="ppa-hero-extra">'+shot(alternate,'상품 상세 사진')+'</div></div>';
  } else {
    heroPhotos = '<div class="ppa-hero-photos ppa-solo"><div class="ppa-hero-main">'+shot(primary,'대표 상품 사진')+'</div></div>';
  }
  const summary = badges.length ? '<section class="ppa-summary"><div class="ppa-kicker">한눈에 보는 상품 정보</div>'+
    '<div class="ppa-summary-grid">'+badges.map(f=>'<div class="ppa-summary-card"><span>'+
      escape(f.label)+'</span><strong>'+escape(f.value)+'</strong></div>').join('')+'</div></section>' : '';
  const storyCards = sections.map((section,i)=>{
    const slot=Number(section.imageSlot);
    // Don't use a random photo to illustrate a claim or reuse a photo.
    const candidate = Number.isInteger(slot)&&slot>=0&&slot<photos.length&&!used.has(slot) ? slot : -1;
    const presentation = plan && ['full','split','quote','point'].includes(section.presentation||'') ? section.presentation : undefined;
    const withPhoto = candidate>=0 && (presentation ? presentation==='full'||presentation==='split' : layout==='photo'||layout==='editorial');
    const text = '<div class="ppa-story-copy"><div class="ppa-index">'+count(i)+'</div><h2>'+
      escape(section.title)+'</h2><p>'+escape(section.body)+'</p></div>';
    return '<section class="ppa-story '+(presentation?'ppa-block-'+presentation+' ':'')+(withPhoto?'ppa-with-photo ppa-alt-'+(i%2):'ppa-text-'+(i%2))+'">'+text+
      (withPhoto?'<div class="ppa-story-photo">'+shot(candidate)+'</div>':'')+'</section>';
  }).join('');
  const story = storyCards ? '<section class="ppa-story-group"><div class="ppa-story-heading"><div class="ppa-kicker">'+
    (layout==='editorial'?'ABOUT THE PRODUCT':'PRODUCT POINTS')+'</div><h2>'+
    (layout==='editorial'?'상품에 담긴 이야기':'이 상품의 매력')+'</h2></div><div class="ppa-stories">'+storyCards+'</div></section>' : '';
  const campaignStory = storyAsset ? '<figure class="ppa-campaign-story">'+image(storyAsset.data,'AI 연출 상품 사진')+
    '<figcaption>AI 연출 이미지</figcaption></figure>' : '';
  const remaining = photos.map((p,i)=>used.has(i)?'':'<div>'+shot(i)+'</div>').filter(Boolean);
  const gallery = remaining.length ? '<section class="ppa-gallery"><div class="ppa-kicker">PRODUCT GALLERY</div>'+
    '<h2>상품의 실제 모습</h2><div class="ppa-gallery-grid ppa-gallery-'+remaining.length+'">'+remaining.join('')+'</div></section>' : '';
  const spec = facts.length ? '<section class="ppa-spec"><div class="ppa-kicker">PRODUCT INFORMATION</div>'+
    '<h2>상품 정보</h2><dl>'+facts.map(f=>'<div><dt>'+escape(f.label)+'</dt><dd>'+escape(f.value)+'</dd></div>').join('')+'</dl></section>' : '';
  // Each composition changes both the order of sections and the structure of the hero.
  const hero = '<header class="ppa-hero">'+masthead+(heroAsset ? '<div class="ppa-campaign-intro">'+
    (layout==='editorial'||layout==='feature'?heroCopy+heroPhotos:heroPhotos+heroCopy)+'</div>' : heroMode?'<div class="ppa-ai-hero ppa-hero-'+heroMode+'">'+(heroMode==='poster'?heroCopy+heroPhotos:heroPhotos+heroCopy)+'</div>':(layout==='editorial'||layout==='feature'?heroCopy+heroPhotos:heroPhotos+heroCopy))+'</header>';
  const main = layout==='gallery' ? gallery+campaignStory+story+summary : layout==='feature' ? story+campaignStory+gallery+summary : summary+campaignStory+story+gallery;
  return '<article class="ppa-page ppa-'+style+' ppa-layout-'+layout+(plan?' ppa-ai-directed':'')+(campaign.length?' ppa-campaign-page':'')+'" lang="ko"'+palette+'>'+hero+main+spec+
    '<footer class="ppa-footer"><strong>'+escape(brand)+'</strong></footer></article>';
}
