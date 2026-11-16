import './ai-analysis-overlay.css';

type AiAnalysisOverlayProps = {
  open: boolean;
  title: string;
  detail: string;
};

/**
 * 실제 AI 응답이 끝날 때까지 화면을 잠시 보호합니다.
 * 퍼센트를 임의로 표시하지 않습니다. 응답 완료 여부가 유일한 완료 조건입니다.
 */
export function AiAnalysisOverlay({ open, title, detail }: AiAnalysisOverlayProps) {
  if (!open) return null;
  return (
    <div className="ax-ai-progress-backdrop" role="presentation">
      <section
        className="ax-ai-progress-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ax-ai-progress-title"
        aria-describedby="ax-ai-progress-detail"
        aria-busy="true"
      >
        <div className="ax-ai-progress-icon" aria-hidden="true">✦</div>
        <h2 id="ax-ai-progress-title">{title}</h2>
        <p id="ax-ai-progress-detail">{detail}</p>
        <div className="ax-ai-progress-track" role="progressbar" aria-label="AI 분석 진행 중">
          <div className="ax-ai-progress-indicator" />
        </div>
        <small>결과가 준비되면 자동으로 화면에 표시돼요. 잠시만 기다려주세요.</small>
      </section>
    </div>
  );
}
