import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';

interface ViewProps {
  className: string;
  name: string;
  nodeId: string;
  className2: string;
  content: string;
  className3: string;
  content2: string;
  className4: string;
  name2: string;
  labelClassName: string;

  name2Interaction?: StudioInteraction;
}

const baseView = {
  className4: 'ax-3924a7e445',
  labelClassName: 'ax-01ac028f31',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  save_dialog: {
    ...baseView,
    className: 'ax-18edd53d26',
    name: '공통 · 임시 저장',

    nodeId: '2262:7625',
    className2: 'ax-aa3eb28637',
    content: '임시 저장 완료',
    className3: 'ax-4c37758445',
    content2: '현재 입력 내용이 저장된 상태를 보여주는 시연 화면입니다.',
    name2:
      "action|{'to':'home','set':{'status':'샘플 준비됨 · 브랜드 미정 · 소개 페이지 미작성','next':'상품 정보를 정리하고 타깃 고객을 설정해요'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'home',
      values: {
        status: '샘플 준비됨 · 브랜드 미정 · 소개 페이지 미작성',
        next: '상품 정보를 정리하고 타깃 고객을 설정해요',
      },
    },
  },
  feature_dialog: {
    ...baseView,
    className: 'ax-1da6b6ccf7',
    name: '공통 · 추가 기능 안내',

    nodeId: '2262:7670',
    className2: 'ax-99495fbc87',
    content: '이번 시연의 주요 기능을 먼저 살펴봐요',
    className3: 'ax-7576bb2e3c',
    content2:
      '자유 문구 편집·실제 AI 재생성·홍보·성과 분석은 서비스 구현 단계에서 연결할 예정입니다. 지금은 준비된 후보 선택과 상품 준비부터 판매 채널별 초안까지의 흐름을 확인할 수 있어요.',
    name2: '동작 / 확인',
    name2Interaction: undefined,
  },
  copied_dialog: {
    ...baseView,
    className: 'ax-5e908c40ae',
    name: '공통 · 링크 복사 완료',

    nodeId: '2262:7675',
    className2: 'ax-e12fdf4cb1',
    content: '공유 링크 복사 완료',
    className3: 'ax-7bf612a011',
    content2: 'LF 시연용 복사 확인 상태예요.',
    className4: 'ax-b994b0c425',
    name2: 'AX/Secondary',
    name2Interaction: undefined,
    labelClassName: 'ax-7de5b3d4f7',
  },
};

export type ConfirmationDialogState = 'save_dialog' | 'feature_dialog' | 'copied_dialog';

/** One page; exported design snapshots are represented as view states. */
export default function ConfirmationDialog({ variant = 'save_dialog' }: { variant?: string }) {
  const props = views[variant] || views['save_dialog'];
  return (
    <DesignNode className={props.className} data-name={props.name} data-node-id={props.nodeId}>
      <DesignText className={props.className2}>{props.content}</DesignText>
      <DesignText className={props.className3}>{props.content2}</DesignText>
      <ActionButton
        as="button"
        className={props.className4}
        data-name={props.name2}
        labelClassName={props.labelClassName}
        label="확인"
        interaction={props.name2Interaction}
      />
    </DesignNode>
  );
}
