export const instagramViews = ['connect', 'format', 'settings', 'content', 'review'] as const;
export type InstagramView = typeof instagramViews[number];
export const instagramFormats = ['제품 소개 글', '브랜드 이야기', '사용 가이드'] as const;
export function instagramImageLimit(count:unknown):number {const value=Number(count);return [3,5,7].includes(value)?value:5;}
export const instagramSizes = [
  {key:'feed-square',label:'피드 · 정사각형',width:1080,height:1080},
  {key:'feed-portrait',label:'피드 · 세로형',width:1080,height:1350},
  {key:'feed-landscape',label:'피드 · 가로형',width:1080,height:566},
  {key:'story',label:'스토리 · 직접 게시',width:1080,height:1920},
] as const;
export function instagramSize(value:unknown){return instagramSizes.find(item=>item.key===value) || instagramSizes[0];}
export function instagramCardSize(card:InstagramCard,size?:unknown){return instagramSize(card.generatedImageId||card.replacementImageId?(card.size||'feed-portrait'):size);}
export function instagramCardImageId(card:InstagramCard){return card.replacementImageId||(card.usesOriginal?card.imageId:card.generatedImageId||card.imageId);}
export function instagramAutoPublishSupported(value:unknown){return instagramSize(value).key!=='story';}
export const instagramGoals = ['저장 유도', '댓글 참여', '상품 보기'] as const;
export interface InstagramCard {
  id: string; role: string; title: string; body: string; imageId: string;
  generatedImageId?:string; generationJobId?:string;
  replacementImageId?:string;initialGeneratedImageId?:string;initialGenerationJobId?:string;initialCardIndex?:number;
  usesOriginal?:boolean;
  size?:string;
  layout?:InstagramCardLayout;
}
export interface InstagramBox {x:number;y:number;width:number;height:number}
export interface InstagramTextBox extends InstagramBox {fontSize:number}
/** Coordinates are fractions of the output canvas; font sizes are output pixels. */
export interface InstagramCardLayout {version:1;image?:InstagramBox;title:InstagramTextBox;body:InstagramTextBox}
const bounded=(n:unknown,fallback:number,min:number,max:number)=>Math.min(max,Math.max(min,typeof n==='number'&&Number.isFinite(n)?n:fallback));
export function instagramLayout(card:InstagramCard,image:Pick<InstagramImage,'width'|'height'>|undefined,size?:unknown):InstagramCardLayout {
  const d=instagramCardSize(card,size),raw=card.layout?.version===1?card.layout:undefined;
  const ratio=image&&image.width>0&&image.height>0?image.width/image.height:d.width/d.height;
  const h=Math.max(1,d.width/ratio/d.height),w=h*d.height*ratio/d.width;
  const photo=raw?.image;
  const width=bounded(photo?.width,w,.1,4),height=width*d.width/ratio/d.height;
  const text=(box:InstagramTextBox|undefined,y:number,height:number,fontSize:number):InstagramTextBox=>{
    const font=bounded(box?.fontSize,fontSize,16,160),width=bounded(box?.width,952/d.width,.08,1),hh=bounded(box?.height,Math.min(height/d.height,1),font*1.28/d.height,1);
    return {x:bounded(box?.x,64/d.width,0,1-width),y:bounded(box?.y,y/d.height,0,1-hh),width,height:hh,fontSize:font};
  };
  return {version:1,image:{x:bounded(photo?.x,(1-w)/2,-width+.05,.95),y:bounded(photo?.y,(1-h)/2,-height+.05,.95),width,height},title:text(raw?.title,112,160,58),body:text(raw?.body,d.height-238,200,34)};
}
export function instagramMoveBox(box:InstagramBox,dx:number,dy:number,image=false):InstagramBox {
  return {...box,x:Math.max(image?-box.width+.05:0,Math.min(image ? .95 : 1-box.width,box.x+dx)),y:Math.max(image?-box.height+.05:0,Math.min(image ? .95 : 1-box.height,box.y+dy))};
}
export function instagramResizeBox(box:InstagramBox,dw:number,dh:number,image=false):InstagramBox {
  if(image){const delta=Math.abs(dw/box.width)>=Math.abs(dh/box.height)?dw:dh*box.width/box.height;const width=Math.max(.1,Math.min(4,box.width+delta)),height=box.height*width/box.width;return instagramMoveBox({...box,width,height},0,0,true);}
  return {...box,width:Math.max(.08,Math.min(1-box.x,box.width+dw)),height:Math.max(.025,Math.min(1-box.y,box.height+dh))};
}
export function instagramResetImageLayout(card:InstagramCard):InstagramCard {
  if(!card.layout)return card;const layout={...card.layout};delete layout.image;return {...card,layout};
}
export interface InstagramImage { id: string; name: string; blob: Blob; width: number; height: number; serverStored?: boolean }
export function instagramExportIssues(cards: InstagramCard[], images: InstagramImage[]): string[] {
  if (!cards.length) return ['카드를 먼저 구성해 주세요.'];
  const issues: string[] = [];
  const missingText = cards.flatMap((card, index) => !card.title.trim() || !card.body.trim() ? [index + 1] : []);
  const missingImages = cards.flatMap((card, index) => !images.some(image => image.id === instagramCardImageId(card)) ? [index + 1] : []);
  if (missingText.length) issues.push(`${missingText.join(', ')}번 카드의 제목과 본문을 채워 주세요.`);
  if (missingImages.length) issues.push(`${missingImages.join(', ')}번 카드의 이미지를 다시 선택해 주세요.`);
  return issues;
}
export function readCards(value: unknown): InstagramCard[] {
  try {
    const items: unknown = JSON.parse(String(value || '[]'));
    if (!Array.isArray(items) || items.length<1 || items.length>7) return [];
    return items.every(c => c && typeof c === 'object' &&
      ['id', 'role', 'title', 'body', 'imageId'].every(key => typeof c[key] === 'string')&&
      ['generatedImageId','generationJobId','replacementImageId','initialGeneratedImageId','initialGenerationJobId'].every(key=>c[key]===undefined||typeof c[key]==='string')&&
      (c.initialCardIndex===undefined||Number.isInteger(c.initialCardIndex)&&c.initialCardIndex>=0&&c.initialCardIndex<7)&&
      (c.usesOriginal===undefined||typeof c.usesOriginal==='boolean')&&
      (c.size===undefined||instagramSizes.some(size=>size.key===c.size))) ? items : [];
  } catch { return []; }
}
export function buildInstagramCards(input: {
  title: string; description: string; brand: string; format: string; goal: string; count: number; imageIds: string[];
}): InstagramCard[] {
  if (![3, 5, 7].includes(input.count) || !input.title.trim() || !input.imageIds.length) throw new Error('제목, 이미지, 카드 장수를 확인해 주세요.');
  const roles = input.format === '사용 가이드'
    ? ['표지', '사용 전 확인', '사용 순서', '사용 팁', '보관 방법', '확인할 사항', '마무리']
    : input.format === '브랜드 이야기'
      ? ['표지', '시작한 이유', '브랜드의 생각', '만드는 과정', '전하고 싶은 가치', '함께할 사람', '마무리']
      : ['표지', '상품 소개', '제품 특징', '사용 장면', '제품 구성', '확인할 사항', '마무리'];
  const cta: Record<string, string> = { '저장 유도': '다시 보고 싶다면 저장해 주세요.', '댓글 참여': '여러분의 생각을 댓글로 알려 주세요.', '상품 보기': '상품의 자세한 정보를 확인해 주세요.' };
  return Array.from({ length: input.count }, (_, index) => ({
    id: crypto.randomUUID(), role: index === input.count - 1 ? '마무리' : roles[index],
    title: index === 0 ? input.title.trim() : index === input.count - 1 ? (input.brand || input.title).trim() : roles[index],
    body: index === 0 ? input.description.trim() : index === input.count - 1 ? cta[input.goal] || '' : '',
    imageId: input.imageIds[index % input.imageIds.length],
  }));
}
export async function validateInstagramImage(file: File): Promise<InstagramImage> {
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw new Error('JPG·PNG 파일만 추가할 수 있습니다.');
  if (file.size > 15 * 1024 * 1024 || file.size === 0) throw new Error('이미지는 장당 15MB 이하의 빈 파일이 아닌 이미지여야 합니다.');
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const png = [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v);
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if ((file.type === 'image/png' && !png) || (file.type === 'image/jpeg' && !jpeg)) throw new Error('파일 확장자와 실제 이미지 형식이 일치하지 않습니다.');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('손상된 이미지입니다. 다른 파일을 선택해 주세요.'); });
  const { width, height } = bitmap; bitmap.close();
  if (width < 1 || height < 1 || width * height > 20_000_000) throw new Error('이미지 크기를 줄여서 다시 추가해 주세요.');
  return { id: crypto.randomUUID(), name: file.name, blob: file, width, height };
}

