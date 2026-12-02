import { useContext, useEffect, useState } from 'react';
import { DesignNode } from '../interaction';
import { StudioContext } from '../interaction';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { BrandProgress, BrandGuidance } from '../components/BrandStep';
import { activeProjectId } from '../workspaceApi';
import {
  getOrGenerateConcepts, regenerateConcepts,
  type BrandConceptSuggestion, type BrandSuggestionResult,
} from '../brandingAiApi';
import '../ai-branding.css';

export type BrandConceptPageState = 'brand' | 'brand_a' | 'brand_b';

/** 기존 Figma 외부 레이아웃을 유지하고 콘셉트 카드의 내용만 실제 AI 결과로 교체합니다. */
export default function BrandConceptPage({ variant = 'brand' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const [result, setResult] = useState<BrandSuggestionResult<BrandConceptSuggestion> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const selectedCode = variant === 'brand_a' ? 'A' : variant === 'brand_b' ? 'B' : null;

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setLoading(true);
    setError('');
    void getOrGenerateConcepts().then(data => {
      if (active) setResult(data);
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : 'AI 추천을 불러오지 못했습니다.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId]);

  const regenerate = async () => {
    if (loading || !studio) return;
    setLoading(true);
    setError('');
    try {
      const data = await regenerateConcepts();
      setResult(data);
      if (selectedCode) studio.navigate('brand');
      // Recommendations are candidates only; do not erase the user's existing brand.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 콘셉트 재추천에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = result?.items ?? [];

  return (
    <DesignNode className="ax-c617493620" data-name="03-01 · brand / AI 콘셉트 추천">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="brand"/>
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <section className="ax-ai-brand">
              <BrandProgress name="브랜드 방향" step={1} total={2}/>
              <div className="ax-ai-brand-head">
                <div>
                  <h1 className="ax-headline-32">브랜드의 방향을 선택해주세요</h1>
                  <p>상품과 고객에게 어울리는 두 가지 방향을 비교해보세요.</p>
                </div>
                <button type="button" className="ax-ai-btn ax-ai-btn-light" disabled={loading} onClick={() => void regenerate()}>
                  {loading ? '분석 중...' : result ? 'AI 다시 추천' : 'AI 콘셉트 추천받기'}
                </button>
              </div>

              {result?.analysis && <div className="ax-ai-brand-analysis"><strong>AI 분석</strong><span>{result.analysis}</span></div>}
              {loading && !result && <p className="ax-ai-loading" role="status">저장된 상품과 고객 정보를 분석해 브랜드 콘셉트를 생성하고 있어요...</p>}
              {error && <p className="ax-ai-error" role="alert">{error} <button type="button" onClick={() => void regenerate()}>다시 시도</button></p>}
              <div className="ax-ai-brand-cards">
                {suggestions.map(item => (
                  <button type="button" className={`ax-ai-brand-card ${selectedCode === item.code ? 'is-selected' : ''}`}
                    key={item.code} aria-pressed={selectedCode === item.code} disabled={loading}
                    onClick={() => selectedCode !== item.code && studio?.navigate(item.code === 'A' ? 'brand_a' : 'brand_b')}>
                    <span className="ax-ai-card-number">CONCEPT 0{item.code === 'A' ? 1 : 2}</span>
                    <span className="ax-ai-card-title">{selectedCode === item.code ? '● ' : '○ '}{item.code} · {item.title}</span>
                    <span className="ax-ai-card-keywords">{item.keywords}</span>
                    <span className="ax-ai-card-message">{item.message}</span>
                    <span className="ax-ai-card-reason">추천 근거: {item.reason}</span>
                  </button>
                ))}
              </div>
              <p className="ax-ai-brand-help">선택한 방향을 다음 화면의 브랜드 이름 추천에 반영해요.</p>
              <BrandGuidance/>
            </section>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={selectedCode ? selectedCode === 'A' ? 'brand_a' : 'brand_b' : 'brand'}/>
        </DesignNode>
      </DesignNode>
      <AiAnalysisOverlay open={loading} title="브랜드 방향을 분석하고 있어요" detail="상품과 고객 정보를 바탕으로 브랜드 콘셉트를 만들고 있어요." />
      <WorkspaceSidebar/>
      <ProjectHeader variant="brand"/>
    </DesignNode>
  );
}
