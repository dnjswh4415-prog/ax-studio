import { fieldKey } from '../fields';
import { useContext, type HTMLInputTypeAttribute, type ReactNode } from 'react';
import { StudioContext } from '../interaction';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from './ActionButton';

import asset0 from '../assets/03b2d61a-7b0f-4cff-8874-76eceade120b.svg';

interface InternalViewProps {
  className: string;
  name: string;
  className2: string;
  content: string;
  className3: string;
  name2: string;
  showcontent: boolean;
  className4: string;
  content2: string;
  showcontent2: boolean;
  className5: string;
  name3: string;
  className6: string;
  content3: string;
  showcontent3: boolean;
  showcontent4: boolean;
  showcontent5: boolean;
  showcontent6: boolean;
  content4: string;
}

const baseAppearance = {
  className: 'ax-34586238d9',
  className2: 'ax-60e8d52467',
  className3: 'ax-483fab64cb',
  showcontent: false,
  className4: 'ax-e38af86822',
  showcontent2: true,
  className5: 'ax-ea96a14fd5',
  className6: 'ax-5113f9e439',
  showcontent3: false,
  showcontent4: false,
  showcontent5: false,
  showcontent6: false,
  containerPrefix: 'Input row / ',
} satisfies Partial<
  Omit<
    InternalViewProps,
    'name' | 'name2' | 'name3' | 'content' | 'content2' | 'content3' | 'content4'
  > & { containerPrefix: string }
>;

const appearances: Record<
  string,
  Omit<
    InternalViewProps,
    'name' | 'name2' | 'name3' | 'content' | 'content2' | 'content3' | 'content4'
  > & { containerPrefix: string }
> = {
  default: { ...baseAppearance },
  password: {
    ...baseAppearance,
    className5: 'ax-8d10e49c74',
    className6: 'ax-11ee00ff7f',
    showcontent4: true,
  },
  emailCheck: {
    ...baseAppearance,
    className3: 'ax-06c731fcc6',
    className5: 'ax-954d09a53e',
    className6: 'ax-6af5ce3e56',
    showcontent5: true,
  },
  password2: {
    ...baseAppearance,
    className5: 'ax-8d10e49c74',
    className6: 'ax-11ee00ff7f',
    showcontent3: true,
  },
  standard: {
    ...baseAppearance,
    className: 'ax-0308e7c2c2',
    className2: 'ax-c287a02b2c',
    className3: 'ax-718e716d48',
    showcontent: true,
    showcontent2: false,
    containerPrefix: 'Input / ',
  },
  password3: {
    ...baseAppearance,
    className5: 'ax-8d10e49c74',
    className6: 'ax-f410e6bd46',
    showcontent4: true,
  },
  standard2: {
    ...baseAppearance,
    className: 'ax-d2e60ab215',
    className2: 'ax-11806e8e3e',
    className3: 'ax-626f92a459',
    showcontent: true,
    className4: 'ax-1ba32705ad',
    showcontent2: false,
    containerPrefix: 'Input / ',
  },
  standard3: {
    ...baseAppearance,
    className: 'ax-7168fb0cf1',
    className2: 'ax-ebe5c3789a',
    className3: 'ax-626f92a459',
    showcontent: true,
    className4: 'ax-d44873f245',
    showcontent2: false,
    containerPrefix: 'Input / ',
  },
  withHint: {
    ...baseAppearance,
    className: 'ax-7168fb0cf1',
    className2: 'ax-ebe5c3789a',
    className3: 'ax-626f92a459',
    showcontent: true,
    className4: 'ax-d44873f245',
    showcontent2: false,
    showcontent6: true,
    containerPrefix: 'Input / ',
  },
  standard4: {
    ...baseAppearance,
    className: 'ax-7168fb0cf1',
    className2: 'ax-ebe5c3789a',
    className3: 'ax-7c11a4fa8a',
    showcontent: true,
    className4: 'ax-d44873f245',
    showcontent2: false,
    containerPrefix: 'Input / ',
  },
  authentication: { ...baseAppearance, className2: 'ax-5bfe870d5f', className6: 'ax-44b5766cb4' },
};

