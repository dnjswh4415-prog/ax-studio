import { useEffect, useState } from 'react';

type State<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error' };

/** An older project/request cannot replace results from the current scope. */
export function useArchiveLoad<T>(projectId: number, load: (projectId: number) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ projectId: number; attempt: number; state: State<T> }>();
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => active ? load(projectId) : undefined).then(data => {
      if (active && data !== undefined) setResult({ projectId, attempt, state: { status: 'ready', data } });
    }).catch(() => {
      if (active) setResult({ projectId, attempt, state: { status: 'error' } });
    });
    return () => { active = false; };
  }, [projectId, attempt, load]);
  const state: State<T> = result?.projectId === projectId && result.attempt === attempt
    ? result.state : { status: 'loading' };
  return [state, () => setAttempt(value => value + 1)] as const;
}
