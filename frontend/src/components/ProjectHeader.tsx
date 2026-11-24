import { usesWorkspaceLayout } from '../routing';
import { useContext, type ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton, StudioContext } from '../interaction';
import { workflowStatus } from '../workflowStatus';
import { workflowStepForScreen, workflowSteps } from '../workflow';
import { ActionButton } from './ActionButton';

import asset0 from '../assets/e52bed94-60ce-470e-b8a1-3655ac0fb16c.svg';
import asset1 from '../assets/1f97f744-f1bf-4551-9936-e3ee29a6554c.svg';
import asset2 from '../assets/0947563e-39df-42ed-a874-8e68c2600528.svg';

interface InternalViewProps {
  className: string;
  showcontent: boolean;
  className2: string;
  showcontent2: boolean;
  className3: string;
  className4: string;
  className5: string;
  className6: string;
  className7: string;
  name: string;
  className8: string;
  name2: string;
  className9: string;
  content: string;
  className10: string;
  name3: string;
  showcontent3: boolean;
  showcontent4: boolean;
  className11: string;
  className12: string;
  className13: string;
  className14: string;
  className15: string;
  showcontent5: boolean;
  className16: string;
  className17: string;
  className18: string;
  className19: string;
  className20: string;
  showcontent6: boolean;
  className21: string;
  className22: string;
  className23: string;
  className24: string;
  className25: string;
  showcontent7: boolean;
  className26: string;
  className27: string;
  className28: string;
  className29: string;
  className30: string;
  showcontent8: boolean;
  className31: string;
  className32: string;
  className33: string;
  className34: string;
  className35: string;
  showcontent9: boolean;
  className36: string;
  className37: string;
  className38: string;
  className39: string;
  className40: string;
  className41: string;
  name4: string;
  showcontent10: boolean;
  showcontent11: boolean;
  className42: string;
  className43: string;
  showcontent12: boolean;
  className44: string;
  className45: string;
  className46: string;
  name5: string;
  showcontent13: boolean;
  className47: string;
  name6: string;
  showcontent14: boolean;
  showcontent15: boolean;
  src: string;
  showcontent16: boolean;
  className48: string;
  className49: string;
  name7: string;
  showcontent17: boolean;
  className50: string;
  name8: string;
  className51: string;
  name9?: string;
  showcontent18: boolean;
  showcontent19: boolean;
  showcontent20: boolean;
  className52: string;
  name10: string;
  showcontent21: boolean;
  showcontent22: boolean;
  showcontent23: boolean;
  showcontent24: boolean;
  showcontent25: boolean;
  showcontent26: boolean;
  showcontent27: boolean;
  showcontent28: boolean;
  showcontent29: boolean;
  className53: string;
  name11: string;
  className54: string;
  name12: string;
  showcontent30: boolean;
  showcontent31: boolean;
  content2: string;
  showcontent32: boolean;
  content3: string;
  showcontent33: boolean;
  showcontent34: boolean;
  showcontent35: boolean;
}

