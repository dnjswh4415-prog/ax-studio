import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import asset0 from '../assets/4254593b-eddc-4eaf-9f47-7bd1cb29df46.png';

interface ViewProps {
  name: string;
  nodeId: string;
  stageProgressVariant: string;
  taskHeadingVariant: string;
  className: string;
  className2: string;
  name2: string;
  showcontent: boolean;
  className3: string;
  name3: string;
  label: string;
  className4: string;
  name4: string;
  className5: string;
  name5: string;
  className6: string;
  name6: string;
  className7: string;
  className8: string;
  className9: string;
  name7: string;
  className10: string;
  showcontent2: boolean;
  showcontent3: boolean;
  className11: string;
  content: string;
  className12: string;
  content2: string;
  showcontent4: boolean;
  coachVariant: string;

  name3Interaction?: StudioInteraction;
  name4Interaction?: StudioInteraction;
  name5Interaction?: StudioInteraction;
}

const views: Record<string, ViewProps> = {
  preview: {
    name: '07-07 · preview / PC 미리보기',

    nodeId: '2262:5744',
    stageProgressVariant: 'preview',
    taskHeadingVariant: 'preview',
    className: 'ax-73116ec58a',
    className2: 'ax-0c9c47427b',
    name2: 'Preview controls',

    showcontent: true,
    className3: 'ax-2e9f829509',
    name3: "action|{'to':'preview_mobile'}",
    name3Interaction: { type: 'navigate', screen: 'preview_mobile' },
    label: '모바일',
    className4: 'ax-2e9f829509',
    name4: "action|{'to':'story_applied'}",
    name4Interaction: { type: 'navigate', screen: 'story_applied' },
    className5: 'ax-ecd866f1bd',
    name5:
      "action|{'to':'document','set':{'p6':'완료','next':'공개 전 점검 항목을 확인해요','status':'소개 페이지 확정 · 공개 전 점검 중'}}",
    name5Interaction: {
      type: 'navigate',
      screen: 'document',
      values: {
        p6: '완료',
        next: '공개 전 점검 항목을 확인해요',
        status: '소개 페이지 확정 · 공개 전 점검 중',
      },
    },
    className6: 'ax-9b7158e7dc',
    name6: '판매 페이지 미리보기',

    className7: 'ax-ebe5c3789a',
    className8: 'ax-0e051c05dd',
    className9: 'ax-dfb017497f',
    name7: '대표 사진',

    className10: 'ax-e4efcc133b',
    showcontent2: false,
    showcontent3: false,
    className11: 'ax-d44873f245',
    content:
      '잔잔하게 머무는 향으로 일상에 작은 쉼을 더하는 향수입니다. 나만의 취향이 담긴 하루를 시작해보세요.',
    className12: 'ax-4db92368c7',
    content2: '24,000',
    showcontent4: true,
    coachVariant: 'preview',
  },
  preview_mobile: {
    name: '07-08 · preview_mobile / 모바일 미리보기',

    nodeId: '2262:5852',
    stageProgressVariant: 'story',
    taskHeadingVariant: 'preview_mobile',
    className: 'ax-a5b9f125a5',
    className2: 'ax-f38f08fa50',
    name2: '미리보기 전환',

    showcontent: false,
    className3: 'ax-63e15e038a',
    name3: '동작 / PC로 보기',
    name3Interaction: undefined,
    label: 'PC로 보기',
    className4: 'ax-63e15e038a',
    name4: '동작 / 편집으로 돌아가기',
    name4Interaction: undefined,
    className5: 'ax-46db9e1c2a',
    name5: '동작 / 확정 · 판매 채널 선택',
    name5Interaction: undefined,
    className6: 'ax-92f5d28854',
    name6: '모바일 상품 소개',

    className7: 'ax-ddb46321b4',
    className8: 'ax-0311395449',
    className9: 'ax-013f6bd492',
    name7: '대표 사진 예시',

    className10: 'ax-a150f285d9',
    showcontent2: true,
    showcontent3: true,
    className11: 'ax-f49413d3ab',
    content: '원 / 향수 50mL · 1병',
    className12: 'ax-f49413d3ab',
    content2: '배송비와 출고일은 판매 채널에 맞춰 확인해주세요.',
    showcontent4: false,
    coachVariant: 'story_photo',
  },
};

export type ProductPreviewPageState = 'preview' | 'preview_mobile';

/** One page; exported design snapshots are represented as view states. */
export default function ProductPreviewPage({ variant = 'preview' }: { variant?: string }) {
  const props = views[variant] || views['preview'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant={props.stageProgressVariant} />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className={props.className} data-name="Task body">
              <DesignNode className={props.className2} data-name={props.name2}>
                {props.showcontent ? (
                  <DesignNode
                    className="ax-9ccea850aa"
                    data-name="action|{'to':'preview'}"
                    interaction={{ type: 'navigate', screen: 'preview' }}
                  >
                    <DesignText className="ax-af1e1e59c4">{'PC'}</DesignText>
                  </DesignNode>
                ) : null}
                <ActionButton
                  as="link"
                  className={props.className3}
                  data-name={props.name3}
                  labelClassName="ax-6239bf3b4c"
                  label={props.label}
                  interaction={props.name3Interaction}
                />
                <ActionButton
                  as="link"
                  className={props.className4}
                  data-name={props.name4}
                  labelClassName="ax-6239bf3b4c"
                  label="편집으로 돌아가기"
                  interaction={props.name4Interaction}
                />
                <ActionButton
                  as="link"
                  className={props.className5}
                  data-name={props.name5}
                  labelClassName="ax-43043753ae"
                  label="확정 · 문서 내보내기"
                  interaction={props.name5Interaction}
                />
              </DesignNode>
              <DesignNode className={props.className6} data-name={props.name6}>
                <DesignText className={props.className7}>{'결온'}</DesignText>
                <DesignText className={props.className8}>{'나의 공간에 머무는 작은 쉼'}</DesignText>
                <DesignNode className={props.className9} data-name={props.name7}>
                  <img alt="" className={props.className10} src={asset0} />
                </DesignNode>
                {props.showcontent2 ? (
                  <DesignText className="ax-0311395449">
                    {'일상에 나만의 분위기를 더하는 향수입니다.'}
                  </DesignText>
                ) : null}
                {props.showcontent3 ? (
                  <DesignText className="ax-068a1d4412">{'24,000'}</DesignText>
                ) : null}
                <DesignText className={props.className11}>{props.content}</DesignText>
                <DesignText className={props.className12}>{props.content2}</DesignText>
                {props.showcontent4 ? (
                  <DesignNode className="ax-2dba76e8d6">
                    <DesignText className="ax-897a3c8a4f">{'원 / 향수 50mL · 1병'}</DesignText>
                    <DesignText className="ax-6a4f4f832e">
                      {'배송비·출고 일정은 판매 채널별로 최종 확인'}
                    </DesignText>
                  </DesignNode>
                ) : null}
              </DesignNode>
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="story" />
    </DesignNode>
  );
}
