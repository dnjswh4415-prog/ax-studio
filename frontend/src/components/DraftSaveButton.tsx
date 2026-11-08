import { useContext } from 'react';
import { StudioContext } from '../interaction';

/** 헤더에 공통 적용되는 수동 DB 임시저장 버튼. */
export function DraftSaveButton({ className = '' }: { className?: string }) {
  const context = useContext(StudioContext);
  const status = context?.draftStatus || 'idle';
  const label = status === 'saving' ? '저장 중...' :
    status === 'saved' ? '변경 사항 저장됨' :
    status === 'error' ? '저장 실패 · 재시도' : '임시저장';
  return (
    <button
      type="button"
      className={`${className} ax-draft-save-button`}
      onClick={() => context?.save()}
      disabled={!context || status === 'saving'}
      title="현재 프로젝트 작성 내용을 MySQL에 임시저장합니다"
    >
      {label}
    </button>
  );
}
