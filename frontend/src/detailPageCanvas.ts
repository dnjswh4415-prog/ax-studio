import type { DetailCopy, DetailDraft, DetailStyle } from './detailPageApi';

type Theme = {
  paper: string; ink: string; muted: string; accent: string;
  panel: string; border: string; photoBackdrop: string;
};
const palettes: Record<DetailStyle, Theme> = {
  minimal: {
    paper:'#faf9f6',ink:'#252725',muted:'#686b67',accent:'#7a503c',
    panel:'#f0eee9',border:'#d8d5cd',photoBackdrop:'#eee9e2',
  },
  warm: {
    paper:'#fff8f0',ink:'#50382d',muted:'#837166',accent:'#a95b43',
    panel:'#f2e5d6',border:'#dfc6b2',photoBackdrop:'#edddca',
  },
  premium: {
    paper:'#252525',ink:'#f8f4ea',muted:'#c9bfb1',accent:'#d8bd8a',
    panel:'#373530',border:'#716a5c',photoBackdrop:'#44423e',
  },
};
const W = 900;
const EDGE = 66;
const CONTENT = W - EDGE * 2;
const FONT = '"Noto Sans KR", "Malgun Gothic", sans-serif';

type TextStyle = { size:number; weight:number; lineHeight:number; color:string };
type Block = { top:number; height:number; variant:0|1|2; index:number };

function setFont(ctx:CanvasRenderingContext2D, style:TextStyle) {
  ctx.font = String(style.weight) + ' ' + style.size + 'px ' + FONT;
  ctx.textBaseline = 'top';
}
function textLines(ctx:CanvasRenderingContext2D, value:string,
  maxWidth:number, style:TextStyle):string[] {
  setFont(ctx, style);
  const lines:string[] = [];
  for (const paragraph of (value || '').split(/\r?\n/)) {
    if (!paragraph.trim()) { lines.push(''); continue; }
    let line = '';
    for (const piece of paragraph.split(/(\s+)/)) {
      if (!piece) continue;
      if (ctx.measureText(line + piece).width <= maxWidth) {
        line += piece;
        continue;
      }
      if (line.trim()) lines.push(line.trim());
      line = piece.trimStart();
      while (line && ctx.measureText(line).width > maxWidth) {
        let chunk = '';
        for (const char of line) {
          if (chunk && ctx.measureText(chunk + char).width > maxWidth) break;
          chunk += char;
        }
        if (!chunk) break;
        lines.push(chunk);
        line = line.slice(chunk.length);
      }
    }
    if (line.trim()) lines.push(line.trim());
  }
  return lines.length ? lines : [''];
}
function measureTextBlock(ctx:CanvasRenderingContext2D,
  value:string, maxWidth:number, style:TextStyle):number {
  return textLines(ctx, value, maxWidth, style).length * style.lineHeight;
}
function drawText(ctx:CanvasRenderingContext2D,
  value:string,x:number,y:number,maxWidth:number,style:TextStyle):number {
  setFont(ctx,style);
  ctx.fillStyle=style.color;
  const lines=textLines(ctx,value,maxWidth,style);
  lines.forEach((line,i)=>ctx.fillText(line,x,y + i*style.lineHeight));
  return y+lines.length*style.lineHeight;
}
function solidRounded(ctx:CanvasRenderingContext2D,
  x:number,y:number,w:number,h:number,r:number,color:string) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle=color;
  ctx.fill();
}
function photo(ctx:CanvasRenderingContext2D,img:HTMLImageElement,
  x:number,y:number,w:number,h:number,r:number,background:string,
  mode:'contain'|'cover'='contain') {
  solidRounded(ctx,x,y,w,h,r,background);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.clip();
  const scale=mode==='contain'
    ?Math.min(w/img.naturalWidth,h/img.naturalHeight)
    :Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
  ctx.restore();
}
function openPhoto(value:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('상세페이지 사진을 불러오지 못했어요.'));
    img.src=value;
  });
}
function brandLabel(copy:DetailCopy,project:string):string {
  return copy.brandName?.trim() || project || 'PRODUCT COLLECTION';
}

