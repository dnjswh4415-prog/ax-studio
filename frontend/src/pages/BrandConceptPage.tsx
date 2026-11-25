import { useContext, useEffect, useState } from 'react';
import { DesignNode } from '../interaction';
import { StudioContext } from '../interaction';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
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
    if (!projectId || !selectedCode) return;
    let active = true;
    setLoading(true);
    setError('');
    void getOrGenerateConcepts().then(data => {
      if (active) setResult(data);
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : 'AI 추천을 불러오지 못했습니다.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, selectedCode]);

  const regenerate = async () => {
    if (loading || !studio) return;
    if (selectedCode) {
      studio.navigate('brand');
      studio.notice('먼저 새로운 콘셉트를 확인한 다음 선택해주세요.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await regenerateConcepts();
      setResult(data);
      // Recommendations are candidates only; do not erase the user's existing brand.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 콘셉트 재추천에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = selectedCode
    ? result?.items.filter(item => item.code === selectedCode) || []
    : result?.items || [];

  return (
    <DesignNode className="ax-c617493620" data-name="03-01 · brand / AI 콘셉트 추천">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="brand"/>
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={selectedCode ? selectedCode === 'A' ? 'brand_a' : 'brand_b' : 'brand'}/>
            <section className="ax-ai-brand">
              <div className="ax-ai-brand-head">
                <div>
                  <p className="ax-ai-eyebrow">브랜딩 · 직접 입력 또는 AI 추천</p>
                  <h3>{selectedCode ? '선택한 브랜딩 방향을 확인해요' : '브랜드를 직접 입력하거나 AI 추천을 받아보세요'}</h3>
                  <p>이미 사용 중인 이름이나 직접 정한 이름을 등록할 수 있어요. AI 추천은 원하는 경우에만 요청하세요.</p>
                </div>
                <button type="button" className="ax-ai-btn ax-ai-btn-light" disabled={loading} onClick={() => void regenerate()}>
                  {loading ? '분석 중...' : result ? 'AI 다시 추천' : 'AI 콘셉트 추천받기'}
                </button>
              </div>

              <div className="ax-ai-brand-actions" style={{justifyContent:'flex-start',marginBottom:16}}>
                <button type="button" className="ax-ai-btn ax-ai-btn-primary" onClick={()=>studio?.navigate('naming_manual')}>브랜드명 직접 입력하기 →</button>
              </div>
              {String(studio?.values.brandName ?? '').trim() && <div className="ax-ai-selected-preview"><span>현재 브랜드명</span><strong>{String(studio?.values.brandName)}</strong></div>}
              {result?.analysis && <div className="ax-ai-brand-analysis"><strong>AI 분석</strong><span>{result.analysis}</span></div>}
              {loading && !result && <p className="ax-ai-loading" role="status">저장된 상품과 고객 정보를 분석해 브랜드 콘셉트를 생성하고 있어요...</p>}
              {error && <p className="ax-ai-error" role="alert">{error} <button type="button" onClick={() => void regenerate()}>다시 시도</button></p>}
              {!loading && !error && !result && <p>직접 입력하거나 AI 콘셉트 추천받기를 눌러 시작하세요.</p>}
              <div className="ax-ai-brand-cards">
                {suggestions.map(item => (
                  <button type="button" className={`ax-ai-brand-card ${selectedCode === item.code ? 'is-selected' : ''}`}
                    key={item.code} disabled={loading || Boolean(selectedCode)}
                    onClick={() => studio?.navigate(item.code === 'A' ? 'brand_a' : 'brand_b')}>
                    <span className="ax-ai-card-number">CONCEPT 0{item.code === 'A' ? 1 : 2}</span>
                    <span className="ax-ai-card-title">{selectedCode === item.code ? '● ' : '○ '}{item.code} · {item.title}</span>
                    <span className="ax-ai-card-keywords">{item.keywords}</span>
                    <span className="ax-ai-card-message">{item.message}</span>
                    <span className="ax-ai-card-reason">추천 근거: {item.reason}</span>
                  </button>
                ))}
              </div>
              {selectedCode ? (
                <div className="ax-ai-brand-actions">
                  <button type="button" className="ax-ai-btn ax-ai-btn-light"
                    onClick={() => studio?.navigate('brand')}>다른 방향 선택</button>
                  <button type="button" className="ax-ai-btn ax-ai-btn-primary"
                    disabled={loading || suggestions.length === 0}
                    onClick={() => studio?.navigate(selectedCode === 'A' ? 'naming' : 'naming_b')}>
                    이 방향 확정 · 브랜드명 추천 보기
                  </button>
                </div>
              ) : (
                <p className="ax-ai-brand-help">콘셉트를 클릭하면 기존 프로젝트에 선택 내용이 저장돼요.</p>
              )}
              <p className="ax-ai-brand-footnote">AI 추천은 초안입니다. 실제 상표권 등록 및 유사 브랜드 존재 여부는 별도로 확인해주세요.</p>
            </section>
            <TaskGuidance variant="brand"/>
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
