import type { StudioAction, StudioValues } from './interaction';
import type { StudioActionResult } from './StudioFlow';
import { requestPasswordReset } from './passwordResetApi';
import { checkSession } from './sessionGuard';

type ApiError = {
  message?: string;
  errors?: Record<string, string>;
};

type LoginResponse = {
  id: number;
  email: string;
  name: string;
  role: string;
  accessToken: string;
  tokenType: string;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  } catch {
    throw new Error('백엔드 서버에 연결할 수 없습니다. Spring Boot가 8080 포트에서 실행 중인지 확인해주세요.');
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body as ApiError | null;
    const fieldError = error?.errors && Object.values(error.errors)[0];
    throw new Error(fieldError || error?.message || `요청 실패 (HTTP ${response.status})`);
  }
  return body as T;
}

export async function handleStudioAction(
  action: StudioAction,
  values: Readonly<StudioValues>,
): Promise<StudioActionResult | void> {
  const email = String(values.email ?? '').trim();
  const password = String(values.password ?? '');

  switch (action) {
    case 'login': {
      const result = await request<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveLogin(result);
      return { message: `${result.name}님, 로그인되었습니다.`, nextScreen: 'home' };
    }
    case 'signup': {
      if (password.length < 8) throw new Error('비밀번호는 8자 이상이어야 합니다.');
      const phone = String(values.phone ?? '').replace(/\D/g, '');
      if (!/^010\d{8}$/.test(phone)) throw new Error('전화번호를 01012345678 형식으로 입력해주세요.');
      await request('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          name: String(values.name ?? '').trim(),
          phone,
        }),
      });
      return { message: '회원가입이 완료되었습니다. 로그인해주세요.', nextScreen: 'login' };
    }
    case 'checkEmail': {
      const result = await request<{ available: boolean }>(
        `/api/users/check-email?email=${encodeURIComponent(email)}`,
      );
      if (!result.available) throw new Error('이미 사용 중인 이메일입니다.');
      return { message: '사용 가능한 이메일입니다.' };
    }
    case 'kakao':
    case 'naver': {
      const result = await beginSocialLogin(action);
      saveLogin(result);
      return {
        message: `${result.name || '사용자'}님, ${action === 'kakao' ? '카카오' : '네이버'} 로그인되었습니다.`,
        nextScreen: 'home',
      };
    }
    case 'resetPassword': {
      await requestPasswordReset(email);
      return { message: '가입된 일반 회원 이메일이라면 재설정 링크를 발송했어요.' };
    }
    default:
      throw new Error('이 기능은 아직 서버에 연결되지 않았습니다.');
  }
}

export function getAccessToken(): string | null {
  return sessionStorage.getItem('ax_access_token');
}

function saveLogin(result: LoginResponse): void {
  // 현재 개발 단계에서는 탭의 sessionStorage 사용. 운영 환경에선 HttpOnly 쿠키 검토.
  sessionStorage.setItem('ax_access_token', result.accessToken);
  sessionStorage.setItem('ax_token_type', result.tokenType || 'Bearer');
  sessionStorage.setItem('ax_user', JSON.stringify({
    id: result.id,
    email: result.email,
    name: result.name,
    role: result.role,
  }));
  // Regular and OAuth logins both start a new expiration timer.
  checkSession();
}

/**
 * Spring이 OAuth 공급자로 리다이렉트하고, callback 팝업이
 * postMessage로 로그인 결과를 반환한다.
 * 절대로 accessToken을 URL에 포함시키지 않는다.
 */
function beginSocialLogin(provider: 'kakao' | 'naver'): Promise<LoginResponse> {
  return new Promise((resolve, reject) => {
    const backendOrigin = import.meta.env.VITE_BACKEND_ORIGIN || (import.meta.env.PROD ? window.location.origin : 'http://localhost:8080');
    const popup = window.open(
      `${backendOrigin}/api/auth/${provider}`,
      `ax-oauth-${provider}`,
      'popup=yes,width=520,height=720,resizable=yes,scrollbars=yes',
    );
    if (!popup) {
      reject(new Error('로그인 팝업이 차단되었습니다. 브라우저에서 팝업을 허용해주세요.'));
      return;
    }

    let settled = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (interval) clearInterval(interval);
      if (timeout) clearTimeout(timeout);
    };
    const finish = (error?: Error, data?: LoginResponse) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else if (data) resolve(data);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== new URL(backendOrigin).origin) return;
      if (event.source !== popup) return;
      if (!event.data || event.data.type !== 'AX_OAUTH_SUCCESS') return;
      if (event.data.provider !== provider) return;
      const data = event.data.payload as LoginResponse | undefined;
      if (!data || typeof data.accessToken !== 'string' || !data.accessToken) {
        finish(new Error('소셜 로그인 결과에 토큰이 없습니다.'));
        return;
      }
      finish(undefined, data);
      popup.close();
    };
    window.addEventListener('message', onMessage);
    interval = setInterval(() => {
      if (popup.closed) finish(new Error('소셜 로그인 창이 닫혔습니다. 다시 시도해주세요.'));
    }, 700);
    timeout = setTimeout(() => {
      popup.close();
      finish(new Error('소셜 로그인 시간이 초과되었습니다. 다시 시도해주세요.'));
    }, 180000);
  });
}
