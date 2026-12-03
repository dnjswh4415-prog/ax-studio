import { useContext } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { workflowSteps, workflowStepForScreen, workflowOrder, type WorkflowStep } from '../workflow';
import { workflowStatus, firstIncompletePrerequisite } from '../workflowStatus';
import '../stage-progress-unified.css';
import { stageMicroProgress } from '../stageMicroProgress';
import { reviewRequiredSteps } from '../workflowEdits';

/**
 * 기존 Figma가 각 페이지에 출력한 서로 다른 단계 바를 교체합니다.
 * StudioFlow에서 GlobalStageBar를 단 한 번 렌더링합니다.
 */
export function StageProgress(_props: { variant?: string }) {
  return null;
}

const stages = workflowOrder;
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
  const review = new Set(reviewRequiredSteps(ctx.values));
  const pending = stages.find(step => status[step] === 'pending');
  const active: WorkflowStep | undefined = ctx.screen === 'plan'
    ? pending : current || pending || 'sns_channel';
  const micro = stageMicroProgress(ctx.screen, ctx.values);

  return (
    <>
      <DesignNode className="ax-global-stage-bar" data-name="AX 통합 5단계 진행바">
      {stages.map((step, index) => {
        const info = workflowSteps[step];
        const completed = status[step] !== 'pending';
        const now = step === active;
        const blocked = firstIncompletePrerequisite(step, status) !== undefined;
        return (
          <button
            key={step}
            type="button"
            className={'ax-global-stage-chip' + (completed ? ' is-complete' : '') + (now ? ' is-current' : '') + (blocked ? ' is-locked' : '')}
            aria-current={now ? 'step' : undefined}
            aria-disabled={blocked}
            title={blocked ? '앞 단계를 먼저 완료해주세요' : review.has(step) && !completed ? '변경된 내용을 다시 확인하고 확정해주세요' : completed ? '완료한 단계 수정하기' : info.label}
            onClick={() => {
              if (blocked) {
                const first = firstIncompletePrerequisite(step, status);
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
      {micro && <div className="ax-global-substep" data-stage={micro.stage} aria-label={`${micro.stage} 세부 진행 단계`}>
        <div className="ax-global-substep-bars" aria-hidden="true">
          {micro.labels.map((label, index) =>
            <span key={label} className={index <= micro.index ? 'is-active' : ''}/>)}
        </div>
        <strong>{micro.current}</strong>
        <span className="ax-global-substep-count">{micro.index + 1} / {micro.labels.length}</span>
      </div>}
    </>
  );
}
