import type { DetailDraft } from './detailPageApi';
import { buildDetailPageHtml, DETAIL_PAGE_WIDTH } from './detailPageTemplate';
import templateCss from './detailPageTemplate.css?raw';

/**
 * Like the original capture.py, first lay out a fixed 670px HTML page.
 * In AX Studio the existing browser performs the rasterization instead of
 * starting a Python/Playwright subprocess on the Spring Boot server.
 * All image URLs are validated inline data URLs. No network or HTML from AI.
 */
export async function renderDetailPageParts(draft: DetailDraft, project: string, splitCover=false, format:'png'|'svg'='png'): Promise<string[]> {
  const markup = buildDetailPageHtml(draft, project);
  const width = DETAIL_PAGE_WIDTH;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:'+width+'px;pointer-events:none;';
  host.setAttribute('aria-hidden','true');
  const shadow = host.attachShadow({mode:'open'});
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'width:'+width+'px;margin:0;padding:0;';
  const style = document.createElement('style');
  style.textContent = templateCss;
  wrapper.appendChild(style);
  const page = document.createElement('div');
  page.innerHTML = markup;
  wrapper.appendChild(page);
  shadow.appendChild(wrapper);
  document.body.appendChild(host);
  try {
    await Promise.all(Array.from(page.querySelectorAll('img')).map(img=>img.decode()));
    if (document.fonts?.ready) await document.fonts.ready;
    // Match the two original-photo widths to their intrinsic ratios, not fixed boxes.
    for(const row of page.querySelectorAll<HTMLElement>('.v4-original-row:not(.v13-consistent .v4-original-row)')) {
      const figures=Array.from(row.querySelectorAll<HTMLElement>('figure'));
      if(figures.length===2) for(const figure of figures) {
        const img=figure.querySelector('img')!;
        figure.style.flex=String(img.naturalWidth/img.naturalHeight)+' 1 0px';
      }
    }
    // A provider may ignore the requested aspect ratio or copy-safe zone.
    // Never squeeze copy on top of a short photo: fall back to a separate panel.
    for(const board of page.querySelectorAll<HTMLElement>('.v4-overlay')) {
      const picture=board.querySelector('figure');
      const copy=board.querySelector('.v4-copy');
      if(!picture||!copy||picture.getBoundingClientRect().height<330||
          copy.getBoundingClientRect().height>picture.getBoundingClientRect().height*.52) board.classList.add('v4-overflow');
    }
    // Fail export if an image has been squeezed into a padded fixed-height box.
    // Validate the measured DOM rather than relying only on stylesheet text.
    for (const image of page.querySelectorAll<HTMLImageElement>('img')) {
      const rect=image.getBoundingClientRect();
      const frame=image.parentElement?.getBoundingClientRect();
      const expected=rect.width*image.naturalHeight/image.naturalWidth;
      const consistent=Boolean(image.closest('.v13-consistent')&&image.parentElement?.matches('.v4-visual,.v4-original'));
      if(consistent){
        const fit=window.getComputedStyle(image).objectFit;
        if(!image.naturalWidth||!image.naturalHeight||!frame||rect.width<1||rect.width>width+1||fit!=='contain'||
          Math.abs(rect.width-frame.width)>2||Math.abs(rect.height-frame.height)>2||Math.abs(frame.height-frame.width*.75)>2)
          throw new Error('공통 사진 프레임 검수에 실패했어요.');
        continue;
      }
      if (!image.naturalWidth || !image.naturalHeight || rect.width<1 || !frame ||
          Math.abs(rect.height-expected)>2 || Math.abs(frame.height-rect.height)>2 ||
          Math.abs(frame.width-rect.width)>2 || rect.width>width+1) {
        throw new Error('사진 비율 또는 이미지 여백 검수에 실패했어요. 다른 사진으로 다시 시도해주세요.');
      }
    }
    const mainFrames=Array.from(page.querySelectorAll<HTMLElement>('.v13-consistent .v4-board>.v4-visual'));
    if(mainFrames.some(frame=>Math.abs(frame.getBoundingClientRect().width-(width-76))>2))throw new Error('사진 너비 일관성 검수에 실패했어요.');
    const naturalFrames=Array.from(page.querySelectorAll<HTMLElement>('.v15-quality:not(.v16-production) .v4-board>.v4-visual,.v15-quality:not(.v16-production) .v4-original-row>.v4-original,.v15-quality:not(.v16-production) .v15-information>.v4-original'));
    if(naturalFrames.some(frame=>Math.abs(frame.getBoundingClientRect().width-(width-76))>2))throw new Error('V15 이미지 너비 또는 정렬 검수에 실패했어요.');
    // V16 deliberately uses full-width campaign photographs and inset detail studies.
    for(const frame of page.querySelectorAll<HTMLElement>('.v16-production .v4-board>.v4-visual')) {
      const board=frame.parentElement!;
      const expected=board.classList.contains('v16-full-bleed')?width:width-64;
      if(Math.abs(frame.getBoundingClientRect().width-expected)>2)
        throw new Error('사진의 계획 너비 또는 정렬을 확인해주세요.');
    }
    const height = Math.ceil(wrapper.getBoundingClientRect().height);
    if (!Number.isFinite(height) || height<=0 || height>48_000)
      throw new Error('상세페이지가 너무 길어요. 상품 정보를 줄여주세요.');
    // A full 1340px canvas can exceed browser dimension/memory limits. Split
    // at artboard boundaries, never through text or the middle of a photograph.
    if(height<=6500&&!splitCover)return [await rasterizeDetail(wrapper,width,height,format)];
    const article=page.querySelector<HTMLElement>('article');
    if(!article)throw new Error('상세페이지 지면을 찾을 수 없어요.');
    const groups:HTMLElement[][]=[];
    let current:HTMLElement[]=[];
    let measured=0;
    for(const child of Array.from(article.children) as HTMLElement[]){
      const box=child.getBoundingClientRect();
      const style=window.getComputedStyle(child);
      const size=box.height+parseFloat(style.marginTop||'0')+parseFloat(style.marginBottom||'0');
      if(size>6500)throw new Error('한 지면이 너무 길어요. 상품 문구나 사진을 줄여주세요.');
      if(current.length&&measured+size>4800){groups.push(current);current=[];measured=0;}
      current.push(child);measured+=size;
      // The first artboard is a standalone PNG when an animated product clip follows it.
      if(splitCover&&child===article.firstElementChild){groups.push(current);current=[];measured=0;}
    }
    if(current.length)groups.push(current);
    const parts:string[]=[];
    const original=article.cloneNode(false) as HTMLElement;
    for(const group of groups){
      const part=original.cloneNode(false) as HTMLElement;
      group.forEach(child=>part.appendChild(child.cloneNode(true)));
      page.replaceChildren(part);
      await Promise.all(Array.from(part.querySelectorAll('img')).map(img=>img.decode()));
      const partHeight=Math.ceil(wrapper.getBoundingClientRect().height);
      if(partHeight<=0||partHeight>6500)throw new Error('분할 이미지의 길이가 너무 길어요.');
      parts.push(await rasterizeDetail(wrapper,width,partHeight,format));
    }
    return parts;
  } finally {
    host.remove();
  }
}

