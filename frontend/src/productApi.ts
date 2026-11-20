export interface ProductData {
  productName: string;
  material: string;
  productContents: string;
  dimensions: string;
  usageInstructions: string;
  creativeIntent: string;
}
export type ProductResponse = ProductData & { projectId: number };

function auth() {
  const token = sessionStorage.getItem('ax_access_token');
  const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
  const raw = user?.id ? sessionStorage.getItem(`ax_active_project_${user.id}`) : null;
  const projectId = Number(raw);
  if (!token) throw new Error('로그인이 필요합니다.');
  if (!raw || !Number.isSafeInteger(projectId) || projectId <= 0)
    throw new Error('진행 중인 AX 프로젝트가 없습니다. 목표 선택을 먼저 진행해주세요.');
  return { token, projectId };
}

async function request(method: 'PUT' | 'GET', data?: ProductData): Promise<ProductResponse | null> {
  const { token, projectId } = auth();
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/product`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(data ? { 'Content-Type': 'application/json' } : {}) },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
  } catch {
    throw new Error('백엔드에 연결하지 못했습니다.');
  }
  if (method === 'GET' && response.status === 204) return null;
  if (!response.ok) {
    if (response.status === 401) throw new Error('로그인이 만료되었습니다.');
    if (response.status === 403) throw new Error('프로젝트 접근 권한이 없습니다.');
    const body = await response.json().catch(() => null) as { message?: string; detail?: string } | null;
    throw new Error(body?.message || body?.detail || `상품 정보 요청 실패 (HTTP ${response.status})`);
  }
  return response.json() as Promise<ProductResponse>;
}
export const saveProduct = (data: ProductData) => request('PUT', data);
export const loadProduct = () => request('GET');