const baseAppearance = {
  className: 'ax-6fd558e235',
  showcontent: true,
  className2: 'ax-ecb0501928',
  showcontent2: true,
  className3: 'ax-db17bf8bdc',
  className4: 'ax-676078de21',
  className5: 'ax-465a998b2f',
  className6: 'ax-6c5be46963',
  className7: 'ax-07a889dd73',
  name: 'Details',

  className8: 'ax-a7bfdcf6e2',
  name2: 'Summary',

  className9: 'ax-403fac5942',
  content: '전체 단계 ',
  className10: 'ax-018a12db90',
  name3: 'Numbered List',

  showcontent3: false,
  showcontent4: true,
  className11: 'ax-74ea05b015',
  className12: 'ax-1261b0fcf7',
  className13: 'ax-3ff0237196',
  className14: 'ax-e92a908cbc',
  className15: 'ax-cbcb12e5f3',
  showcontent5: true,
  className16: 'ax-3e70cce6c6',
  className17: 'ax-1261b0fcf7',
  className18: 'ax-3ff0237196',
  className19: 'ax-e92a908cbc',
  className20: 'ax-f2f6fe40c5',
  showcontent6: true,
  className21: 'ax-bae62facf1',
  className22: 'ax-6e5bc0b0a7',
  className23: 'ax-6411054699',
  className24: 'ax-3dc0e69d84',
  className25: 'ax-7f1d7ada10',
  showcontent7: true,
  className26: 'ax-d2ea88c05b',
  className27: 'ax-1261b0fcf7',
  className28: 'ax-3ff0237196',
  className29: 'ax-e92a908cbc',
  className30: 'ax-f2f6fe40c5',
  showcontent8: true,
  className31: 'ax-7206c2428c',
  className32: 'ax-1261b0fcf7',
  className33: 'ax-3ff0237196',
  className34: 'ax-e92a908cbc',
  className35: 'ax-bcec54e401',
  showcontent9: false,
  className36: 'ax-916b01efde',
  className37: 'ax-1261b0fcf7',
  className38: 'ax-3ff0237196',
  className39: 'ax-e92a908cbc',
  className40: 'ax-f2f6fe40c5',
  className41: 'ax-03abe4f9df',
  name4: 'List Item',

  showcontent10: false,
  showcontent11: true,
  className42: 'ax-1261b0fcf7',
  className43: 'ax-3ff0237196',
  showcontent12: true,
  className44: 'ax-e92a908cbc',
  className45: 'ax-9376651c36',
  className46: 'ax-1d016e108e',
  name5: 'Button',

  showcontent13: false,
  className47: 'ax-fa9e5fbc76',
  name6: 'Icon',

  showcontent14: false,
  showcontent15: true,
  src: asset2,
  showcontent16: true,
  className48: 'ax-e658ea3c5f',
  className49: 'ax-c3f01648f4',
  name7: '프로젝트·진행 현황',

  showcontent17: false,
  className50: 'ax-c2329f57b6',
  name8: '프로젝트 정보',

  className51: 'ax-b77742a576',
  showcontent18: false,
  showcontent19: true,
  showcontent20: false,
  className52: 'ax-97efd125b9',
  name10: '프로젝트명',

  showcontent21: false,
  showcontent22: false,
  showcontent23: false,
  showcontent24: false,
  showcontent25: false,
  showcontent26: false,
  showcontent27: false,
  showcontent28: true,
  showcontent29: true,
  className53: 'ax-f8e85f0a64',
  name11: '단계 진행 현황',

  className54: 'ax-1023a7de14',
  name12: '단계 설명',

  showcontent30: false,
  showcontent31: true,
  content2: '홍보 및 SNS 진행 중',
  showcontent32: true,
  content3: '0 / 5단계 완료',
  showcontent33: false,
  showcontent34: true,
  showcontent35: true,
} satisfies Partial<InternalViewProps>;

