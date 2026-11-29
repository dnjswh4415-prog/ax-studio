import {checkedAxFetch,projectApiPath} from './api/axHttp';
import type { StudioValues } from './interaction';

export type DetailStyle = 'minimal' | 'warm' | 'premium';
export type DetailLayout = 'auto' | 'photo' | 'editorial' | 'feature' | 'gallery';
export type DetailBlock = 'full' | 'split' | 'quote' | 'point';
export type CampaignRole = 'hero' | 'story' | 'detail' | 'mood' | 'benefit' | 'scale' | 'routine' | 'finish';
export type SectionPurpose = 'benefit' | 'use' | 'detail' | 'brand';
export type ArtComposition = 'overlay' | 'inset' | 'split' | 'stack' | 'statement';
export type ArtTone = 'paper' | 'ink' | 'accent' | 'soft';
export type ArtAnchor = 'top' | 'bottom';
export type ArtDirection = { composition: ArtComposition; tone: ArtTone; anchor: ArtAnchor; align: 'left' | 'center'; };
export type DetailLength = 'standard' | 'extended';
export type DetailModule = 'story' | 'benefits' | 'steps' | 'faq' | 'specs' | 'recommend' | 'sensory' | 'zoom' | 'quote' | 'comparison' | 'factstory' | 'guide' | 'measure';
export type EvidenceItem = {key:string; label:string; value:string};
export type DetailSection = { editorialVariant?:string; id?:string; title: string; body: string; imageSlot: number; presentation?: DetailBlock; purpose?: SectionPurpose; imageRole?: Exclude<CampaignRole,'hero'> | 'none'; visual?: ArtDirection; module?: DetailModule; evidence?: EvidenceItem[]; evidenceKeys?: string[]; sourceOnly?: boolean };
export type DetailDesignReference = {id:string;title:string;scope:string;reasons:string[];sourceIds:string[];urls:string[]};
export type DetailProductionPlan = {version:string;enhancementVersion?:string;generatedTarget?:number;generatedActual?:number;generatedShortfall?:boolean;length:'standard'|'extended';bodyTarget:number;bodyMax:number;bodyActual:number;visualTarget:number;visualActual:number;originalSections:number;generatedRoles:CampaignRole[];informationShortfall:boolean;visualShortfall:boolean};
export type DetailDesign = { production?:DetailProductionPlan; visualQualityVersion?:string; preservationVersion?:string; consistencyVersion?:string; editorialVersion?:string; editorialProfile?:string; referenceVersion?:string; designReferences?:DetailDesignReference[]; patternId?:string; skillVersion?:string; planVersion?:string; heroSlot: number; heroMode: 'wide' | 'split' | 'poster'; accent: string; paper: string; ink: string; rationale: string; heroPrompt?: string; storyPrompt?: string; detailPrompt?: string; moodPrompt?: string; cover?: ArtDirection; productPhotoSlots?: number[]; galleryPhotoSlots?: number[]; photoRoles?: DetailPhotoRole[]; moodPhotoSlots?: number[]; motif?: 'line' | 'curve' | 'none'; typography?: 'editorial' | 'modern' | 'soft'; closing?: string; benefitPrompt?: string; scalePrompt?: string; routinePrompt?: string; finishPrompt?: string; category?: string; missingInformation?: string[]; visualPlan?: {before:number;after:number;removed:number}; coverage?: {target:number;actual:number;aiSections:number;addedSections:string[];coveredFacts:number;availableFacts:number;shortfall:boolean; max?:number; imageTarget?:number; imageActual?:number; imageShortfall?:boolean; reason?:string} };
export type CampaignImage = { role: CampaignRole; data: string; referenceSlots?: number[]; qualityStatus?:'ready'; preservation?:'masked-ai-background'|'masked-studio'|'original-fallback'; preservationNote?:string };
export type DetailFact = { label: string; value: string };
export type DetailCopy = {
  headline: string;
  subheading: string;
  sections: DetailSection[];
  facts?: DetailFact[];
  brandName?: string;
  layout?: Exclude<DetailLayout, 'auto'>;
  design?: DetailDesign;
  campaignImages?: CampaignImage[];
  engineVersion?: number;
  imageRoles?: CampaignRole[];
  aiGenerated: boolean;
};
export type DetailPhotoRole = 'auto' | 'hero' | 'detail' | 'usage' | 'mood' | 'info' | 'exclude';
export type DetailPhoto = { name: string; data: string; excluded?: boolean; role?: DetailPhotoRole; requiredOriginal?: boolean; preserveProduct?:boolean; width?:number; height?:number };
export type DetailDraft = {
  productionStatus?: {failed:{role:CampaignRole;message:string}[]};
  style: DetailStyle;
  length?: DetailLength;
  extraFacts?: string;
  layout?: DetailLayout;
  focus: string[];
  notes: string;
  photos: DetailPhoto[];
  result: DetailCopy | null;
  planApproved?: boolean;
  approvalId?: string;
  approvedRoles?: CampaignRole[];
};
export type DetailVersion = {
  id: number;
  title: string;
  createdAt: string;
};

