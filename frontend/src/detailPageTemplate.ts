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
export function buildDetailPageHtml(draft: DetailDraft, projectName: string): string {
  const result = draft.result;
  if (!result) throw new Error('상세페이지 문구를 먼저 생성해주세요.');
  const photos = draft.photos.filter(p => p && safePhoto(p.data)).slice(0,5).map(p => p.data);
  if (!photos.length) throw new Error('상품 사진이 필요해요.');
  const style = ['minimal','warm','premium'].includes(draft.style) ? draft.style : 'minimal';
  const layout = resolveDetailLayout(draft);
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
  if (layout === 'gallery' && photos.length > 1) {
    heroPhotos = '<div class="ppa-hero-mosaic"><div class="ppa-mosaic-primary">'+shot(0,'대표 상품 사진')+'</div>'+
      '<div class="ppa-mosaic-side">'+photos.slice(1,3).map((_,i)=>'<div>'+shot(i+1)+'</div>').join('')+'</div></div>';
  } else if (layout === 'editorial' && photos.length > 1) {
    heroPhotos = '<div class="ppa-hero-photos ppa-duo"><div class="ppa-hero-main">'+shot(0,'대표 상품 사진')+
      '</div><div class="ppa-hero-extra">'+shot(1,'상품 상세 사진')+'</div></div>';
  } else {
    heroPhotos = '<div class="ppa-hero-photos ppa-solo"><div class="ppa-hero-main">'+shot(0,'대표 상품 사진')+'</div></div>';
  }
  const summary = badges.length ? '<section class="ppa-summary"><div class="ppa-kicker">한눈에 보는 상품 정보</div>'+
    '<div class="ppa-summary-grid">'+badges.map(f=>'<div class="ppa-summary-card"><span>'+
      escape(f.label)+'</span><strong>'+escape(f.value)+'</strong></div>').join('')+'</div></section>' : '';
  const storyCards = sections.map((section,i)=>{
    const slot=Number(section.imageSlot);
    // Don't use a random photo to illustrate a claim or reuse a photo.
    const candidate = Number.isInteger(slot)&&slot>=0&&slot<photos.length&&!used.has(slot) ? slot : -1;
    const withPhoto = candidate>=0 && (layout==='photo'||layout==='editorial');
    const text = '<div class="ppa-story-copy"><div class="ppa-index">'+count(i)+'</div><h2>'+
      escape(section.title)+'</h2><p>'+escape(section.body)+'</p></div>';
    return '<section class="ppa-story '+(withPhoto?'ppa-with-photo ppa-alt-'+(i%2):'ppa-text-'+(i%2))+'">'+text+
      (withPhoto?'<div class="ppa-story-photo">'+shot(candidate)+'</div>':'')+'</section>';
  }).join('');
  const story = storyCards ? '<section class="ppa-story-group"><div class="ppa-story-heading"><div class="ppa-kicker">'+
    (layout==='editorial'?'ABOUT THE PRODUCT':'PRODUCT POINTS')+'</div><h2>'+
    (layout==='editorial'?'상품에 담긴 이야기':'이 상품의 매력')+'</h2></div><div class="ppa-stories">'+storyCards+'</div></section>' : '';
  const remaining = photos.map((p,i)=>used.has(i)?'':'<div>'+shot(i)+'</div>').filter(Boolean);
  const gallery = remaining.length ? '<section class="ppa-gallery"><div class="ppa-kicker">PRODUCT GALLERY</div>'+
    '<h2>상품의 실제 모습</h2><div class="ppa-gallery-grid ppa-gallery-'+remaining.length+'">'+remaining.join('')+'</div></section>' : '';
  const spec = facts.length ? '<section class="ppa-spec"><div class="ppa-kicker">PRODUCT INFORMATION</div>'+
    '<h2>상품 정보</h2><dl>'+facts.map(f=>'<div><dt>'+escape(f.label)+'</dt><dd>'+escape(f.value)+'</dd></div>').join('')+'</dl></section>' : '';
  // Each composition changes both the order of sections and the structure of the hero.
  const hero = '<header class="ppa-hero">'+masthead+
    (layout==='editorial'||layout==='feature'?heroCopy+heroPhotos:heroPhotos+heroCopy)+'</header>';
  const main = layout==='gallery' ? gallery+summary+story : layout==='feature' ? story+gallery+summary : summary+story+gallery;
  return '<article class="ppa-page ppa-'+style+' ppa-layout-'+layout+'" lang="ko">'+hero+main+spec+
    '<footer class="ppa-footer"><strong>'+escape(brand)+'</strong></footer></article>';
}