const appearances: Record<string, InternalViewProps> = {
  default: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '목표 설정 진행 중',
    showcontent35: false,
  },
  plan: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '작업 안내 진행 중',
    showcontent35: false,
  },
  product: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '상품기획 진행 중',
    showcontent35: false,
  },
  brand: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '브랜딩 진행 중',
    content3: '1 / 5단계 완료',
  },
  sns_channel: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content3: '2 / 5단계 완료',
  },
  sns_format: {
    ...baseAppearance,
    className: 'ax-561c6a2714',
    name9: '프로젝트 아이콘',

    content3: '2 / 5단계 완료',
  },
  sns_preview: {
    ...baseAppearance,
    showcontent: false,
    name9: '프로젝트 아이콘',

    content3: '2 / 5단계 완료',
  },
  sns_format_variant_a: {
    ...baseAppearance,
    className: 'ax-2c610207f5',
    className2: 'ax-8c937d615e',
    className3: 'ax-54955e782f',
    className4: 'ax-28dffb1866',
    className5: 'ax-1368e6d0cf',
    className6: 'ax-3e0ade3066',
    className7: 'ax-401c2249e4',
    className8: 'ax-b43fe66677',
    className9: 'ax-a951f57e9e',
    className10: 'ax-a96314385b',
    className11: 'ax-4d0bbe70cd',
    className12: 'ax-4d0bbe70cd',
    className13: 'ax-32bc1f9731',
    className14: 'ax-52510d0b06',
    className15: 'ax-0d62de7c2c',
    className16: 'ax-4d0bbe70cd',
    className17: 'ax-4d0bbe70cd',
    className18: 'ax-32bc1f9731',
    className19: 'ax-52510d0b06',
    className20: 'ax-0d62de7c2c',
    className21: 'ax-4d0bbe70cd',
    className22: 'ax-4d0bbe70cd',
    className23: 'ax-32bc1f9731',
    className24: 'ax-0e9053ef22',
    className25: 'ax-0d62de7c2c',
    className26: 'ax-4d0bbe70cd',
    className27: 'ax-4d0bbe70cd',
    className28: 'ax-32bc1f9731',
    className29: 'ax-52510d0b06',
    className30: 'ax-0d62de7c2c',
    className31: 'ax-4d0bbe70cd',
    className32: 'ax-4d0bbe70cd',
    className33: 'ax-b7dcbb5f3b',
    className34: 'ax-52510d0b06',
    className35: 'ax-1f5a2684ca',
    className36: 'ax-4d0bbe70cd',
    className37: 'ax-4d0bbe70cd',
    className38: 'ax-32bc1f9731',
    className39: 'ax-52510d0b06',
    className40: 'ax-0d62de7c2c',
    className41: 'ax-4d0bbe70cd',
    className42: 'ax-4d0bbe70cd',
    className43: 'ax-32bc1f9731',
    className44: 'ax-52510d0b06',
    className45: 'ax-0d62de7c2c',
    className46: 'ax-83dd329aaf',
    className47: 'ax-f3970c13c2',
    src: asset1,
    className48: 'ax-a949e41c85',
    name9: '프로젝트 아이콘',

    content3: '2 / 5단계 완료',
  },
  pricing: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '판매 계획 진행 중',
    content3: '3 / 5단계 완료',
  },
  shipping: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '제작·배송 진행 중',
    content3: '4 / 5단계 완료',
  },
  story: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '소개 페이지 진행 중',
    content3: '5 / 5단계 완료',
  },
  document: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '문서 내보내기 진행 중',
    content3: '5 / 5단계 완료',
  },
  check: {
    ...baseAppearance,
    name9: '프로젝트 아이콘',

    content2: '운영·후속 작업 진행 중',
    content3: '5 / 5단계 완료',
  },
  sns_channel_variant: {
    ...baseAppearance,
    className: 'ax-253072c34c',
    className2: 'ax-9a7bd2b6ca',
    showcontent2: false,
    className7: 'ax-895792d90a',
    name: 'Container',

    className8: 'ax-577b512ecd',
    name2: 'Text',

    className9: 'ax-5e8450eef3',
    content: '향',
    className10: 'ax-292c5f8efb',
    name3: 'Container',

    showcontent3: true,
    showcontent4: false,
    showcontent5: false,
    showcontent6: false,
    showcontent7: false,
    showcontent8: false,
    showcontent9: false,
    className41: 'ax-2e13f8ed32',
    name4: 'Small',

    showcontent10: true,
    showcontent11: false,
    showcontent12: false,
    className46: 'ax-54bb2f6335',
    name5: 'Container',

    showcontent13: true,
    className47: 'ax-9f3f1e4b4f',
    name6: 'Progress Bar - 판매 준비 완료 단계',

    showcontent14: true,
    showcontent15: false,
    showcontent16: false,
    className49: 'ax-eb6f33bb8b',
    name7: 'Container',

    showcontent17: true,
    className50: 'ax-fee0e2d6ce',
    name8: 'Details',

    className51: 'ax-be96ffda1c',
    showcontent18: true,
    showcontent19: false,
    showcontent20: true,
    className52: 'ax-297f5f7f01',
    name10: 'Numbered List',

    showcontent21: true,
    showcontent22: true,
    showcontent23: true,
    showcontent24: true,
    showcontent25: true,
    showcontent26: false,
    showcontent27: false,
    showcontent28: false,
    showcontent29: false,
    className53: 'ax-8eb2538a47',
    name11: 'Button',

    className54: 'ax-f3970c13c2',
    name12: 'Icon',

    showcontent30: true,
    showcontent31: false,
    content2: '목표 설정 진행 중',
    showcontent32: false,
    showcontent33: true,
    showcontent34: false,
    showcontent35: false,
  },
};

export interface ProjectHeaderProps {
  variant?: string;
}

/**
 * Render the save button as a normal React child of the header.
 * A portal into a React-owned text node causes react-dom's createPortal warning.
 */
