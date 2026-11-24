import { activeProjectId } from './workspaceApi';

export type TargetAiSuggestion = {
  targetCustomer: string;
  useCase: string;
  differentiation: string;
  reason: string;
};
export type TargetAiResult = {
  analysis: string;
  suggestions: TargetAiSuggestion[];
  sourceHash: string;
};
export class TargetAiCacheMiss extends Error {}

async function request(method: 'GET' | 'POST'): Promise<TargetAiResult> {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = activeProjectId();
  if (!token || !projectId) throw new Error('로그인 후 프로젝트를 선택해주세요.');
  let response: Response;
  try {
    response = await fetch(`/api/ax/projects/${projectId}/target/ai`, {
      method, headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Spring Boot 서버에 연결할 수 없습니다.');
  }
  if (response.status === 404 && method === 'GET') {
    throw new TargetAiCacheMiss('새로운 AI 추천이 필요합니다.');
  }
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as
      | { message?: string; detail?: string }
      | null;
    throw new Error(error?.detail || error?.message ||
      `AI 타깃 추천 실패 (HTTP ${response.status})`);
  }
  const result = await response.json() as TargetAiResult;
  if (!result || !Array.isArray(result.suggestions)) {
    throw new Error('AI 타깃 추천 응답을 확인하지 못했어요. 잠시 후 다시 시도해주세요.');
  }
  return result;
}
// React StrictMode와 빠른 화면 이동으로 동일한 추천이 중복 생성되지 않도록 요청을 공유합니다.
const targetPending = new Map<number, Promise<TargetAiResult>>();
export function getOrGenerateTargetSuggestions(): Promise<TargetAiResult> {
  const projectId = activeProjectId();
  if (!projectId) return Promise.reject(new Error('현재 프로젝트가 없습니다.'));
  const current = targetPending.get(projectId);
  if (current) return current;
  const task = (async () => {
    try { return await request('GET'); }
    catch (e) {
      if (e instanceof TargetAiCacheMiss) return request('POST');
      throw e;
    }
  })();
  targetPending.set(projectId, task);
  void task.finally(() => { if (targetPending.get(projectId) === task) targetPending.delete(projectId); }).catch(() => {});
  return task;
}
export async function regenerateTargetSuggestions(): Promise<TargetAiResult> {
  return request('POST');
}
