import { useContext } from 'react';
import { StudioContext } from '../interaction';
import './auth-brand.css';
import { DesignNode, DesignText } from '../interaction';

interface InternalViewProps {
  className: string;
  className2: string;
  className3: string;
  className4: string;
  className5: string;
  content: string;
  showcontent: boolean;
  showcontent2: boolean;
  showcontent3: boolean;
}

const baseAppearance = {
  className: 'ax-d79515a973',
  className2: 'ax-10643aeb43',
  className3: 'ax-d33da9e236',
  className4: 'ax-328d119e77',
  className5: 'ax-7bf612a011',
  content: '창작의 다음을 함께',
  showcontent: true,
  showcontent2: false,
  showcontent3: false,
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: { ...baseAppearance, className: 'ax-651659cd4e' },
  reset_sent: { ...baseAppearance, showcontent: false },
  forgot: {
    ...baseAppearance,
    className3: 'ax-4b33b6599b',
    className4: 'ax-2c5b72439c',
    className5: 'ax-d5bd045ac1',
    showcontent: false,
  },
  naming_b_2402_4988: {
    ...baseAppearance,
    className: 'ax-55a2f8c983',
    className2: 'ax-1fa923c83d',
    className3: 'ax-4b33b6599b',
    className4: 'ax-4b8cab2785',
    className5: 'ax-c5f8a05dc0',
    content: '시그니처 향수 첫 판매',
    showcontent2: true,
    showcontent3: true,
  },
};

export interface AuthHeaderProps {
  variant?: string;
}

export function AuthHeader({ variant = 'default' }: AuthHeaderProps) {
  const props = appearances[variant] || appearances.default;
  const studio=useContext(StudioContext);
  const home=sessionStorage.getItem('ax_access_token')?'/home':'/';
  return (
    <DesignNode className={props.className+' ax-unified-auth-header'} data-name="Global header">
      <a className="ax-auth-brand" href={home} aria-label="AX Studio 홈으로 이동"
        onClick={e=>{if(studio){e.preventDefault();studio.navigate(home==='/'?'landing':'home');}}}>
        <img className="ax-studio-icon" src="/favicon.svg?v=32" width={32} height={32} alt=""/>
        <img className="ax-studio-wordmark" src="/ax-studio.svg" width={122} height={22} alt="AX Studio"/>
      </a>
      <span className="ax-auth-brand-tagline">{props.content}</span>
      {props.showcontent ? <DesignNode className="ax-e6df412419" data-name="Spacer" /> : null}
      {props.showcontent2 ? (
        <DesignNode className="ax-57efab9c15" data-name="B / save status">
          <DesignText className="ax-35913f2a4e">{'●  변경 내용 저장됨'}</DesignText>
        </DesignNode>
      ) : null}
      {props.showcontent3 ? <DesignText className="ax-dfb6eb10f7">{'남주님'}</DesignText> : null}
    </DesignNode>
  );
}
