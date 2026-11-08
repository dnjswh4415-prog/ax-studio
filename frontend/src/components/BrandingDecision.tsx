import { useState } from 'react';

interface BrandingDecisionProps {
  onExisting: () => Promise<void>;
  onCreate: () => Promise<void>;
  onCancel: () => void;
}

/** 상품기획 완료 후 기존 브랜딩 보유 여부를 확인합니다. */
export function BrandingDecision({ onExisting, onCreate, onCancel }: BrandingDecisionProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const choose = async (operation: () => Promise<void>) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await operation();
    } catch (e) {
      setError(e instanceof Error ? e.message : '선택 내용을 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="presentation"
      style={{ position: 'fixed', inset: 0, zIndex: 1600, background: 'rgba(30,27,25,.42)',
        display: 'grid', placeItems: 'center', padding: 20 }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ax-branding-decision-title"
        style={{ width: 'min(100%, 530px)', borderRadius: 16, background: '#fff',
          boxShadow: '0 18px 55px rgba(0,0,0,.16)', padding: 28, color: '#302d2a',
          fontFamily: 'Noto Sans KR, sans-serif' }}
      >
        <div style={{ fontSize: 12, color: '#a6533b', fontWeight: 700, marginBottom: 9 }}>
          상품기획 완료 · 다음 단계 안내
        </div>
        <h2 id="ax-branding-decision-title" style={{ fontSize: 23, margin: '0 0 9px', lineHeight: 1.5 }}>
          기존에 준비한 브랜드가 있나요?
        </h2>
        <p style={{ fontSize: 14, color: '#756e68', margin: '0 0 20px', lineHeight: 1.7 }}>
          이미 브랜드 이름과 방향을 정했다면 2단계 브랜딩을 건너뛰고 홍보 및 SNS를 시작할 수 있어요.
        </p>
        <button type="button" disabled={saving} onClick={() => void choose(onExisting)}
          style={{ width: '100%', display: 'block', textAlign: 'left', border: '1px solid #e5dfd8',
            background: '#fff', borderRadius: 11, padding: '15px 17px', marginBottom: 10,
            cursor: saving ? 'wait' : 'pointer', color: '#302d2a' }}>
          <strong style={{ display: 'block', marginBottom: 4, fontSize: 15 }}>네, 이미 브랜드가 있어요</strong>
          <span style={{ fontSize: 13, color: '#756e68' }}>2단계 건너뛰기 → 3단계 홍보 및 SNS</span>
        </button>
        <button type="button" disabled={saving} onClick={() => void choose(onCreate)}
          style={{ width: '100%', display: 'block', textAlign: 'left', border: '1px solid #a6533b',
            background: '#fbf5f1', borderRadius: 11, padding: '15px 17px', marginBottom: 10,
            cursor: saving ? 'wait' : 'pointer', color: '#302d2a' }}>
          <strong style={{ display: 'block', marginBottom: 4, fontSize: 15 }}>아니요, 지금부터 만들래요</strong>
          <span style={{ fontSize: 13, color: '#756e68' }}>2단계 브랜딩 → 예시 콘셉트 2개에서 선택</span>
        </button>
        {error && <p role="alert" style={{ color: '#b23625', fontSize: 13 }}>{error}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <button type="button" disabled={saving} onClick={onCancel}
            style={{ padding: '9px 15px', border: '1px solid #e5dfd8', background: '#fff',
              borderRadius: 8, cursor: 'pointer', color: '#756e68' }}>
            {saving ? 'DB 저장 중...' : '취소'}
          </button>
        </div>
      </section>
    </div>
  );
}
