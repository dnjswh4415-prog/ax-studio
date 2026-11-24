import { useContext } from 'react';
import { DesignNode, DesignText, StudioContext } from '../interaction';
import { ActionButton } from '../components/ActionButton';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { workflowStatus, firstIncompletePrerequisite } from '../workflowStatus';
import { reviewRequiredSteps } from '../workflowEdits';
import type { WorkflowStep } from '../workflow';

const rows: Array<{ step: WorkflowStep; number: string; name: string; description: string; route: string }> = [
  { step: 'product', number: '01', name: '상품기획', description: '상품 정보·타깃·사용 장면 정리', route: 'product' },
  { step: 'brand', number: '02', name: '브랜딩', description: '브랜드 방향·이름·슬로건 정하기', route: 'brand' },
  { step: 'pricing', number: '03', name: '판매 계획', description: '원가·제작비·예상 수익 계산', route: 'pricing' },
  { step: 'shipping', number: '04', name: '제작·배송', description: '제작 가능 수량·출고 일정 정리', route: 'shipping' },
  { step: 'sns_channel', number: '05', name: '홍보 및 SNS', description: '확정된 판매가·배송 일정에 맞춘 SNS 홍보 준비', route: 'sns_channel' },
];

/** Figma의 원래 카드 크기와 클래스는 보존하고 상태만 표시한다. */
export default function TaskListPage({ variant: _variant = 'plan' }: { variant?: string }) {
  const ctx = useContext(StudioContext);
  const state = workflowStatus(ctx?.values ?? {});
  const firstPending = rows.find(row => state[row.step] === 'pending')?.step;
  const review = new Set(reviewRequiredSteps(ctx?.values ?? {}));
  return (
    <DesignNode className="ax-c617493620" data-name="01-01 · plan / 지금 필요한 작업" data-node-id="2262:1413">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading />
            <DesignNode className="ax-73116ec58a" data-name="Task body">
              <DesignText className="ax-0be39f5317">
                {'확정한 작업은 완료로 표시돼요. 완료한 단계도 언제든 다시 열어 수정할 수 있어요.'}
              </DesignText>
              {rows.map(row => {
                const done = state[row.step] !== 'pending';
                const skipped = state[row.step] === 'skipped';
                const locked = firstIncompletePrerequisite(row.step, state) !== undefined;
                return (
                  <DesignNode
                    key={row.step}
                    className={`ax-a527449903 ax-task-list-row ${done ? 'ax-workflow-task-complete' : ''} ${locked ? 'ax-workflow-task-locked' : ''}`}
                    data-name={`Row / ${row.name}`}
                    data-ax-step={row.step}
                    data-ax-status={review.has(row.step) && !done ? 'review' : state[row.step]}
                  >
                    <DesignText className="ax-ab582ba5d7">{done ? '✓' : row.number}</DesignText>
                    <DesignNode className="ax-4c3c5ac993" data-name="Details">
                      <DesignText className="ax-a9cbb7f272">
                        {`${row.name}${done ? skipped ? ' · 기존 브랜드 활용' : ' · 작성 완료' : review.has(row.step) ? ' · 재확인 필요' : row.step === firstPending ? ' · 지금 추천' : ''}`}
                      </DesignText>
                      <DesignText className="ax-e7e4e4bd83">{row.description}</DesignText>
                    </DesignNode>
                    <ActionButton
                      as="link"
                      className="ax-2e9f829509"
                      data-name={`action|{'to':'${row.route}'}`}
                      labelClassName="ax-6239bf3b4c"
                      label={locked ? '이전 단계 먼저' : done ? '수정하기' : review.has(row.step) ? '재확인하기' : '시작하기'}
                      onClick={locked ? (e) => { e.preventDefault(); ctx?.notice('1단계부터 순서대로 완료해주세요.'); } : undefined}
                      interaction={locked ? undefined : { type: 'navigate', screen: row.route }}
                    />
                  </DesignNode>
                );
              })}
            </DesignNode>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="plan" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar variant="plan" />
      <ProjectHeader variant="plan" />
    </DesignNode>
  );
}
