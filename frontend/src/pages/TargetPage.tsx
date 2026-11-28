import { useContext, useEffect, useState } from 'react';
import { StudioContext, DesignNode } from '../interaction';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { FormField } from '../components/FormField';
import { activeProjectId } from '../workspaceApi';
import {
  getOrGenerateTargetSuggestions, regenerateTargetSuggestions,
  type TargetAiResult, type TargetAiSuggestion,
} from '../targetAiApi';
import '../target-ai.css';

export type TargetPageState =
  'target' | 'target_applied' | 'target_proposal' | 'target_edit' | 'target_revised';

export default function TargetPage({ variant = 'target' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const [result, setResult] = useState<TargetAiResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEditing = variant === 'target' || variant === 'target_edit' || variant === 'target_revised';
  const isProposal = variant === 'target_applied' || variant === 'target_proposal';
  const targetCustomer = String(studio?.values.targetCustomer ?? '');
  const useCase = String(studio?.values.useCase ?? '');
  const differentiation = String(studio?.values.differentiation ?? '');
  const hasFields = Boolean(targetCustomer.trim() && useCase.trim() && differentiation.trim());

  const loadSuggestions = async (refresh = false) => {
    if (!projectId || loading) return;
    setLoading(true);
    setError('');
    try {
      const data = refresh
        ? await regenerateTargetSuggestions()
        : await getOrGenerateTargetSuggestions();
      setResult(data);
      if (variant === 'target') studio?.navigate('target_applied');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI 제안을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!projectId || !isProposal) return;
    let current = true;
    setLoading(true);
    setError('');
    void getOrGenerateTargetSuggestions().then(data => {
      if (current) setResult(data);
    }).catch(e => {
      if (current) setError(e instanceof Error ? e.message : 'AI 제안을 불러오지 못했습니다.');
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [projectId, isProposal]);

  const apply = (item: TargetAiSuggestion) => {
    if (!studio) return;
    studio.setValue('targetCustomer', item.targetCustomer);
    studio.setValue('useCase', item.useCase);
    studio.setValue('differentiation', item.differentiation);
    studio.notice('추천한 고객·사용 순간·차별점을 작성란에 적용했습니다. 검토 후 확정해주세요.');
    studio.navigate('target_revised');
  };

  return (
    <DesignNode className="ax-c617493620" data-name="02-02 · target / 실제 AI 제안">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="product" />
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={variant} />
            <section className="ax-target-ai">
              {variant === 'target' ? (
                <div className="ax-target-intro">
                  <h3>누구에게, 어떤 순간에 필요한 상품인가요?</h3>
                  <p>앞에서 저장한 상품명, 소재, 제품 설명과 제작 의도를 AI가 분석합니다.</p>
                  <div className="ax-target-actions">
                    <button type="button" disabled={loading}
                      className="ax-target-btn ax-target-primary"
                      onClick={() => void loadSuggestions()}>
                      {loading ? '상품 정보 분석 중...' : 'AI 추천받기'}
                    </button>
                    <button type="button" className="ax-target-btn"
                      onClick={() => document.getElementById('ax-target-direct')?.scrollIntoView({block:'nearest'})}>직접 입력하기</button>
                  </div>
                  <p className="ax-target-note">분석 결과는 실제 고객 조사 결과가 아닌 가설입니다. 사용자에게 맞게 수정할 수 있어요.</p>
                </div>
              ) : null}
              {isProposal ? (
                <>
                  <header className="ax-target-intro">
                    <h3>내 작품에 맞는 타깃 고객을 비교해요</h3>
                    <p>AI가 상품의 실제 저장 정보를 바탕으로 3가지 고객·사용 순간·차별점 조합을 추천했어요.</p>
                  </header>
                  {result?.analysis && <div className="ax-target-analysis">
                    <strong>AI 분석 요약</strong><p>{result.analysis}</p>
                  </div>}
                  {loading && !result && <p role="status" className="ax-target-note">프로젝트 정보를 분석하고 있어요...</p>}
                  {result?.suggestions.map((item, index) => (
                    <article className="ax-target-card" key={index}>
                      <div className="ax-target-card-head">
                        <span>AI 제안 0{index + 1}</span>
                        <button type="button" className="ax-target-btn ax-target-primary"
                          disabled={loading} onClick={() => apply(item)}>이 제안 적용하기</button>
                      </div>
                      <div className="ax-target-card-row"><b>추천 고객</b><span>{item.targetCustomer}</span></div>
                      <div className="ax-target-card-row"><b>필요한 순간</b><span>{item.useCase}</span></div>
                      <div className="ax-target-card-row"><b>상품 차별점</b><span>{item.differentiation}</span></div>
                      <div className="ax-target-reason"><strong>이유</strong> {item.reason}</div>
                    </article>
                  ))}
                  <div className="ax-target-actions">
                    <button type="button" disabled={loading}
                      className="ax-target-btn" onClick={() => void loadSuggestions(true)}>AI 다른 제안 3개 받기</button>
                    <button type="button" className="ax-target-btn"
                      onClick={() => studio?.navigate('target_edit')}>내 문장으로 작성하기</button>
                    {hasFields && <button type="button" className="ax-target-btn ax-target-primary"
                      onClick={() => studio?.navigate('target_revised')}>적용한 내용 검토</button>}
                  </div>
                </>
              ) : null}
              {isEditing ? (
                <div className="ax-target-edit" id="ax-target-direct">
                  <h3>직접 입력하기</h3><p>AI 추천 없이도 작성할 수 있어요. 타깃 고객, 사용 상황, 차별점을 모두 작성한 뒤 검토해 주세요.</p>
                  <FormField appearance="standard3" field="타깃 고객" value="예: 집에서 차를 즐기는 사람" />
                  <FormField appearance="standard3" field="사용 상황" value="예: 아침에 따뜻한 차를 마실 때" />
                  <label className="ax-target-difference" htmlFor="ax-target-differentiation">
                    <span className="ax-target-difference-head">
                      <strong>상품 차별점</strong>
                      <small>{differentiation.length} / 500자</small>
                    </span>
                    <textarea
                      id="ax-target-differentiation"
                      aria-label="상품 차별점"
                      value={differentiation}
                      maxLength={500}
                      rows={4}
                      onChange={(event) => studio?.setValue('differentiation', event.target.value)}
                      placeholder="다른 상품과 무엇이 다른가요? 소재, 제작 방식, 사용 경험, 디자인 특징 등을 자유롭게 설명해주세요."
                    />
                    <span className="ax-target-difference-help">
                      한 문장이나 여러 문장으로 작성할 수 있어요. AI는 이 설명을 상품 정보와 함께 분석합니다.
                    </span>
                  </label>
                  <div className="ax-target-actions">
                    {variant !== 'target' && <button type="button" className="ax-target-btn" onClick={() => studio?.navigate('target_applied')}>
                      AI 추천 다시 보기
                    </button>}
                    {variant !== 'target_revised' ? (
                      <button type="button" className="ax-target-btn ax-target-primary"
                        disabled={!hasFields} onClick={() => studio?.navigate('target_revised')}>
                        작성 내용 검토
                      </button>
                    ) : (
                      <button type="button" className="ax-target-btn ax-target-primary"
                        disabled={!hasFields} onClick={() => studio?.navigate('brand')}>
                        상품기획 확정
                      </button>
                    )}
                  </div>
                </div>
              ) : null}
              {error && <div className="ax-target-error" role="alert">{error}</div>}
              {isProposal && <p className="ax-target-note">AI가 추천한 고객층과 차별점은 가설이므로 실제 사용자 조사로 검증하는 것이 좋아요.</p>}
            </section>
            <TaskGuidance/>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant={variant === 'target' ? 'product' : variant}/>
        </DesignNode>
      </DesignNode>
      <AiAnalysisOverlay open={loading} title="상품 정보를 분석하고 있어요" detail="타깃 고객과 사용 상황, 차별점을 살펴보고 있어요." />
      <WorkspaceSidebar/>
      <ProjectHeader variant="product"/>
    </DesignNode>
  );
}