export interface FormFieldProps {
  appearance?: string;
  field: string;
  label?: string;
  value: string;
  hint?: string;
  onChange?: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  disabled?: boolean;
}

export function FormField({
  appearance = 'default',
  field,
  label = field,
  value,
  hint = '',
  onChange,
  type,
  disabled,
}: FormFieldProps) {
  const style = appearances[appearance] || appearances.default;
  const props = {
    ...style,
    name: 'Field / ' + field,

    name2: style.containerPrefix + field,

    name3: 'Input / ' + field,

    content: label,
    content2: value,
    content3: value,
    content4: hint,
  };
  const context = useContext(StudioContext);
  const password = field.includes('비밀번호');
  const isAuth = context
    ? [
        'login',
        'login_error',
        'login_visible',
        'signup',
        'signup_agreed',
        'signup_error',
        'forgot',
      ].includes(context.screen)
    : ['이메일', '비밀번호', '비밀번호 확인', '이름', '전화번호'].includes(field);
  // Exported Figma text is a hint only; never put an example into the actual input value.
  const initial = '';
  const inputType =
    type ??
    (password
      ? context?.values.showPassword
        ? 'text'
        : 'password'
      : field.includes('이메일')
        ? 'email'
        : field.includes('전화')
          ? 'tel'
          : 'text');
  const control = (className: string) => (
    <input
      className={`${className} ax-native-input`}
      name={field}
      aria-label={field}
      type={inputType}
      disabled={disabled}
      autoComplete={
        password
          ? context?.screen.startsWith('signup')
            ? 'new-password'
            : 'current-password'
          : field === '이메일'
            ? 'email'
            : field === '이름'
              ? 'name'
              : 'off'
      }
      value={
        onChange ? value : context ? String(context.values[fieldKey(field)] ?? initial) : undefined
      }
      defaultValue={!context && !onChange ? initial : undefined}
      placeholder={initial ? undefined : value}
      onChange={(event) => {
        context?.setValue(field, event.target.value);
        onChange?.(event.target.value);
      }}
    />
  );
  return (
    <DesignNode className={props.className} data-name={props.name}>
      <DesignText className={props.className2}>{props.content}</DesignText>
      <DesignNode className={props.className3} data-name={props.name2}>
        {props.showcontent ? control(props.className4) : null}
        {props.showcontent2 ? (
          <DesignNode className={props.className5} data-name={props.name3}>
            {control(props.className6)}
            {props.showcontent3 ? (
              <DesignNode
                className="ax-48bb287e1d"
                data-name="비밀번호 보기"
                interaction={{ type: 'toggle', key: 'showPassword' }}
              >
                <DesignNode className="ax-50e06d8126" data-name="Frame">
                  <img alt="" className="ax-511e8f31d4" src={asset0} />
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent4 ? (
              <DesignLink
                className="ax-7edf77fec4"
                data-name="비밀번호 보기"
                interaction={{ type: 'toggle', key: 'showPassword' }}
              >
                <DesignNode className="ax-50e06d8126" data-name="Frame">
                  <img alt="" className="ax-511e8f31d4" src={asset0} />
                </DesignNode>
              </DesignLink>
            ) : null}
          </DesignNode>
        ) : null}
        {props.showcontent5 ? (
          <DesignButton
            className="ax-0aba1a4ec1"
            data-name="B / 중복확인"
            interaction={{ type: 'action', name: 'checkEmail' }}
          >
            <DesignText className="ax-db4d4e37f8">{'중복확인'}</DesignText>
          </DesignButton>
        ) : null}
      </DesignNode>
      {props.showcontent6 ? (
        <DesignText className="ax-d44873f245">{props.content4}</DesignText>
      ) : null}
    </DesignNode>
  );
}
