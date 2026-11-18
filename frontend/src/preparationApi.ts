export interface PreparationData {
  projectName: string;
  projectDescription: string;
  salesExperience: string;
  preparedMaterials: string[];
  otherMaterials: string;
  desiredStartMonth: string;
  constraints: string;
}

export interface PreparationResponse extends PreparationData {
  projectId: number;
}

function credentials(requestedProjectId?: number): { token: string; projectId: number } {
  const token = sessionStorage.getItem('ax_access_token');
  if (!token) throw new Error('로그인 정보가 없습니다. 다시 로그인해주세요.');

  const user = JSON.parse(sessionStorage.getItem('ax_user') || 'null') as { id?: number } | null;
  if (!user?.id) throw new Error('로그인 사용자 정보를 확인할 수 없습니다.');

  const raw = sessionStorage.getItem(`ax_active_project_${user.id}`);
  const projectId = requestedProjectId ?? Number(raw);
  if (!Number.isSafeInteger(projectId) || projectId <= 0) {
    throw new Error('선택된 AX 프로젝트가 없습니다. 목표 선택 화면에서 다시 시작해주세요.');
  }
  return { token, projectId };
}

async function request(method: 'GET' | 'PUT', data?: PreparationData, project?: number): Promise<PreparationResponse | null> {
  const { token, projectId } = credentials(project);
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/preparation`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(data ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결하지 못했습니다.');
  }
  if (method === 'GET' && response.status === 204) return null;
  if (!response.ok) {
    if (response.status === 401) throw new Error('로그인이 만료되었습니다. 다시 로그인해주세요.');
    if (response.status === 403) throw new Error('해당 프로젝트의 수정 권한이 없습니다.');
    if (response.status === 404) throw new Error('저장된 준비 상태 또는 프로젝트가 없습니다.');
    const error = (await response.json().catch(() => null)) as { message?: string; detail?: string } | null;
    throw new Error(error?.message || error?.detail || `준비 상태 요청 실패 (HTTP ${response.status})`);
  }
  return response.json() as Promise<PreparationResponse>;
}

export const savePreparation = (data: PreparationData) => request('PUT', data);
export const loadPreparation = (projectId?: number) => request('GET', undefined, projectId);
