import type { StudioInteraction } from '../actions';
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
  showcontent: boolean;
  showcontent2: boolean;
  className5: string;
  name: string;
  className6: string;
  content3: string;
  showcontent3: boolean;
  name2: string;
  content4: string;
  nameInteraction?: StudioInteraction;
  name2Interaction?: StudioInteraction;
}

const baseAppearance = {
  className: 'ax-883f164453',
  className2: 'ax-149aa8d814',
  className3: 'ax-af84214f6a',
  content: '브랜드 이름과 메시지를 정해요',
  className4: 'ax-0adab6a8c5',
  content2: '브랜딩 · 2/2 이름·슬로건 · 선택한 방향을 기준으로 비교하세요.',
  showcontent: false,
  showcontent2: false,
  className5: 'ax-63e15e038a',
  name: "action|{'to':'save'}",
  nameInteraction: { type: 'save' },
  className6: 'ax-6239bf3b4c',
  content3: '임시 저장',
  showcontent3: true,
  name2: "action|{'to':'target'}",
  name2Interaction: { type: 'navigate', screen: 'target' },
  content4: '저장 · AI 수정안 확인',
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: {
    ...baseAppearance,
    content: '지금 필요한 작업을 확인해요',
    content2:
      '샘플은 준비됐고 브랜드·소개 자료는 미정이에요. 상품 정보와 타깃부터 정리하는 순서를 추천해요.',
  },
  product: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '작품의 기본 정보를 정리해요',
    className4: 'ax-26a449c16c',
    content2: '판매할 상품의 소재와 구성, 사용 방법을 작성해 주세요.',
    showcontent: true,
    content3: 'AI 제안 확인',
    name: "action|{'to':'target_applied'}",
    nameInteraction: { type: 'navigate', screen: 'target_applied' },
    content4: '저장',
    name2: "action|{'to':'target'}",
    name2Interaction: { type: 'navigate', screen: 'target' },
  },
  target: {
    ...baseAppearance,
    content: '누구에게, 어떤 순간에 필요한 상품인가요?',
    content2: '저장한 상품 정보로 AI 추천을 받거나 직접 입력할 수 있어요.',
  },
  target_applied: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '내 작품에 맞는 타깃 고객을 비교해요',
    className4: 'ax-26a449c16c',
    content2: '추천 고객과 사용 상황을 비교한 뒤 내 상품에 맞는 제안을 적용해 주세요.',
    showcontent: true,
    name2:
      "action|{'to':'brand','set':{'p1':'완료','next':'상품 방향에 맞는 브랜드 콘셉트를 선택해요','status':'상품기획 완료 · 브랜딩 준비 중'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'brand',
      values: {
        p1: '완료',
        next: '상품 방향에 맞는 브랜드 콘셉트를 선택해요',
        status: '상품기획 완료 · 브랜딩 준비 중',
      },
    },
    content4: '상품기획 확정',
  },
  target_proposal: {
    ...baseAppearance,
    content: '수정안을 비교해주세요',
    content2: '제안을 적용하면 타깃 고객, 사용 상황, 상품 차별점이 작성란에 반영돼요.',
  },
  target_edit: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '내 문장으로 직접 수정해요',
    className4: 'ax-26a449c16c',
    content2: '타깃 고객, 사용 상황, 상품 차별점을 내 상품에 맞게 작성해 주세요.',
    showcontent: true,
    name2: "action|{'to':'target_revised'}",
    name2Interaction: {
      type: 'navigate',
      screen: 'target_revised',
    },
    content4: '수정 저장',
  },
  target_revised: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '수정한 상품 방향을 확인해요',
    className4: 'ax-26a449c16c',
    content2: '타깃·사용 상황·차별점 세 항목을 검토하고 확정하세요.',
    showcontent: true,
    name2:
      "action|{'to':'brand','set':{'p1':'완료','next':'상품 방향에 맞는 브랜드 콘셉트를 선택해요','status':'상품기획 완료 · 브랜딩 준비 중'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'brand',
      values: {
        p1: '완료',
        next: '상품 방향에 맞는 브랜드 콘셉트를 선택해요',
        status: '상품기획 완료 · 브랜딩 준비 중',
      },
    },
    content4: '상품기획 확정',
  },
  brand: {
    ...baseAppearance,
    content: '브랜드가 전할 느낌을 선택해요',
    content2: '브랜딩 · 1/2 콘셉트 선택 · 선택 후 확정할 수 있어요.',
  },
  brand_a: {
    ...baseAppearance,
    content: '선택한 브랜드 방향을 확인해요',
    content2: '브랜딩 · 콘셉트 A 선택됨 / 확정 전',
  },
  brand_b: {
    ...baseAppearance,
    content: '선택한 브랜드 방향을 확인해요',
    content2: '브랜딩 · 콘셉트 B 선택됨 / 확정 전',
  },
  naming: { ...baseAppearance, content2: '브랜딩 · 2/2 이름·슬로건 · 후보를 비교하고 선택해요.' },
  naming_b: { ...baseAppearance },
  naming_more: {
    ...baseAppearance,
    content2: '브랜딩 · 2/2 이름·슬로건 · 조건을 반영한 재추천 후보를 비교해요.',
  },
  naming_manual: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '브랜드 이름을 직접 입력해요',
    className4: 'ax-26a449c16c',
    content2: '브랜딩 · 선택한 이름·메시지 / 확정 대기',
    showcontent: true,
    name2:
      "action|{'to':'pricing','set':{'p2':'완료','next':'판매가와 예상 수익을 확인해요','status':'상품기획·브랜딩 완료 · 판매 계획 준비 중'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'pricing',
      values: {
        p2: '완료',
        next: '판매가와 예상 수익을 확인해요',
        status: '상품기획·브랜딩 완료 · 판매 계획 준비 중',
      },
    },
    content4: '입력한 이름 저장',
  },
  pricing: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '상품 제작비와 예상 수익을 계산해요',
    className4: 'ax-26a449c16c',
    content2: '판매 계획 · 온라인 판매와 펀딩에 공통으로 활용할 수 있어요.',
    showcontent: true,
    showcontent2: true,
    className5: 'ax-46db9e1c2a',
    name: "action|{'to':'shipping','set':{'p4':'완료','next':'목표 수량에 맞춰 제작·배송 일정을 정해요'}}",
    nameInteraction: {
      type: 'navigate',
      screen: 'shipping',
      values: { p4: '완료', next: '목표 수량에 맞춰 제작·배송 일정을 정해요' },
    },
    className6: 'ax-43043753ae',
    content3: '판매 계획 확정',
    showcontent3: false,
  },
  shipping: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '제작 가능 수량과 일정을 확인해요',
    className4: 'ax-26a449c16c',
    content2: '목표 50개 · 하루 최대 5개 기준으로 제작 기간과 출고 일정을 확인해요.',
    showcontent: true,
    name2:
      "action|{'to':'sns_channel','set':{'p5':'완료','next':'확정한 판매·배송 조건으로 홍보 콘텐츠를 만들어요','status':'판매·제작 계획 완료 · 홍보·SNS 준비 중'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'sns_channel',
      values: {
        p5: '완료',
        next: '확정한 판매·배송 조건으로 홍보 콘텐츠를 만들어요',
        status: '판매·제작 계획 완료 · 홍보·SNS 준비 중',
      },
    },
    content4: '일정 확정',
  },
  story: {
    ...baseAppearance,
    content: '소개 페이지 초안을 검토해요',
    content2: '소개 페이지 · AI 초안 미적용 · 필요한 내용을 선택해서 적용하세요.',
  },
  story_applied: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '소개 페이지를 편집해요',
    className4: 'ax-26a449c16c',
    content2: '소개 페이지 · 초안 적용됨 / 검토 필요',
    showcontent: true,
    name2: "action|{'to':'preview'}",
    name2Interaction: { type: 'navigate', screen: 'preview' },
    content4: '미리보기',
  },
  story_proposal: {
    ...baseAppearance,
    content: '소개 문구 수정안을 비교해요',
    content2: 'AI 수정 제안 · 적용 전까지 기존 문구가 유지돼요.',
  },
  story_manual: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '내 문장으로 직접 편집해요',
    className4: 'ax-26a449c16c',
    content2: '소개 페이지 · 직접 수정 예시 / 저장 전',
    showcontent: true,
    name2:
      "action|{'to':'story_edit','set':{'title':'하루를 마친 공간에','body':'침대 곁, 옷장 한쪽. 손으로 만든 패브릭 소품에 향과 취향을 담았어요. 나의 작은 공간에 놓아보세요.'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'story_edit',
      values: {
        title: '하루를 마친 공간에',
        body: '침대 곁, 옷장 한쪽. 손으로 만든 패브릭 소품에 향과 취향을 담았어요. 나의 작은 공간에 놓아보세요.',
      },
    },
    content4: '수정 저장',
  },
  story_edit: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '수정한 소개 문구를 확인해요',
    className4: 'ax-26a449c16c',
    content2: '소개 페이지 · 수정 내용 적용됨 / 미리보기에서 확인하세요.',
    showcontent: true,
    name2: "action|{'to':'preview'}",
    name2Interaction: { type: 'navigate', screen: 'preview' },
    content4: '미리보기',
  },
  story_photo: {
    ...baseAppearance,
    content: '사진을 등록하고 순서를 정해요',
    content2: '소개 페이지 · 대표 → 소재 상세 → 사용 장면',
  },
  preview: {
    ...baseAppearance,
    content: 'PC에서 확인해요',
    content2: '소개 페이지 · 같은 문구와 이미지를 화면 폭에 맞춰 확인해요.',
  },
  preview_mobile: {
    ...baseAppearance,
    content: '모바일에서 확인해요',
    content2: '소개 페이지 · 같은 문구와 이미지를 화면 폭에 맞춰 확인해요.',
  },
  check: {
    ...baseAppearance,
    content: '공개 준비를 점검해요',
    content2: '전체 점검 · 플랫폼 안의 준비와 외부 등록을 구분해 확인하세요.',
  },
  check_1: {
    ...baseAppearance,
    content: '공개 준비를 점검해요',
    content2: '전체 점검 · 상품·브랜드 확인 완료',
  },
  check_2: {
    ...baseAppearance,
    content: '공개 준비를 점검해요',
    content2: '전체 점검 · 상품·브랜드와 제작·배송 확인 완료',
  },
  check_ready: {
    ...baseAppearance,
    content: '준비 항목 확인을 마쳤어요',
    content2: '전체 점검 · 확인한 항목을 기준으로 준비 완료를 기록해요.',
  },
  share: {
    ...baseAppearance,
    content: '검토용 소개 페이지를 공유해요',
    content2: '공유 링크는 외부 펀딩 참여 링크와 구분돼요.',
  },
  external: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '외부 펀딩 참여 링크를 등록해요',
    className4: 'ax-26a449c16c',
    content2: '외부 플랫폼에서 공개한 뒤 해당 주소를 입력하세요.',
    showcontent: true,
    name2:
      "action|{'to':'external_saved','set':{'external':'등록됨','next':'홍보 문구·일정·FAQ를 준비해요'}}",
    name2Interaction: {
      type: 'navigate',
      screen: 'external_saved',
      values: { external: '등록됨', next: '홍보 문구·일정·FAQ를 준비해요' },
    },
    content4: '참여 링크 저장',
  },
  external_saved: {
    ...baseAppearance,
    content: '외부 참여 링크를 저장했어요',
    content2: '외부 등록 · 링크 연결 예시',
  },
  marketing_schedule: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '홍보 일정을 계획해요',
    className4: 'ax-26a449c16c',
    content2: '홍보·고객 대응 · 2/3 일정 · 공개일을 기준으로 준비해요.',
    showcontent: true,
    name2: "action|{'to':'faq'}",
    name2Interaction: { type: 'navigate', screen: 'faq' },
    content4: '일정 확정 · FAQ 작성',
  },
  faq: {
    ...baseAppearance,
    className3: 'ax-b9cd3659ce',
    content: '고객이 궁금해할 내용을 정리해요',
    className4: 'ax-26a449c16c',
    content2: '홍보·고객 대응 · 3/3 FAQ · 상품·배송 정보와 일치하는지 확인하세요.',
    showcontent: true,
    name2: "action|{'to':'results'}",
    name2Interaction: { type: 'navigate', screen: 'results' },
    content4: 'FAQ 확정 · 결과물',
  },
  analytics: {
    ...baseAppearance,
    content: '공개 후 반응을 확인해요',
    content2: '성과 확인 · 공개 후 7일을 가정한 시연 데이터',
  },
  naming_b_2402_4988: {
    ...baseAppearance,
    className: 'ax-464ee226d8',
    className2: 'ax-ba371f9f61',
    className3: 'ax-e3aca2f693',
    className4: 'ax-cffbb3dd83',
  },
};

