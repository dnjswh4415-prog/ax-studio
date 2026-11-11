import { useContext } from 'react';
import '../workflow-checks.css';
import { DesignNode, DesignLink, DesignText, StudioContext } from '../interaction';
import { workflowSteps, type WorkflowStep } from '../workflow';
import { workflowStatus, stepStatusLabel } from '../workflowStatus';

interface StepView {
  step: WorkflowStep;
  style: keyof typeof stepStyles;
  kind: 'link' | 'node';
  subtitle?: string;
  layerName?: string;
  screen?: string | null;
}
const stepStyles = {
  current: { box: 'ax-c982ab8ef4', titleClassName: 'ax-6021722a67', subtitleClassName: 'ax-180aa9ae29' },
  available: { box: 'ax-b2374ab322', titleClassName: 'ax-461465d29f', subtitleClassName: 'ax-180aa9ae29' },
  muted: { box: 'ax-9cc40fdf69', titleClassName: 'ax-461465d29f', subtitleClassName: 'ax-180aa9ae29' },
  alternate1: { box: 'ax-54417798dc', titleClassName: 'ax-fea230f965', subtitleClassName: 'ax-d1253ca98c' },
  alternate2: { box: 'ax-1b7abdd306', titleClassName: 'ax-53199282a0', subtitleClassName: 'ax-d1253ca98c' },
  alternate3: { box: 'ax-483f6a16df', titleClassName: 'ax-fea230f965', subtitleClassName: 'ax-d1253ca98c' },
  alternate4: { box: 'ax-c779965a46', titleClassName: 'ax-e9741aa726', subtitleClassName: 'ax-0890eb721f' },
  alternate5: { box: 'ax-34da5510c8', titleClassName: 'ax-c9fa375e29', subtitleClassName: 'ax-0890eb721f' },
} as const;
interface StageLayout { className: string; layerName: string; steps: StepView[]; }
function makeLayout(
  style: StepView['style'],
  className: string,
  overrides: Partial<Record<WorkflowStep, Partial<StepView>>> = {},
  order: WorkflowStep[] = Object.keys(workflowSteps) as WorkflowStep[],
): StageLayout {
  return {
    className,
    layerName: '진행 단계',
    steps: order.map((step) => ({
      step,
      style,
      kind: 'link',
      ...(step === 'sns_channel' ? { layerName: '3단계 / 홍보 및 SNS' } : {}),
      ...overrides[step],
    })),
  };
}
const layouts: Record<string, StageLayout> = {
  default: makeLayout('available', 'ax-def0f991c6', {
    product: { style: 'current', subtitle: '현재 단계' },
  }),
  product: makeLayout('muted', 'ax-8702d97fa5', {
    product: { style: 'current', kind: 'node', subtitle: '현재 단계' },
  }),
  brand: makeLayout('muted', 'ax-8702d97fa5', {
    brand: { style: 'current', kind: 'node', subtitle: '현재 단계' },
  }),
  naming_more: makeLayout('available', 'ax-def0f991c6', {
    brand: { style: 'current', subtitle: '현재 단계' },
  }),
  sns_channel: makeLayout('alternate1', 'ax-0c34f9a8ef', {
    sns_channel: { style: 'alternate2', kind: 'node', subtitle: '현재 단계' },
    document: { style: 'alternate3', kind: 'node', layerName: "action|{'to':'check'}", screen: 'check' },
  }),
  sns_preview: makeLayout('muted', 'ax-8702d97fa5', {
    sns_channel: { style: 'current', kind: 'node', subtitle: '현재 단계' },
    document: { style: 'available', kind: 'node', layerName: "action|{'to':'check'}", screen: 'check' },
  }),
  pricing: makeLayout('muted', 'ax-8702d97fa5', {
    pricing: { style: 'current', kind: 'node', subtitle: '현재 단계' },
  }),
  shipping: makeLayout('muted', 'ax-8702d97fa5', {
    shipping: { style: 'current', kind: 'node', subtitle: '현재 단계' },
  }),
  story: makeLayout('available', 'ax-def0f991c6', {
    story: { style: 'current', subtitle: '현재 단계' },
  }),
  preview: makeLayout('muted', 'ax-8702d97fa5', {
    story: { style: 'current', kind: 'node', subtitle: '현재 단계' },
  }),
  document: makeLayout('muted', 'ax-8702d97fa5', {
    document: { style: 'current', kind: 'node', subtitle: '현재 단계', layerName: "action|{'to':'check'}", screen: 'check' },
  }),
  document_preview: makeLayout('available', 'ax-def0f991c6', {
    document: { style: 'current', subtitle: '현재 단계' },
  }),
  naming_b_2402_4988: makeLayout('alternate4', 'ax-f9feffb4e5', {
    brand: { style: 'alternate5', kind: 'node', subtitle: '현재 단계' },
  }),
};
export interface StageProgressProps { variant?: string; }

export function StageProgress({ variant = 'default' }: StageProgressProps) {
  const ctx = useContext(StudioContext);
  const status = workflowStatus(ctx?.values ?? {});
  const layout = layouts[variant] || layouts.default;
  const firstPending = (Object.keys(workflowSteps) as WorkflowStep[]).find(key => status[key] === 'pending');
  return (
    <DesignNode className={layout.className} data-name={layout.layerName}>
      {layout.steps.map((item, index) => {
        const step = workflowSteps[item.step];
        const done = status[item.step] !== 'pending';
        // 작업 목록에서는 이미 완료된 1단계 대신 다음 미완료 단계를 강조한다.
        const active = variant === 'default' ? firstPending === item.step : item.subtitle === '현재 단계';
        const chosenStyle = variant === 'default'
          ? (active ? stepStyles.current : stepStyles.available)
          : stepStyles[item.style];
        const screen = item.screen === undefined ? step.screen : item.screen;
        const Component = item.kind === 'link' ? DesignLink : DesignNode;
        const label = done ? `${step.label.replace(/^\d+\.\s*/, '')}` : step.label;
        return (
          <Component
            key={item.step + index}
            className={`${chosenStyle.box} ${done ? 'ax-workflow-step-complete' : ''}`}
            data-name={item.layerName ?? "action|{'to':'" + step.screen + "'}"}
            data-ax-step={item.step}
            data-ax-status={status[item.step]}
            interaction={screen ? { type: 'navigate', screen } : undefined}
          >
            <DesignText className={chosenStyle.titleClassName}>
              {done ? `✓ ${label}` : step.label}
            </DesignText>
            <DesignText className={chosenStyle.subtitleClassName}>
              {done ? stepStatusLabel(status[item.step]) : active ? '현재 단계' : item.subtitle ?? '선택하여 이동'}
            </DesignText>
          </Component>
        );
      })}
    </DesignNode>
  );
}
