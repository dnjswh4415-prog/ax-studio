export type BrandingConcept = 'A' | 'B' | 'MANUAL';
export type BrandingStatus = 'CONCEPT_SELECTED' | 'CONFIRMED';

export interface BrandingPayload {
  conceptCode: BrandingConcept;
  brandName?: string;
  slogan?: string;
  tone?: string;
  status: BrandingStatus;
}
export interface BrandingRecord extends BrandingPayload {
  projectId: number;
  conceptName: string;
}

function auth(requestedProjectId?: number): { projectId: number; token: string } {
  const token = sessionStorage.getItem('ax_access_token');
  let id: number | undefined;
  try {
    id = (JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null)?.id;
  } catch { /* invalid user state */ }
  const raw = id ? sessionStorage.getItem(`ax_active_project_${id}`) : null;
  const projectId = requestedProjectId ?? (raw && /^\d+$/.test(raw) ? Number(raw) : 0);
  if (!token || !id) throw new Error('다시 로그인해주세요.');
  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    throw new Error('활성 프로젝트가 없습니다. 먼저 프로젝트를 선택해주세요.');
  }
  return { projectId, token };
}

export async function saveBranding(data: BrandingPayload): Promise<BrandingRecord> {
  const { projectId, token } = auth();
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/branding`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결하지 못했습니다.');
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    let detail = '';
    try {
      const error = JSON.parse(body) as { detail?: string; message?: string };
      detail = error.detail || error.message || '';
    } catch { detail = body.slice(0, 120); }
    throw new Error(`브랜딩 저장 실패 (HTTP ${response.status})${detail ? ': ' + detail : ''}. 입력값은 유지돼요. 다시 시도해주세요.`);
  }
  return await response.json() as BrandingRecord;
}

export async function loadBranding(requestedProjectId?: number): Promise<BrandingRecord | null> {
  const { projectId, token } = auth(requestedProjectId);
  const response = await fetch(`/api/ax/projects/${projectId}/branding`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`브랜딩 조회 실패 (HTTP ${response.status})`);
  return await response.json() as BrandingRecord;
}
