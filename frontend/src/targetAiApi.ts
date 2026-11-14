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
  return response.json() as Promise<TargetAiResult>;
}
export async function getOrGenerateTargetSuggestions(): Promise<TargetAiResult> {
  try { return await request('GET'); }
  catch (e) {
    if (e instanceof TargetAiCacheMiss) return request('POST');
    throw e;
  }
}
export async function regenerateTargetSuggestions(): Promise<TargetAiResult> {
  return request('POST');
}