export const EMPTY_DETAIL_DRAFT: DetailDraft = {
  style: 'minimal',
  length: 'extended',
  layout: 'auto',
  focus: ['제품 특징', '차별점', '사용 방법'],
  notes: '',
  photos: [],
  result: null,
};

async function request<T>(projectId:number,subpath:string,options:{method?:string;data?:unknown}={}):Promise<T>{
  const response=await checkedAxFetch(projectApiPath(projectId,'detail-page')+subpath,{
    method:options.method||'GET',
    ...(options.data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(options.data)})
  },'상세페이지 요청 실패');
  return response.json() as Promise<T>;
}

export async function loadDetailDraft(projectId: number): Promise<DetailDraft | null> {
  const result = await request<{ exists: boolean; content?: DetailDraft }>(projectId, '/draft');
  return result.exists && result.content ? result.content : null;
}
// Serialize autosaves for each project: a stale write must never overtake a
// newer image or AI-generated result.
const pendingDetailDrafts = new Map<number, Promise<{ saved: boolean }>>();
export function saveDetailDraft(projectId: number, draft: DetailDraft): Promise<{ saved: boolean }> {
  const previous = pendingDetailDrafts.get(projectId) || Promise.resolve({ saved: true });
  const current = previous.catch(() => ({ saved: false })).then(() =>
    request<{ saved: boolean }>(projectId, '/draft', { method: 'PUT', data: draft }));
  pendingDetailDrafts.set(projectId, current);
  void current.finally(() => {
    if (pendingDetailDrafts.get(projectId) === current) pendingDetailDrafts.delete(projectId);
  }).catch(() => {});
  return current;
}
export function generateDetailCopy(projectId: number, options: {
  style: DetailStyle; length?: DetailLength; extraFacts?: string; focus: string[]; notes: string; layout?: DetailLayout; photoCount?: number; photos?: string[]; photoRoles?: DetailPhotoRole[];
}): Promise<DetailCopy> {
  return request(projectId, '/generate', { method: 'POST', data: options });
}
export function approveDetailPlan(projectId:number,plan:DetailDraft,roles:CampaignRole[]):Promise<{approvalId:string}>{
  return request(projectId,'/approve',{method:'POST',data:{plan,roles}});
}
export function generateCampaignImage(projectId: number, role: CampaignImage['role'], prompt: string, photos: string[],approvalId:string): Promise<CampaignImage> {
  return request(projectId, '/images', {method:'POST',data:{role,prompt,photos,approvalId}});
}
export type DetailReview = { verdict: 'ready' | 'revise'; summary: string; issues: string[]; checkedParts?:number };
export function reviewDetailPage(projectId:number,screenshots:string[],reference:string,references?:string[],assetRole?:CampaignRole):Promise<DetailReview>{
  return request(projectId,'/review',{method:'POST',data:{screenshots,reference,...(references?{references}:{}),...(assetRole?{assetRole}:{})}});
}
export function listDetailVersions(projectId: number): Promise<DetailVersion[]> {
  return request(projectId, '/versions');
}
export function loadDetailVersion(projectId: number, versionId: number): Promise<DetailDraft> {
  return request<{ content: DetailDraft }>(projectId, '/versions/' + versionId).then(v => v.content);
}
export function saveDetailVersion(projectId: number, draft: DetailDraft): Promise<{ id: number }> {
  return request(projectId, '/versions', { method: 'POST', data: draft });
}

