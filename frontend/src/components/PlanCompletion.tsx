import type { ReactNode } from 'react';
import './plan-completion.css';

interface PlanMetric {
  label: string;
  value: string;
  tone?: 'positive' | 'negative';
}

interface PlanCompletionProps {
  title: string;
  description: string;
  metrics: readonly PlanMetric[];
  onReview: () => void;
  next: ReactNode;
  onEdit?: () => void;
}

export function PlanCompletion({ title, description, metrics, onReview, next, onEdit }: PlanCompletionProps) {
  return (
    <div className="ax-plan-completion">
      <header className="ax-plan-completion-heading">
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      <div className="ax-plan-completion-summary">
        <span className="ax-plan-completion-check" aria-hidden="true">✓</span>
        <dl className="ax-plan-completion-metrics">
          {metrics.map(({ label, value, tone }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd data-tone={tone}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <footer className="ax-plan-completion-actions">
        <button type="button" onClick={onReview}>확정 내용 다시 보기</button>
        {next}
      </footer>
      {onEdit && <button type="button" className="ax-plan-completion-edit" onClick={onEdit}>
        제작·배송 정보 수정하기
      </button>}
    </div>
  );
}
