import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';

interface ViewProps {}

const views: Record<string, ViewProps> = {
  number_keypad: {},
};

export type NumberKeypadState = 'number_keypad';

/** One page; exported design snapshots are represented as view states. */
export default function NumberKeypad({ variant = 'number_keypad' }: { variant?: string }) {
  const props = views[variant] || views['number_keypad'];
  return (
    <DesignNode
      className="ax-d69994d27b"
      data-name="공통 · 숫자 입력 키패드"
      data-node-id="2262:7635"
    >
      <DesignText className="ax-b88b0e3a43">{'판매 가격'}</DesignText>
      <DesignText className="ax-d411607731">
        {'지우기 후 숫자를 입력하세요. 키보드 숫자·Enter도 지원합니다.'}
      </DesignText>
      <DesignText className="ax-0ef200443e">{'0'}</DesignText>
      <DesignNode className="ax-bf71238a9a" data-name="숫자 키">
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 1"
          labelClassName="ax-7de5b3d4f7"
          label="1"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 2"
          labelClassName="ax-7de5b3d4f7"
          label="2"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 3"
          labelClassName="ax-7de5b3d4f7"
          label="3"
        />
      </DesignNode>
      <DesignNode className="ax-bf71238a9a" data-name="숫자 키">
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 4"
          labelClassName="ax-7de5b3d4f7"
          label="4"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 5"
          labelClassName="ax-7de5b3d4f7"
          label="5"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 6"
          labelClassName="ax-7de5b3d4f7"
          label="6"
        />
      </DesignNode>
      <DesignNode className="ax-bf71238a9a" data-name="숫자 키">
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 7"
          labelClassName="ax-7de5b3d4f7"
          label="7"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 8"
          labelClassName="ax-7de5b3d4f7"
          label="8"
        />
        <ActionButton
          as="button"
          className="ax-4e15e902c3"
          data-name="동작 / 9"
          labelClassName="ax-7de5b3d4f7"
          label="9"
        />
      </DesignNode>
      <DesignNode className="ax-e4d9203c8a" data-name="숫자 키">
        <ActionButton
          as="button"
          className="ax-6c8837682f"
          data-name="동작 / 0"
          labelClassName="ax-7de5b3d4f7"
          label="0"
        />
      </DesignNode>
      <DesignNode className="ax-6de934f74f" data-name="입력 작업">
        <ActionButton
          as="button"
          className="ax-7e226a49d5"
          data-name="동작 / 지우기"
          labelClassName="ax-7de5b3d4f7"
          label="지우기"
        />
        <ActionButton
          as="button"
          className="ax-7e226a49d5"
          data-name="동작 / 취소"
          labelClassName="ax-7de5b3d4f7"
          label="취소"
        />
        <ActionButton
          as="button"
          className="ax-500c1c3e18"
          data-name="동작 / 입력 완료"
          labelClassName="ax-01ac028f31"
          label="입력 완료"
        />
      </DesignNode>
    </DesignNode>
  );
}
