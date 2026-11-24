export type GoalType = 'ONLINE_FUNDING' | 'BRANDING';

type GoalResult = {
  projectId: number;
  goalType: GoalType;
  status: string;
};

export async function saveAxGoal(goalType: GoalType, salesChannel?: 'FUNDING' | 'ONLINE_STORE', createNew = false): Promise<GoalResult> {
  const token = sessionStorage.getItem('ax_access_token');
  if (!token) throw new Error('로그인 정보가 없습니다. 다시 로그인해주세요.');

  let userId = '';
  try {
    const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
    userId = String(user?.id ?? '');
  } catch { /* invalid session user */ }
  if (!userId) throw new Error('사용자 정보를 확인할 수 없습니다. 다시 로그인해주세요.');

  const key = `ax_active_project_${userId}`;
  const prior = sessionStorage.getItem(key);
  const projectId = !createNew && prior && /^\d+$/.test(prior) ? Number(prior) : null;

  let response: Response;
  try {
    response = await fetch('/api/ax/projects/goal', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ projectId, goalType, salesChannel }),
    });
  } catch {
    throw new Error('Spring 서버에 연결할 수 없습니다.');
  }

  if (!response.ok) {
    if (response.status === 401) throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.');
    if (response.status === 404 && projectId !== null) {
      sessionStorage.removeItem(key);
      throw new Error('이전 프로젝트를 찾을 수 없습니다. 다시 선택해주세요.');
    }
    const detail = (await response.json().catch(() => null)) as { message?: string; detail?: string } | null;
    throw new Error(detail?.message || detail?.detail || `목표 저장에 실패했습니다. (HTTP ${response.status})`);
  }
  const result = await response.json() as GoalResult;
  sessionStorage.setItem(key, String(result.projectId));
  return result;
}
