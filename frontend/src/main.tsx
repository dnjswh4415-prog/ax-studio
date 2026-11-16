import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from './StudioFlow';
import PasswordResetPage from './pages/PasswordResetPage';
import { AXLogoNavigation } from './components/AXLogoNavigation';
import { screenRoutes, type StudioScreen } from './routing';
import { handleStudioAction } from './authApi';
import './password-reset.css';
import './ax-logo-navigation.css';

function resolveInitialScreen(): StudioScreen {
  const legacyHash = window.location.hash.match(/^#\/([^?#]+)/);
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const queryScreen = new URLSearchParams(window.location.search).get('screen');
  const requested = legacyHash
    ? decodeURIComponent(legacyHash[1])
    : pathname || queryScreen || 'login';
  const hasSession = Boolean(sessionStorage.getItem('ax_access_token'));
  const candidate = hasSession && requested === 'login' ? 'home'
    : hasSession && ['goal', 'goal_selected', 'brand_goal'].includes(requested)
      ? 'channel' : requested;
  const guarded = !hasSession && candidate === 'home' ? 'login' : candidate;
  const selected: StudioScreen = guarded in screenRoutes
    ? (guarded as StudioScreen) : 'login';
  if (legacyHash || pathname !== selected || queryScreen) {
    window.history.replaceState({}, '', `/${selected}`);
  }
  return selected;
}

// 이메일로 받은 재설정 링크는 StudioFlow의 Figma manifest와 분리해 표시.
const isResetLink = window.location.pathname.replace(/\/+$/, '') === '/reset-password';
const initialScreen = isResetLink ? 'login' : resolveInitialScreen();
const root = document.getElementById('root');
if (!root) throw new Error('#root element is missing');

createRoot(root).render(
  <StrictMode>
    {isResetLink ? <PasswordResetPage /> : (
      <>
        <AXLogoNavigation />
        <StudioFlow initialScreen={initialScreen} onAction={handleStudioAction} />
      </>
    )}
  </StrictMode>,
);
