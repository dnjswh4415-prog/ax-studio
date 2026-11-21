import { useContext } from 'react';
import { DesignNode, DesignText, StudioContext } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { AuthIntroduction } from '../components/AuthIntroduction';
import { AuthHeader } from '../components/AuthHeader';
import { FormField } from '../components/FormField';

interface ViewProps {
  name: string;
  nodeId: string;
  authHeaderVariant?: string;
  className: string;
  className2: string;
  content: string;
  className3: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
}

const baseView = {
  className2: 'ax-d96d38c3d9',
  content: '☐',
  className3: 'ax-d054fae1df',
  showcontent: false,
  showcontent2: false,
  showcontent3: true,
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  signup: {
    ...baseView,
    name: '00-02 · signup / 회원가입',

    nodeId: '2262:1185',
    className: 'ax-a531ef62fa',
  },
  signup_agreed: {
    ...baseView,
    name: '00-03 · signup_agreed / 약관 동의',

    nodeId: '2262:1217',
    className: 'ax-d40190feb8',
    className2: 'ax-f2b7ecc99b',
    content: '☑',
    className3: 'ax-d8cb1fd349',
  },
  signup_error: {
    ...baseView,
    name: '00 · signup_error / 회원가입 확인',

    nodeId: '2284:760',
    authHeaderVariant: 'reset_sent',
    className: 'ax-c1b95d6249',
    showcontent: true,
    showcontent2: true,
    showcontent3: false,
  },
};

export type SignupPageState = 'signup' | 'signup_agreed' | 'signup_error';

/** One page; exported design snapshots are represented as view states. */
export default function SignupPage({ variant = 'signup' }: { variant?: string }) {
  const props = views[variant] || views['signup'];
  const studio = useContext(StudioContext);
  const agreed = Boolean(studio?.values.termsAgreed);
  return (
    <DesignNode className="ax-eedaf94875" data-name={props.name} data-node-id={props.nodeId}>
      <AuthHeader variant={props.authHeaderVariant} />
      <DesignNode className="ax-8cfb6c118b" data-name="Entry layout">
        <AuthIntroduction />
        <DesignNode className="ax-6989260a8f" data-name="B / 인증 카드">
          <DesignNode className="ax-e7a03112f2" data-name="Heading">
            <DesignText className="ax-5a5b9fed38">{'회원가입'}</DesignText>
            <DesignText className="ax-48f7793f79">
              {'창작의 다음 과정을 함께 시작해보세요.'}
            </DesignText>
          </DesignNode>
          <DesignNode className="ax-950c95ba2c" data-name="B / 입력 항목">
            <FormField field="이름" value="이름을 입력해주세요" />
            <FormField appearance="emailCheck" field="이메일" value="example@email.com" />
            <FormField appearance="password2" field="비밀번호" value="비밀번호를 입력해주세요" />
            <FormField
              appearance="password2"
              field="비밀번호 확인"
              value="비밀번호를 다시 입력해주세요"
            />
            <FormField field="전화번호" value="01012345678" />
          </DesignNode>
          <label className={props.className + ' ax-signup-agreement'} data-name="개인정보 동의">
            <input
              type="checkbox"
              className="ax-signup-agreement-input"
              checked={agreed}
              required
              aria-label="개인정보 수집 및 이용에 동의 (필수)"
              onChange={(event) => studio?.setValue('termsAgreed', event.target.checked)}
            />
            <span className="ax-signup-agreement-check" aria-hidden="true">{agreed ? '✓' : ''}</span>
            <span className={props.className3}>
              개인정보 처리방침에 동의합니다. 서비스 이용을 위해 수집되는 개인정보의 수집 및 이용에 동의합니다.
            </span>
          </label>
          {props.showcontent ? (
            <DesignText className="ax-ff18f07aa2">
              {'필수 정보를 입력하고 개인정보 처리방침에 동의해주세요.'}
            </DesignText>
          ) : null}
          {props.showcontent2 ? (
            <DesignNode
              className="ax-9379c6bcef"
              data-name="B / 회원가입"
              interaction={{ type: 'action', name: 'signup' }}
            >
              <DesignText className="ax-2494bb8c76">{'회원가입'}</DesignText>
            </DesignNode>
          ) : null}
          {props.showcontent3 ? (
            <ActionButton
              as="link"
              className="ax-e6ccb19303"
              data-name="B / 회원가입"
              labelClassName="ax-6fb8682562"
              label="회원가입"
              interaction={{ type: 'action', name: 'signup' }}
            />
          ) : null}
          <DesignNode
            className="ax-ae39f4223f"
            data-name="로그인 링크"
            interaction={{ type: 'navigate', screen: 'login' }}
          >
            <DesignText className="ax-7fa5c2c282">{'이미 계정이 있으신가요?'}</DesignText>
            <ActionButton
              as="link"
              className="ax-e3bca7c763"
              labelClassName="ax-9e2417ac68"
              label="로그인"
            />
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
