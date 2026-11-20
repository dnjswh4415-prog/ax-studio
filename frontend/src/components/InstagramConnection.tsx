import { useCallback, useEffect, useRef, useState } from 'react';
import { disconnectInstagram, getInstagramStatus, startInstagramOAuth, type InstagramStatus } from '../instagramApi';

const message = (error: unknown) => error instanceof Error ? error.message : 'Instagram 연결을 확인하지 못했습니다.';
const signature = (status: InstagramStatus) => JSON.stringify(status.accounts);

export function InstagramConnection({ projectId }: { projectId: number | null }) {
  const [status, setStatus] = useState<InstagramStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const popup = useRef<Window | null>(null);
  const baseline = useRef('');
  const active = useRef(true);
  const locked = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; popup.current?.close(); };
  }, []);

  const refresh = useCallback(async () => {
    if (!projectId) return;
    try {
      const next = await getInstagramStatus(projectId);
      if (active.current) { setStatus(next); setError(''); }
      return next;
    } catch (failure) { if (active.current) setError(message(failure)); }
  }, [projectId]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!waiting || !projectId) return;
    let disposed = false;
    let timer: number;
    const deadline = Date.now() + 10 * 60_000;
    const check = async () => {
      try {
        const next = await getInstagramStatus(projectId);
        if (disposed) return;
        setStatus(next);
        if (next.connected && signature(next) !== baseline.current) {
          setWaiting(false); setNotice('Instagram 계정이 연결됐습니다.');
          popup.current?.close(); return;
        }
        if (Date.now() >= deadline) {
          setWaiting(false); setError('인증 대기 시간이 지났습니다. 연결 상태를 확인하거나 다시 연결해 주세요.');
          popup.current?.close(); return;
        }
        timer = window.setTimeout(check, 5000);
      } catch (failure) { if (!disposed) { setWaiting(false); setError(message(failure)); } }
    };
    timer = window.setTimeout(check, 2000);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [waiting, projectId]);

  const connect = async () => {
    if (!projectId || locked.current || waiting) return;
    const opened = window.open('about:blank', '_blank', 'popup,width=650,height=780');
    if (!opened) { setError('팝업이 차단됐습니다. 이 사이트의 팝업을 허용한 후 다시 시도해 주세요.'); return; }
    popup.current = opened;
    opened.opener = null;
    locked.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const previous = await getInstagramStatus(projectId);
      baseline.current = signature(previous);
      const { authorizationUrl } = await startInstagramOAuth(projectId);
      if (!active.current) { opened.close(); return; }
      const url = new URL(authorizationUrl);
      if (url.protocol !== 'https:' || url.pathname !== '/api/instagram/oauth/launch' || url.username || url.password) {
        throw new Error('Instagram 인증 주소를 확인하지 못했습니다.');
      }
      opened.location.href = url.href;
      setWaiting(true);
    } catch (failure) { opened.close(); if (active.current) setError(message(failure)); }
    finally { locked.current = false; if (active.current) setBusy(false); }
  };

  const disconnect = async (id: number) => {
    if (!projectId || locked.current || waiting) return;
    locked.current = true; setBusy(true); setError(''); setNotice('');
    try {
      await disconnectInstagram(projectId, id);
      await refresh();
      if (active.current) setNotice('Instagram 계정 연결을 해제했습니다.');
    } catch (failure) { if (active.current) setError(message(failure)); }
    finally { locked.current = false; if (active.current) setBusy(false); }
  };

  return <section className="ax-yt-card" aria-label="Instagram 계정 연결">
    <h2>Instagram 계정 연결</h2>
    <p className="ax-yt-muted">Meta 통합 로그인으로 이 프로젝트에 사용할 프로페셔널 계정을 연결해 주세요.</p>
    {!projectId && <p role="alert">홈에서 프로젝트를 먼저 열어 주세요.</p>}
    {projectId && !status && !error && <p role="status">연결 상태를 확인하고 있습니다…</p>}
    {status && <p role="status">{status.connected ? '연결된 계정이 있습니다.' : '현재 연결된 계정이 없습니다.'}</p>}
    {status?.accounts.filter(account => account.status !== 'DISCONNECTED').map(account => <div key={account.id}>
      <strong>@{account.username}</strong>
      <p className="ax-yt-muted">{account.status === 'EXPIRED' ? '인증 만료 · 다시 연결해 주세요.'
        : account.canPublish ? '게시 권한 승인됨' : '게시 권한 없음 · Meta 권한 설정을 확인해 주세요.'}</p>
      <button type="button" className="ax-yt-link" disabled={busy || waiting} onClick={() => void disconnect(account.id)}>계정 연결 해제</button>
    </div>)}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {waiting && <p role="status">새 창에서 Meta 로그인과 계정 선택을 완료해 주세요. 연결 상태를 확인하고 있습니다.</p>}
    <div className="ax-yt-actions">
      <button type="button" className="ax-yt-primary" disabled={!projectId || busy || waiting} onClick={() => void connect()}>
        {busy ? '처리 중…' : waiting ? '연결 확인 중…' : status?.connected ? 'Instagram 다시 연결' : 'Instagram 계정 연결'}
      </button>
      {waiting ? <button type="button" className="ax-yt-ghost" onClick={() => {
        setWaiting(false); popup.current?.close(); void refresh();
        setNotice('연결 확인을 중지했습니다. 완료되지 않았다면 다시 연결해 주세요.');
      }}>연결 확인 중지</button> : <button type="button" className="ax-yt-ghost" disabled={!projectId || busy} onClick={() => void refresh()}>상태 새로고침</button>}
    </div>
  </section>;
}
