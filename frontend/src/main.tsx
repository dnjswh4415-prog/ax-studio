import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from './StudioFlow';
import { screenRoutes, type StudioScreen } from './routing';
import { handleStudioAction } from './authApi';

/**
 * Browser History API 기반 일반 URL 라우팅.
 * /#/goal 등 기존 주소도 최초 1회 /goal로 변환합니다.
 * /?screen=goal 방식도 호환합니다.
 */
function resolveInitialScreen(): StudioScreen {
  const legacyHash = window.location.hash.match(/^#\/([^?#]+)/);
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const queryScreen = new URLSearchParams(window.location.search).get('screen');
  const requested = legacyHash
    ? decodeURIComponent(legacyHash[1])
    : pathname || queryScreen || 'login';

  const selected: StudioScreen = requested in screenRoutes
    ? (requested as StudioScreen)
    : 'login';

  // 기존 /#/ 화면, 루트(/), 이전 ?screen= 주소를 새 경로로 정리합니다.
  if (legacyHash || pathname !== selected || queryScreen) {
    window.history.replaceState({}, '', `/${selected}`);
  }
  return selected;
}

const initialScreen = resolveInitialScreen();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StudioFlow initialScreen={initialScreen} onAction={handleStudioAction} />
  </StrictMode>,
);
