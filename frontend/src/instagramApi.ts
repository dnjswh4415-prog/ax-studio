import { axFetch, requireAxToken } from './api/axHttp';

export interface InstagramAccount {
  id: number;
  instagramId: string;
  username: string;
  status: 'CONNECTED' | 'EXPIRED' | 'DISCONNECTED';
  expiresAt: string | null;
  updatedAt: string;
  canPublish: boolean | number;
}

export interface InstagramStatus {
  connected: boolean;
  publishPermission: boolean;
  accounts: InstagramAccount[];
}

async function request<T>(projectId: number, method: string, resource: string): Promise<T> {
  const token=requireAxToken('로그인 후 Instagram 계정을 연결해 주세요.');
  if (!Number.isSafeInteger(projectId) || projectId <= 0) throw new Error('프로젝트를 먼저 선택해 주세요.');
  const abort = new AbortController();
  const timer = window.setTimeout(() => abort.abort(), 20_000);
  try {
    const response=await axFetch(`/api/ax/projects/${projectId}/instagram/${resource}`,{method,signal:abort.signal},token);
    const body = await response.json().catch(() => null) as (T & { message?: string }) | null;
    if (!response.ok) throw new Error(body?.message || `Instagram 요청에 실패했습니다. (HTTP ${response.status})`);
    if (!body) throw new Error('Instagram 응답을 확인하지 못했습니다.');
    return body;
  } catch (error) {
    if (abort.signal.aborted) throw new Error('연결 확인 시간이 초과됐습니다. 잠시 후 다시 시도해 주세요.');
    if (error instanceof TypeError) throw new Error('서버에 연결하지 못했습니다. 네트워크 상태를 확인해 주세요.');
    throw error;
  } finally { window.clearTimeout(timer); }
}

export async function getInstagramStatus(project:number):Promise<InstagramStatus> {
  const status=await request<InstagramStatus>(project,'GET','status');
  if(typeof status.connected!=='boolean'||typeof status.publishPermission!=='boolean'||!Array.isArray(status.accounts))
    throw new Error('Instagram 계정 상태 응답이 올바르지 않습니다. 다시 시도해 주세요.');
  return status;
}
export const startInstagramOAuth = (project: number) => request<{ authorizationUrl: string }>(project, 'POST', 'authorize');
export const disconnectInstagram = (project: number, account: number) =>
  request<{ disconnected: boolean }>(project, 'DELETE', `connection?accountId=${account}`);
