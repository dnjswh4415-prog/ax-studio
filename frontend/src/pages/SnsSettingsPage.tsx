import { useContext } from 'react';
import { StudioContext, DesignNode } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import './sns-settings-selection.css';

type Count = '3장' | '5장' | '7장';
type Goal = '저장 유도' | '댓글 참여' | '상품 보기';
const counts: { value: Count; desc: string }[] = [
  { value: '3장', desc: '핵심만 간결하게' },
  { value: '5장', desc: '이야기의 흐름을 담아' },
  { value: '7장', desc: '제품을 더 자세하게' },
];
const goals: { value: Goal; desc: string }[] = [
  { value: '저장 유도', desc: '다시 보고 싶은 정보로 기억에 남겨요.' },
  { value: '댓글 참여', desc: '질문을 통해 취향과 생각을 나눠요.' },
  { value: '상품 보기', desc: '관심이 제품 탐색으로 이어지게 해요.' },
];

/**
 * SNS 구성·분량 선택 화면.
 * 선택 상태는 StudioContext.values의 snsCount, snsGoal에 보관합니다.
 * 처음 진입 시 기본 선택값을 강제로 만들지 않습니다.
 */
export default function SnsSettingsPage({ variant: _variant = 'sns_settings' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const count = String(studio?.values.snsCount ?? '') as Count | '';
  const goal = String(studio?.values.snsGoal ?? '') as Goal | '';
  const selectedCount = counts.some((item) => item.value === count) ? count : '';
  const selectedGoal = goals.some((item) => item.value === goal) ? goal : '';
  const ready = Boolean(selectedCount && selectedGoal);
  const slideCount = Number(selectedCount.replace('장', '')) || 5;
  const currentSlide = Math.min(slideCount, Math.max(1, Number(studio?.values.snsSlide ?? 1)));
  const channel = String(studio?.values.snsChannel || '');
  const format = String(studio?.values.snsFormat || '');
  const contextLabel = [channel, format].filter(Boolean).join(' · ');

  const selectCount = (value: Count) => {
    studio?.setValue('snsCount', value);
    studio?.setValue('snsSlide', 1);
  };
  const selectGoal = (value: Goal) => studio?.setValue('snsGoal', value);
  const generate = () => {
    if (!selectedCount) {
      studio?.notice('먼저 카드 장수를 선택해주세요.');
      return;
    }
    if (!selectedGoal) {
      studio?.notice('마지막 장의 목표를 선택해주세요.');
      return;
    }
    studio?.action('generateContent', { kind: 'sns' });
  };

  return (
    <DesignNode className="ax-aa5c3b8041 ax-settings-screen" data-name="04-03 · sns_settings / 구성·분량·홍보 목적">
      <DesignNode className="ax-0fbe10d742" data-name="Body">
        <DesignNode className="ax-e7a8004a97" data-name="Container">
          <DesignNode className="ax-0f9ccdf6f0" data-name="Container">
            <DesignNode className="ax-cdd26ade00 ax-settings-main" data-name="Main Content">
              <div className="ax-settings-steps" aria-label="홍보 및 SNS 진행 상태">
                <span className="completed"><span className="dot">✓</span> SNS 선택</span>
                <i />
                <span className="completed"><span className="dot">✓</span> 홍보 형식</span>
                <i />
                <span className="current"><span className="dot">3</span> 구성·분량</span>
                <i />
                <span><span className="dot">4</span> 결과 확인</span>
              </div>
              <div className="ax-settings-intro">
                <p className="ax-settings-eyebrow">{contextLabel || '홍보 콘텐츠 만들기'}</p>
                <h1>장수와 메시지를 정해볼까요?</h1>
                <p>전하고 싶은 이야기의 깊이와, 마지막 장에서 이끌 행동을 선택하세요.</p>
              </div>
              <div className="ax-settings-frame">
                <div className="ax-settings-left">
                <section className="ax-settings-section" aria-labelledby="ax-card-count">
                  <div className="ax-settings-section-head">
                    <h2 id="ax-card-count">카드 장수</h2><span>한 가지 선택</span>
                  </div>
                  <p className="ax-settings-help">이야기를 얼마나 자세히 전할까요?</p>
                  <div className="ax-settings-counts" role="radiogroup" aria-labelledby="ax-card-count">
                    {counts.map((item) => (
                      <button type="button" key={item.value}
                        className={`ax-settings-card ${selectedCount === item.value ? 'selected' : ''}`}
                        role="radio" aria-checked={selectedCount === item.value}
                        onClick={() => selectCount(item.value)}>
                        {item.value === '5장' && <span className="ax-settings-recommended">추천</span>}
                        <span className="ax-settings-radio" aria-hidden="true" />
                        <strong>{item.value}</strong><small>{item.desc}</small>
                      </button>
                    ))}
                  </div>
                </section>
                <section className="ax-settings-section" aria-labelledby="ax-card-goal">
                  <div className="ax-settings-section-head">
                    <h2 id="ax-card-goal">마지막 장의 목표</h2><span>한 가지 선택</span>
                  </div>
                  <p className="ax-settings-help">게시물을 본 뒤 어떤 행동을 바라나요?</p>
                  <div className="ax-settings-goals" role="radiogroup" aria-labelledby="ax-card-goal">
                    {goals.map((item) => (
                      <button type="button" key={item.value}
                        className={`ax-settings-goal ${selectedGoal === item.value ? 'selected' : ''}`}
                        role="radio" aria-checked={selectedGoal === item.value}
                        onClick={() => selectGoal(item.value)}>
                        <span className="ax-settings-goal-text"><strong>{item.value}</strong><small>{item.desc}</small></span>
                        <span className="ax-settings-radio" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <p className="ax-settings-hint">선택한 목표에 맞춰 마지막 장의 메시지가 달라져요.</p>
                </section>
                </div>
                <section className="ax-settings-section ax-settings-preview" aria-label="구성 미리보기">
                  <div className="ax-settings-section-head"><h2>구성 미리보기</h2><span>예시</span></div>
                  <div className="ax-settings-preview-body">
                    <div className="ax-settings-preview-image">
                      <span>{String(studio?.values.brandName || 'BRAND')} · MOMENT OF REST</span>
                      <strong>나의 공간에 머무는 작은 쉼</strong>
                      <small>장별 문구와 이미지는 구성 예시입니다.</small>
                    </div>
                    <div className="ax-settings-preview-toolbar">
                      <span>{selectedCount ? `${currentSlide} / ${selectedCount}` : '장수 선택 전'}</span>
                      <div>
                        <button type="button" disabled={!selectedCount || currentSlide <= 1} aria-label="이전 장"
                          onClick={() => studio?.setValue('snsSlide', currentSlide - 1)}>‹</button>
                        <button type="button" disabled={!selectedCount || currentSlide >= slideCount} aria-label="다음 장"
                          onClick={() => studio?.setValue('snsSlide', currentSlide + 1)}>›</button>
                      </div>
                    </div>
                    {selectedCount && <div className="ax-settings-slide-numbers">
                      {Array.from({ length: slideCount }, (_, index) => (
                        <button type="button" key={index} className={currentSlide === index + 1 ? 'active' : ''}
                          onClick={() => studio?.setValue('snsSlide', index + 1)}>{String(index + 1).padStart(2, '0')}</button>
                      ))}
                    </div>}
                  </div>
                </section>
              </div>
              <div className="ax-settings-footer">
                <button type="button" className="ax-settings-back" onClick={() => studio?.navigate('sns_format')}>‹　이전 단계</button>
                <button type="button" className="ax-settings-next" disabled={!ready} onClick={generate}>
                  {selectedCount || '카드 장수 선택'} 구성·문구 초안 만들기　 →
                </button>
              </div>
            </DesignNode>
            <DesignNode className="ax-01e68526a8" data-name="Sticky placeholder – Sidebar - AX 코치 대화창" />
            <StageProgress variant="sns_channel" />
            <AXCoachPanel variant="sns_settings" />
          </DesignNode>
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="sns_channel" />
    </DesignNode>
  );
}
