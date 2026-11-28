import type { StudioValues } from './interaction';

export interface CoachMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
}

export interface CoachHistory {
  messages: CoachMessage[];
  before: number | null;
}

export class CoachError extends Error {
  constructor(readonly status: number, message?: string) {
    super(message || ({
      400: '질문 또는 페이지 정보가 올바르지 않아요.',
      401: '로그인이 만료됐어요. 다시 로그인해주세요.',
      403: '프로젝트에 접근할 권한이 없어요.',
      404: '프로젝트를 찾을 수 없어요.',
      409: '다른 질문을 처리 중이거나 새 대화가 저장됐어요. 대화를 갱신한 뒤 다시 보내주세요.',
      429: 'AI 요청 한도에 도달했어요. 잠시 후 다시 시도해주세요.',
      502: 'AI 응답을 받아오지 못했어요. 대화를 다시 연결한 뒤 시도해주세요.',
      503: 'AX 코치 연결 설정이 준비되지 않았어요. 관리자에게 문의해주세요.',
      504: 'AI 응답 시간이 초과됐어요. 다시 시도해주세요.',
    }[status] ?? `AX 코치 요청을 처리하지 못했어요. (HTTP ${status}) 다시 시도해주세요.`));
  }
}

async function request(projectId: number, token: string, signal: AbortSignal, options?: RequestInit, before?: number) {
  const response = await fetch(`/api/ax/projects/${projectId}/coach${before ? `?before=${before}` : ''}`, {
    ...options,
    signal,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, ...(options?.body && { 'Content-Type': 'application/json' }) },
  });
  if (!response.ok) throw new CoachError(response.status);
  return response;
}

export async function getCoachHistory(projectId: number, token: string, signal: AbortSignal, before?: number): Promise<CoachHistory> {
  const response = await request(projectId, token, signal, undefined, before);
  return response.json();
}

type CoachEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; messages: CoachMessage[] }
  | { type: 'error'; status: number; message: string };

export async function sendCoachMessage(
  projectId: number, token: string, signal: AbortSignal,
  body: { message: string; screen: string; page: string; after: number; writing: StudioValues },
  onDelta: (text: string) => void,
): Promise<CoachMessage[]> {
  const response = await request(projectId, token, signal, { method: 'POST', body: JSON.stringify(body) });
  if (!response.body || !response.headers.get('content-type')?.includes('application/x-ndjson')) throw new CoachError(502);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const lines = (buffer + chunk.value).split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line) as CoachEvent;
        if (event.type === 'delta') onDelta(event.text);
        if (event.type === 'error') throw new CoachError(event.status, event.message);
        if (event.type === 'done') return event.messages;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  throw new CoachError(502, 'AX 코치와의 연결이 끊겼어요. 대화를 갱신한 뒤 다시 시도해주세요.');
}

export async function suggestCoachChanges(
  projectId: number, token: string, screen: string,
  messageId: number, writing: StudioValues,
): Promise<Record<string, string>> {
  const response = await fetch(`/api/ax/projects/${projectId}/coach/suggestions`, {
    method: 'POST',
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ screen, messageId, writing }),
  });
  if (!response.ok) {
    let message = response.status === 422 ? '현재 답변에서 바로 적용할 수 있는 수정안을 찾지 못했어요.'
      : response.status === 502 ? '추천안 변환 응답을 확인하지 못했어요. 잠시 후 다시 시도해주세요.'
      : `AX 코치 추천안을 분석하지 못했어요. (HTTP ${response.status})`;
    try { const error = await response.json(); message = error.message || error.detail || message; }
    catch { /* keep a safe default error */ }
    throw new CoachError(response.status, message);
  }
  const result = await response.json() as { changes: Record<string, string> };
  return result.changes;
}
