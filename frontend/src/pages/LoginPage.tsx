import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { AuthIntroduction } from '../components/AuthIntroduction';
import { AuthHeader } from '../components/AuthHeader';
import { FormField } from '../components/FormField';
import asset0 from '../assets/37a3a2c7-465d-40a0-a1aa-e2414a4e0fb8.svg';
import '../auth-session.css';

interface ViewProps {
  name: string;
  nodeId: string;
  authHeaderVariant?: string;
  appearance: string;
  value: string;
  showcontent: boolean;
}

const baseView = {
  appearance: 'password',
  value: '비밀번호를 입력해주세요',
  showcontent: false,
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  login: {
    ...baseView,
    name: '00-01 · login / 로그인',

    nodeId: '2262:1156',
  },
  login_error: {
    ...baseView,
    name: '00 · login_error / 로그인 오류',

    nodeId: '2284:759',
    authHeaderVariant: 'reset_sent',
    showcontent: true,
  },
  login_visible: {
    ...baseView,
    name: '00 · login_visible / 비밀번호 표시',

    nodeId: '2284:761',
    authHeaderVariant: 'reset_sent',
    appearance: 'password3',
    value: 'password123',
  },
};

export type LoginPageState = 'login' | 'login_error' | 'login_visible';

/** One page; exported design snapshots are represented as view states. */
export default function LoginPage({ variant = 'login' }: { variant?: string }) {
  const props = views[variant] || views['login'];
  return (
    <DesignNode className="ax-eedaf94875" data-name={props.name} data-node-id={props.nodeId}>
      <AuthHeader variant={props.authHeaderVariant} />
      <DesignNode className="ax-8cfb6c118b" data-name="Entry layout">
        <AuthIntroduction />
        <DesignNode className="ax-6989260a8f" data-name="B / 인증 카드">
          <DesignNode className="ax-e7a03112f2" data-name="Heading">
            <DesignText className="ax-5a5b9fed38">{'로그인'}</DesignText>
            <DesignText className="ax-48f7793f79">{'AX Studio에 로그인하세요.'}</DesignText>
          </DesignNode>
          {new URLSearchParams(window.location.search).get('session') === 'expired' && (
            <div role="alert" className="ax-session-expired-notice">
              로그인 세션이 만료되었습니다. 다시 로그인해주세요.
            </div>
          )}
          <DesignNode className="ax-950c95ba2c" data-name="B / 입력 항목">
            <FormField field="이메일" value="example@email.com" />
            <FormField appearance={props.appearance} field="비밀번호" value={props.value} />
          </DesignNode>
          <DesignNode className="ax-c1e2beb19e" data-name="로그인 옵션">
            <DesignNode className="ax-8eb42f0f1b" data-name="B / 로그인 유지 선택">
              <ActionButton
                as="button"
                className="ax-736a19c356"
                labelClassName="ax-9e2417ac68"
                label="☐ 로그인 상태 유지"
              />
            </DesignNode>
            <DesignNode className="ax-78d0bcaaf0" data-name="Spacer" />
            <ActionButton
              as="link"
              className="ax-16dcc55a2d"
              labelClassName="ax-9e2417ac68"
              label="비밀번호를 잊으셨나요?"
              interaction={{ type: 'navigate', screen: 'forgot' }}
            />
          </DesignNode>
          {props.showcontent ? (
            <DesignText className="ax-ff18f07aa2">
              {'이메일과 비밀번호를 다시 확인해주세요.'}
            </DesignText>
          ) : null}
          <ActionButton
            as="link"
            className="ax-e6ccb19303"
            data-name="B / 로그인"
            labelClassName="ax-6fb8682562"
            label="로그인"
            interaction={{ type: 'action', name: 'login' }}
          />
          <DesignNode className="ax-027fa9e2ca" data-name="Social divider">
            <DesignNode className="ax-ece4cc37b0" data-name="Divider" />
            <DesignText className="ax-dd1e223474">{'또는'}</DesignText>
            <DesignNode className="ax-ece4cc37b0" data-name="Divider" />
          </DesignNode>
          <DesignNode className="ax-612d4e274b" data-name="소셜 로그인">
            <DesignNode className="ax-0a34b06f00" data-name="B / 카카오 로그인">
              <ActionButton
                as="link"
                className="ax-34a4ac0c78"
                data-name="B / ●  카카오로 로그인"
                labelClassName="ax-c827e2c56b"
                label="카카오로 로그인"
                interaction={{ type: 'action', name: 'kakao' }}
              />
              <DesignLink className="ax-4874cb9241" data-name="Frame">
                <img alt="" className="ax-511e8f31d4" src={asset0} />
              </DesignLink>
            </DesignNode>
            <ActionButton
              as="link"
              className="ax-e00d417bde"
              data-name="B / N  네이버 로그인"
              labelClassName="ax-68a443288f"
              label="N  네이버 로그인"
              interaction={{ type: 'action', name: 'naver' }}
            />
          </DesignNode>
          <DesignNode
            className="ax-ae39f4223f"
            data-name="회원가입 링크"
            interaction={{ type: 'navigate', screen: 'signup' }}
          >
            <DesignText className="ax-7fa5c2c282">{'아직 계정이 없으신가요?'}</DesignText>
            <ActionButton
              as="link"
              className="ax-e3bca7c763"
              labelClassName="ax-9e2417ac68"
              label="회원가입"
            />
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
