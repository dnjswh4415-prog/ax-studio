import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from './ActionButton';

import asset0 from '../assets/29c3c2fe-c407-4fe8-9f55-daf8b3dbc6d3.svg';
import asset1 from '../assets/0792507a-6555-496c-8365-60a4c80b721d.svg';
import asset2 from '../assets/3ba7d43c-6165-46c5-81a7-1ec03ab3c89a.svg';
import asset3 from '../assets/a12ff286-4663-4fa5-9879-456792a64fe4.svg';
import asset4 from '../assets/01aa6738-8e0c-4c24-aab5-6f77ddbfd3f9.svg';
import asset5 from '../assets/029a0c3d-957e-48e8-bdf5-404a65065ee6.svg';
import asset6 from '../assets/01d0fe9c-24de-4a6d-ba8c-2497cf59a39e.svg';
import asset7 from '../assets/d7f9c71c-3b74-4452-9a40-d916d78c4ca4.svg';
import asset8 from '../assets/6d97b7da-2f09-4d76-969f-97c7fab25b0d.svg';
import asset9 from '../assets/01945206-842a-42fa-853c-48b817c997d7.svg';
import asset10 from '../assets/0d840c0e-ab1e-430d-9d72-3766ca766aab.svg';
import asset11 from '../assets/f740778e-b394-4ceb-8371-5b0ed0bbcb60.svg';
import asset12 from '../assets/06903148-7c81-4be1-8da0-55398dbde0a7.svg';
import asset13 from '../assets/32e30cbc-bc01-4299-a65e-e49c6c493059.svg';
import asset14 from '../assets/0167a3f0-7d68-4481-843a-72eb3a2e72ad.svg';
import asset15 from '../assets/6f7e47e7-5329-41db-890d-3e3f43d36ddc.svg';
import asset16 from '../assets/08c6691d-56a9-4ae7-a9d3-7471893177c0.svg';
import asset17 from '../assets/24dacb5d-e2ba-4be6-b2af-8884ec904bc0.svg';
import asset18 from '../assets/7b80aa85-63cc-4fd5-a670-c58fef0bd095.svg';
import asset19 from '../assets/9a1bdfd9-25db-468c-b8ad-8dff649b4fa9.svg';
import asset20 from '../assets/d4b5d547-3ea6-4d9f-81ce-03a74795156f.svg';
import asset21 from '../assets/0f221f33-c9aa-4345-8b35-8fee2af33f3a.svg';
import asset22 from '../assets/0c3af929-29d3-44be-b3d9-b0e3ddd111b7.svg';
import asset23 from '../assets/31a134eb-db62-41d0-9355-109884839016.svg';
import asset24 from '../assets/2b06fb19-3514-4f81-946f-e14f68469589.svg';
import asset25 from '../assets/a0aafc6d-a3b5-429c-99b6-4abc3281862b.svg';
import asset26 from '../assets/132101f6-3bc4-4038-93e8-904af82b887b.svg';
import asset27 from '../assets/a8023b8e-6b51-49a5-b51b-895b1e6dfa7a.svg';
import asset28 from '../assets/a0913043-c866-4af7-8087-b6b4131e5b0e.svg';
import asset29 from '../assets/3518edbe-4f23-4571-9179-370c31e33729.svg';
import asset30 from '../assets/2743a5c1-c407-4b76-8ca5-119d688acdd8.svg';
import asset31 from '../assets/b350bb30-6d4b-4911-b7a7-39f24deb8a73.svg';
import asset32 from '../assets/282c012e-0ee1-4e73-a43d-b8099552279d.svg';
import asset33 from '../assets/2550aaa1-75dd-45a7-8476-b189ecee30d9.svg';
import asset34 from '../assets/b3292b3e-97b1-40a8-95d0-1c592bcfac63.svg';

interface InternalViewProps {
  className: string;
  className2: string;
  className3: string;
  className4: string;
  className5: string;
  showPrimaryCoachIcon: boolean;
  showAlternateCoachIcon: boolean;
  src: string;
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
  className18: string;
  className19: string;
  className20: string;
  className21: string;
  className22: string;
  className23: string;
  className24: string;
  className25: string;
  currentTaskLabel: string;
  className26: string;
  className27: string;
  className28: string;
  className29: string;
  className30: string;
  className31: string;
  className32: string;
  questionLine1: string;
  questionLine2: string;
  className33: string;
  className34: string;
  className35: string;
  className36: string;
  showPrimaryAnswerIcon: boolean;
  src2: string;
  showAlternateAnswerIcon: boolean;
  src3: string;
  className37: string;
  className38: string;
  className39: string;
  className40: string;
  className41: string;
  answerTitle: string;
  className42: string;
  showAnswerBody: boolean;
  className43: string;
  answerBody: string;
  showMultilineAnswer: boolean;
  answerLine1: string;
  answerLine2: string;
  className44: string;
  className45: string;
  className46: string;
  className47: string;
  className48: string;
  className49: string;
  className50: string;
  recommendationTitle: string;
  className51: string;
  className52: string;
  recommendationDescription: string;
  className53: string;
  className54: string;
  className55: string;
  className56: string;
  className57: string;
  src4: string;
  className58: string;
  className59: string;
  src5: string;
  className60: string;
  className61: string;
  className62: string;
  className63: string;
  showRecommendationAction: boolean;
  className64: string;
  className65: string;
  className66: string;
  className67: string;
  className68: string;
  className69: string;
  className70: string;
  className71: string;
  className72: string;
  className73: string;
  className74: string;
  className75: string;
  className76: string;
  relatedTaskLabel: string;
  className77: string;
  className78: string;
  src6: string;
}

