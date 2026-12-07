import { activeProjectId } from './workspaceApi';

export interface ShippingPlanInputs {
  productionMethod: '직접 제작' | '제작 업체';
  productionStartDate: string;
  dailyCapacity: number;
  bufferDays: number;
  packingDays: number;
  sampleQuantity: number;
  defectQuantity: number;
}

export interface ShippingPlanCalculation {
  productionQuantity: number;
  expectedSales: number;
  shippingCost: number;
  workingDays: number;
  productionDays: number;
  availableQuantity: number;
  productionEndDate: string;
  estimatedShippingDate: string;
  canFulfillExpectedSales: boolean;
}

export interface ShippingPlanRecord {
  projectId: number;
  status: 'DRAFT' | 'CONFIRMED';
  inputs: ShippingPlanInputs;
  calculation: ShippingPlanCalculation;
  salesPlanChanged: boolean;
  salesPlanConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
}

export class ShippingPlanNotFoundError extends Error {}

async function request<T>(
  method: 'GET' | 'PUT' | 'POST', endpoint = '', inputs?: ShippingPlanInputs, requestedProjectId?:number,
): Promise<T> {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = requestedProjectId ?? activeProjectId();
  if (!token) throw new Error('로그인이 필요합니다.');
  if (!projectId) throw new Error('프로젝트를 먼저 선택해주세요.');
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/shipping-plan${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(inputs ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(inputs ? { body: JSON.stringify(inputs) } : {}),
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결하지 못했습니다.');
  }
  if (response.status === 401) throw new Error('로그인 세션이 만료되었습니다.');
  if (response.status === 403) throw new Error('이 프로젝트의 제작 계획에 접근할 수 없습니다.');
  if (response.status === 404 && method === 'GET') {
    throw new ShippingPlanNotFoundError('저장된 제작·배송 계획이 없습니다.');
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    let detail = body.slice(0, 300);
    try {
      const parsed = JSON.parse(body) as { detail?: string; message?: string };
      detail = parsed.detail || parsed.message || detail;
    } catch { /* 서버 오류 원문 유지 */ }
    throw new Error(`제작·배송 요청 실패 (HTTP ${response.status}): ${detail}`);
  }
  return response.json() as Promise<T>;
}

export const loadShippingPlan = (projectId?:number) => request<ShippingPlanRecord>('GET','',undefined,projectId);
export const saveShippingPlanDraft = (inputs: ShippingPlanInputs) =>
  request<ShippingPlanRecord>('PUT', '', inputs);
export const previewShippingPlan = (inputs: ShippingPlanInputs) =>
  request<ShippingPlanCalculation>('POST', '/calculate', inputs);
export const confirmShippingPlan = () => request<ShippingPlanRecord>('POST', '/confirm');

export function shippingPlanToStudioValues(inputs: ShippingPlanInputs) {
  return {
    productionMethod: inputs.productionMethod,
    shippingStartDate: inputs.productionStartDate,
    shippingDailyCapacity: String(inputs.dailyCapacity),
    shippingBufferDays: String(inputs.bufferDays),
    shippingPackingDays: String(inputs.packingDays),
    shippingSampleCount: String(inputs.sampleQuantity),
    shippingDefectCount: String(inputs.defectQuantity),
  };
}
