import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { activeProjectId } from '../../workspaceApi';

const previewStateKey = 'axResultsPreview';

function versionIdFromHistory(projectId: number): number | null {
  const value = window.history.state?.[previewStateKey] as { projectId?: number; id?: number } | undefined;
  if (value?.projectId !== projectId || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0) return null;
  return value.id;
}

export function useArchivePreview(projectId: number) {
  const [openedId, setOpenedId] = useState(() => versionIdFromHistory(projectId));
  const returnFocus = useRef<{ button: HTMLButtonElement; scroller: Element | null; scroll: number } | null>(null);

  useEffect(() => {
    const onPop = () => setOpenedId(versionIdFromHistory(projectId));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [projectId]);
  useLayoutEffect(() => {
    const target = returnFocus.current;
    if (openedId !== null || !target) return;
    if (target.scroller?.isConnected) target.scroller.scrollTop = target.scroll;
    if (target.button.isConnected) target.button.focus({ preventScroll: true });
    returnFocus.current = null;
  }, [openedId]);

  const open = (id: number, button: HTMLButtonElement) => {
    if (activeProjectId() !== projectId) return;
    const scroller = button.closest('[data-name="Task content"]');
    returnFocus.current = { button, scroller, scroll: scroller?.scrollTop || 0 };
    // Store identifiers only; labels always come from the current project list.
    window.history.pushState({ ...window.history.state, [previewStateKey]: { id, projectId } }, '', window.location.href);
    setOpenedId(id);
  };
  const close = () => {
    if (versionIdFromHistory(projectId) !== null) window.history.back();
    else setOpenedId(null);
  };
  return { openedId, open, close };
}