/**
 * A structured long-form ecommerce page, not repeated identically sized cards.
 * It preserves product photography and uses actual project specifications.
 * Every paragraph is measured before canvas allocation to avoid clipped text.
 */
export async function renderDetailPagePng(draft:DetailDraft,project:string):Promise<string> {
  if (!draft.result || !draft.photos?.length)
    throw new Error('상품 사진과 생성된 상세페이지가 필요해요.');
  if (document.fonts?.ready) await document.fonts.ready;
  const copy=draft.result;
  const imgs=await Promise.all(draft.photos.map(p=>openPhoto(p.data)));
  const theme=palettes[draft.style] || palettes.minimal;
  const scratch=document.createElement('canvas').getContext('2d');
  if (!scratch) throw new Error('상세페이지 이미지 생성 기능을 사용할 수 없어요.');

  const headline:TextStyle={size:52,weight:750,lineHeight:70,color:theme.ink};
  const subhead:TextStyle={size:23,weight:400,lineHeight:39,color:theme.muted};
  const sectionTitle:TextStyle={size:34,weight:750,lineHeight:49,color:theme.ink};
  const sectionBody:TextStyle={size:21,weight:400,lineHeight:37,color:theme.muted};
  const wideBody:TextStyle={size:23,weight:400,lineHeight:39,color:theme.muted};
  const label:TextStyle={size:17,weight:750,lineHeight:27,color:theme.accent};
  const factLabel:TextStyle={size:18,weight:650,lineHeight:29,color:theme.muted};
  const factValue:TextStyle={size:21,weight:500,lineHeight:33,color:theme.ink};

  // Hero text and photo determine the first section's starting position.
  const headlineH=measureTextBlock(scratch,copy.headline,CONTENT,headline);
  const subheadingH=measureTextBlock(scratch,copy.subheading,CONTENT,subhead);
  const heroImageY=180+headlineH+22+subheadingH+52;
  const heroImageH=570;
  let cursor=heroImageY+heroImageH+135;

  const blocks:Block[]=[];
  copy.sections.forEach((section,index)=>{
    const variant=(index%3) as 0|1|2;
    let height=0;
    if (variant===0) {
      const textHeight=86+measureTextBlock(scratch,section.title,349,sectionTitle)
        +28+measureTextBlock(scratch,section.body,345,sectionBody)+64;
      height=Math.max(540,textHeight)+90;
    } else if (variant===1) {
      height=60+480+50+measureTextBlock(scratch,section.title,CONTENT,sectionTitle)
        +20+measureTextBlock(scratch,section.body,CONTENT,wideBody)+95;
    } else {
      height=105+measureTextBlock(scratch,section.title,660,sectionTitle)+30
        +measureTextBlock(scratch,section.body,658,wideBody)+125;
      height=Math.max(420,height);
    }
    blocks.push({top:cursor,height,variant,index});
    cursor+=height+42;
  });

  const facts=(copy.facts||[]).filter(f=>f && f.label?.trim() && f.value?.trim()).slice(0,12);
  const factsY=cursor+40;
  let factsEnd=factsY+155;
  const factRows=facts.map(f=>{
    const rowHeight=Math.max(84,22+measureTextBlock(scratch,f.value,505,factValue)+24);
    const row={...f,y:factsEnd,height:rowHeight};
    factsEnd+=rowHeight;
    return row;
  });
  const footerY=facts.length?factsEnd+90:factsY;
  const totalHeight=Math.max(1600,Math.ceil(footerY+200));
  if (totalHeight>16000) throw new Error('상세페이지가 너무 길어요. 문구 길이를 줄여주세요.');

  const canvas=document.createElement('canvas');
  canvas.width=W;
  canvas.height=totalHeight;
  const ctx=canvas.getContext('2d');
  if (!ctx) throw new Error('PNG 이미지 생성 기능을 사용할 수 없어요.');
  ctx.fillStyle=theme.paper;
  ctx.fillRect(0,0,W,totalHeight);

  // Editorial masthead: accessible fonts and generous white space.
  ctx.fillStyle=theme.accent;
  ctx.fillRect(0,0,W,7);
  drawText(ctx,brandLabel(copy,project).toUpperCase(),EDGE,58,CONTENT,
    {size:17,weight:800,lineHeight:26,color:theme.accent});
  ctx.fillStyle=theme.border;
  ctx.fillRect(EDGE,104,CONTENT,1);
  drawText(ctx,copy.headline,EDGE,180,CONTENT,headline);
  drawText(ctx,copy.subheading,EDGE,180+headlineH+22,CONTENT,subhead);
  photo(ctx,imgs[0],EDGE,heroImageY,CONTENT,heroImageH,14,theme.photoBackdrop,'contain');
  solidRounded(ctx,EDGE+19,heroImageY+heroImageH-67,186,45,5,theme.paper);
  drawText(ctx,'PRODUCT   /   01',EDGE+36,heroImageY+heroImageH-58,160,
    {size:15,weight:800,lineHeight:24,color:theme.accent});

  const productMark=(index:number)=>String(index+1).padStart(2,'0')+'  /  STORY';
  for (const block of blocks) {
    const section=copy.sections[block.index];
    const sourceIndex=Math.min(imgs.length-1,Math.max(0,section.imageSlot||0));
    const img=imgs[sourceIndex];
    const y=block.top;
    if (block.variant===0) {
      const reverse=block.index%2===1;
      const photoX=reverse?W-EDGE-366:EDGE;
      const textX=reverse?EDGE:W-EDGE-350;
      ctx.fillStyle=theme.border;
      ctx.fillRect(EDGE,y-23,CONTENT,1);
      const contentHeight=block.height-90;
      photo(ctx,img,photoX,y+30,366,Math.min(570,contentHeight-30),12,
        theme.photoBackdrop,'contain');
      drawText(ctx,productMark(block.index),textX,y+100,349,label);
      const endTitle=drawText(ctx,section.title,textX,y+173,349,sectionTitle);
      drawText(ctx,section.body,textX,endTitle+28,345,sectionBody);
    } else if (block.variant===1) {
      drawText(ctx,productMark(block.index),EDGE,y,CONTENT,label);
      photo(ctx,img,EDGE,y+60,CONTENT,480,12,theme.photoBackdrop,'contain');
      const titleEnd=drawText(ctx,section.title,EDGE,y+590,CONTENT,sectionTitle);
      drawText(ctx,section.body,EDGE,titleEnd+21,CONTENT,wideBody);
    } else {
      const height=block.height-30;
      solidRounded(ctx,EDGE,y,CONTENT,height,18,theme.panel);
      ctx.fillStyle=theme.accent;
      ctx.fillRect(EDGE+42,y+55,54,4);
      drawText(ctx,productMark(block.index),EDGE+45,y+89,660,label);
      const titleEnd=drawText(ctx,section.title,EDGE+45,y+145,660,sectionTitle);
      drawText(ctx,section.body,EDGE+45,titleEnd+30,658,wideBody);
    }
  }

  if (facts.length) {
    drawText(ctx,'PRODUCT INFORMATION',EDGE,factsY,CONTENT,
      {size:18,weight:800,lineHeight:28,color:theme.accent});
    drawText(ctx,'구매 전 확인할 상품 정보',EDGE,factsY+47,CONTENT,
      {size:30,weight:750,lineHeight:43,color:theme.ink});
    ctx.fillStyle=theme.border;
    ctx.fillRect(EDGE,factsY+125,CONTENT,1);
    for (const fact of factRows) {
      drawText(ctx,fact.label,EDGE+9,fact.y+18,205,factLabel);
      drawText(ctx,fact.value,EDGE+250,fact.y+18,505,factValue);
      ctx.fillStyle=theme.border;
      ctx.fillRect(EDGE,fact.y+fact.height,CONTENT,1);
    }
  }
  drawText(ctx,brandLabel(copy,project),EDGE,footerY,CONTENT,
    {size:23,weight:750,lineHeight:36,color:theme.ink});
  drawText(ctx,'실제 상품 정보와 구매 조건은 주문 전 판매처에서 다시 확인해 주세요.',
    EDGE,footerY+57,CONTENT,{size:17,weight:400,lineHeight:28,color:theme.muted});
  ctx.fillStyle=theme.accent;
  ctx.fillRect(EDGE,totalHeight-62,CONTENT,2);

  return canvas.toDataURL('image/png');
}
