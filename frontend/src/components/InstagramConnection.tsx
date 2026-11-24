import { useCallback, useEffect, useRef, useState } from 'react';
import { disconnectInstagram, getInstagramStatus, startInstagramOAuth, type InstagramStatus } from '../instagramApi';
import instagramIcon from '../assets/73f5fc55-788d-447b-bb27-60a62f24d935.svg';

const message = (error: unknown) => error instanceof Error ? error.message : 'Instagram 연결을 확인하지 못했습니다.';
const signature = (status: InstagramStatus) => JSON.stringify(status.accounts);

export function InstagramConnection({ projectId,onStatus,onWaitingChange }: { projectId: number | null;onStatus?:(status:InstagramStatus|null)=>void;onWaitingChange?:(waiting:boolean)=>void }) {
  const [status, setStatus] = useState<InstagramStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const popup = useRef<Window | null>(null);
  const baseline = useRef('');
  const active = useRef(true);
  const locked = useRef(false);
  const errorDialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{onStatus?.(status);},[status]);
  useEffect(()=>{onWaitingChange?.(waiting);},[waiting]);
  useEffect(()=>{if(error&&!errorDialog.current?.open)errorDialog.current?.showModal();else if(!error)errorDialog.current?.close();},[error]);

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

  return <section className="ig-connection" aria-label="Instagram 계정 연결">
    <div className="ig-connection-row"><img src={instagramIcon} alt=""/><div><strong>{waiting?'인스타그램과 연결하는 중이에요':status?.connected?'인스타그램 계정이 연결됐어요':'인스타그램 계정'}</strong><p>{waiting?'새로 열린 로그인 창에서 로그인하고 권한을 허용해 주세요.':status?.connected?status.accounts.filter(item=>item.status==='CONNECTED').map(item=>'@'+item.username).join(', '):'로그인하고 권한을 허용하면 연결이 끝나요.'}</p></div>
    {waiting?<button type="button" className="ig-secondary" onClick={()=>{setWaiting(false);popup.current?.close();void refresh();}}>취소</button>:<button type="button" className="ig-primary" disabled={!projectId||busy} onClick={()=>void connect()}>{busy?'연결 준비 중…':status?.connected?'다른 계정 연결':'인스타그램으로 로그인'}</button>}</div>
    {!projectId && <p role="alert">홈에서 프로젝트를 먼저 열어 주세요.</p>}
    {projectId && !status && !error && <p role="status">연결 상태를 확인하고 있습니다…</p>}
    {status?.accounts.filter(account => account.status !== 'DISCONNECTED').map(account => <div className="ig-connected-account" key={account.id}>
      <strong>@{account.username}</strong>
      <p>{account.status === 'EXPIRED' ? '인증 만료 · 다시 연결해 주세요.'
        : account.canPublish ? '게시 권한 승인됨' : '게시 권한 없음 · Meta 권한 설정을 확인해 주세요.'}</p>
      <button type="button" className="ig-text-button" disabled={busy || waiting} onClick={() => void disconnect(account.id)}>계정 연결 해제</button>
    </div>)}
    {notice && <p role="status">{notice}</p>}
    {waiting&&<aside className="ig-tip"><strong>창이 보이지 않나요?</strong><p>팝업 차단을 해제한 뒤 다시 시도해 주세요.</p><button type="button" className="ig-text-button" onClick={()=>{setWaiting(false);popup.current?.close();}}>다시 시도</button></aside>}
    <dialog ref={errorDialog} className="ig-dialog" aria-labelledby="ig-connection-error" onCancel={()=>setError('')} onClose={()=>setError('')}><span className="ig-dialog-icon">!</span><h2 id="ig-connection-error">인스타그램을 연결하지 못했어요</h2><p role="alert">{error}</p><p>작성한 내용은 그대로 남아 있어요. 다시 연결해 볼까요?</p><div className="ig-dialog-actions"><button type="button" className="ig-secondary" onClick={()=>setError('')}>나중에 연결</button><button type="button" className="ig-primary" onClick={()=>{setError('');void connect();}}>다시 시도</button></div></dialog>
  </section>;
}
