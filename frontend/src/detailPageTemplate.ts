import type { DetailDraft } from './detailPageApi';

/**
 * AX adaptation of Product-Page-Automation's section renderer:
 * photo-count-aware hero, summary cards, detailed photo area, facts and theme.
 * No third-party assets, Python runtime, Markdown parser or education content.
 */
export const DETAIL_PAGE_WIDTH = 670;

const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c] || c));
const safePhoto = (value: string) => /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
const image = (src: string, label: string) => '<img src="' + escape(src) + '" alt="' + escape(label) + '" />';
const count = (i: number) => String(i + 1).padStart(2, '0');

export function buildDetailPageHtml(draft: DetailDraft, projectName: string): string {
  const result = draft.result;
  if (!result) throw new Error('상세페이지 문구를 먼저 생성해주세요.');
  const photos = draft.photos.filter(p => p && safePhoto(p.data)).map(p => p.data);
  if (!photos.length) throw new Error('상품 사진이 필요해요.');
  const style = ['minimal','warm','premium'].includes(draft.style) ? draft.style : 'minimal';
  const brand = result.brandName?.trim() || projectName || '상품 소개';
  const facts = (result.facts || []).filter(f => f && f.label?.trim() && f.value?.trim());
  const sections = result.sections.filter(s => s && s.title?.trim() && s.body?.trim());
  const price = facts.find(f => f.label === '판매 가격');
  const badges = facts.filter(f => ['소재','크기·규격','구성','제품 구성'].includes(f.label)).slice(0,3);
  const heroPhotos = '<div class="ppa-hero-photos ' + (photos.length > 1 ? 'ppa-duo' : 'ppa-solo') + '">' +
    '<div class="ppa-hero-main">' + image(photos[0], '대표 상품 사진') + '</div>' +
    (photos.length > 1 ? '<div class="ppa-hero-extra">' + image(photos[1], '상품 상세 사진') + '</div>' : '') +
    '</div>';
  const summary = badges.length ? '<section class="ppa-summary"><div class="ppa-kicker">AT A GLANCE</div>' +
    '<div class="ppa-summary-grid">' + badges.map(f => '<div class="ppa-summary-card"><span>' +
    escape(f.label) + '</span><strong>' + escape(f.value) + '</strong></div>').join('') + '</div></section>' : '';
  // A photo is used as an illustration at most once outside the hero.
  // Text-only sections stay text-only instead of copying the same photo everywhere.
  const used = new Set<number>(photos.length > 1 ? [0,1] : [0]);
  const story = sections.map((section,i) => {
    const slot = Number(section.imageSlot);
    const candidate = Number.isInteger(slot) && slot >= 0 && slot < photos.length && !used.has(slot)
      ? slot : photos.findIndex((_,k) => !used.has(k));
    const withPhoto = candidate >= 0;
    if (withPhoto) used.add(candidate);
    return '<section class="ppa-story ' + (withPhoto ? 'ppa-with-photo' : 'ppa-text-' + (i%2)) + '">' +
      '<div class="ppa-story-copy"><div class="ppa-index">' + count(i) + ' / PRODUCT STORY</div>' +
      '<h2>' + escape(section.title) + '</h2><p>' + escape(section.body) + '</p></div>' +
      (withPhoto ? '<div class="ppa-story-photo">' + image(photos[candidate], '제품 사진') + '</div>' : '') +
      '</section>';
  }).join('');
  const gallery = photos.some((_,i)=>!used.has(i)) ?
    '<section class="ppa-gallery"><div class="ppa-kicker">PRODUCT GALLERY</div><h2>상품의 실제 모습</h2><div class="ppa-gallery-grid">' +
    photos.map((p,i)=>used.has(i)?'':'<div>'+image(p,'제품 사진')+'</div>').join('')+'</div></section>' : '';
  const spec = facts.length ? '<section class="ppa-spec"><div class="ppa-kicker">PRODUCT INFORMATION</div>' +
    '<h2>구매 전 확인할 상품 정보</h2><dl>' +
    facts.map(f => '<div><dt>' + escape(f.label) + '</dt><dd>' + escape(f.value) + '</dd></div>').join('') +
    '</dl></section>' : '';
  return '<article class="ppa-page ppa-' + style + '" lang="ko">' +
    '<header class="ppa-hero"><div class="ppa-masthead"><span>' + escape(brand) +
    '</span><span>PRODUCT COLLECTION</span></div>' + heroPhotos +
    '<div class="ppa-hero-copy"><div class="ppa-kicker">PRODUCT INTRODUCTION</div><h1>' +
    escape(result.headline) + '</h1><p>' + escape(result.subheading) + '</p>' +
    (price ? '<div class="ppa-price"><span>판매 가격</span><strong>' + escape(price.value) + '</strong></div>' : '') +
    '</div></header>' + summary +
    (story ? '<div class="ppa-story-heading"><div class="ppa-kicker">DISCOVER THE DETAILS</div><h2>상품을 더 자세히 만나보세요</h2></div><div class="ppa-stories">' + story + '</div>' : '') +
    gallery + spec + '<footer class="ppa-footer"><strong>' + escape(brand) +
    '</strong><p>상품 정보 및 구매 조건은 판매처에서 확인해 주세요.</p></footer></article>';
}