async function rasterizeDetail(wrapper:HTMLElement,width:number,height:number,format:'png'|'svg'):Promise<string>{
  const xhtml=new XMLSerializer().serializeToString(wrapper);
  // Rasterize directly at 2x resolution instead of upscaling a 670px SVG bitmap.
  const pixelRatio=format==='png'?2:1;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(width*pixelRatio)+'" height="'+(height*pixelRatio)+'" viewBox="0 0 '+width+' '+height+'">'+
    '<foreignObject width="100%" height="100%">'+xhtml+'</foreignObject></svg>';
  const svgUrl='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  if(format==='svg')return svgUrl;
  const image=new Image();image.src=svgUrl;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('PNG 변환 기능을 사용할 수 없어요.');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const png=canvas.toDataURL('image/png');
  canvas.width=1;canvas.height=1;
  if(!png.startsWith('data:image/png;base64,'))throw new Error('PNG 생성에 실패했어요.');
  return png;
}

/** Review the actual exported pixels, not HTML or the original text brief. */
export async function detailReviewSlices(png:string):Promise<string[]>{
  const image=new Image();image.src=png;await image.decode();
  const width=Math.min(1340,image.naturalWidth);
  const count=Math.min(4,Math.max(1,Math.ceil(image.naturalHeight/image.naturalWidth)));
  const result:string[]=[];
  for(let i=0;i<count;i++){
    const top=Math.floor(image.naturalHeight*i/count);
    const end=Math.floor(image.naturalHeight*(i+1)/count);
    const canvas=document.createElement('canvas');
    const scale=Math.min(width/image.naturalWidth,1400/(end-top));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round((end-top)*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('검수 이미지를 만들지 못했어요.');
    ctx.drawImage(image,0,top,image.naturalWidth,end-top,0,0,canvas.width,canvas.height);
    let data='';
    for(const quality of [.94,.90,.86,.82]){
      data=canvas.toDataURL('image/jpeg',quality);
      if(data.length<=1_000_000)break;
    }
    if(data.length>1_000_000)throw new Error('검수 이미지가 너무 커요.');
    result.push(data);
  }
  return result;
}
