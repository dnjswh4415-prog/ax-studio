import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from './ActionButton';

interface InternalViewProps {
  className: string;
  className2: string;
  className3: string;
  className4: string;
  className5: string;
  className6: string;
  className7: string;
  className8: string;
  className9: string;
  className10: string;
  className11: string;
  className12: string;
  className13: string;
  className14: string;
  className15: string;
  className16: string;
  className17: string;
}

const appearances: Record<string, InternalViewProps> = {
  default: {
    className: 'ax-8f770c9d3b',
    className2: 'ax-1dfe9c46db',
    className3: 'ax-dd0eb8360b',
    className4: 'ax-d7d2882ae0',
    className5: 'ax-51e49ced7f',
    className6: 'ax-897a3c8a4f',
    className7: 'ax-6a4f4f832e',
    className8: 'ax-2662b03f7d',
    className9: 'ax-d717cd9277',
    className10: 'ax-ceea7d4d03',
    className11: 'ax-2662b03f7d',
    className12: 'ax-d717cd9277',
    className13: 'ax-ceea7d4d03',
    className14: 'ax-2662b03f7d',
    className15: 'ax-d717cd9277',
    className16: 'ax-ceea7d4d03',
    className17: 'ax-5b0e850d31',
  },
  forgot: {
    className: 'ax-9d03d554f0',
    className2: 'ax-3e6c3f338c',
    className3: 'ax-09bad8ae92',
    className4: 'ax-de11d56259',
    className5: 'ax-d9faf854ef',
    className6: 'ax-09bad8ae92',
    className7: 'ax-de11d56259',
    className8: 'ax-293083caf7',
    className9: 'ax-606c805ff4',
    className10: 'ax-c7eb0d700f',
    className11: 'ax-293083caf7',
    className12: 'ax-606c805ff4',
    className13: 'ax-c7eb0d700f',
    className14: 'ax-293083caf7',
    className15: 'ax-606c805ff4',
    className16: 'ax-c7eb0d700f',
    className17: 'ax-71f7206584',
  },
};

export interface AuthIntroductionProps {
  variant?: string;
}

export function AuthIntroduction({ variant = 'default' }: AuthIntroductionProps) {
  const props = appearances[variant] || appearances.default;
  return (
    <DesignNode className="ax-37379a227f" data-name="AX/Entry/인증 소개">
      <DesignText className={props.className}>{'YOUR NEXT CHAPTER'}</DesignText>
      <DesignNode className={props.className2}>
        <DesignText className={props.className3}>{'작품의 다음을,'}</DesignText>
        <DesignText className={props.className4}>{'함께 준비해요.'}</DesignText>
      </DesignNode>
      <DesignNode className={props.className5}>
        <DesignText className={props.className6}>
          {'좋은 아이디어가 첫 판매로 이어질 수 있도록.'}
        </DesignText>
        <DesignText className={props.className7}>
          {'AX Studio가 준비 과정을 함께 정리해요.'}
        </DesignText>
      </DesignNode>
      <DesignNode className="ax-4138adc065" data-name="Spacer" />
      <DesignNode className={props.className8} data-name="소개 01">
        <DesignText className={props.className9}>{'01   목표를 정하고'}</DesignText>
        <DesignText className={props.className10}>
          {'지금 만들고 싶은 결과부터 선택해요.'}
        </DesignText>
      </DesignNode>
      <DesignNode className={props.className11} data-name="소개 02">
        <DesignText className={props.className12}>{'02   필요한 일을 정리하고'}</DesignText>
        <DesignText className={props.className13}>
          {'상품·브랜드·홍보·판매 준비를 이어가요.'}
        </DesignText>
      </DesignNode>
      <DesignNode className={props.className14} data-name="소개 03">
        <DesignText className={props.className15}>{'03   하나씩 완성해요'}</DesignText>
        <DesignText className={props.className16}>{'AX 코치와 다음 행동을 확인해요.'}</DesignText>
      </DesignNode>
      <DesignText className={props.className17}>
        {'아이디어가 판매가 되는 곳 · AX Studio'}
      </DesignText>
    </DesignNode>
  );
}