// Browser-only image storage is scoped to the authenticated user and selected project.
async function imageDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ax-instagram-images', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('projects');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error('이미지 저장소를 열지 못했습니다. 브라우저 저장 공간을 확인해 주세요.'));
  });
}
export async function loadInstagramImages(scope: string): Promise<InstagramImage[]> {
  const db = await imageDatabase();
  try { return await new Promise((resolve, reject) => {
    const req = db.transaction('projects').objectStore('projects').get(scope);
    req.onsuccess = () => resolve(req.result || []); req.onerror = () => reject(req.error);
  }); } finally { db.close(); }
}
export async function saveInstagramImages(scope: string, images: InstagramImage[]): Promise<void> {
  const db = await imageDatabase();
  try { await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('projects', 'readwrite');
    tx.objectStore('projects').put(images, scope);
    tx.oncomplete = () => resolve(); tx.onerror = tx.onabort = () => reject(new Error('이미지를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.'));
  }); } finally { db.close(); }
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
  return (crc ^ 0xffffffff) >>> 0;
}
/** ZIP store method keeps downloaded PNG bytes intact and needs no external service. */
export async function instagramZip(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const local: BlobPart[] = [], central: BlobPart[] = []; let offset = 0, centralSize = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name), bytes = new Uint8Array(await file.blob.arrayBuffer());
    const crc = crc32(bytes), header = new Uint8Array(30), h = new DataView(header.buffer);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true);
    h.setUint16(12, 33, true); h.setUint32(14, crc, true); h.setUint32(18, bytes.length, true); h.setUint32(22, bytes.length, true); h.setUint16(26, name.length, true);
    local.push(header, name, bytes);
    const directory = new Uint8Array(46), d = new DataView(directory.buffer);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true);
    d.setUint16(14, 33, true); d.setUint32(16, crc, true); d.setUint32(20, bytes.length, true); d.setUint32(24, bytes.length, true);
    d.setUint16(28, name.length, true); d.setUint32(42, offset, true);
    central.push(directory, name); centralSize += directory.length + name.length; offset += header.length + name.length + bytes.length;
  }
  const end = new Uint8Array(22), e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, centralSize, true); e.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: 'application/zip' });
}
export async function renderInstagramCard(card: InstagramCard, image: InstagramImage | undefined, brand: string, color: string, size:unknown='feed-square', presentation:'export'|'preview'='export'): Promise<Blob> {
  await document.fonts.ready;
  const dimensions=instagramCardSize(card,size);
  const canvas = document.createElement('canvas'); canvas.width=dimensions.width;canvas.height=dimensions.height;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('이미지 내보내기를 지원하지 않는 브라우저입니다.');
  ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(color) ? color : '#f3e7df'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if(card.layout){
    if(!image||image.id!==instagramCardImageId(card))throw new Error('편집할 카드 이미지를 다시 불러와 주세요.');
    const layout=instagramLayout(card,image,size),photo=layout.image!,bitmap=await createImageBitmap(image.blob);
    ctx.drawImage(bitmap,photo.x*canvas.width,photo.y*canvas.height,photo.width*canvas.width,photo.height*canvas.height);bitmap.close();
    const shade=ctx.createLinearGradient(0,0,0,canvas.height);shade.addColorStop(0,'rgba(0,0,0,.68)');shade.addColorStop(.31,'rgba(0,0,0,0)');shade.addColorStop(.68,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.75)');ctx.fillStyle=shade;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#fff';ctx.font='500 28px "Noto Sans KR", sans-serif';ctx.fillText(brand,64,75,952);
    const drawText=(value:string,box:InstagramTextBox,bold:boolean)=>{
      const x=box.x*canvas.width,y=box.y*canvas.height,width=box.width*canvas.width,height=box.height*canvas.height,lineHeight=box.fontSize*1.28;
      ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();ctx.textBaseline='top';ctx.font=`${bold?'700':'400'} ${box.fontSize}px "Noto Sans KR", sans-serif`;
      let line='',row=0;for(const char of value){if(char==='\n'||line&&ctx.measureText(line+char).width>width){ctx.fillText(line,x,y+row*lineHeight);row++;line=char==='\n'?'':char;}else line+=char;}ctx.fillText(line,x,y+row*lineHeight);ctx.restore();
    };
    drawText(card.title,layout.title,true);drawText(card.body,layout.body,false);
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('편집 카드를 저장하지 못했습니다.')),'image/png'));
  }
  if(card.replacementImageId||card.generatedImageId&&!card.usesOriginal||presentation==='preview'&&image){
    if(!image||(card.replacementImageId||card.generatedImageId&&!card.usesOriginal)&&image.id!==instagramCardImageId(card))throw new Error('AI 홍보 이미지 또는 교체 이미지가 아직 준비되지 않았습니다. 다시 불러오거나 해당 카드를 재생성해 주세요.');
    const bitmap=await createImageBitmap(image.blob);
    // Preview fills the chosen frame with a centered crop. Export/publication keeps its existing layout.
    const ratio=presentation==='preview'?Math.max(canvas.width/bitmap.width,canvas.height/bitmap.height):Math.min(canvas.width/bitmap.width,canvas.height/bitmap.height);
    ctx.drawImage(bitmap,(canvas.width-bitmap.width*ratio)/2,(canvas.height-bitmap.height*ratio)/2,bitmap.width*ratio,bitmap.height*ratio);bitmap.close();
    // Korean copy remains editable and is rendered with the real font, never hallucinated inside a bitmap.
    const shade=ctx.createLinearGradient(0,0,0,canvas.height);shade.addColorStop(0,'rgba(0,0,0,.68)');shade.addColorStop(.31,'rgba(0,0,0,0)');shade.addColorStop(.68,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.75)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';
    const lines=(value:string,y:number,width:number,height:number,max:number)=>{let line='',row=0;for(const char of value){if(char==='\n'||ctx.measureText(line+char).width>width){if(row>=max-1){ctx.fillText(line+'…',64,y);return;}ctx.fillText(line,64,y);line=char==='\n'?'':char;y+=height;row++;}else line+=char;}ctx.fillText(line,64,y);};
    ctx.font='500 28px "Noto Sans KR", sans-serif';lines(brand,75,952,38,1);
    ctx.font='bold 58px "Noto Sans KR", sans-serif';lines(card.title,168,952,74,2);
    ctx.font='400 34px "Noto Sans KR", sans-serif';lines(card.body,canvas.height-200,952,50,3);
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('AI 카드를 저장하지 못했습니다.')),'image/png'));
  }
  // Fit the original square layout uniformly for landscape, and expand the image area for portrait.
  const scale=Math.min(1,canvas.height/1080);
  if(scale!==1){ctx.translate((canvas.width-1080*scale)/2,0);ctx.scale(scale,scale);}
  const extra=canvas.height/scale-1080;
  if (image) {
    const bitmap = await createImageBitmap(image.blob);
    const scale = Math.min(936 / bitmap.width, (485+extra) / bitmap.height);
    ctx.save(); ctx.beginPath(); ctx.rect(72, 310, 936, 485+extra); ctx.clip();
    ctx.drawImage(bitmap, 72 + (936 - bitmap.width * scale) / 2, 310 + (485 + extra - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale); ctx.restore(); bitmap.close();
  }
  function text(value: string, x: number, y: number, width: number, lineHeight: number, maxLines: number) {
    let line = '', count = 0;
    for (const c of value) {
      if (c === '\n' || ctx!.measureText(line + c).width > width) {
        if (count >= maxLines - 1) { ctx!.fillText(line.slice(0, -1) + '…', x, y); return; }
        ctx!.fillText(line, x, y); y += lineHeight; count++; line = c === '\n' ? '' : c;
      } else line += c;
    }
    ctx!.fillText(line, x, y);
  }
  ctx.fillStyle = '#3c302a'; ctx.font = '26px "Noto Sans KR", sans-serif'; text(brand, 72, 75, 936, 36, 1);
  ctx.font = 'bold 52px "Noto Sans KR", sans-serif'; text(card.title, 72, 160, 936, 66, 2);
  ctx.font = '30px "Noto Sans KR", sans-serif'; text(card.body, 72, 870+extra, 936, 46, 3);
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('카드 이미지를 만들지 못했습니다.')), 'image/png'));
}
