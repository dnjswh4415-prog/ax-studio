import type { StudioValues } from './interaction';
import { workflowOrder, type WorkflowStep } from './workflow';

export type StepStatus = 'done' | 'skipped' | 'pending';

/**
 * 실제로 확정된 단계만 완료로 표시한다.
 * 화면을 방문한 사실이나 계산 예시 데이터만으로는 완료 처리하지 않는다.
 * 완료 상태는 기존 DRAFT_SNAPSHOT values에 기록한다.
 */
export function workflowStatus(values: Readonly<StudioValues>): Record<WorkflowStep, StepStatus> {
  const completed = (key: string) => values[key] === '완료';
  const existingBrand = values.brandingExists === 'YES';
  const confirmedBrand = Boolean(
    String(values.brandName ?? '').trim() &&
    (values.brandingConcept === 'MANUAL' || (String(values.slogan ?? '').trim() &&
    ['A', 'B'].includes(String(values.brandingConcept ?? '')))),
  );

  return {
    product: completed('p1') ? 'done' : 'pending',
    brand: values.brandingDirty === 'YES' ? 'pending' :
      (completed('p2') || confirmedBrand) ? 'done' : existingBrand ? 'skipped' : 'pending',
    sns_channel: completed('p3') ? 'done' : 'pending',
    pricing: completed('p4') ? 'done' : 'pending',
    shipping: completed('p5') ? 'done' : 'pending',
  };
}

export function stepStatusLabel(status: StepStatus): string {
  return status === 'done' ? '✓ 작성 완료' : status === 'skipped' ? '✓ 기존 브랜드 활용' : '선택하여 이동';
}

/** Returns the earliest prerequisite not yet confirmed, or undefined if allowed. */
export function firstIncompletePrerequisite(
  target: WorkflowStep,
  status: Readonly<Record<WorkflowStep, StepStatus>>,
): WorkflowStep | undefined {
  const targetIndex = workflowOrder.indexOf(target);
  return workflowOrder.slice(0, targetIndex).find(step => status[step] === 'pending');
}

// Existing work can be opened for inspection/editing even if an earlier stage
// is under review. New stages and SNS creation/publishing routes remain gated.
export function stageEntryBlocker(
  target: WorkflowStep, values: Readonly<StudioValues>, allowExisting = true,
): WorkflowStep | undefined {
  const state = workflowStatus(values);
  const review = String(values.reviewSteps ?? '').split('|');
  if (allowExisting && (state[target] !== 'pending' || review.includes(target))) return undefined;
  return firstIncompletePrerequisite(target,state);
}
