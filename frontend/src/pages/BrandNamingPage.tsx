import { useContext, useState } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { BrandProgress, BrandGuidance } from '../components/BrandStep';
import {
  getOrGenerateNames, regenerateNames,
  type BrandNameSuggestion, type BrandSuggestionResult,
} from '../brandingAiApi';
import '../ai-branding.css';

/** 실제 상품/고객/선택 콘셉트를 분석해 생성한 이름을 보여줍니다. */
export default function BrandNamingPage({ variant = 'naming' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const [result, setResult] = useState<BrandSuggestionResult<BrandNameSuggestion> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const standalone = variant === 'naming_manual';
  const regenerate = async () => {
    if (loading || !studio) return;
    setLoading(true);
    setError('');
    try {
      const data = await (result ? regenerateNames() : getOrGenerateNames());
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
  };
  const brandName = String(studio?.values.brandName ?? '');
  return (
    <DesignNode className="ax-c617493620" data-name="03-04 · naming / AI 브랜드명 추천">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <StageProgress variant="brand"/>
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <section className="ax-ai-brand ax-ai-naming">
              <BrandProgress name="브랜드 이름" step={standalone ? 1 : 2} total={standalone ? 1 : 2}/>
              <div className="ax-ai-brand-head">
                <div>
                  <h1 className="ax-headline-32">{standalone ? '사용 중인 브랜드 이름을 입력해주세요' : '브랜드 이름을 정해주세요'}</h1>
                  <p>{standalone ? '소개 페이지와 홍보에 사용할 브랜드 이름을 입력해요.' : '직접 이름을 짓거나 선택한 방향에 맞는 이름을 추천받을 수 있어요.'}</p>
                </div>
              </div>
              <div className="ax-brand-name-box">
                <label htmlFor="ax-brand-name">브랜드명</label>
                <div className="ax-brand-name-row">
                  <input id="ax-brand-name" required maxLength={200} value={brandName}
                    onChange={e => studio?.setValue('brandName', e.target.value)} placeholder="브랜드 이름을 입력해주세요"/>
                  <button type="button" className="ax-ai-btn ax-ai-btn-light" disabled={loading} onClick={() => void regenerate()}>
                    {loading ? '추천 중…' : result ? '다시 추천받기' : 'AI 추천받기'}
                  </button>
                </div>
                {error && <p role="alert" className="ax-ai-error">{error}</p>}
                {result && <>
                  <p>AI 추천 이름을 선택하면 입력칸에 채워져요.</p>
                  <div className="ax-ai-brand-cards ax-ai-brand-name-cards">
                    {result.items.map(item => <button type="button" key={item.name}
                      aria-pressed={brandName === item.name}
                      className={`ax-ai-brand-card ${brandName === item.name ? 'is-selected' : ''}`}
                      onClick={() => choose(item)}>
                      <strong>{item.name}</strong><span>{item.meaning}</span>
                    </button>)}
                  </div>
                </>}
              </div>
              <p className="ax-ai-brand-help">실제 사용 전에는 같은 이름으로 등록된 상표가 있는지 확인해주세요.</p>
              <BrandGuidance/>
            </section>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="naming"/>
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar/>
      <ProjectHeader variant="naming"/>
    </DesignNode>
  );
}
