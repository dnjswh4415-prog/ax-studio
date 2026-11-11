import { useEffect, useState, type FormEvent } from 'react';
import { AuthHeader } from '../components/AuthHeader';
import { AuthIntroduction } from '../components/AuthIntroduction';
import { confirmPasswordReset, inspectPasswordResetToken } from '../passwordResetApi';
import '../design.css';
import '../interaction.css';
import '../password-reset.css';

type ResetStatus = 'checking' | 'ready' | 'invalid' | 'unavailable' | 'done';

/** 기존 AX Studio 인증 화면을 그대로 활용하며, 오류 종류를 정확히 구분합니다. */
export default function PasswordResetPage() {
  // 페이지 이동 후 토큰이 사라지지 않도록 처음 URL에서 보관합니다.
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token')?.trim() ?? '');
  const homeHref = sessionStorage.getItem('ax_access_token') ? '/plan' : '/login';
  const [status, setStatus] = useState<ResetStatus>('checking');
  const [inspectionMessage, setInspectionMessage] = useState('');
  const [verifyAttempt, setVerifyAttempt] = useState(0);
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!token) {
      setInspectionMessage('메일에 포함된 인증 토큰이 주소에 전달되지 않았습니다. 메일의 버튼을 다시 클릭해주세요.');
      setStatus('invalid');
      return () => { active = false; };
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
      setInspectionMessage('인증 링크가 일부 누락되었거나 잘못 복사되었습니다. 메일의 버튼을 다시 클릭해주세요.');
      setStatus('invalid');
      return () => { active = false; };
    }
    setStatus('checking');
    void inspectPasswordResetToken(token)
      .then((result) => {
        if (!active) return;
        if (result.kind === 'valid') {
          setStatus('ready');
          setInspectionMessage('');
        } else if (result.kind === 'invalid') {
          setStatus('invalid');
          setInspectionMessage('링크가 만료되었거나 이미 사용되었거나, 서버 DB에 저장된 토큰과 일치하지 않습니다.');
        } else {
          setStatus('unavailable');
          setInspectionMessage(result.message);
        }
      })
      .catch(() => {
        if (active) {
          setStatus('unavailable');
          setInspectionMessage('링크 검증 중 예상하지 못한 오류가 발생했습니다.');
        }
      });
    return () => { active = false; };
  }, [token, verifyAttempt]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || status !== 'ready') return;
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError('비밀번호는 8자 이상, 72바이트 이하로 입력해주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('새 비밀번호와 확인 값이 일치하지 않습니다.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await confirmPasswordReset(token, password);
      setPassword('');
      setPasswordConfirm('');
      setStatus('done');
      window.history.replaceState({}, '', '/reset-password');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ax-entry-root ax-reset-v2" data-name="AX Studio / 새 비밀번호 설정">
      <div className="ax-reset-v2-header">
        <AuthHeader variant="default" />
        <a className="ax-reset-v2-header-home" href={homeHref}
          aria-label="AX Studio 홈으로 이동" title="AX Studio 홈으로 이동" />
      </div>
      <main className="ax-reset-v2-entry" data-name="비밀번호 재설정 레이아웃">
        <AuthIntroduction variant="forgot" />
        <section className="ax-reset-v2-card" aria-labelledby="ax-reset-v2-title">
          {status === 'checking' && (
            <div className="ax-reset-v2-state" role="status" aria-live="polite">
              <span className="ax-reset-v2-spinner" aria-hidden="true" />
              <h1 id="ax-reset-v2-title">재설정 링크 확인 중</h1>
              <p>메일에 포함된 비밀번호 재설정 링크를 확인하고 있어요.</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className="ax-reset-v2-state">
              <div className="ax-reset-v2-symbol" aria-hidden="true">!</div>
              <h1 id="ax-reset-v2-title">링크가 유효하지 않아요</h1>
              <p>{inspectionMessage}</p>
              <a className="ax-reset-v2-primary" href="/forgot">재설정 메일 다시 받기</a>
              <a className="ax-reset-v2-secondary" href="/login">로그인 화면으로 돌아가기</a>
            </div>
          )}

          {status === 'unavailable' && (
            <div className="ax-reset-v2-state">
              <div className="ax-reset-v2-symbol" aria-hidden="true">!</div>
              <h1 id="ax-reset-v2-title">서버 연결을 확인해주세요</h1>
              <p role="alert">{inspectionMessage}</p>
              <button type="button" className="ax-reset-v2-primary"
                onClick={() => setVerifyAttempt((n) => n + 1)}>링크 다시 확인하기</button>
              <a className="ax-reset-v2-secondary" href="/login">로그인 화면으로 돌아가기</a>
            </div>
          )}

          {status === 'done' && (
            <div className="ax-reset-v2-state" role="status" aria-live="polite">
              <div className="ax-reset-v2-symbol ax-reset-v2-success" aria-hidden="true">✓</div>
              <h1 id="ax-reset-v2-title">비밀번호를 변경했어요</h1>
              <p>새 비밀번호가 저장되었습니다. 로그인 화면으로 돌아가 다시 로그인해주세요.</p>
              <a className="ax-reset-v2-primary" href="/login">로그인 화면으로 돌아가기</a>
            </div>
          )}

          {status === 'ready' && (
            <>
              <div className="ax-reset-v2-heading">
                <h1 id="ax-reset-v2-title">새 비밀번호 설정</h1>
                <p>새로운 비밀번호를 입력해주세요. (8자 이상, 최대 72바이트)</p>
              </div>
              <form className="ax-reset-v2-form" onSubmit={(event) => void submit(event)}>
                <div className="ax-reset-v2-field">
                  <label htmlFor="ax-reset-password">새 비밀번호</label>
                  <div className="ax-reset-v2-input-group">
                    <input id="ax-reset-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={8} maxLength={72}
                      value={password}
                      onChange={(event) => { setPassword(event.target.value); setError(''); }}
                      placeholder="새 비밀번호를 입력해주세요" required />
                    <button type="button" className="ax-reset-v2-show"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}>
                      {showPassword ? '숨기기' : '보기'}
                    </button>
                  </div>
                </div>
                <div className="ax-reset-v2-field">
                  <label htmlFor="ax-reset-password-confirm">새 비밀번호 확인</label>
                  <input id="ax-reset-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password" minLength={8} maxLength={72}
                    value={passwordConfirm}
                    onChange={(event) => { setPasswordConfirm(event.target.value); setError(''); }}
                    placeholder="비밀번호를 다시 입력해주세요" required />
                </div>
                {error && <p className="ax-reset-v2-error" role="alert">{error}</p>}
                <button type="submit" className="ax-reset-v2-primary" disabled={busy}>
                  {busy ? '변경 중...' : '비밀번호 변경하기'}
                </button>
              </form>
              <a className="ax-reset-v2-secondary" href="/login">로그인 화면으로 돌아가기</a>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
