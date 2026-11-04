import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { AuthIntroduction } from '../components/AuthIntroduction';
import { AuthHeader } from '../components/AuthHeader';
import { FormField } from '../components/FormField';

interface ViewProps {
  name: string;
  nodeId: string;
  authHeaderVariant: string;
  className: string;
  authIntroductionVariant?: string;
  className2: string;
  className3: string;
  content: string;
  className4: string;
  content2: string;
  className5: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
  name2: string;
  labelClassName: string;
  label: string;
  className6: string;
  labelClassName2: string;
  label2: string;
  name3?: string;

  name2Interaction?: StudioInteraction;
  name3Interaction?: StudioInteraction;
}

const views: Record<string, ViewProps> = {
  forgot: {
    name: '00 · forgot / 비밀번호 찾기',

    nodeId: '2284:757',
    authHeaderVariant: 'forgot',
    className: 'ax-047a72568a',
    authIntroductionVariant: 'forgot',
    className2: 'ax-c6f2ddefcd',
    className3: 'ax-8c54f03107',
    content: '비밀번호 찾기',
    className4: 'ax-74a0a40f2f',
    content2: '회원가입 시 입력한 정보를 확인해주세요.',
    className5: 'ax-950c95ba2c',
    showcontent: true,
    showcontent2: true,
    showcontent3: false,
    name2: 'B / 비밀번호 재설정',
    name2Interaction: { type: 'action', name: 'resetPassword' },
    labelClassName: 'ax-8135be94f4',
    label: '비밀번호 재설정',
    className6: 'ax-5853474036',
    labelClassName2: 'ax-95907800fd',
    label2: '로그인 화면으로 돌아가기',
  },
  reset_sent: {
    name: '00 · reset_sent / 재설정 안내',

    nodeId: '2284:758',
    authHeaderVariant: 'reset_sent',
    className: 'ax-8cfb6c118b',
    className2: 'ax-e7a03112f2',
    className3: 'ax-5a5b9fed38',
    content: '메일함을 확인해주세요',
    className4: 'ax-48f7793f79',
    content2: '가입된 이메일이라면 재설정 안내를 보내드려요.',
    className5: 'ax-54b2f1ac78',
    showcontent: false,
    showcontent2: false,
    showcontent3: true,
    name2: 'B / 로그인 화면으로 돌아가기',
    name2Interaction: { type: 'navigate', screen: 'login' },
    labelClassName: 'ax-6fb8682562',
    label: '로그인 화면으로 돌아가기',
    className6: 'ax-f10122ddff',
    labelClassName2: 'ax-c827e2c56b',
    label2: '이메일 다시 입력',
    name3: 'B / 이메일 다시 입력',
    name3Interaction: { type: 'navigate', screen: 'forgot' },
  },
};

export type PasswordPageState = 'forgot' | 'reset_sent';

/** One page; exported design snapshots are represented as view states. */
export default function PasswordPage({ variant = 'forgot' }: { variant?: string }) {
  const props = views[variant] || views['forgot'];
  return (
    <DesignNode className="ax-eedaf94875" data-name={props.name} data-node-id={props.nodeId}>
      <AuthHeader variant={props.authHeaderVariant} />
      <DesignNode className={props.className} data-name="Entry layout">
        <AuthIntroduction variant={props.authIntroductionVariant} />
        <DesignNode className="ax-6989260a8f" data-name="B / 인증 카드">
          <DesignNode className={props.className2} data-name="Heading">
            <DesignText className={props.className3}>{props.content}</DesignText>
            <DesignText className={props.className4}>{props.content2}</DesignText>
          </DesignNode>
          <DesignNode className={props.className5} data-name="B / 입력 항목">
            {props.showcontent ? (
              <FormField appearance="authentication" field="이메일" value="example@email.com" />
            ) : null}
            {props.showcontent2 ? (
              <FormField appearance="authentication" field="이름" value="이름을 입력해주세요" />
            ) : null}
          </DesignNode>
          {props.showcontent3 ? (
            <DesignNode className="ax-0eb3a000ca" data-name="재설정 안내">
              <DesignText className="ax-698809bd30">{'메일이 보이지 않나요?'}</DesignText>
              <DesignText className="ax-c07a927f29">
                {'스팸 메일함을 확인하거나 입력한 이메일을 다시 확인해주세요.'}
              </DesignText>
            </DesignNode>
          ) : null}
          <ActionButton
            as="link"
            className="ax-e6ccb19303"
            data-name={props.name2}
            labelClassName={props.labelClassName}
            label={props.label}
            interaction={props.name2Interaction}
          />
          <ActionButton
            as="link"
            className={props.className6}
            labelClassName={props.labelClassName2}
            label={props.label2}
            data-name={props.name3}
            interaction={props.name3Interaction}
          />
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
