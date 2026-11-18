import { useContext } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { workflowSteps, workflowStepForScreen, type WorkflowStep } from '../workflow';
import { workflowStatus } from '../workflowStatus';
import '../stage-progress-unified.css';

/**
 * 기존 Figma가 각 페이지에 출력한 서로 다른 단계 바를 교체합니다.
 * StudioFlow에서 GlobalStageBar를 단 한 번 렌더링합니다.
 */
export function StageProgress(_props: { variant?: string }) {
  return null;
}

const stages = Object.keys(workflowSteps) as WorkflowStep[];
const auxiliaryScreens = new Set([
  'share', 'external', 'external_saved', 'marketing_schedule', 'faq',
  'analytics', 'document_export', 'document_preview', 'check_ready',
]);

export function GlobalStageBar() {
  const ctx = useContext(StudioContext);
  if (!ctx) return null;

  const current = workflowStepForScreen(ctx.screen);
  if (!current && ctx.screen !== 'plan' && !auxiliaryScreens.has(ctx.screen)) return null;

  const status = workflowStatus(ctx.values);
  const pending = stages.find(step => status[step] === 'pending');
  const active: WorkflowStep | undefined = ctx.screen === 'plan'
    ? pending
    : ctx.screen === 'pricing' && status.pricing !== 'pending'
      ? (pending || 'shipping')
      : current || pending || 'sns_channel';

  return (
    <DesignNode className="ax-global-stage-bar" data-name="AX 통합 5단계 진행바">
      {stages.map((step, index) => {
        const info = workflowSteps[step];
        const completed = status[step] !== 'pending';
        const now = step === active && !completed;
        const blocked = stages.slice(0, index).some(previous => status[previous] === 'pending');
        return (
          <button
            key={step}
            type="button"
            className={'ax-global-stage-chip' + (completed ? ' is-complete' : '') + (now ? ' is-current' : '') + (blocked ? ' is-locked' : '')}
            aria-current={now ? 'step' : undefined}
            aria-disabled={blocked}
            title={blocked ? '앞 단계를 먼저 완료해주세요' : completed ? '완료한 단계 다시 열기' : info.label}
            onClick={() => {
              if (blocked) {
                const first = stages.find(previous => status[previous] === 'pending');
                ctx.notice(`${workflowSteps[first!].label} 단계를 먼저 완료해주세요.`);
                return;
              }
              ctx.navigate(info.screen);
            }}
          >
            <span className="ax-global-stage-marker">
              {completed ? '✓' : index + 1}
            </span>
            <span>{info.label.replace(/^\d+\.\s*/, '')}</span>
          </button>
        );
      })}
    </DesignNode>
  );
}
