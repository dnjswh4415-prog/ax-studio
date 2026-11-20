import { loadPreparation } from './preparationApi';
import type { StudioValues } from './interaction';

export interface AxProjectSummary {
  id: number;
  title: string;
  status: string;
  goalType: string | null;
  lastScreen: string | null;
  /** Number of explicitly confirmed workflow stages, not last screen visited. */
  completedSteps?: number;
  /** True only when all five stages have been explicitly confirmed. */
  fullyCompleted?: boolean;
  updatedAt: string | null;
}

function credentials(): { token: string; key: string } {
  const token = sessionStorage.getItem('ax_access_token');
  const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
  if (!token || !user?.id) throw new Error('로그인이 필요합니다.');
  return { token, key: `ax_active_project_${user.id}` };
}
export function clearActiveProject(): void {
  const { key } = credentials();
  sessionStorage.removeItem(key);
}
export function selectActiveProject(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('프로젝트 ID가 잘못되었습니다.');
  const { key } = credentials();
  sessionStorage.setItem(key, String(id));
}
export function activeProjectId(): number | null {
  try {
    const { key } = credentials();
    const id = Number(sessionStorage.getItem(key));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch { return null; }
}
async function get<T>(path: string): Promise<T> {
  const { token } = credentials();
  const response = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`프로젝트 조회 실패 (HTTP ${response.status})`);
  return (await response.json()) as T;
}
export function listAxProjects(): Promise<AxProjectSummary[]> {
  return get<AxProjectSummary[]>('/api/ax/projects');
}

/** Delete only the signed-in user's AX project. The backend verifies ownership. */
export async function deleteAxProject(id: number): Promise<void> {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('프로젝트 ID가 잘못되었습니다.');
  const { token, key } = credentials();
  const response = await fetch(`/api/ax/projects/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { message?: string; detail?: string } | null;
    throw new Error(error?.message || error?.detail || `프로젝트 삭제 실패 (HTTP ${response.status})`);
  }
  if (sessionStorage.getItem(key) === String(id)) sessionStorage.removeItem(key);
}
export async function loadSavedWorkspace(id: number): Promise<StudioValues> {
  const result = await get<{ projectId: number; values: StudioValues }>(`/api/ax/projects/${id}/workspace`);
  const values = { ...result.values };
  // DB에 정식 저장된 준비 상태도 복원한다 (아직 작성 안 된 프로젝트는 404 무시).
  try {
    const p = await loadPreparation(id);
    if (p) {
      values.projectName = p.projectName;
      values.projectDescription = p.projectDescription;
      values.salesExperience = p.salesExperience;
      values.preparedMaterials = p.preparedMaterials.join('|');
      values.otherMaterial = p.otherMaterials || '';
      values.startMonth = p.desiredStartMonth || '';
      values.setupConstraints = p.constraints || '';
    }
  } catch { /* 작성 전 단계이거나 저장한 준비 상태가 없음 */ }
  return values;
}
export async function saveProductTarget(payload: {
  targetCustomer: string;
  useCase: string;
  differentiation: string;
}): Promise<void> {
  const { token } = credentials();
  const id = activeProjectId();
  if (!id) throw new Error('프로젝트를 먼저 선택해주세요.');
  const response = await fetch(`/api/ax/projects/${id}/target`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`타깃 정보 저장 실패 (HTTP ${response.status}) ${detail.slice(0, 120)}`);
  }
}