export interface TaskHeadingProps {
  variant?: string;
  description?: string;
}

export function TaskHeading({ variant = 'default', description }: TaskHeadingProps) {
  const props = appearances[variant] || appearances.default;
  return (
    <DesignNode className={props.className} data-name="Task heading">
      <DesignNode className={props.className2} data-name="Title">
        <DesignText className={props.className3}>{props.content}</DesignText>
        <DesignText className={props.className4}>{description ?? props.content2}</DesignText>
      </DesignNode>
      {props.showcontent ? (
        <DesignNode className="ax-aac518f179" data-name="Editing actions">
          {props.showcontent2 ? (
            <DesignButton
              className="ax-63e15e038a"
              data-name="action|{'to':'save'}"
              interaction={{ type: 'save' }}
            >
              <DesignText className="ax-6239bf3b4c">{'임시 저장'}</DesignText>
            </DesignButton>
          ) : null}
          <DesignButton
            className={props.className5}
            data-name={props.name}
            interaction={props.nameInteraction}
          >
            <DesignText className={props.className6}>{props.content3}</DesignText>
          </DesignButton>
          {props.showcontent3 ? (
            <DesignLink
              className="ax-46db9e1c2a"
              data-name={props.name2}
              interaction={props.name2Interaction}
            >
              <DesignText className="ax-43043753ae">{props.content4}</DesignText>
            </DesignLink>
          ) : null}
        </DesignNode>
      ) : null}
    </DesignNode>
  );
}
