import type { StudioInteraction } from '../actions';
import type { ReactNode } from 'react';
import { DesignNode, DesignLink, DesignText, DesignButton } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';

interface ViewProps {
  name: string;
  nodeId: string;
  stageProgressVariant?: string;
  taskHeadingVariant: string;
  showTargetCustomerField: boolean;
  targetCustomerValue: string;
  showUseCaseField: boolean;
  useCaseValue: string;
  showDifferentiationField: boolean;
  differentiationValue: string;
  differentiationHint: string;
  showComparisonPanel: boolean;
  className: string;
  name2: string;
  showOriginalProposal: boolean;
  showRevisedProposal: boolean;
  showEmptyStateTitle: boolean;
  showEmptyStateGuidance: boolean;
  showApplyExplanation: boolean;
  showEditAction: boolean;
  editLayerName: string;
  editLabel: string;
  showReferencePanel: boolean;
  showReviewAction: boolean;
  reviewLayerName: string;
  reviewLabel: string;
  coachVariant: string;

  editLayerNameInteraction?: StudioInteraction;
  reviewLayerNameInteraction?: StudioInteraction;
}

const baseView = {
  showTargetCustomerField: true,
  targetCustomerValue: '작은 공간을 자신의 취향으로 꾸미는 사람',
  showUseCaseField: true,
  useCaseValue: '옷장이나 침대 곁에 향을 담은 패브릭 소품을 두는 순간',
  showDifferentiationField: true,
  differentiationValue: '향과 패브릭의 촉감을 함께 경험하는 작은 공간 소품',
  differentiationHint: '타깃·사용 상황과 연결되는 강점을 직접 검토해주세요.',
  showComparisonPanel: false,
  className: 'ax-5ea26ac5d3',
  name2: 'Panel / 아직 작성한 내용이 없어요',

  showOriginalProposal: false,
  showRevisedProposal: false,
  showEmptyStateTitle: true,
  showEmptyStateGuidance: true,
  showApplyExplanation: false,
  showEditAction: true,
  editLayerName: "action|{'to':'target_edit'}",
  editLayerNameInteraction: { type: 'navigate', screen: 'target_edit' },
  editLabel: '직접 작성하기',
  showReferencePanel: false,
  showReviewAction: false,
  reviewLayerName: "action|{'to':'target_applied'}",
  reviewLayerNameInteraction: { type: 'navigate', screen: 'target_applied' },
  reviewLabel: 'AI 제안 확인',
  coachVariant: 'product',
} satisfies Partial<ViewProps>;

const views: Record<string, ViewProps> = {
  target: {
    ...baseView,
    name: '02-02 · target / 타깃·사용 상황',

    nodeId: '2262:1679',
    stageProgressVariant: 'product',
    taskHeadingVariant: 'target',
    showTargetCustomerField: false,
    showUseCaseField: false,
    showDifferentiationField: false,
    showComparisonPanel: true,
    showReferencePanel: true,
    showReviewAction: true,
  },
  target_applied: {
    ...baseView,
    name: '02-03 · target_applied / 상품 방향 검토',

    nodeId: '2262:1817',
    stageProgressVariant: 'product',
    taskHeadingVariant: 'target_applied',
    editLabel: '직접 수정하기',
    showReviewAction: true,
    reviewLayerName: "action|{'to':'target_proposal'}",
    reviewLayerNameInteraction: { type: 'navigate', screen: 'target_proposal' },
    reviewLabel: '수정안 비교',
    coachVariant: 'target_applied',
  },
  target_proposal: {
    ...baseView,
    name: '02-04 · target_proposal / 수정안 비교',

    nodeId: '2262:1967',
    taskHeadingVariant: 'target_proposal',
    showTargetCustomerField: false,
    showUseCaseField: false,
    showDifferentiationField: false,
    showComparisonPanel: true,
    className: 'ax-f6c5759e97',
    name2: 'Compare changes',

    showOriginalProposal: true,
    showRevisedProposal: true,
    showEmptyStateTitle: false,
    showEmptyStateGuidance: false,
    showApplyExplanation: true,
    editLayerName: "action|{'to':'target_applied'}",
    editLayerNameInteraction: { type: 'navigate', screen: 'target_applied' },
    editLabel: '기존 내용 유지',
    coachVariant: 'target_proposal',
  },
  target_edit: {
    ...baseView,
    name: '02-05 · target_edit / 직접 수정',

    nodeId: '2262:2072',
    stageProgressVariant: 'product',
    taskHeadingVariant: 'target_edit',
    targetCustomerValue: '자신의 공간을 차분하게 꾸미고 싶은 사람',
    useCaseValue: '하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간',
    differentiationValue: '패브릭의 질감과 향으로 작은 공간에 취향을 더하는 소품',
    showEditAction: false,
  },
  target_revised: {
    ...baseView,
    name: '02-06 · target_revised / 상품 방향 확정',

    nodeId: '2262:2220',
    taskHeadingVariant: 'target_revised',
    targetCustomerValue: '자신의 공간을 차분하게 꾸미고 싶은 사람',
    useCaseValue: '하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간',
    differentiationValue: '잔잔한 향으로 일상에 나만의 분위기를 더하는 향수',
    differentiationHint: '수정한 세 항목을 확인한 뒤 확정하세요. 직접 수정도 가능해요.',
    editLabel: '직접 수정하기',
    coachVariant: 'target_revised',
  },
};

