import type { StudioValues } from './interaction';

export type DetailStyle = 'minimal' | 'warm' | 'premium';
export type DetailSection = { title: string; body: string; imageSlot: number };
export type DetailFact = { label: string; value: string };
export type DetailCopy = {
  headline: string;
  subheading: string;
  sections: DetailSection[];
  facts?: DetailFact[];
  brandName?: string;
  aiGenerated: boolean;
};
export type DetailPhoto = { name: string; data: string };
export type DetailDraft = {
  style: DetailStyle;
  focus: string[];
  notes: string;
  photos: DetailPhoto[];
  result: DetailCopy | null;
};
export type DetailVersion = {
  id: number;
  title: string;
  createdAt: string;
};

export const EMPTY_DETAIL_DRAFT: DetailDraft = {
  style: 'minimal',
  focus: ['제품 특징', '차별점', '사용 방법'],
  notes: '',
  photos: [],
  result: null,
};

function credentials(): string {
  const token = sessionStorage.getItem('ax_access_token');
  if (!token) throw new Error('로그인 후 이용해주세요.');
  return token;
}

async function request<T>(projectId: number, subpath: string,
  options: { method?: string; data?: unknown } = {}): Promise<T> {
  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    throw new Error('프로젝트를 먼저 선택해주세요.');
  }
  const response = await fetch('/api/ax/projects/' + projectId + '/detail-page' + subpath, {
    method: options.method || 'GET',
    headers: {
      Authorization: 'Bearer ' + credentials(),
      ...(options.data === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(options.data === undefined ? {} : { body: JSON.stringify(options.data) }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as
      { message?: string; detail?: string } | null;
    throw new Error(error?.detail || error?.message ||
      '상세페이지 요청 실패 (HTTP ' + response.status + ')');
  }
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
  style: DetailStyle; focus: string[]; notes: string;
}): Promise<DetailCopy> {
  return request(projectId, '/generate', { method: 'POST', data: options });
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
        const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('사진 변환 기능을 사용할 수 없어요.');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL('image/jpeg', 0.76);
        if (data.length > 1_000_000) throw new Error('압축한 사진이 너무 커요. 다른 사진을 선택해주세요.');
        resolve({ name: file.name.slice(0, 160), data });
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
  const shipping = value(values, 'shippingCharged');
  const creative = value(values, 'creativeIntent');
  const facts: DetailFact[] = [
    {label:'제품명',value:product},
    ...(material ? [{label:'소재',value:material}] : []),
    ...(dimensions ? [{label:'크기·규격',value:dimensions}] : []),
    ...(contents ? [{label:'구성',value:contents}] : []),
    ...(directions ? [{label:'사용·관리 방법',value:directions}] : []),
    ...(price && Number.isFinite(Number(price)) && Number(price)>0
      ? [{label:'판매 가격',value:Number(price).toLocaleString('ko-KR')+'원'}] : []),
    ...(shipping && Number.isFinite(Number(shipping)) && Number(shipping)>=0
      ? [{label:'구매자 배송비',value:Number(shipping).toLocaleString('ko-KR')+'원'}] : []),
  ];
  const sections: DetailSection[] = [
    ...(description ? [{title:'제품 소개',body:description,imageSlot:0}] : []),
    ...(creative ? [{title:'제품을 만들게 된 이야기',body:creative,imageSlot:0}] : []),
    ...(strengths ? [{title:'차별화된 특징',body:strengths,imageSlot:1}] : []),
    ...(useCase ? [{title:'이럴 때 사용해 보세요',body:useCase,imageSlot:2}] : []),
    ...(contents || material || dimensions ? [{title:'상품의 구성과 디테일',
      body:[contents,material,dimensions].filter(Boolean).join(' · '),imageSlot:1}] : []),
    ...(directions ? [{title:'사용 및 관리 방법',body:directions,imageSlot:2}] : []),
  ].slice(0, 7);
  if (sections.length < 2) sections.push({
    title:'상품 정보 확인',
    body:'작성된 제품 정보가 부족해요. 상품기획과 제작·배송 단계에서 필요한 정보를 보완해 주세요.',
    imageSlot:0,
  });
  if (sections.length < 2) sections.push({
    title:'상품 소개',
    body:product + '의 자세한 내용을 확인해 주세요.',
    imageSlot:0,
  });
  return {
    headline:product,
    subheading:slogan || description || '직접 작성한 상품 정보를 기반으로 정리했습니다.',
    brandName:value(values,'brandName'),
    facts,
    sections,
    aiGenerated:false,
  };
}
