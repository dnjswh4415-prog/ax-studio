import { useContext, useEffect, useState, type CSSProperties } from 'react';
import { savePreparation, loadPreparation } from '../preparationApi';
import { DesignNode, DesignText, StudioContext } from '../interaction';
import { InlineDateCalendar } from '../components/InlineDateCalendar';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';

export type SetupPageState = 'setup';

const salesOptions = ['없음', '온라인 판매 경험', '오프라인 판매 경험', '펀딩 경험'];
const materialOptions = [
  '제품 샘플', '제품 사진', '가격표', '브랜드 로고',
  '소개 글(상세 설명)', '패키지/포장', '기타',
];

const palette = {
  ink: '#302d2a',
  muted: '#756e68',
  border: '#e5dfd8',
  accent: '#a6533b',
  accentBackground: '#fbf5f1',
  white: '#ffffff',
};

const field: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  border: `1px solid ${palette.border}`,
  borderRadius: 10,
  background: palette.white,
  padding: '10px 13px',
  fontSize: 14,
  lineHeight: 1.5,
  color: palette.ink,
};

const title: CSSProperties = {
  display: 'block',
  marginBottom: 7,
  color: palette.ink,
  fontWeight: 700,
  fontSize: 13,
};

const chip: CSSProperties = {
  border: `1px solid ${palette.border}`,
  background: palette.white,
  borderRadius: 9,
  padding: '9px 10px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 500,
  minHeight: 40,
  whiteSpace: 'normal',
  textAlign: 'center',
  overflowWrap: 'anywhere',
};

const section: CSSProperties = {
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: 0,
};

