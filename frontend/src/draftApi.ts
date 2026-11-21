import type { StudioValues } from './interaction';

function activeProject(requestedProjectId?: number): { projectId: number; token: string } {
  const token = sessionStorage.getItem('ax_access_token');
  const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
  const projectId = requestedProjectId ?? Number(sessionStorage.getItem(`ax_active_project_${user?.id}`));
  if (!token || !user?.id) throw new Error('로그인 후 임시저장을 이용해주세요.');
  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    throw new Error('현재 AX 프로젝트 ID가 없습니다. 먼저 목표를 선택해주세요.');
  }
  return { projectId, token };
}

// Serialize all writers (autosave, manual save, stage confirmation and AI patches)
 // for the same project. Older snapshots must never arrive after a newer one.
const pendingByProject = new Map<number, Promise<void>>();
export function saveAxDraft(screen: string, values: StudioValues): Promise<void> {
  const { projectId, token } = activeProject();
  const payload = JSON.stringify({ screen, values });
  const previous = pendingByProject.get(projectId) || Promise.resolve();
  const current = previous.catch(() => {}).then(async () => {
    const response = await fetch(`/api/ax/projects/${projectId}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: payload,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`임시저장 실패 (HTTP ${response.status}) ${detail.slice(0, 100)}`);
    }
  });
  pendingByProject.set(projectId, current);
  void current.finally(() => {
    if (pendingByProject.get(projectId) === current) pendingByProject.delete(projectId);
  }).catch(() => {});
  return current;
}

export async function loadAxDraft(requestedProjectId?: number): Promise<{ screen: string; values: StudioValues } | null> {
  const { projectId, token } = activeProject(requestedProjectId);
  const response = await fetch(`/api/ax/projects/${projectId}/draft`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`임시저장 조회 실패 (HTTP ${response.status})`);
  return response.json();
}
