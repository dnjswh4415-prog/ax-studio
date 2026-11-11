import { useContext, useState, type KeyboardEvent } from 'react';
import { DesignNode, DesignText } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { AuthIntroduction } from '../components/AuthIntroduction';
import { AuthHeader } from '../components/AuthHeader';
import { FormField } from '../components/FormField';
import { StudioContext } from '../interaction';
import { requestPasswordReset } from '../passwordResetApi';

export type PasswordPageState = 'forgot' | 'reset_sent';

export default function PasswordPage({ variant = 'forgot' }: { variant?: string }) {
  const c = useContext(StudioContext);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const sent = variant === 'reset_sent';

  async function send() {
    if (sending) return;
    const email = String(c?.values.email ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('올바른 이메일 주소를 입력해주세요.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await requestPasswordReset(email);
      c?.navigate('reset_sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : '재설정 메일을 보내지 못했습니다.');
    } finally { setSending(false); }
  }

  function handleEnter(e: KeyboardEvent<HTMLElement>) {
    if (!sent && e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      e.stopPropagation();
      void send();
    }
  }

  return (
    <DesignNode className="ax-eedaf94875" data-name={sent ? '00 · reset_sent / 재설정 안내' : '00 · forgot / 비밀번호 찾기'}
      onKeyDownCapture={handleEnter}>
      <AuthHeader variant={sent ? 'reset_sent' : 'forgot'} />
      <DesignNode className={sent ? 'ax-8cfb6c118b' : 'ax-047a72568a'} data-name="Entry layout">
        <AuthIntroduction variant={sent ? undefined : 'forgot'} />
        <DesignNode className="ax-6989260a8f" data-name="B / 인증 카드">
          <DesignNode className={sent ? 'ax-e7a03112f2' : 'ax-c6f2ddefcd'} data-name="Heading">
            <DesignText className={sent ? 'ax-5a5b9fed38' : 'ax-8c54f03107'}>
              {sent ? '메일함을 확인해주세요' : '비밀번호 찾기'}
            </DesignText>
            <DesignText className={sent ? 'ax-48f7793f79' : 'ax-74a0a40f2f'}>
              {sent ? '가입된 일반 회원 이메일이라면 비밀번호 재설정 링크를 보내드렸어요.' : '가입한 이메일 주소로 비밀번호 재설정 링크를 보내드립니다.'}
            </DesignText>
          </DesignNode>
          {!sent ? (
            <DesignNode className="ax-950c95ba2c" data-name="B / 입력 항목">
              <FormField appearance="authentication" field="이메일" value="example@email.com" />
            </DesignNode>
          ) : (
            <DesignNode className="ax-0eb3a000ca" data-name="재설정 안내">
              <DesignText className="ax-698809bd30">메일이 보이지 않나요?</DesignText>
              <DesignText className="ax-c07a927f29">
                스팸 메일함을 확인하거나 입력한 이메일을 다시 확인해주세요. 링크는 30분 동안 유효해요.
              </DesignText>
            </DesignNode>
          )}
          {error && <p role="alert" style={{ color: '#b33d2b', fontSize: 13, margin: '12px 0' }}>{error}</p>}
          {!sent ? (
            <ActionButton as="link" className="ax-e6ccb19303" data-name="B / 비밀번호 재설정"
              labelClassName="ax-8135be94f4" label={sending ? '메일 발송 중...' : '재설정 메일 보내기'}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); void send(); }} />
          ) : (
            <ActionButton as="link" className="ax-e6ccb19303" labelClassName="ax-6fb8682562"
              label="로그인 화면으로 돌아가기"
              interaction={{ type: 'navigate', screen: 'login' }} />
          )}
          <ActionButton as="link" className={sent ? 'ax-f10122ddff' : 'ax-5853474036'}
            labelClassName={sent ? 'ax-c827e2c56b' : 'ax-95907800fd'}
            label={sent ? '이메일 다시 입력' : '로그인 화면으로 돌아가기'}
            interaction={{ type: 'navigate', screen: sent ? 'forgot' : 'login' }} />
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