function HeaderSaveButton({ className }: { className: string }) {
  const ctx = useContext(StudioContext);
  const state = ctx?.draftStatus ?? 'idle';
  const label = state === 'saving' ? '저장 중...' :
    state === 'saved' ? '✓ 변경 사항 저장됨' :
    state === 'error' ? '저장 실패 · 재시도' : '저장';
  return (
    <div className={className} data-ax-draft-slot="true">
      {ctx?.returnToScreen && <button type="button" className="ax-header-return-to-work"
        title="이전 작업을 계속하려면 수정한 단계를 먼저 재확정해야 할 수 있어요."
        onClick={event => { event.stopPropagation(); ctx.returnToWork?.(); }}>
        ↩ {workflowSteps[workflowStepForScreen(ctx.returnToScreen) || 'product'].label} 단계로 복귀
      </button>}
      {ctx?.chat && <button type="button" className="ax-header-coach-toggle"
        aria-label={ctx.chat.open ? 'AX 코치 닫기' : 'AX 코치 열기'}
        title="AX 코치 채팅 열기·닫기"
        aria-expanded={ctx.chat.open}
        onClick={event => { event.stopPropagation(); ctx.chat?.setOpen(!ctx.chat.open); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
          <path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z"
            stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
        </svg>
        AX 코치
      </button>}
      <button
        className="ax-draft-save-button"
        type="button"
        title="현재 단계의 내용을 저장합니다"
        disabled={!ctx || state === 'saving'}
        onClick={event => { event.stopPropagation(); ctx?.save(); }}
      >
        {label}
      </button>
    </div>
  );
}

export function ProjectHeader({ variant = 'default' }: ProjectHeaderProps) {
  const props = appearances[variant] || appearances.default;
  const ctx = useContext(StudioContext);
  // StudioFlow renders one shared header for every work screen; legacy Figma
  // variants must not add a second, differently sized toolbar on top of it.
  if (ctx && usesWorkspaceLayout(ctx.screen)) return null;
  const completedSteps = Object.values(workflowStatus(ctx?.values ?? {})).filter(status => status !== 'pending').length;
  return (
    <DesignNode className={props.className} data-name="Header">
      {props.showcontent ? (
        <DesignNode className={props.className2} data-name="Container">
          {props.showcontent2 ? (
            <DesignNode className={props.className3} data-name="Text">
              <DesignNode className={props.className4} data-name="Italic Text" />
              <DesignNode className={props.className5} data-name="Text">
                <HeaderSaveButton className={props.className6} />
              </DesignNode>
            </DesignNode>
          ) : null}
          <DesignNode className={props.className7} data-name={props.name}>
            <DesignNode className={props.className8} data-name={props.name2}>
              <DesignText className={props.className9}>{props.content}</DesignText>
            </DesignNode>
            <DesignNode className={props.className10} data-name={props.name3}>
              {props.showcontent3 ? (
                <DesignText className="ax-333fe56099">{'시그니처 향수'}</DesignText>
              ) : null}
              {props.showcontent4 ? (
                <DesignNode className={props.className11} data-name="List Item">
                  <DesignNode className={props.className12} data-name="Container">
                    <DesignText className={props.className13}>{'상품기획 ✓'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className14} data-name="Text">
                    <DesignText className={props.className15}>{'1.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {props.showcontent5 ? (
                <DesignNode className={props.className16} data-name="List Item">
                  <DesignNode className={props.className17} data-name="Container">
                    <DesignText className={props.className18}>{'브랜딩 ✓'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className19} data-name="Text">
                    <DesignText className={props.className20}>{'2.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {props.showcontent6 ? (
                <DesignNode className={props.className21} data-name="List Item">
                  <DesignNode className={props.className22} data-name="Container">
                    <DesignText className={props.className23}>{'판매 계획 ✓'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className24} data-name="Text">
                    <DesignText className={props.className25}>{'3.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {props.showcontent7 ? (
                <DesignNode className={props.className26} data-name="List Item">
                  <DesignNode className={props.className27} data-name="Container">
                    <DesignText className={props.className28}>{'제작·배송 ✓'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className29} data-name="Text">
                    <DesignText className={props.className30}>{'4.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {props.showcontent8 ? (
                <DesignNode className={props.className31} data-name="List Item">
                  <DesignNode className={props.className32} data-name="Container">
                    <DesignText className={props.className33}>{'홍보 및 SNS · 진행 중'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className34} data-name="Text">
                    <DesignText className={props.className35}>{'5.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {false && props.showcontent9 ? (
                <DesignNode className={props.className36} data-name="List Item">
                  <DesignNode className={props.className37} data-name="Container">
                    <DesignText className={props.className38}>{'소개 페이지'}</DesignText>
                  </DesignNode>
                  <DesignNode className={props.className39} data-name="Text">
                    <DesignText className={props.className40}>{'6.'}</DesignText>
                  </DesignNode>
                </DesignNode>
              ) : null}
              {false && <DesignNode className={props.className41} data-name={props.name4}>
                
                {props.showcontent11 ? (
                  <DesignNode className={props.className42} data-name="Container">
                    <DesignText className={props.className43}>{'문서 내보내기'}</DesignText>
                  </DesignNode>
                ) : null}
                {props.showcontent12 ? (
                  <DesignNode className={props.className44} data-name="Text">
                    <DesignText className={props.className45}>{'7.'}</DesignText>
                  </DesignNode>
                ) : null}
              </DesignNode>}
            </DesignNode>
          </DesignNode>
          <DesignNode className={props.className46} data-name={props.name5}>
            {props.showcontent13 ? (
              <DesignNode className="ax-dade325f76" data-name="Container">
                <DesignNode className="ax-9523a2283d" data-name="Text">
                  <DesignText className="ax-f869d4b39e">{'판매 준비'}</DesignText>
                </DesignNode>
                <DesignText className="ax-973a6d475b">
                  <span className="ax-0b07d1af2b">{String(completedSteps) + ' '}</span>
                  <span className="ax-6b8d44b51e">{'/ 5단계 완료'}</span>
                </DesignText>
              </DesignNode>
            ) : null}
            <DesignNode className={props.className47} data-name={props.name6}>
              {props.showcontent14 ? (
                <DesignNode className="ax-aa049a3cd1" data-name="Italic Text" />
              ) : null}
              {props.showcontent15 ? (
                <img alt="" className="ax-511e8f31d4" src={props.src} />
              ) : null}
            </DesignNode>
            {props.showcontent16 ? (
              <DesignText className={props.className48}>{'공유'}</DesignText>
            ) : null}
          </DesignNode>
        </DesignNode>
      ) : null}
      <DesignNode className={props.className49} data-name={props.name7}>
        {props.showcontent17 ? (
          <DesignNode className="ax-75bc883452" data-name="Text">
            <DesignNode className="ax-28dffb1866" data-name="Italic Text" />
            <DesignNode className="ax-1368e6d0cf" data-name="Text">
              <HeaderSaveButton className="ax-3e0ade3066" />
            </DesignNode>
          </DesignNode>
        ) : null}
        <DesignNode className={props.className50} data-name={props.name8}>
          <DesignNode className={props.className51} data-name={props.name9}>
            {props.showcontent18 ? (
              <DesignNode className="ax-8bb637f309">
                <img alt="" className="ax-c77fedee9b" src={asset0} />
              </DesignNode>
            ) : null}
            {props.showcontent19 ? <DesignText className="ax-af1e1e59c4">{'향'}</DesignText> : null}
          </DesignNode>
          {props.showcontent20 ? (
            <DesignText className="ax-c6f89f8dd6">{'전체 단계 '}</DesignText>
          ) : null}
          <DesignNode className={props.className52} data-name={props.name10}>
            {props.showcontent21 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'상품기획 ✓'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'1.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent22 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'브랜딩 ✓'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'2.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent23 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'판매 계획 ✓'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-0e9053ef22" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'3.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent24 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'제작·배송 ✓'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'4.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent25 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-b7dcbb5f3b">{'홍보 및 SNS · 진행 중'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-1f5a2684ca">{'5.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {false && props.showcontent26 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'소개 페이지'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'6.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {false && props.showcontent27 ? (
              <DesignNode className="ax-4d0bbe70cd" data-name="List Item">
                <DesignNode className="ax-4d0bbe70cd" data-name="Container">
                  <DesignText className="ax-32bc1f9731">{'문서 내보내기'}</DesignText>
                </DesignNode>
                <DesignNode className="ax-52510d0b06" data-name="Text">
                  <DesignText className="ax-0d62de7c2c">{'7.'}</DesignText>
                </DesignNode>
              </DesignNode>
            ) : null}
            {props.showcontent28 ? (
              <DesignText className="ax-ff9670dd43">{'시그니처 향수'}</DesignText>
            ) : null}
            
          </DesignNode>
        </DesignNode>
        <DesignNode className={props.className53} data-name={props.name11}>
          <DesignNode className={props.className54} data-name={props.name12}>
            {props.showcontent30 ? <img alt="" className="ax-511e8f31d4" src={asset1} /> : null}
            {props.showcontent31 ? (
              <DesignText className="ax-c669a19535">{props.content2}</DesignText>
            ) : null}
            {props.showcontent32 ? (
              <DesignText className="ax-6316b2c488">{`${completedSteps} / 5단계 완료`}</DesignText>
            ) : null}
          </DesignNode>
          {props.showcontent33 ? <DesignText className="ax-a949e41c85">{'공유'}</DesignText> : null}
          {props.showcontent34 ? (
            <DesignNode className="ax-faf02ddf58" data-name="5단계 진행률">
              {props.showcontent35 ? (
                <DesignNode className="ax-75cd6dfce3" data-name="완료 비율" />
              ) : null}
            </DesignNode>
          ) : null}
        </DesignNode>
      </DesignNode>
    </DesignNode>
  );
}
