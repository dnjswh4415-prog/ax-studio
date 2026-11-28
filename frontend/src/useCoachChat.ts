import { useLayoutEffect, useRef, useState } from 'react';
import { CoachError, getCoachHistory, sendCoachMessage, type CoachHistory } from './coachApi';
import type { StudioValues } from './interaction';

const emptyHistory: CoachHistory = { messages: [], before: null };

function errorMessage(error: unknown, signal: AbortSignal) {
  if (signal.aborted) return '응답 대기 시간이 지났어요. 대화를 갱신한 뒤 다시 시도해주세요.';
  if (error instanceof CoachError) return error.message;
  return 'AX 코치와의 연결을 확인해주세요. 대화를 갱신한 뒤 다시 시도할 수 있어요.';
}

export function useCoachChat(projectId: number | null, token: string | null, initiallyOpen=true, sessionRevision=0) {
  const [open, setOpen] = useState(initiallyOpen);
  const [history, setHistory] = useState(emptyHistory);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{ question: string; answer: string } | null>(null);
  const scope = useRef<AbortController | null>(null);
  const inFlight = useRef(false);

  async function load(before?: number) {
    const lifetime = scope.current;
    if (!projectId || !token || !lifetime || lifetime.signal.aborted || inFlight.current) return;
    const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(12000)]);
    inFlight.current = true;
    setLoading(true);
    setError('');
    try {
      const result = await getCoachHistory(projectId, token, signal, before);
      if (lifetime.signal.aborted) return;
      setHistory((old) => before ? { ...result, messages: [...result.messages, ...old.messages] } : result);
      setReady(true);
    } catch (failure) {
      if (!lifetime.signal.aborted) {
        if (!before) setReady(false);
        setError(errorMessage(failure, signal));
      }
    } finally {
      if (!lifetime.signal.aborted) {
        inFlight.current = false;
        setLoading(false);
      }
    }
  }

  useLayoutEffect(() => {
    const lifetime = new AbortController();
    scope.current = lifetime;
    inFlight.current = false;
    setHistory(emptyHistory);
    setReady(false);
    setLoading(false);
    setError('');
    setPending(null);
    void load();
    return () => lifetime.abort();
  }, [projectId, token, sessionRevision]);

  async function send(question: string, screen: string, page: string, writing: StudioValues): Promise<boolean> {
    setOpen(true);
    const lifetime = scope.current;
    if (!projectId || !token || !lifetime || lifetime.signal.aborted || inFlight.current || !ready) return false;
    const message = question.trim();
    if (!message || question.length > 4000) {
      setError('질문을 1~4,000자로 입력해주세요.');
      return false;
    }
    const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(70000)]);
    inFlight.current = true;
    setError('');
    setPending({ question: message, answer: '' });
    try {
      const messages = await sendCoachMessage(projectId, token, signal, {
        message, screen, page, writing, after: history.messages.at(-1)?.id ?? 0,
      }, (text) => {
        if (!lifetime.signal.aborted) setPending((current) => current && { ...current, answer: current.answer + text });
      });
      if (lifetime.signal.aborted) return false;
      setHistory((old) => ({ ...old, messages: [...old.messages, ...messages] }));
      return true;
    } catch (failure) {
      if (!lifetime.signal.aborted) {
        setError(errorMessage(failure, signal));
        // The server may have committed the turn before the connection was lost.
        if (!(failure instanceof CoachError) || failure.status === 409 || failure.status === 502) setReady(false);
      }
      return false;
    } finally {
      if (!lifetime.signal.aborted) {
        inFlight.current = false;
        setPending(null);
      }
    }
  }

  return { projectId, open, setOpen, history, ready, loading, error, pending, load, send };
}
