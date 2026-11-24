import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from './ActionButton';

interface InternalViewProps {
  className: string;
  className2: string;
  className3: string;
  content: string;
  className4: string;
  content2: string;
  className5: string;
  className6: string;
  content3: string;
  className7: string;
  content4: string;
}

const baseAppearance = {
  className: 'ax-1278fd2c7c',
  className2: 'ax-08ac9e89f6',
  className3: 'ax-26a572bbdb',
  className4: 'ax-212bd5cc39',
  className5: 'ax-af643ffa38',
  className6: 'ax-de78d018b6',
  content3: '다음 결과',
  className7: 'ax-3105a0b45c',
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: {
    ...baseAppearance,
    content: '상품을 고르는 고객의 눈으로 정리해요',
    content2: '누가 · 언제 · 왜 이 상품을 찾는지 구체적인 장면으로 적어주세요.',
    content4: '타깃과 사용 상황은 브랜드·홍보 문구의 기준으로 이어집니다.',
  },
  brand: {
    ...baseAppearance,
    content: '브랜드를 고를 때 확인할 세 가지',
    content2: '전하려는 의미, 읽기 쉬운 이름, 상품과 어울리는 말투를 함께 확인해보세요.',
    content3: '선택한 방향의 활용',
    content4: '브랜드 이름과 메시지는 소개 페이지와 홍보 초안에 반영됩니다.',
  },
  sns_preview: {
    ...baseAppearance,
    content: '채널보다 먼저, 전달할 한 가지를 정해요',
    content2: '누구에게 어떤 장면을 보여줄지 정하면 형식과 분량을 고르기 쉬워집니다.',
    content4: '선택한 형식·장수·홍보 목적에 맞춰 장별 초안을 확인합니다.',
  },
  shipping: {
    ...baseAppearance,
    className: 'ax-4198d3a1bf',
    className2: 'ax-d7b7c2e1ff',
    className3: 'ax-860a7b93d3',
    content: '판매 약속은 실제 제작 여건을 기준으로',
    className4: 'ax-439a8ca651',
    content2: '한 번에 만들 수 있는 수량과 포장·배송에 필요한 시간을 함께 계산해보세요.',
    className5: 'ax-1b8da834fe',
    className6: 'ax-60e96ec0de',
    content3: '확정 전 확인',
    className7: 'ax-38992e4ad8',
    content4: '재료 확보일, 제작 기간, 배송 시작일이 서로 맞는지 확인합니다.',
  },
  story: {
    ...baseAppearance,
    content: '읽는 사람이 이해하는 순서로 정리해요',
    content2: '사용 장면 → 상품의 특징 → 작가 이야기 → 구매·배송 안내 순서를 점검해보세요.',
    content3: '확인할 결과',
    content4: '사진과 문구가 같은 메시지를 전하는지 PC·모바일에서 살펴봅니다.',
  },
  document: {
    ...baseAppearance,
    content: '최종 문서를 공유하기 전 한 번 더 확인해요',
    content2: '미정인 문구와 숫자, 연락처·배송 조건을 확인하면 검토하기 편한 자료가 됩니다.',
    content3: '이어서 할 수 있는 일',
    content4: '문서를 확인한 뒤 공개 준비 점검과 외부 판매 링크로 이어갑니다.',
  },
  check: {
    ...baseAppearance,
    content: '공개 전과 후의 작업을 나눠 준비해요',
    content2: '공개 전에는 정보의 정확성을, 공개 후에는 고객의 반응과 문의를 확인하세요.',
    content3: '운영에 활용',
    content4: '문의 내용과 고객 반응은 다음 홍보·소개 문구를 다듬는 단서가 됩니다.',
  },
};

export interface TaskGuidanceProps {
  variant?: string;
}

export function TaskGuidance({ variant = 'default' }: TaskGuidanceProps) {
  const props = appearances[variant] || appearances.default;
  return (
    <DesignNode className={`${props.className} ax-task-guidance`} data-name="B / 단계별 작업 가이드">
      <DesignNode className={props.className2} data-name="현재 작업의 기준">
        <DesignText className={props.className3}>{props.content}</DesignText>
        <DesignText className={props.className4}>{props.content2}</DesignText>
      </DesignNode>
      <DesignNode className={props.className5} data-name="다음 작업 연결">
        <DesignText className={props.className6}>{props.content3}</DesignText>
        <DesignText className={props.className7}>{props.content4}</DesignText>
      </DesignNode>
    </DesignNode>
  );
}
