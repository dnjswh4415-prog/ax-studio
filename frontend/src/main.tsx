import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from './StudioFlow';
import PasswordResetPage from './pages/PasswordResetPage';
import { AXLogoNavigation } from './components/AXLogoNavigation';
import { screenRoutes, type StudioScreen } from './routing';
import { workflowStepForScreen } from './workflow';
import { handleStudioAction } from './authApi';
import { checkSession, installSessionGuard } from './sessionGuard';
import { activeProjectId } from './workspaceApi';
import './ax-tokens.css';
import './password-reset.css';
import './ax-logo-navigation.css';

let initialRestoreScreen: StudioScreen|undefined;
function resolveInitialScreen(): StudioScreen {
  const legacyHash = window.location.hash.match(/^#\/([^?#]+)/);
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const queryScreen = new URLSearchParams(window.location.search).get('screen');
  const requested = legacyHash
    ? decodeURIComponent(legacyHash[1])
    : pathname || queryScreen || 'landing';
  const hasSession = checkSession();
  const publicScreens = new Set<string>([
    'landing','login','login_error','login_visible',
    'signup','signup_agreed','signup_error','forgot','reset_sent',
  ]);
  const candidate = hasSession && requested === 'login' ? 'home'
    : hasSession && ['goal', 'goal_selected', 'brand_goal', 'channel', 'channel_selected', 'store_goal'].includes(requested)
      ? (activeProjectId() ? 'setup' : 'home') : requested;
  const youtubeResult = new URLSearchParams(window.location.search).get('youtube');
  // OAuth return routes and authenticated deep links hydrate their owned project before opening a stage.
  const youtubeReturn = hasSession && candidate === 'sns_youtube' &&
    (youtubeResult === 'connected' || youtubeResult === 'cancelled') && Boolean(activeProjectId());
  if(hasSession&&!youtubeReturn&&workflowStepForScreen(candidate)&&candidate in screenRoutes&&activeProjectId()) initialRestoreScreen=candidate as StudioScreen;
  // All workspace routes require a session, not only /home.
  // A direct URL has no verified, hydrated project state; open Home, then restore the requested stage safely.
  const guarded = !hasSession && !publicScreens.has(candidate) ? 'login'
    : hasSession && !youtubeReturn && (workflowStepForScreen(candidate) || (candidate === 'setup' && !activeProjectId())) ? 'home' : candidate;
  const selected: StudioScreen = guarded in screenRoutes
    ? (guarded as StudioScreen) : 'landing';
  const canonicalPath = selected === 'landing' ? '/' : `/${selected}`;
  if (legacyHash || window.location.pathname !== canonicalPath || queryScreen) {
    window.history.replaceState({}, '', canonicalPath + (youtubeReturn ? window.location.search : ''));
  }
  return selected;
}

// Attach once before the initial route is resolved, so stale JWTs never open work pages.
installSessionGuard();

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
        <StudioFlow initialScreen={initialScreen} initialRestoreScreen={initialRestoreScreen} onAction={handleStudioAction} />
      </>
    )}
  </StrictMode>,
);