const baseAppearance = {
  className: 'ax-9db9e0cc7c',
  className2: 'ax-94d086f926',
  className3: 'ax-855e9742ba',
  className4: 'ax-6e2dfb9d7d',
  className5: 'ax-875fe17393',
  showPrimaryCoachIcon: false,
  showAlternateCoachIcon: true,
  src: asset9,
  className6: 'ax-c2745dd137',
  className7: 'ax-7ee9b1faa7',
  className8: 'ax-1e29cd5f72',
  className9: 'ax-0e4ba3008b',
  className10: 'ax-9e6a52b775',
  className11: 'ax-ed6421f867',
  className12: 'ax-15231ac289',
  className13: 'ax-11463430aa',
  className14: 'ax-f62c39aea9',
  className15: 'ax-29d4ec2d4b',
  className16: 'ax-56475451c2',
  className17: 'ax-b490dc8c2a',
  className18: 'ax-348d6a9f89',
  className19: 'ax-2249e1755f',
  className20: 'ax-940630ac70',
  className21: 'ax-c91142c041',
  className22: 'ax-0983d940ad',
  className23: 'ax-dbac3fefd4',
  className24: 'ax-afbfcbb64f',
  className25: 'ax-30bd5796a9',
  currentTaskLabel: '브랜딩',
  className26: 'ax-e2e63e7479',
  className27: 'ax-658b554c32',
  className28: 'ax-bbcaaa42fc',
  className29: 'ax-758f5155f8',
  className30: 'ax-02a38d5112',
  className31: 'ax-e80f45742b',
  className32: 'ax-6d3109c083',
  questionLine1: '지금 진행하는 작업을',
  questionLine2: '함께 준비하고 싶어요.',
  className33: 'ax-3ab05afa52',
  className34: 'ax-a2d06c3b2d',
  className35: 'ax-6753f481b9',
  className36: 'ax-d992d72edf',
  showPrimaryAnswerIcon: false,
  src2: asset2,
  showAlternateAnswerIcon: true,
  src3: asset14,
  className37: 'ax-da816910e7',
  className38: 'ax-820f73f9bc',
  className39: 'ax-31a0663753',
  className40: 'ax-a5b8e80e55',
  className41: 'ax-8860d6b8d3',
  answerTitle: '브랜딩 작업을 함께 준비해요',
  className42: 'ax-d9a9ef6e72',
  showAnswerBody: false,
  className43: 'ax-71bad9531a',
  answerBody:
    '제품 사진과 브랜드 이야기를 함께 보여주려면 인스타그램이 잘 맞아요. 영상 중심으로 소개하고 싶다면 다른 채널도 살펴보세요.',
  showMultilineAnswer: true,
  answerLine1: '입력한 정보와 준비된 자료를 바탕으로',
  answerLine2: '지금 필요한 작업을 차근차근 정리해드릴게요.',
  className44: 'ax-b5c5f623c9',
  className45: 'ax-272108d412',
  className46: 'ax-89c7e1b672',
  className47: 'ax-9795d9e1d1',
  className48: 'ax-dc2d67ed01',
  className49: 'ax-9ce4216775',
  className50: 'ax-65fc3ca5f5',
  recommendationTitle: '브랜딩',
  className51: 'ax-0bafea334b',
  className52: 'ax-382fd90834',
  recommendationDescription: '현재 단계의 내용을 확인하고 진행해요.',
  className53: 'ax-6da3ce2744',
  className54: 'ax-a6de589db5',
  className55: 'ax-f616da15c0',
  className56: 'ax-43419120ce',
  className57: 'ax-8e152fa725',
  src4: asset4,
  className58: 'ax-574f3e2ebb',
  className59: 'ax-8e152fa725',
  src5: asset5,
  className60: 'ax-96f4b84828',
  className61: 'ax-fa70a83492',
  className62: 'ax-8e6b04bbea',
  className63: 'ax-f51b7b2727',
  showRecommendationAction: true,
  className64: 'ax-cc01a15836',
  className65: 'ax-f3cdcaadf4',
  className66: 'ax-3a6a23da5f',
  className67: 'ax-956af6c79d',
  className68: 'ax-caa3133328',
  className69: 'ax-956af6c79d',
  className70: 'ax-3590816677',
  className71: 'ax-1ff8b26009',
  className72: 'ax-5aa74f29c5',
  className73: 'ax-24545c5aec',
  className74: 'ax-818eda6f3b',
  className75: 'ax-611571e06f',
  className76: 'ax-e822644f12',
  relatedTaskLabel: '브랜딩',
  className77: 'ax-7d7381ce18',
  className78: 'ax-047b8f94d8',
  src6: asset6,
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: {
    ...baseAppearance,
    src: asset1,
    currentTaskLabel: '프로젝트 목표 선택',
    questionLine1: '내 작품의 첫 판매를',
    src3: asset3,
    answerTitle: '프로젝트 목표 선택 작업을 함께 준비해요',
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '온라인 판매',
    recommendationDescription: '상품 · 브랜드 · 판매 준비',
    relatedTaskLabel: '목표 설정',
  },
  goal_selected: {
    ...baseAppearance,
    src: asset7,
    currentTaskLabel: '프로젝트 목표 선택',
    questionLine1: '내 작품의 첫 판매를',
    src3: asset8,
    answerTitle: '프로젝트 목표 선택 작업을 함께 준비해요',
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '온라인 판매',
    recommendationDescription: '상품 · 브랜드 · 판매 준비',
    relatedTaskLabel: '목표 설정',
  },
  channel: {
    ...baseAppearance,
    currentTaskLabel: '판매 방식 선택',
    questionLine1: '내 작품에 맞는 판매를',
    src3: asset10,
    answerTitle: '판매 방식 선택 작업을 함께 준비해요',
    answerLine1: '목표금액과 리워드를 정해 첫 판매를 준비해요.',
    answerLine2: '선택한 방식에 맞춰 준비 자료를 안내해드려요.',
    recommendationTitle: '펀딩 판매',
    recommendationDescription: '목표금액 · 리워드 준비',
    relatedTaskLabel: '판매 방식',
  },
  channel_selected: {
    ...baseAppearance,
    src: asset11,
    currentTaskLabel: '판매 방식 선택',
    questionLine1: '내 작품에 맞는 판매를',
    src3: asset12,
    answerTitle: '판매 방식 선택 작업을 함께 준비해요',
    answerLine1: '목표금액과 리워드를 정해 첫 판매를 준비해요.',
    answerLine2: '선택한 방식에 맞춰 준비 자료를 안내해드려요.',
    recommendationTitle: '펀딩 판매',
    recommendationDescription: '목표금액 · 리워드 준비',
    relatedTaskLabel: '판매 방식',
  },
  setup: {
    ...baseAppearance,
    src: asset1,
    currentTaskLabel: '준비 상태 확인',
    questionLine1: '준비한 자료를 바탕으로',
    questionLine2: '첫 판매를 시작할래요.',
    src3: asset13,
    answerTitle: '준비 상태 확인 작업을 함께 준비해요',
    answerLine1: '샘플과 상품 사진 등 준비한 자료를 알려주세요.',
    answerLine2: '제작 여건에 맞춰 다음 작업을 정리해드릴게요.',
    recommendationTitle: '상품기획',
    recommendationDescription: '고객 · 상품 특징 정리',
    relatedTaskLabel: '준비 상태',
  },
  brand_goal: {
    ...baseAppearance,
    currentTaskLabel: '프로젝트 목표 선택',
    questionLine1: '내 작품의 첫 판매를',
    answerTitle: '프로젝트 목표 선택 작업을 함께 준비해요',
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '온라인 판매',
    recommendationDescription: '상품 · 브랜드 · 판매 준비',
    relatedTaskLabel: '목표 설정',
  },
  store_goal: {
    ...baseAppearance,
    currentTaskLabel: '판매 방식 선택',
    questionLine1: '내 작품에 맞는 판매를',
    answerTitle: '판매 방식 선택 작업을 함께 준비해요',
    answerLine1: '목표금액과 리워드를 정해 첫 판매를 준비해요.',
    answerLine2: '선택한 방식에 맞춰 준비 자료를 안내해드려요.',
    recommendationTitle: '펀딩 판매',
    recommendationDescription: '목표금액 · 리워드 준비',
    relatedTaskLabel: '판매 방식',
  },
  plan: {
    ...baseAppearance,
    src: asset15,
    currentTaskLabel: '작업 안내',
    src3: asset16,
    answerTitle: '작업 안내 작업을 함께 준비해요',
    recommendationTitle: '작업 안내',
    relatedTaskLabel: '작업 안내',
  },
  product: {
    ...baseAppearance,
    currentTaskLabel: '상품기획',
    answerTitle: '상품기획 작업을 함께 준비해요',
    recommendationTitle: '상품기획',
    relatedTaskLabel: '상품기획',
  },
  target_applied: {
    ...baseAppearance,
    src: asset17,
    currentTaskLabel: '상품기획',
    src3: asset12,
    answerTitle: '상품기획 작업을 함께 준비해요',
    recommendationTitle: '상품기획',
    relatedTaskLabel: '상품기획',
  },
  target_proposal: {
    ...baseAppearance,
    src: asset1,
    currentTaskLabel: '상품기획',
    src3: asset13,
    answerTitle: '상품기획 작업을 함께 준비해요',
    recommendationTitle: '상품기획',
    relatedTaskLabel: '상품기획',
  },
  target_revised: {
    ...baseAppearance,
    src: asset18,
    currentTaskLabel: '상품기획',
    src3: asset8,
    answerTitle: '상품기획 작업을 함께 준비해요',
    recommendationTitle: '상품기획',
    relatedTaskLabel: '상품기획',
  },
  brand: { ...baseAppearance, src: asset19, src3: asset20 },
  brand_a: { ...baseAppearance, src: asset1, src3: asset13 },
  naming: { ...baseAppearance, src: asset21, src3: asset22 },
  naming_manual: { ...baseAppearance, src: asset18, src3: asset8 },
  naming_selected: { ...baseAppearance },
  naming_mermun: { ...baseAppearance, src: asset23, src3: asset24 },
  sns_channel: {
    ...baseAppearance,
    className: 'ax-d019d9998a',
    src: asset11,
    currentTaskLabel: '홍보 및 SNS · SNS 선택',
    questionLine1: '향수 브랜드에 맞는 홍보를',
    questionLine2: '단계별로 준비하고 싶어요.',
    src3: asset12,
    answerTitle: '사진과 이야기로 향의 분위기를 전해보세요',
    showAnswerBody: true,
    showMultilineAnswer: false,
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '인스타그램',
    recommendationDescription: '사진 중심 · 브랜드 분위기 전달',
    relatedTaskLabel: '홍보 및 SNS',
  },
  sns_format: {
    ...baseAppearance,
    className: 'ax-d019d9998a',
    src: asset25,
    currentTaskLabel: '홍보 및 SNS · 홍보 형식',
    questionLine1: '향수 브랜드에 맞는 홍보를',
    questionLine2: '단계별로 준비하고 싶어요.',
    src3: asset26,
    className41: 'ax-4de0525339',
    answerTitle: '브랜드의 첫 소개에는 카드뉴스를 추천해요',
    showAnswerBody: true,
    className43: 'ax-a7f5cf5c5a',
    answerBody:
      '브랜드 소개와 제품 특징을 장별로 나눌 수 있어요. 촬영한 사진과 기존 소개 문구를 활용해 시작하기에도 좋아요.',
    showMultilineAnswer: false,
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '카드뉴스',
    recommendationDescription: '장별 구성 · 제품과 브랜드 소개',
    relatedTaskLabel: '홍보 및 SNS',
  },
  sns_settings: {
    ...baseAppearance,
    className: 'ax-d019d9998a',
    src: asset19,
    currentTaskLabel: '홍보 및 SNS · 구성·분량',
    questionLine1: '향수 브랜드에 맞는 홍보를',
    questionLine2: '단계별로 준비하고 싶어요.',
    src3: asset27,
    answerTitle: '5장으로 전하는 브랜드의 첫 이야기',
    showAnswerBody: true,
    className43: 'ax-a7f5cf5c5a',
    answerBody:
      '브랜드 소개부터 제품 특징까지 흐름을 만들고, 마지막 장에는 다시 찾아보고 싶은 요약을 담아볼게요.',
    showMultilineAnswer: false,
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    recommendationTitle: '5장 · 이야기형',
    recommendationDescription: '브랜드 소개부터 제품 특징까지',
    relatedTaskLabel: '홍보 및 SNS',
  },
  sns_preview: {
    ...baseAppearance,
    currentTaskLabel: '홍보 및 SNS',
    src3: asset10,
    answerTitle: '홍보 및 SNS 작업을 함께 준비해요',
    recommendationTitle: '홍보 및 SNS',
    relatedTaskLabel: '홍보 및 SNS',
  },
  sns_format_variant_a: {
    ...baseAppearance,
    className: 'ax-ec20f70527',
    className2: 'ax-91328aa7f3',
    className3: 'ax-895792d90a',
    className4: 'ax-4be30aa583',
    className5: 'ax-f2757ecfbc',
    showPrimaryCoachIcon: true,
    showAlternateCoachIcon: false,
    src: asset1,
    className6: 'ax-1306376464',
    className7: 'ax-50beb7068d',
    className8: 'ax-f6576c2776',
    className9: 'ax-e4afa5bf08',
    className10: 'ax-85d6dca50e',
    className11: 'ax-359840e143',
    className12: 'ax-1d57946c6e',
    className13: 'ax-242c62157a',
    className14: 'ax-a0e7554b75',
    className15: 'ax-16ca48c22c',
    className16: 'ax-19e5ea1871',
    className17: 'ax-66d59d06a4',
    className18: 'ax-0d7b7f5cc5',
    className19: 'ax-4dd3b377c8',
    className20: 'ax-4988bc592e',
    className21: 'ax-d55d3e78f1',
    className22: 'ax-5b79416232',
    className23: 'ax-29c6d498da',
    className24: 'ax-1368e6d0cf',
    className25: 'ax-c6431e3a57',
    currentTaskLabel: '홍보 및 SNS · 홍보 형식',
    className26: 'ax-5aa8465489',
    className27: 'ax-1368e6d0cf',
    className28: 'ax-471d0acd8f',
    className29: 'ax-519ba0e45b',
    className30: 'ax-a1d12cb33e',
    className31: 'ax-8b0977a2df',
    className32: 'ax-8ddfd00475',
    questionLine1: '향수 브랜드에 맞는 홍보를',
    questionLine2: '단계별로 준비하고 싶어요.',
    className33: 'ax-bff5809272',
    className34: 'ax-06d8943cec',
    className35: 'ax-1ed5cabc7e',
    className36: 'ax-609d06b3b3',
    showPrimaryAnswerIcon: true,
    showAlternateAnswerIcon: false,
    src3: asset3,
    className37: 'ax-1368e6d0cf',
    className38: 'ax-a08b561a76',
    className39: 'ax-51adad42bb',
    className40: 'ax-4d0bbe70cd',
    className41: 'ax-f4f5e49dbc',
    answerTitle: '브랜드의 첫 소개에는 카드뉴스를 추천해요',
    className42: 'ax-21448367a0',
    showAnswerBody: true,
    className43: 'ax-1284ff8e0a',
    answerBody:
      '브랜드 소개와 제품 특징을 장별로 나눌 수 있어요. 촬영한 사진과 기존 소개 문구를 활용해 시작하기에도 좋아요.',
    showMultilineAnswer: false,
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    className44: 'ax-3af1cd7635',
    className45: 'ax-668869028f',
    className46: 'ax-8e3a39578c',
    className47: 'ax-4d0bbe70cd',
    className48: 'ax-388dd75e53',
    className49: 'ax-36548bf908',
    className50: 'ax-415d6bd38a',
    recommendationTitle: '카드뉴스',
    className51: 'ax-3a23b11ee5',
    className52: 'ax-5805d460e5',
    recommendationDescription: '장별 구성 · 제품과 브랜드 소개',
    className53: 'ax-3847b4187f',
    className54: 'ax-b15657bd4f',
    className55: 'ax-b631c74338',
    className56: 'ax-ae24565fa0',
    className57: 'ax-aa5dacfcb9',
    src4: asset28,
    className58: 'ax-ae24565fa0',
    className59: 'ax-aa5dacfcb9',
    src5: asset29,
    className60: 'ax-6ab668c6e0',
    className61: 'ax-f3d56cadf8',
    className62: 'ax-59a58ea37f',
    className63: 'ax-e0f4f13303',
    className64: 'ax-8ff47f8c48',
    className65: 'ax-355d19a1c0',
    className66: 'ax-91b1d5b334',
    className67: 'ax-2b6eb4b806',
    className68: 'ax-91b1d5b334',
    className69: 'ax-2b6eb4b806',
    className70: 'ax-82d4518401',
    className71: 'ax-18af757364',
    className72: 'ax-f7e11f74bf',
    className73: 'ax-150b98b90d',
    className74: 'ax-97b15237e0',
    className75: 'ax-7ec9757f99',
    className76: 'ax-fbb3dcecfe',
    relatedTaskLabel: '홍보 및 SNS',
    className77: 'ax-a9bea4573a',
    className78: 'ax-b774f559f4',
    src6: asset30,
  },
  pricing: {
    ...baseAppearance,
    src: asset31,
    currentTaskLabel: '판매 계획',
    src3: asset32,
    answerTitle: '판매 계획 작업을 함께 준비해요',
    recommendationTitle: '판매 계획',
    relatedTaskLabel: '판매 계획',
  },
  shipping: {
    ...baseAppearance,
    currentTaskLabel: '제작·배송',
    answerTitle: '제작·배송 작업을 함께 준비해요',
    recommendationTitle: '제작·배송',
    relatedTaskLabel: '제작·배송',
  },
  story: {
    ...baseAppearance,
    src: asset1,
    currentTaskLabel: '소개 페이지',
    src3: asset13,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  story_applied: {
    ...baseAppearance,
    src: asset23,
    currentTaskLabel: '소개 페이지',
    src3: asset24,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  story_manual: {
    ...baseAppearance,
    src: asset18,
    currentTaskLabel: '소개 페이지',
    src3: asset8,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  story_edit: {
    ...baseAppearance,
    src: asset17,
    currentTaskLabel: '소개 페이지',
    src3: asset12,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  story_photo: {
    ...baseAppearance,
    src: asset18,
    currentTaskLabel: '소개 페이지',
    src3: asset32,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  preview: {
    ...baseAppearance,
    src: asset17,
    currentTaskLabel: '소개 페이지',
    src3: asset33,
    answerTitle: '소개 페이지 작업을 함께 준비해요',
    recommendationTitle: '소개 페이지',
    relatedTaskLabel: '소개 페이지',
  },
  document: {
    ...baseAppearance,
    src: asset21,
    currentTaskLabel: '문서 내보내기',
    src3: asset22,
    answerTitle: '문서 내보내기 작업을 함께 준비해요',
    recommendationTitle: '문서 내보내기',
    relatedTaskLabel: '문서 내보내기',
  },
  document_preview: {
    ...baseAppearance,
    currentTaskLabel: '문서 내보내기',
    answerTitle: '문서 내보내기 작업을 함께 준비해요',
    recommendationTitle: '문서 내보내기',
    relatedTaskLabel: '문서 내보내기',
  },
  document_export: {
    ...baseAppearance,
    src: asset17,
    currentTaskLabel: '문서 내보내기',
    src3: asset12,
    answerTitle: '문서 내보내기 작업을 함께 준비해요',
    recommendationTitle: '문서 내보내기',
    relatedTaskLabel: '문서 내보내기',
  },
  check: {
    ...baseAppearance,
    src: asset17,
    currentTaskLabel: '운영·후속 작업',
    src3: asset12,
    answerTitle: '운영·후속 작업 작업을 함께 준비해요',
    recommendationTitle: '운영·후속 작업',
    relatedTaskLabel: '운영·후속 작업',
  },
  check_ready: {
    ...baseAppearance,
    src: asset23,
    currentTaskLabel: '운영·후속 작업',
    src3: asset24,
    answerTitle: '운영·후속 작업 작업을 함께 준비해요',
    recommendationTitle: '운영·후속 작업',
    relatedTaskLabel: '운영·후속 작업',
  },
  share: {
    ...baseAppearance,
    currentTaskLabel: '운영·후속 작업',
    answerTitle: '운영·후속 작업 작업을 함께 준비해요',
    recommendationTitle: '운영·후속 작업',
    relatedTaskLabel: '운영·후속 작업',
  },
  external_saved: {
    ...baseAppearance,
    src: asset1,
    currentTaskLabel: '운영·후속 작업',
    src3: asset13,
    answerTitle: '운영·후속 작업 작업을 함께 준비해요',
    recommendationTitle: '운영·후속 작업',
    relatedTaskLabel: '운영·후속 작업',
  },
  sns_channel_variant: {
    ...baseAppearance,
    className: 'ax-ec20f70527',
    className2: 'ax-91328aa7f3',
    className3: 'ax-895792d90a',
    className4: 'ax-4be30aa583',
    className5: 'ax-f2757ecfbc',
    showPrimaryCoachIcon: true,
    showAlternateCoachIcon: false,
    src: asset1,
    className6: 'ax-1306376464',
    className7: 'ax-50beb7068d',
    className8: 'ax-f6576c2776',
    className9: 'ax-e4afa5bf08',
    className10: 'ax-85d6dca50e',
    className11: 'ax-359840e143',
    className12: 'ax-1d57946c6e',
    className13: 'ax-242c62157a',
    className14: 'ax-a0e7554b75',
    className15: 'ax-16ca48c22c',
    className16: 'ax-19e5ea1871',
    className17: 'ax-66d59d06a4',
    className18: 'ax-0d7b7f5cc5',
    className19: 'ax-4dd3b377c8',
    className20: 'ax-4988bc592e',
    className21: 'ax-d55d3e78f1',
    className22: 'ax-5b79416232',
    className23: 'ax-29c6d498da',
    className24: 'ax-1368e6d0cf',
    className25: 'ax-c6431e3a57',
    currentTaskLabel: '홍보 및 SNS · SNS 선택',
    className26: 'ax-5aa8465489',
    className27: 'ax-1368e6d0cf',
    className28: 'ax-471d0acd8f',
    className29: 'ax-519ba0e45b',
    className30: 'ax-a1d12cb33e',
    className31: 'ax-8b0977a2df',
    className32: 'ax-8ddfd00475',
    questionLine1: '향수 브랜드에 맞는 홍보를',
    questionLine2: '단계별로 준비하고 싶어요.',
    className33: 'ax-bff5809272',
    className34: 'ax-06d8943cec',
    className35: 'ax-1ed5cabc7e',
    className36: 'ax-609d06b3b3',
    showPrimaryAnswerIcon: true,
    src2: asset34,
    showAlternateAnswerIcon: false,
    src3: asset3,
    className37: 'ax-1368e6d0cf',
    className38: 'ax-a08b561a76',
    className39: 'ax-51adad42bb',
    className40: 'ax-4d0bbe70cd',
    className41: 'ax-f4f5e49dbc',
    answerTitle: '사진과 이야기로 향의 분위기를 전해보세요',
    className42: 'ax-21448367a0',
    showAnswerBody: true,
    className43: 'ax-1284ff8e0a',
    showMultilineAnswer: false,
    answerLine1: '온라인 판매를 선택하면 상품과 브랜드를 정리하고',
    answerLine2: '홍보부터 판매 준비까지 차근차근 이어갈 수 있어요.',
    className44: 'ax-3af1cd7635',
    className45: 'ax-668869028f',
    className46: 'ax-8e3a39578c',
    className47: 'ax-4d0bbe70cd',
    className48: 'ax-388dd75e53',
    className49: 'ax-36548bf908',
    className50: 'ax-415d6bd38a',
    recommendationTitle: '인스타그램',
    className51: 'ax-3a23b11ee5',
    className52: 'ax-5805d460e5',
    recommendationDescription: '사진 중심 · 브랜드 분위기 전달',
    className53: 'ax-3847b4187f',
    className54: 'ax-b15657bd4f',
    className55: 'ax-b631c74338',
    className56: 'ax-ae24565fa0',
    className57: 'ax-aa5dacfcb9',
    src4: asset28,
    className58: 'ax-ae24565fa0',
    className59: 'ax-aa5dacfcb9',
    src5: asset29,
    className60: 'ax-6ab668c6e0',
    className61: 'ax-f3d56cadf8',
    className62: 'ax-59a58ea37f',
    className63: 'ax-5f07df7cbf',
    showRecommendationAction: false,
    className65: 'ax-355d19a1c0',
    className66: 'ax-91b1d5b334',
    className67: 'ax-2b6eb4b806',
    className68: 'ax-91b1d5b334',
    className69: 'ax-2b6eb4b806',
    className70: 'ax-82d4518401',
    className71: 'ax-18af757364',
    className72: 'ax-f7e11f74bf',
    className73: 'ax-150b98b90d',
    className74: 'ax-97b15237e0',
    className75: 'ax-7ec9757f99',
    className76: 'ax-fbb3dcecfe',
    relatedTaskLabel: '홍보 및 SNS',
    className77: 'ax-a9bea4573a',
    className78: 'ax-b774f559f4',
    src6: asset30,
  },
};

export interface AXCoachPanelProps {
  variant?: string;
}

export function AXCoachPanel({ variant = 'default' }: AXCoachPanelProps) {
  const props = appearances[variant] || appearances.default;
  return (
    <DesignNode className={props.className} data-name="Sidebar - AX 코치 대화창">
      <DesignNode className={props.className2} data-name="Container">
        <DesignNode className={props.className3} data-name="Container">
          <DesignNode className={props.className4} data-name="Text">
            <DesignNode className={props.className5} data-name="Icon">
              {props.showPrimaryCoachIcon ? (
                <img alt="" className="ax-511e8f31d4" src={asset0} />
              ) : null}
              {props.showAlternateCoachIcon ? (
                <DesignNode className="ax-654ae79f01" data-name="h2d-svg-use-0">
                  <img alt="" className="ax-511e8f31d4" src={props.src} />
                </DesignNode>
              ) : null}
            </DesignNode>
            <DesignNode className={props.className6} data-name="Text" />
          </DesignNode>
          <DesignNode className={props.className7} data-name="Container">
            <DesignNode className={props.className8} data-name="Bold Text">
              <DesignText className={props.className9}>{'AX 코치'}</DesignText>
            </DesignNode>
            <DesignNode className={props.className10} data-name="Small:margin">
              <DesignNode className={props.className11} data-name="Small">
                <DesignNode className={props.className12} data-name="Italic Text" />
                <DesignText className={props.className13}>{'브랜드 정보 반영 중'}</DesignText>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className14} data-name="Text">
          <DesignText className={props.className15}>{'대화 예시'}</DesignText>
        </DesignNode>
      </DesignNode>
      <DesignNode className={props.className16} data-name="Container:margin">
        <DesignNode className={props.className17} data-name="Container">
          <DesignNode className={props.className18} data-name="Container">
            <DesignText className={props.className19}>{'진행 중인 프로젝트'}</DesignText>
            <DesignText className={props.className20}>{'시그니처 향수 첫 판매'}</DesignText>
          </DesignNode>
          <DesignNode className={props.className21} data-name="Container:margin">
            <DesignNode className={props.className22} data-name="Container">
              <DesignNode className={props.className23} data-name="Text" />
              <DesignNode className={props.className24} data-name="Bold Text">
                <DesignText className={props.className25}>{props.currentTaskLabel}</DesignText>
              </DesignNode>
              <DesignNode className={props.className26} data-name="Text:align">
                <DesignNode className={props.className27} data-name="Text">
                  <DesignText className={props.className28}>{'진행 중'}</DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <DesignNode className={props.className29} data-name="Container">
        <DesignNode className={props.className30} data-name="Container:margin">
          <DesignNode className={props.className31} data-name="Container">
            <DesignNode className={props.className32}>
              <DesignText className="ax-4cce5c8f2c">{props.questionLine1}</DesignText>
              <DesignText className="ax-5009bb455e">{props.questionLine2}</DesignText>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className33} data-name="Container">
          <DesignNode className={props.className34} data-name="Container">
            <DesignNode className={props.className35} data-name="Text">
              <DesignNode className={props.className36} data-name="Icon">
                {props.showPrimaryAnswerIcon ? (
                  <img alt="" className="ax-511e8f31d4" src={props.src2} />
                ) : null}
                {props.showAlternateAnswerIcon ? (
                  <DesignNode className="ax-28c5111f19" data-name="h2d-svg-use-0">
                    <img alt="" className="ax-511e8f31d4" src={props.src3} />
                  </DesignNode>
                ) : null}
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className37} data-name="Bold Text">
              <DesignText className={props.className38}>{'AX 코치'}</DesignText>
            </DesignNode>
          </DesignNode>
          <DesignNode className={props.className39} data-name="Container">
            <DesignNode className={props.className40} data-name="Heading 3">
              <DesignText className={props.className41}>{props.answerTitle}</DesignText>
            </DesignNode>
            <DesignNode className={props.className42} data-name="Paragraph">
              {props.showAnswerBody ? (
                <DesignText className={props.className43}>{props.answerBody}</DesignText>
              ) : null}
              {props.showMultilineAnswer ? (
                <DesignNode className="ax-9f3a1941e2">
                  <DesignText className="ax-4cce5c8f2c">{props.answerLine1}</DesignText>
                  <DesignText className="ax-5009bb455e">{props.answerLine2}</DesignText>
                </DesignNode>
              ) : null}
            </DesignNode>
            <DesignNode className={props.className44} data-name="Container:margin">
              <DesignNode className={props.className45} data-name="Container">
                <DesignNode className={props.className46} data-name="Container">
                  <DesignNode className={props.className47} data-name="Small">
                    <DesignText className={props.className48}>{'추천 구성'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className49} data-name="Bold Text">
                    <DesignText className={props.className50}>
                      {props.recommendationTitle}
                    </DesignText>
                  </DesignNode>
                  <DesignNode className={props.className51} data-name="Text">
                    <DesignText className={props.className52}>
                      {props.recommendationDescription}
                    </DesignText>
                  </DesignNode>
                </DesignNode>
                <DesignNode
                  className={props.className53}
                  data-name="Button"
                  interaction={{ type: 'applyRecommendation' }}
                >
                  <DesignText className={props.className54}>{'적용하기'}</DesignText>
                </DesignNode>
              </DesignNode>
            </DesignNode>
            <DesignNode className={props.className55} data-name="Container">
              <DesignNode className={props.className56} data-name="Button - 코치 답변 복사">
                <DesignNode className={props.className57} data-name="Icon">
                  <img alt="" className="ax-511e8f31d4" src={props.src4} />
                </DesignNode>
              </DesignNode>
              <DesignNode className={props.className58} data-name="Button - 답변이 도움이 돼요">
                <DesignNode className={props.className59} data-name="Icon">
                  <img alt="" className="ax-511e8f31d4" src={props.src5} />
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <DesignNode className={props.className60} data-name="Container">
        <DesignNode className={props.className61} data-name="Button">
          <DesignText className={props.className62}>{'추천 질문 접기'}</DesignText>
          <DesignNode className={props.className63} data-name="Text">
            {props.showRecommendationAction ? (
              <DesignText className={props.className64}>{'⌃'}</DesignText>
            ) : null}
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className65} data-name="Container">
          <DesignNode
            className={props.className66}
            data-name="Button"
            interaction={{ type: 'set', key: 'coachQuestion', value: '추천 이유를 더 알고 싶어요' }}
          >
            <DesignText className={props.className67}>{'추천 이유를 더 알고 싶어요'}</DesignText>
          </DesignNode>
          <DesignNode
            className={props.className68}
            data-name="Button"
            interaction={{ type: 'set', key: 'coachQuestion', value: '무엇을 준비하면 좋을까요?' }}
          >
            <DesignText className={props.className69}>{'무엇을 준비하면 좋을까요?'}</DesignText>
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className70} data-name="Form:margin">
          <DesignNode className={props.className71} data-name="Form">
            <DesignNode className={props.className72} data-name="Text Area - AX 코치에게 질문">
              <DesignText className={props.className73}>
                {'AX 코치에게 무엇이든 물어보세요'}
              </DesignText>
            </DesignNode>
            <DesignNode className={props.className74} data-name="Container">
              <DesignNode className={props.className75} data-name="Text">
                <DesignText className={props.className76}>{props.relatedTaskLabel}</DesignText>
              </DesignNode>
              <DesignNode
                className={props.className77}
                data-name="Button - 질문 보내기"
                interaction={{ type: 'action', name: 'askCoach' }}
              >
                <DesignNode className={props.className78} data-name="Icon">
                  <img alt="" className="ax-511e8f31d4" src={props.src6} />
                </DesignNode>
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
