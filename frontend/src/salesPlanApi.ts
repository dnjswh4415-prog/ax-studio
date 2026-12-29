/** 4단계 판매 계획 API 연동용. 기존 React 화면을 덮어쓰지 않고 나중에 연결할 수 있습니다. */
import { activeProjectId } from './workspaceApi';

export interface SalesPlanInputs {
  unitCost: number;
  productionQuantity: number;
  expectedSales: number;
  unitPrice: number;
  shippingCost: number;
  shippingCharged: number;
  fixedCost: number;
  salesFeePercent: number;
}

export interface SalesPlanCalculation {
  revenue: number;
  expenses: number;
  profit: number;
  breakeven: number | null;
  production: number;
  delivery: number;
  commission: number;
  fixed: number;
  quantity: number;
  sold: number;
  salesRatio: number;
  breakRatio: number;
  contributionPerUnit: number;
  breaksEvenWithinProduction: boolean;
  profitableAtExpectedSales: boolean;
}

export interface SalesPlanRecord {
  projectId: number;
  status: 'DRAFT' | 'CONFIRMED';
  inputs: SalesPlanInputs;
  calculation: SalesPlanCalculation;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
}

async function salesRequest<T>(method: 'GET' | 'PUT' | 'POST', suffix = '', payload?: SalesPlanInputs, requestedProjectId?: number): Promise<T> {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = requestedProjectId ?? activeProjectId();
  if (!token) throw new Error('로그인이 필요합니다.');
  if (!projectId) throw new Error('먼저 AX 프로젝트를 선택해주세요.');
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/sales-plan${suffix}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(payload ? { 'Content-Type': 'application/json' } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결하지 못했습니다.');
  }
  if (method === 'GET' && response.status === 204) return null as T;
  if (response.status === 401) throw new Error('로그인 세션이 만료되었습니다.');
  if (response.status === 403) throw new Error('이 프로젝트에 접근할 수 없습니다.');
  if (response.status === 404 && method === 'GET') throw new Error('아직 저장한 판매 계획이 없습니다.');
  if (!response.ok) {
    const raw = await response.text().catch(() => '');
    throw new Error(`판매 계획 요청 실패 (HTTP ${response.status}) ${raw.slice(0, 200)}`);
  }
  return response.json() as Promise<T>;
}

export function saveSalesPlanDraft(inputs: SalesPlanInputs) {
  return salesRequest<SalesPlanRecord>('PUT', '', inputs);
}
export function loadSalesPlan(projectId?:number) {
  return salesRequest<SalesPlanRecord | null>('GET','',undefined,projectId);
}
export function previewSalesPlan(inputs: SalesPlanInputs) {
  return salesRequest<SalesPlanCalculation>('POST', '/calculate', inputs);
}
export function confirmSalesPlan() {
  return salesRequest<SalesPlanRecord>('POST', '/confirm');
}

/** 기존 pricing.ts와 동일한 상태 키로 변환해 값 입력 UI/그래프에 적용할 수 있습니다. */
export function salesPlanToStudioValues(inputs: SalesPlanInputs) {
  return {
    unitCost: String(inputs.unitCost),
    productionQuantity: String(inputs.productionQuantity),
    expectedSales: String(inputs.expectedSales),
    unitPrice: String(inputs.unitPrice),
    shippingCost: String(inputs.shippingCost),
    shippingCharged: String(inputs.shippingCharged),
    fixedCost: String(inputs.fixedCost),
    salesFeePercent: String(inputs.salesFeePercent),
  };
}