/** Real photo browser processing: resized JPEG keeps the DB draft small. */
export function compressDetailPhoto(file: File): Promise<DetailPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 7_000_000) {
    return Promise.reject(new Error('사진은 7MB 이하 JPG/PNG/WebP만 등록할 수 있어요.'));
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        // Retain an already suitable JPEG byte-for-byte, without a second lossy encoding.
        if(file.type==='image/jpeg'&&file.size<=749_970&&Math.max(img.naturalWidth,img.naturalHeight)<=2400){
          const reader=new FileReader();
          reader.onload=()=>{const data=String(reader.result);if(/^data:image\/jpeg;base64,/.test(data)&&data.length<=1_000_000)resolve({name:file.name.slice(0,160),data,width:img.naturalWidth,height:img.naturalHeight});else reject(new Error('사진 형식을 확인해주세요.'));};
          reader.onerror=()=>reject(new Error('사진을 읽을 수 없어요.'));
          reader.readAsDataURL(file);return;
        }
        const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('사진 변환 기능을 사용할 수 없어요.');
        // Prefer higher JPEG quality, then reduce dimensions from the ORIGINAL.
        // Never upscale a small input, or repeatedly re-encode the same JPEG.
        const longEdge=Math.max(img.naturalWidth,img.naturalHeight);
        for(const limit of [2400,2000,1700,1440,1200,960]){
          const ratio=Math.min(1,limit/longEdge);
          canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));
          canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
          ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
          ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          for(const quality of [.96,.92,.88,.84,.80]){
            const data=canvas.toDataURL('image/jpeg',quality);
            if(data.length<=1_000_000){
              resolve({name:file.name.slice(0,160),data,width:canvas.width,height:canvas.height});return;
            }
          }
        }
        throw new Error('선명도를 유지하면서 저장하기 어려운 사진이에요. 다른 원본을 선택해주세요.');
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('사진을 열 수 없어요. 파일을 확인해주세요.'));
    };
    img.src = url;
  });
}

function value(values: StudioValues, key: string): string {
  const raw = values[key];
  return raw === undefined || raw === null ? '' : String(raw).trim();
}

/**
 * Non-AI fallback when the user only needs a preview.
 * Uses actual project input text, never creates imaginary product claims.
 */
function shortCopy(value: string, max = 80): string {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cutoff = text.slice(0, max);
  const sentence = cutoff.match(/^.*[.!?。！？]/)?.[0];
  if (sentence && sentence.length >= max / 3) return sentence;
  const space = cutoff.lastIndexOf(' ');
  return (space > max / 2 ? cutoff.slice(0, space) : cutoff).trimEnd() + '…';
}
export function basicDetailCopy(values: StudioValues): DetailCopy {
  const product = value(values, 'productName') || value(values, 'projectName') || '내 상품';
  const description = value(values, 'projectDescription');
  const slogan = value(values, 'slogan');
  const strengths = value(values, 'differentiation');
  const contents = value(values, 'productContents');
  const useCase = value(values, 'useCase');
  const directions = value(values, 'usageInstructions');
  const material = value(values, 'material');
  const dimensions = value(values, 'dimensions');
  const price = value(values, 'unitPrice');
  const creative = value(values, 'creativeIntent');
  const facts: DetailFact[] = [
    {label:'제품명',value:product},
    ...(material ? [{label:'소재',value:material}] : []),
    ...(dimensions ? [{label:'크기·규격',value:dimensions}] : []),
    ...(contents ? [{label:'구성',value:contents}] : []),
    ...(directions ? [{label:'사용·관리 방법',value:directions}] : []),
    ...(price && Number.isFinite(Number(price)) && Number(price)>0
      ? [{label:'판매 가격',value:Number(price).toLocaleString('ko-KR')+'원'}] : []),
  ];
  const sections: DetailSection[] = [
    ...(description && slogan ? [{title:'제품 소개',body:description,imageSlot:0}] : []),
    ...(creative ? [{title:'제작 이야기',body:creative,imageSlot:3}] : []),
    ...(strengths ? [{title:'상품 특징',body:strengths,imageSlot:1}] : []),
    ...(useCase ? [{title:'사용 장면',body:useCase,imageSlot:2}] : []),
  ].filter(section=>!/배송비|택배비|운송비|배송 안내|shipping fee/i.test(section.body))
    .map(section=>({...section,body:shortCopy(section.body)})).slice(0,4);
  // Empty marketing sections are fine: the product name, actual photos
  // and factual specifications are enough for a basic preview.
  return {
    headline:product,
    subheading:shortCopy(slogan || description || '', 65),
    brandName:value(values,'brandName'),
    facts,
    sections,
    aiGenerated:false,
  };
}
