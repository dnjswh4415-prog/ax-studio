export interface ResetMessage { message: string; }

export type TokenInspection =
  | { kind: 'valid' }
  | { kind: 'invalid' }
  | { kind: 'error'; message: string };

async function errorMessage(response: Response): Promise<string> {
  const payload = await response.json().catch(() => null) as { message?: string; detail?: string } | null;
  return payload?.message || payload?.detail || `요청 실패 (HTTP ${response.status})`;
}

export async function requestPasswordReset(email: string): Promise<ResetMessage> {
  let response: Response;
  try {
    response = await fetch('/api/auth/password-reset/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch { throw new Error('Spring Boot 서버에 연결할 수 없습니다.'); }
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as ResetMessage;
}

/**
 * 네트워크/HTTP 문제와 진짜 토큰 검증 실패를 구분합니다.
 * 이전 구현은 모두 false로 처리해 '링크 만료'라는 잘못된 화면을 표시했습니다.
 */
export async function inspectPasswordResetToken(token: string): Promise<TokenInspection> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/password-reset/verify?token=${encodeURIComponent(token)}`, {
      method: 'GET',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    return { kind: 'error', message: '백엔드 서버에 연결하지 못했습니다. Spring Boot가 실행 중인지 확인해주세요.' };
  }

  if (response.status === 401 || response.status === 403) {
    return { kind: 'error', message: `비밀번호 재설정 API 접근이 차단되었습니다 (HTTP ${response.status}). SecurityConfig의 permitAll 설정을 확인해주세요.` };
  }
  if (response.status === 404) {
    return { kind: 'error', message: '검증 API를 찾을 수 없습니다 (HTTP 404). PasswordResetController 등록과 서버 재실행을 확인해주세요.' };
  }
  if (!response.ok) {
    return { kind: 'error', message: `검증 서버에서 오류가 발생했습니다 (HTTP ${response.status}). 서버 로그를 확인해주세요.` };
  }
  const payload = await response.json().catch(() => null) as { valid?: unknown } | null;
  if (!payload || typeof payload.valid !== 'boolean') {
    return { kind: 'error', message: '검증 API가 올바른 응답을 반환하지 않았습니다. JSON의 valid 필드를 확인해주세요.' };
  }
  return payload.valid ? { kind: 'valid' } : { kind: 'invalid' };
}

/** 기존 함수와의 하위 호환 */
export async function verifyPasswordResetToken(token: string): Promise<boolean> {
  const inspected = await inspectPasswordResetToken(token);
  if (inspected.kind === 'error') throw new Error(inspected.message);
  return inspected.kind === 'valid';
}

export async function confirmPasswordReset(token: string, newPassword: string): Promise<ResetMessage> {
  let response: Response;
  try {
    response = await fetch('/api/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
  } catch { throw new Error('Spring Boot 서버에 연결할 수 없습니다.'); }
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as ResetMessage;
}