export type TargetPageState =
  'target' | 'target_applied' | 'target_proposal' | 'target_edit' | 'target_revised';

/** One page; exported design snapshots are represented as view states. */
export default function TargetPage({ variant = 'target' }: { variant?: string }) {
  const props = views[variant] || views['target'];
  return (
    <DesignNode className="ax-c617493620" data-name={props.name} data-node-id={props.nodeId}>
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant={props.stageProgressVariant} />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={props.taskHeadingVariant} />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              {props.showTargetCustomerField ? (
                <FormField
                  appearance="standard3"
                  field="타깃 고객"
                  value={props.targetCustomerValue}
                />
              ) : null}
              {props.showUseCaseField ? (
                <FormField appearance="standard3" field="사용 상황" value={props.useCaseValue} />
              ) : null}
              {props.showDifferentiationField ? (
                <FormField
                  appearance="withHint"
                  field="차별점 · 3/3"
                  value={props.differentiationValue}
                  hint={props.differentiationHint}
                />
              ) : null}
              {props.showComparisonPanel ? (
                <DesignNode className={props.className} data-name={props.name2}>
                  {props.showOriginalProposal ? (
                    <DesignNode className="ax-a3f6d68214" data-name="Panel / 현재 내용">
                      <DesignText className="ax-c00e28b119">{'현재 내용'}</DesignText>
                      <DesignText className="ax-447d2c5907">
                        {'작은 공간을 자신의 취향으로 꾸미는 사람'}
                      </DesignText>
                      <DesignText className="ax-bd4bc0c5c4">
                        {'옷장이나 침대 곁에 일상에 잔잔하게 머무는 향수을 두는 순간'}
                      </DesignText>
                    </DesignNode>
                  ) : null}
                  {props.showRevisedProposal ? (
                    <DesignNode className="ax-c86855a382" data-name="Panel / 수정 제안">
                      <DesignText className="ax-c00e28b119">{'수정 제안'}</DesignText>
                      <DesignNode className="ax-d5f4d54873">
                        <DesignText className="ax-897a3c8a4f">
                          {'자신의 공간을 차분하게 꾸미고 싶은 사람'}
                        </DesignText>
                        <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                        <DesignText className="ax-897a3c8a4f">
                          {'하루를 마친 뒤 침대 곁에 두고 나만의 분위기를 만드는 순간'}
                        </DesignText>
                        <DesignText className="ax-897a3c8a4f">{'​'}</DesignText>
                        <DesignText className="ax-6a4f4f832e">
                          {'차별점: 잔잔한 향으로 일상에 나만의 분위기를 더하는 향수'}
                        </DesignText>
                      </DesignNode>
                    </DesignNode>
                  ) : null}
                  {props.showEmptyStateTitle ? (
                    <DesignText className="ax-5d3ca5ca1e">{'아직 작성한 내용이 없어요'}</DesignText>
                  ) : null}
                  {props.showEmptyStateGuidance ? (
                    <DesignText className="ax-0adab6a8c5">
                      {'직접 작성하거나 우측 AI의 타깃·사용 상황 제안을 검토한 뒤 적용해주세요.'}
                    </DesignText>
                  ) : null}
                </DesignNode>
              ) : null}
              {props.showApplyExplanation ? (
                <DesignText className="ax-da9b994ff4">
                  {'적용하면 타깃·사용 상황·차별점 세 항목이 함께 바뀌어요.'}
                </DesignText>
              ) : null}
              {props.showEditAction ? (
                <ActionButton
                  as="link"
                  className="ax-2e9f829509"
                  data-name={props.editLayerName}
                  labelClassName="ax-6239bf3b4c"
                  label={props.editLabel}
                  interaction={props.editLayerNameInteraction}
                />
              ) : null}
              {props.showReferencePanel ? (
                <DesignNode className="ax-5ea26ac5d3" data-name="Panel / 참고 자료">
                  <DesignText className="ax-5d3ca5ca1e">{'참고 자료'}</DesignText>
                  <DesignText className="ax-0adab6a8c5">
                    {'현재 등록된 고객 조사 자료 없음 · AI 제안은 가설로 표시해요.'}
                  </DesignText>
                </DesignNode>
              ) : null}
            </DesignNode>
            {props.showReviewAction ? (
              <DesignNode className="ax-5528fba676" data-name="추가 작업 연결">
                <ActionButton
                  as="link"
                  className="ax-de021c3724"
                  data-name={props.reviewLayerName}
                  labelClassName="ax-6239bf3b4c"
                  label={props.reviewLabel}
                  interaction={props.reviewLayerNameInteraction}
                />
              </DesignNode>
            ) : null}
            <TaskGuidance />
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={props.coachVariant} />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="product" />
    </DesignNode>
  );
}
