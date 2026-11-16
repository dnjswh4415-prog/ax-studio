import { activeProjectId } from './workspaceApi';

export type BrandConceptSuggestion = {
  code: 'A' | 'B';
  title: string;
  keywords: string;
  message: string;
  reason: string;
};
export type BrandNameSuggestion = {
  name: string;
  meaning: string;
  slogan: string;
  tone: string;
};
export type BrandSuggestionResult<T> = {
  analysis: string;
  items: T[];
};

export class BrandAiNotFound extends Error {}

function credentials(): { token: string; projectId: number } {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = activeProjectId();
  if (!token || !projectId) throw new Error('로그인 후 진행 중인 프로젝트를 선택해주세요.');
  return { token, projectId };
}

async function request<T>(kind: 'concepts' | 'names', method: 'GET' | 'POST'): Promise<BrandSuggestionResult<T>> {
  const { token, projectId } = credentials();
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/branding/ai/${kind}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결하지 못했습니다.');
  }
  if (response.status === 404 && method === 'GET') throw new BrandAiNotFound('아직 AI 추천이 없습니다.');
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { message?: string; detail?: string }
      | null;
    throw new Error(body?.detail || body?.message ||
      `AI 브랜딩 요청 실패 (HTTP ${response.status})`);
  }
  return response.json() as Promise<BrandSuggestionResult<T>>;
}
// StrictMode 재마운트/화면 이동에서 같은 프로젝트에 AI POST를 중복 호출하지 않도록 합니다.
const pendingConcepts = new Map<number, Promise<BrandSuggestionResult<BrandConceptSuggestion>>>();
const pendingNames = new Map<number, Promise<BrandSuggestionResult<BrandNameSuggestion>>>();
function singleFlight<T>(
  pending: Map<number, Promise<BrandSuggestionResult<T>>>,
  job: () => Promise<BrandSuggestionResult<T>>,
): Promise<BrandSuggestionResult<T>> {
  const id = activeProjectId();
  if (!id) return Promise.reject(new Error('현재 프로젝트가 없습니다.'));
  const found = pending.get(id);
  if (found) return found;
  const promise = job();
  pending.set(id, promise);
  void promise.finally(() => { if (pending.get(id) === promise) pending.delete(id); }).catch(() => {});
  return promise;
}
export function getOrGenerateConcepts() {
  return singleFlight(pendingConcepts, async () => {
    try { return await request<BrandConceptSuggestion>('concepts', 'GET'); }
    catch (e) {
      if (e instanceof BrandAiNotFound) return request<BrandConceptSuggestion>('concepts', 'POST');
      throw e;
    }
  });
}
export function regenerateConcepts() {
  return request<BrandConceptSuggestion>('concepts', 'POST');
}
export function getOrGenerateNames() {
  return singleFlight(pendingNames, async () => {
    try { return await request<BrandNameSuggestion>('names', 'GET'); }
    catch (e) {
      if (e instanceof BrandAiNotFound) return request<BrandNameSuggestion>('names', 'POST');
      throw e;
    }
  });
}
export function regenerateNames() {
  return request<BrandNameSuggestion>('names', 'POST');
}
