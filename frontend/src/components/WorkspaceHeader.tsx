import { useContext } from 'react';
import { StudioContext } from '../interaction';
import { workflowOrder, workflowStepForScreen, workflowSteps } from '../workflow';
import { workflowStatus } from '../workflowStatus';
import '../workspace-header.css';

/**
 * A single toolbar for every AX Studio work screen.
 * Figma's per-screen header is suppressed in ProjectHeader; this component
 * belongs to the StudioFlow canvas so its edges never change with page variants.
 */
function ProjectOverview() {
  const studio = useContext(StudioContext);
  if (!studio) return null;

  const current = workflowStepForScreen(studio.screen);
  const status = workflowStatus(studio.values);
  const count = workflowOrder.filter(step => status[step] !== 'pending').length;
  const saveState = studio.draftStatus || 'idle';
  const title = String(studio.values.projectName || '').trim() || studio.coachProjectName?.trim() || '내 프로젝트';
  const stage = current ? workflowSteps[current].label.replace(/^\d+\.\s*/, '') : studio.screen === 'setup' ? '준비 상태 입력' : studio.screen.startsWith('document') ? '결과물 확인' : studio.screen === 'analytics' ? '성과 확인' : studio.screen === 'share' ? '프로젝트 공유' : '작업 안내';

  return (
    <div className="ax-workspace-project">
      <div className="ax-workspace-project-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 7 12 3l8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4m-8 4v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
      <div className="ax-workspace-project-copy">
        <strong title={title}>{title}</strong>
        <span>{stage} 진행 중</span>
      </div>
      <div className="ax-workspace-progress" aria-label={`${count} / 5단계 완료`}>
        <span className="ax-workspace-progress-count">{count} / 5단계 완료</span>
        <div className="ax-workspace-progress-track" aria-hidden="true">
          <span style={{ width: `${(count / workflowOrder.length) * 100}%` }} />
        </div>
      </div>
      <span className={`ax-workspace-save-status is-${saveState}`} role="status" aria-live="polite">
        {saveState === 'saved' ? '✓ 저장됨' :
          saveState === 'saving' ? '저장 중…' :
          saveState === 'error' ? '저장 실패 · 다시 저장' : ''}
      </span>
    </div>
  );
}

function HeaderActions() {
  const studio = useContext(StudioContext);
  if (!studio) return null;

  const state = studio.draftStatus || 'idle';
  const destination = studio.returnToScreen ? workflowStepForScreen(studio.returnToScreen) : undefined;
  const destinationLabel = destination ? workflowSteps[destination].label : '이전 작업';

  return (
    <div className="ax-workspace-header-actions">
      {studio.returnToScreen && (
        <button type="button" className="ax-workspace-header-button ax-header-return-to-work"
          title={`${destinationLabel} 단계로 복귀`}
          onClick={() => studio.returnToWork?.()}>
          <span aria-hidden="true">↩</span>
          {destination ? `${destinationLabel} 단계로 복귀` : '작업으로 복귀'}
        </button>
      )}
      {studio.chat && (
        <button type="button" className="ax-workspace-header-button ax-header-coach-toggle"
          aria-label={studio.chat.open ? 'AX 코치 닫기' : 'AX 코치 열기'}
          aria-expanded={studio.chat.open}
          onClick={() => studio.chat?.setOpen(!studio.chat.open)}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z"
              stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          AX 코치
        </button>
      )}
      <div className="ax-workspace-save-area">
        <button type="button" className="ax-workspace-header-button ax-draft-save-button"
          onClick={() => studio.save()} disabled={state === 'saving'}
          title="작성 내용을 저장합니다. 입력 내용은 자동으로도 저장됩니다.">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 3h12l4 4v14H3V3h2Zm2 0v7h10V3M7 21v-8h10v8"
              stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          {state === 'saving' ? '저장 중' : state === 'error' ? '다시 저장' : '저장'}
        </button>
      </div>
      <button type="button" className="ax-workspace-header-button ax-workspace-share"
        onClick={() => studio.navigate('share')} aria-label="프로젝트 공유 화면으로 이동">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 16V3m0 0L7 8m5-5 5 5M4 14v7h16v-7"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        공유
      </button>
    </div>
  );
}

export function WorkspaceHeader() {
  return (
    <header className="ax-workspace-header" data-name="AX 공통 작업 헤더">
      <ProjectOverview />
      <HeaderActions />
    </header>
  );
}
