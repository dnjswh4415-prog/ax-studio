import { useContext, useEffect, useState } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { AiAnalysisOverlay } from '../components/AiAnalysisOverlay';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { TaskHeading } from '../components/TaskHeading';
import { TaskGuidance } from '../components/TaskGuidance';
import { activeProjectId } from '../workspaceApi';
import {
  getOrGenerateNames, regenerateNames,
  type BrandNameSuggestion, type BrandSuggestionResult,
} from '../brandingAiApi';
import '../ai-branding.css';

type NamingVariant = 'naming' | 'naming_b' | 'naming_more' | 'naming_manual' |
  'naming_selected' | 'naming_mermun' | 'naming_ongeol' | 'naming_b_2402_4988';

/** 실제 상품/고객/선택 콘셉트를 분석해 생성한 이름을 보여줍니다. */
export default function BrandNamingPage({ variant = 'naming' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const concept = String(studio?.values.brandingConcept ?? '');
  const [result, setResult] = useState<BrandSuggestionResult<BrandNameSuggestion> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const standalone = variant === 'naming_manual';
  const [manual, setManual] = useState(standalone);
  const showManual = standalone || manual;

  useEffect(() => {
    if (!projectId || standalone || !['A','B'].includes(concept)) return;
    let active = true;
    setLoading(true);
    setError('');
    void getOrGenerateNames().then(data => {
      if (active) setResult(data);
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : '브랜드명 추천을 불러오지 못했습니다.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, concept, standalone]);

  const regenerate = async () => {
    if (loading || !studio) return;
    setLoading(true);
    setError('');
    try {
      const data = await regenerateNames();
      setResult(data);
      // Keep existing user-entered values until a new candidate is explicitly selected.
    } catch (e) {
      setError(e instanceof Error ? e.message : '브랜드명 재추천에 실패했습니다.');
    } finally { setLoading(false); }
  };

  const choose = (item: BrandNameSuggestion) => {
    studio?.setValue('brandName', item.name);
    studio?.setValue('slogan', item.slogan);
    studio?.setValue('tone', item.tone);
    setManual(false);
  };
  const brandName = String(studio?.values.brandName ?? '');
  const slogan = String(studio?.values.slogan ?? '');
  const selected = result?.items.find(item => item.name === brandName);
  const canConfirm = Boolean(brandName.trim() && (standalone || slogan.trim()) && (standalone || !loading));
  const confirmed = variant === 'naming_selected';

  return (
    <DesignNode className="ax-c617493620" data-name="03-04 · naming / AI 브랜드명 추천">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="brand"/>
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <TaskHeading variant={variant in {
              naming: 1, naming_b: 1, naming_more: 1, naming_manual: 1,
              naming_selected: 1,
            } ? variant : 'naming'}/>
            <section className="ax-ai-brand ax-ai-naming">
              <div className="ax-ai-brand-head">
                <div>
                  <p className="ax-ai-eyebrow">{standalone?'브랜딩 · 직접 등록':`브랜드 방향 ${concept === 'A' ? 'A' : concept === 'B' ? 'B' : '미선택'}에 맞춘 AI 추천`}</p>
                  <h3>{standalone?'사용할 브랜드 정보를 입력해주세요':confirmed ? '선택한 브랜드 이름을 확인해요' : '상품에 어울리는 브랜드 이름을 골라보세요'}</h3>
                  <p>{standalone?'기존 브랜드 또는 직접 정한 이름을 등록할 수 있어요. 브랜드명만 필수이며 슬로건과 말투는 선택 사항입니다.':'저장된 상품·고객 정보와 선택한 콘셉트를 분석해 실제 이름 후보를 추천해요.'}</p>
                </div>
                {!standalone && <button type="button" className="ax-ai-btn ax-ai-btn-light"
                  disabled={loading} onClick={() => void regenerate()}>
                  {loading ? '분석 중...' : '다른 이름 3개 추천'}
                </button>}
              </div>
              {!standalone && <>
              {result?.analysis && <div className="ax-ai-brand-analysis"><strong>이름 추천 근거</strong><span>{result.analysis}</span></div>}
              {loading && !result && <p className="ax-ai-loading" role="status">AI가 선택한 콘셉트와 제품 특징을 분석해 이름을 만들고 있어요...</p>}
              {error && <p className="ax-ai-error" role="alert">{error} <button type="button" onClick={() => void regenerate()}>다시 시도</button></p>}
              <div className="ax-ai-brand-cards ax-ai-brand-name-cards">
                {result?.items.map((item,index) => (
                  <button type="button" key={`${item.name}-${index}`}
                    className={`ax-ai-brand-card ${!manual && selected?.name === item.name ? 'is-selected' : ''}`}
                    onClick={() => choose(item)} disabled={loading}>
                    <span className="ax-ai-card-number">AI NAME 0{index + 1}</span>
                    <span className="ax-ai-card-title">{selected?.name === item.name && !manual ? '● ' : '○ '}{item.name}</span>
                    <span className="ax-ai-card-message">{item.meaning}</span>
                    <span className="ax-ai-card-reason">추천 슬로건: {item.slogan}</span>
                  </button>
                ))}
              </div>
              <div className="ax-ai-brand-actions">
                <button type="button" className="ax-ai-btn ax-ai-btn-light"
                  onClick={() => setManual(v => !v)}>내 이름 직접 입력하기</button>
                <button type="button" className="ax-ai-btn ax-ai-btn-light"
                  onClick={() => studio?.navigate('brand')}>콘셉트 다시 비교</button>
              </div>
              </>}
              {showManual && (
                <div className="ax-ai-manual">
                  <label>브랜드명 · 필수
                    <input required maxLength={200} value={brandName}
                      onChange={e => studio?.setValue('brandName', e.target.value)}
                      placeholder="내가 생각한 브랜드 이름"/>
                  </label>
                  <label>슬로건 {standalone?'· 선택':''}
                    <input maxLength={300} value={slogan}
                      onChange={e => studio?.setValue('slogan', e.target.value)}
                      placeholder="브랜드가 전하고 싶은 문구"/>
                  </label>
                  <label>브랜드 말투 · 선택
                    <input maxLength={150} value={String(studio?.values.tone ?? '')}
                      onChange={e => studio?.setValue('tone', e.target.value)}
                      placeholder="예: 따뜻하고 친근하게"/>
                  </label>
                </div>
              )}
              {brandName.trim() && (standalone || slogan.trim()) && (
                <div className="ax-ai-selected-preview">
                  <span>선택한 브랜드명</span>
                  <strong>{brandName}</strong>
                  <p>{slogan}</p>
                  <small>{showManual ? '직접 작성한 브랜드명' : 'AI 추천 기반 선택'} · 언제든 수정 가능</small>
                </div>
              )}
              <div className="ax-ai-brand-actions ax-ai-brand-actions-bottom">
                {standalone && <button type="button" className="ax-ai-btn ax-ai-btn-light" onClick={()=>studio?.navigate('brand')}>AI 추천도 확인하기</button>}
                <button type="button" className="ax-ai-btn ax-ai-btn-primary"
                  disabled={!canConfirm}
                  onClick={() => studio?.navigate('pricing')}>
                  브랜드 확정 · 판매 계획 이동
                </button>
              </div>
              <p className="ax-ai-brand-footnote">AI 이름은 상표 등록 가능성이나 도메인·SNS 계정 중복을 검증한 결과가 아닙니다. 실제 사용 전 검색하세요.</p>
            </section>
            <TaskGuidance variant="brand"/>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="naming"/>
        </DesignNode>
      </DesignNode>
      <AiAnalysisOverlay open={!standalone && loading} title="브랜드 이름을 만들고 있어요" detail="선택한 브랜드 방향에 어울리는 이름과 슬로건을 추천하고 있어요." />
      <WorkspaceSidebar/>
      <ProjectHeader variant="naming"/>
    </DesignNode>
  );
}
