import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from './StudioFlow';
import { screenRoutes, type StudioScreen } from './routing';
import { handleStudioAction } from './authApi';

const requested =
  decodeURIComponent(location.hash.replace(/^#\//, '')) ||
  new URLSearchParams(location.search).get('screen') ||
  'login';
const initialScreen: StudioScreen =
  requested in screenRoutes ? (requested as StudioScreen) : 'login';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StudioFlow initialScreen={initialScreen} onAction={handleStudioAction} />
  </StrictMode>,
);