/** UI 전용 교체. 입력값은 기존 StudioContext 상태에 보관합니다. */
export default function SetupPage({ variant = 'setup' }: { variant?: string }) {
  void variant;
  const context = useContext(StudioContext);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadPreparation()
      .then((saved) => {
        if (!active || !context || !saved) return;
        context.hydratePageValues({
          projectName: saved.projectName,
          projectDescription: saved.projectDescription,
          salesExperience: saved.salesExperience,
          preparedMaterials: saved.preparedMaterials.join('|'),
          otherMaterial: saved.otherMaterials || '',
          startMonth: saved.desiredStartMonth || '',
          setupConstraints: saved.constraints || '',
        });
      })
      .catch(() => { /* 아직 저장한 적이 없거나 로그인 정보가 없는 경우 새 입력 화면 유지 */ })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // 최초 진입할 때만 DB 데이터를 읽습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!context) return null;
  const { values, setValue, navigate, notice } = context;
  const projectName = String(values.projectName ?? '');
  const projectDescription = String(values.projectDescription ?? '');
  const salesExperience = String(values.salesExperience ?? '');
  const selectedMaterials = String(values.preparedMaterials ?? '')
    .split('|')
    .filter(Boolean);
  const otherMaterial = String(values.otherMaterial ?? '');
  const startMonth = String(values.startMonth ?? '');
  const constraints = String(values.setupConstraints ?? '');

  const setMaterials = (item: string) => {
    const updated = selectedMaterials.includes(item)
      ? selectedMaterials.filter((m) => m !== item)
      : [...selectedMaterials, item];
    setValue('preparedMaterials', updated.join('|'));
    // 구버전 화면과의 호환을 위해 기존 필드에도 읽기 쉬운 요약을 저장합니다.
    setValue('salesPreparation', `${salesExperience} · ${updated.join(', ') || '준비 자료 없음'}`);
  };

  const start = async () => {
    if (saving || loading) return;
    if (!projectName.trim()) {
      notice('프로젝트 이름을 입력해주세요.');
      return;
    }
    if (!projectDescription.trim()) {
      notice('작품(상품) 소개를 입력해주세요.');
      return;
    }
    if (!salesExperience) {
      notice('판매 경험을 선택해주세요.');
      return;
    }
    setSaving(true);
    try {
      await savePreparation({
        projectName: projectName.trim(),
        projectDescription: projectDescription.trim(),
        salesExperience,
        preparedMaterials: selectedMaterials,
        otherMaterials: otherMaterial.trim(),
        desiredStartMonth: startMonth,
        constraints: constraints.trim(),
      });
      notice('준비 상태가 DB에 저장되었습니다.');
      navigate('product', {
      status: selectedMaterials.length
        ? `준비 자료: ${selectedMaterials.join(', ')}`
        : '준비 자료 미입력',
      next: '상품 정보를 정리하고 타깃 고객을 설정해요',
      salesPreparation: `${salesExperience} · ${selectedMaterials.join(', ') || '준비 자료 없음'}`,
      scheduleConstraints: [startMonth ? `시작 희망: ${startMonth}` : '', constraints]
        .filter(Boolean)
        .join(' · '),
      });
    } catch (error) {
      notice(error instanceof Error ? error.message : '저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesignNode className="ax-ce8548a1b5 ax-setup-readable" data-name="00-08 · setup / 준비 상태 입력" data-node-id="2262:1337">
      <DesignNode className="ax-2d5c769ec5" data-name="Entry layout">
        <DesignNode className="ax-48cdbe738b" data-name="Page 3 / Main">
          <DesignNode className="ax-6efbea6089" data-name="Form">
            <DesignText className="ax-3e9401885e">현재 준비 상태를 알려주세요</DesignText>
            <DesignText className="ax-7bfc2923d6">
              상품 판매 준비를 시작할 수 있도록 프로젝트 정보를 입력해주세요.
            </DesignText>

            <div className="ax-setup-form-fields" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={section}>
                <label htmlFor="ax-project-name" style={title}>프로젝트 이름 <span style={{ color: palette.accent }}>*</span></label>
                <input
                  id="ax-project-name"
                  style={{ ...field, height: 43 }}
                  value={projectName}
                  onChange={(e) => setValue('projectName', e.target.value)}
                  placeholder="예: 나만의 첫 작품 판매 프로젝트"
                  maxLength={200}
                />
              </div>

              <div style={section}>
                <label htmlFor="ax-project-description" style={title}>작품(상품) 소개 <span style={{ color: palette.accent }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <textarea
                    id="ax-project-description"
                    style={{ ...field, minHeight: 73, resize: 'vertical', paddingBottom: 23, display: 'block' }}
                    value={projectDescription}
                    onChange={(e) => setValue('projectDescription', e.target.value)}
                    placeholder="어떤 작품인지, 특징과 사용 상황을 간단히 적어주세요."
                    maxLength={300}
                  />
                  <span style={{ position: 'absolute', bottom: 6, right: 12, color: palette.muted, fontSize: 11, pointerEvents: 'none' }}>
                    {projectDescription.length} / 300
                  </span>
                </div>
              </div>

              <div style={section}>
                <span style={title}>판매 경험 <span style={{ color: palette.accent }}>*</span></span>
                <div role="radiogroup" aria-label="판매 경험" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 7 }}>
                  {salesOptions.map((option) => {
                    const selected = salesExperience === option;
                    return (
                      <button
                        type="button"
                        key={option}
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setValue('salesExperience', option);
                          setValue('salesPreparation', `${option} · ${selectedMaterials.join(', ') || '준비 자료 없음'}`);
                        }}
                        style={{
                          ...chip,
                          flexWrap: 'wrap', whiteSpace: 'normal', textAlign: 'center',
                          borderColor: selected ? palette.accent : palette.border,
                          background: selected ? palette.accentBackground : palette.white,
                          color: selected ? palette.accent : palette.ink,
                        }}
                      >
                        <span aria-hidden="true" style={{ width: 14, height: 14, flexShrink: 0, borderRadius: '50%', border: `1.5px solid ${selected ? palette.accent : '#bdb5ae'}`, display: 'grid', placeItems: 'center' }}>
                          {selected && <span style={{ width: 6, height: 6, borderRadius: '50%', background: palette.accent }} />}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={section}>
                <span style={title}>준비한 자료 <span style={{ color: palette.muted, fontWeight: 400 }}>복수 선택</span></span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 7 }}>
                  {materialOptions.map((option) => {
                    const selected = selectedMaterials.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        role="checkbox"
                        aria-checked={selected}
                        onClick={() => setMaterials(option)}
                        style={{
                          ...chip,
                          flexWrap: 'wrap', whiteSpace: 'normal', textAlign: 'center',
                          borderColor: selected ? palette.accent : palette.border,
                          background: selected ? palette.accentBackground : palette.white,
                          color: selected ? palette.accent : palette.ink,
                        }}
                      >
                        <span aria-hidden="true" style={{ width: 14, height: 14, flexShrink: 0, borderRadius: 3, border: `1.5px solid ${selected ? palette.accent : '#bdb5ae'}`, background: selected ? palette.accent : 'transparent', color: '#fff', fontSize: 11, lineHeight: '11px', textAlign: 'center' }}>
                          {selected ? '✓' : ''}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                  {selectedMaterials.includes('기타') && (
                    <input
                      aria-label="기타 준비 자료"
                      style={{ ...field, minWidth: 0, height: 40, fontSize: 12 }}
                      value={otherMaterial}
                      onChange={(e) => setValue('otherMaterial', e.target.value)}
                      placeholder="기타 자료 입력"
                      maxLength={100}
                    />
                  )}
                </div>
              </div>

              <div style={section}>
                <span style={title}>희망 일정 / 제약 조건 <span style={{ color: palette.muted, fontWeight: 400 }}>선택</span></span>
                <div style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'center' }}>
                  <label htmlFor="ax-start-month" style={{ fontSize: 12, minWidth: 85, color: palette.muted }}>예상 시작 시기</label>
                  <InlineDateCalendar
                    id="ax-start-month"
                    value={startMonth}
                    onChange={(date) => setValue('startMonth', date)}
                  />
                </div>
                <p style={{fontSize:12,color:palette.muted,margin:'0 0 6px'}}>제작·판매에 영향을 주는 일정, 재료 수급, 작업 가능 시간 등을 적어요. 특별한 조건이 없다면 비워도 돼요.</p>
                <div style={{ position: 'relative' }}>
                  <textarea
                    aria-label="제약 조건"
                    style={{ ...field, minHeight: 56, resize: 'vertical', paddingBottom: 21, display: 'block' }}
                    value={constraints}
                    onChange={(e) => setValue('setupConstraints', e.target.value)}
                    placeholder="예: 재료 수급 2주, 가마 소성 일정, 하루 최대 5개 제작"
                    maxLength={200}
                  />
                  <span style={{ position: 'absolute', bottom: 6, right: 12, color: palette.muted, fontSize: 11 }}>
                    {constraints.length} / 200
                  </span>
                </div>
              </div>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 2 }}>
              <button
                type="button"
                onClick={() => navigate('home')}
                style={{ padding: '11px 18px', border: `1px solid ${palette.border}`, borderRadius: 10, background: palette.white, color: palette.ink, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
              >
                ← 홈으로
              </button>
              <button
                type="button"
                onClick={() => void start()}
                disabled={saving || loading}
                style={{ padding: '12px 26px', borderRadius: 10, background: palette.accent, color: '#ffffff', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
              >
                {loading ? '저장 내용 확인 중...' : saving ? '저장 중...' : '프로젝트 시작하기 →'}
              </button>
            </div>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d252a80e34" data-name="Page 3 / Coach area">
          <AXCoachPanel variant="setup" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader />
    </DesignNode>
  );
}
