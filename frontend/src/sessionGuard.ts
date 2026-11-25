/**
 * AX Studio JWT session guard.
 *
 * A JWT expiry timestamp is a UI hint, not an authentication decision. Spring
 * Security remains authoritative; an authenticated API's HTTP 401 also logs
 * out this tab and redirects to the login screen.
 */
const ACCESS_KEY = 'ax_access_token';
const EXPIRED_LOGIN = '/login?session=expired';
const MAX_TIMEOUT = 2_147_483_647;

let installed = false;
let redirecting = false;
let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function expiryMillis(token: string): number | null {
  try {
    const encoded = token.split('.')[1];
    if (!encoded) return null;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const payload: unknown = JSON.parse(decoded);
    if (typeof payload !== 'object' || payload === null || !('exp' in payload)) return null;
    const exp = payload.exp;
    return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : null;
  } catch {
    // Non-JWT or malformed payloads still need the authoritative API 401 check.
    return null;
  }
}

function clearExpiryTimer(): void {
  if (expiryTimer !== undefined) {
    clearTimeout(expiryTimer);
    expiryTimer = undefined;
  }
}

/** Never clear project drafts or stored data; remove this tab's auth credentials only. */
/** Explicit logout is local JWT sign-out; saved server projects are untouched. */
export function logoutSession(): void {
  if (!sessionStorage.getItem(ACCESS_KEY) || redirecting) return;
  if (!window.confirm('로그아웃할까요? 저장하지 않은 작업은 사라질 수 있어요.')) return;
  redirecting = true;
  clearExpiryTimer();
  // Clear active project pointers before removing the identity.
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith('ax_active_project_')) sessionStorage.removeItem(key);
  }
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem('ax_token_type');
  sessionStorage.removeItem('ax_user');
  window.location.replace('/login');
}

export function expireSession(expectedToken?: string): void {
  const current = sessionStorage.getItem(ACCESS_KEY);
  if (!current || (expectedToken !== undefined && current !== expectedToken) || redirecting) return;

  redirecting = true;
  clearExpiryTimer();
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem('ax_token_type');
  sessionStorage.removeItem('ax_user');

  // Password reset links are public. Never destroy an active reset-password URL.
  if (window.location.pathname.replace(/\/+$/, '') === '/reset-password') return;

  // Full replacement prevents Back from reopening a stale protected React screen.
  window.location.replace(EXPIRED_LOGIN);
}

/** Sync the expiry timer after app startup and every successful regular/social login. */
export function checkSession(): boolean {
  clearExpiryTimer();
  const token = sessionStorage.getItem(ACCESS_KEY);
  if (!token) return false;

  const expires = expiryMillis(token);
  if (expires === null) return true; // API 401 handles unverifiable clients.

  const remaining = expires - Date.now();
  if (remaining <= 0) {
    expireSession(token);
    return false;
  }
  expiryTimer = setTimeout(() => {
    if (sessionStorage.getItem(ACCESS_KEY) === token) checkSession();
  }, Math.min(remaining, MAX_TIMEOUT));
  return true;
}

function tokenFromRequest(input: RequestInfo | URL, init?: RequestInit): string | null {
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  const authorization = headers.get('Authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function isProtectedApi(input: RequestInfo | URL): boolean {
  try {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    return url.origin === window.location.origin
      && url.pathname.startsWith('/api/')
      && !url.pathname.startsWith('/api/auth/')
      && !url.pathname.startsWith('/api/users/check-email');
  } catch {
    return false;
  }
}

/** A 401 from the CURRENT JWT is session expiration; never redirect for login failure or 403. */
export function handleProtectedUnauthorized(status: number, token: string | null): void {
  if (status === 401 && token && token === sessionStorage.getItem(ACCESS_KEY))
    expireSession(token);
}

/** Browser Back/Forward must not reopen a private screen after auth was removed. */
function protectHistoryEntry(): void {
  if (redirecting || sessionStorage.getItem(ACCESS_KEY)) return;
  const route = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const publicScreens = new Set([
    '', 'landing', 'login', 'login_error', 'login_visible',
    'signup', 'signup_agreed', 'signup_error',
    'forgot', 'reset_sent', 'reset-password',
  ]);
  if (!publicScreens.has(route)) window.location.replace('/login');
}

export function installSessionGuard(): void {
  if (installed) return;
  installed = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const response = await originalFetch(input, init);
    if (response.status === 401 && isProtectedApi(input))
      handleProtectedUnauthorized(response.status, tokenFromRequest(input, init));
    return response;
  };

  const checkOnReturn = () => {
    checkSession();
    protectHistoryEntry();
  };
  window.addEventListener('focus', checkOnReturn);
  window.addEventListener('pageshow', checkOnReturn);
  window.addEventListener('popstate', checkOnReturn);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkOnReturn();
  });
  checkSession();
}
