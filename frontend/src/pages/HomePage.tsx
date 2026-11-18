import { useContext, useEffect, useMemo, useState } from 'react';
import { StudioContext } from '../interaction';
import { activeProjectId, deleteAxProject, listAxProjects, type AxProjectSummary } from '../workspaceApi';
import './home-page.css';
import heroPhoto from '../assets/ax-home-hero-photo.png';

const TOTAL_STAGES = 5;
const stageNames = ['상품기획', '브랜딩', '판매 계획', '제작·배송', '홍보 및 SNS'] as const;

function userName(): string {
  try {
    const user: unknown = JSON.parse(sessionStorage.getItem('ax_user') || 'null');
    if (user && typeof user === 'object' && 'name' in user && typeof user.name === 'string') {
      return user.name.trim().replace(/님$/, '') || '창작자';
    }
  } catch { /* 로그인 정보가 없으면 기본 표시 */ }
  return '창작자';
}

function stageFor(screen: string | null): number {
  if (!screen) return 0;
  if (/^(document|check|share|external|faq|marketing_schedule|story|preview)/.test(screen)) return 5;
  if (/^sns_/.test(screen)) return 5;
  if (/^shipping/.test(screen)) return 4;
  if (/^pricing/.test(screen)) return 3;
  if (/^(brand|naming)/.test(screen) && screen !== 'brand_goal') return 2;
  if (/^(product|target)/.test(screen)) return 1;
  return 0;
}

function complete(project: AxProjectSummary): boolean {
  return project.fullyCompleted === true ||
    ['COMPLETED', 'COMPLETE', 'DONE'].includes(project.status.toUpperCase());
}
function finishedStageCount(project: AxProjectSummary): number {
  if (complete(project)) return TOTAL_STAGES;
  return Math.min(TOTAL_STAGES, Math.max(0, Number(project.completedSteps) || 0));
}

function dateLabel(date: string | null): string {
  if (!date) return '수정 기록 없음';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '수정 기록 없음';
  return `마지막 수정 · ${new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' }).format(parsed)}`;
}

/** Compact recency text as in the project-card design; exact date remains in the tooltip. */
function projectDateLabel(date: string | null): string {
  if (!date) return '기록 없음';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '기록 없음';

  const now = new Date();
  const elapsed = Math.max(0, now.getTime() - parsed.getTime());
  const calendarDayDiff = Math.round((
    new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
    new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime()
  ) / 86_400_000);

  if (elapsed < 60_000) return '방금 전';
  if (calendarDayDiff === 0 && elapsed < 3_600_000) return Math.floor(elapsed / 60_000) + '분 전';
  if (calendarDayDiff === 0) return Math.floor(elapsed / 3_600_000) + '시간 전';
  if (calendarDayDiff === 1) return '어제';
  if (calendarDayDiff < 7) return calendarDayDiff + '일 전';
  if (calendarDayDiff < 14) return '지난주';
  if (calendarDayDiff < 30) return Math.floor(calendarDayDiff / 7) + '주 전';
  return [parsed.getFullYear(), String(parsed.getMonth() + 1).padStart(2, '0'),
    String(parsed.getDate()).padStart(2, '0')].join('.');
}

function initials(title: string): string {
  return title.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || 'AX';
}

export default function HomePage({ variant: _variant = 'home' }: { variant?: string }) {
  const studio = useContext(StudioContext);
  const [projects, setProjects] = useState<AxProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exampleOpen, setExampleOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'progress' | 'done'>('all');
  const [pendingDeletion, setPendingDeletion] = useState<AxProjectSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const name = userName();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    listAxProjects().then(items => {
      if (mounted) setProjects([...items].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')));
    }).catch((reason: unknown) => {
      if (mounted) setError(reason instanceof Error ? reason.message : '프로젝트를 불러오지 못했어요.');
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const current = projects.find(item => item.id === activeProjectId()) ?? projects[0];
  const hasProjects = projects.length > 0;
  const currentStage = current
    ? complete(current) ? TOTAL_STAGES : Math.min(TOTAL_STAGES, finishedStageCount(current) + 1) : 0;
  const completedCount = projects.filter(complete).length;
  const inProgressCount = projects.length - completedCount;
  const filtered = useMemo(() => projects.filter(item =>
    filter === 'all' || (filter === 'done' ? complete(item) : !complete(item))
  ), [filter, projects]);

  const confirmDelete = async () => {
    if (!pendingDeletion || deleting) return;
    const id = pendingDeletion.id;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAxProject(id);
      setProjects(items => items.filter(item => item.id !== id));
      setPendingDeletion(null);
      studio?.notice('프로젝트가 삭제되었습니다.');
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : '프로젝트를 삭제하지 못했습니다.');
    } finally {
      setDeleting(false);
    }
  };
  const start = () => studio?.newProject?.();
  const open = (project: AxProjectSummary, target?: string) => studio?.openProject?.(project, target);
  const openMenu = (target: 'plan' | 'document' | 'analytics') => {
    if (current) open(current, target);
    else start();
  };

  return (
    <div className="ax-home-page" data-name="홈 · 로그인 후 (고도화)">
      <aside className="ax-home-sidebar" aria-label="주 메뉴">
        <button type="button" className="ax-home-logo" onClick={() => studio?.navigate('home')} aria-label="AX Studio 홈">
          <span className="ax-home-mark">AX</span><span className="ax-home-wordmark">AX<br/>Studio</span>
        </button>
        <div className="ax-home-workspace"><span>WORKSPACE</span><strong>{name}님의 작업 공간</strong><small>1인 창작자의 첫 판매 준비</small></div>
        <nav className="ax-home-nav">
          <button type="button" className="active" onClick={() => studio?.navigate('home')}><span aria-hidden="true">⌂</span>홈</button>
          <button type="button" onClick={() => openMenu('plan')}><span aria-hidden="true">☷</span>작업 목록{hasProjects && <em>{inProgressCount}</em>}</button>
          <button type="button" onClick={() => openMenu('document')}><span aria-hidden="true">▤</span>결과물 모음</button>
          <button type="button" onClick={() => openMenu('analytics')}><span aria-hidden="true">⌁</span>성과 확인</button>
        </nav>
        <div className="ax-home-person"><span className="ax-home-avatar">{name.slice(0, 1)}</span><span><strong>{name}님</strong><small>개인 워크스페이스</small></span></div>
      </aside>
      <div className="ax-home-content">
        <header className="ax-home-topbar"><strong>홈</strong></header>
        <div className="ax-home-scroll">
          <div className="ax-home-inner">
            <section className="ax-home-hero" aria-label={hasProjects ? '이어하기' : '첫 프로젝트'}>
              <div className="ax-home-hero-art" aria-hidden="true" style={{ backgroundImage: `linear-gradient(90deg, #3a2620 0%, rgba(58,38,32,.2) 45%, rgba(58,38,32,.08) 100%), url(${heroPhoto})` }}/>
              <div className="ax-home-hero-copy">
                <span className="ax-home-hero-pill">● {hasProjects ? `${current?.title || '내 프로젝트'} · ${currentStage || 1} / ${TOTAL_STAGES}단계 진행` : 'AX Studio에 오신 걸 환영해요'}</span>
                <h1>{name}님,<br/>{hasProjects ? (complete(current!) ? '다음 아이디어도 준비해 볼까요?' : `${stageNames[Math.max(0, currentStage - 1)] || '판매 준비'}부터 이어서 해 볼까요?`) : '첫 판매를 준비해 볼까요?'}</h1>
                <p>{hasProjects
                  ? (complete(current!) ? '완료한 프로젝트도 언제든 다시 열어 수정할 수 있어요.' : '지금까지 작업한 내용을 저장해 두었어요. 이어서 진행해 보세요.')
                  : '만든 작품 하나만 있으면 돼요. 가격부터 홍보, 배송까지 순서대로 안내해요.'}</p>
                <div className="ax-home-hero-actions">
                  <button type="button" className="primary" onClick={() => hasProjects && current ? open(current) : start()}>{hasProjects ? '이어서 작업하기' : '첫 프로젝트 만들기'} <span>→</span></button>
                  <button type="button" className="outline" onClick={() => hasProjects && current ? open(current, 'plan') : setExampleOpen(true)}>{hasProjects ? '프로젝트 보기' : '예시 프로젝트 보기'}</button>
                </div>
              </div>
              <div className="ax-home-next-card">
                <strong>{hasProjects ? '현재 진행 단계' : '이렇게 준비해요'}</strong>
                {hasProjects ? (
                  <>
                    <div className="ax-home-next-row"><b>1</b><span>{stageNames[Math.max(0, currentStage - 1)] || '상품기획'}</span></div>
                    <div className="ax-home-next-row"><b>2</b><span>작성한 내용을 확인하고 수정하기</span></div>
                    <div className="ax-home-next-row"><b>3</b><span>다음 단계로 진행하기</span></div>
                  </>
                ) : (
                  <>
                    <div className="ax-home-next-row"><b>1</b><span>얼마에 팔지 <small>원가·가격·손익 계산</small></span></div>
                    <div className="ax-home-next-row"><b>2</b><span>어떻게 알릴지 <small>인스타·유튜브 게시</small></span></div>
                    <div className="ax-home-next-row"><b>3</b><span>언제 보낼지 <small>제작 일정·출고일</small></span></div>
                  </>
                )}
              </div>
            </section>

            {loading ? (
              <div className="ax-home-feedback" role="status">프로젝트를 불러오는 중...</div>
            ) : error ? (
              <div className="ax-home-feedback error" role="alert">{error}<button type="button" onClick={() => window.location.reload()}>다시 시도</button></div>
            ) : hasProjects ? (
              <>
                <div className="ax-home-two-columns">
                  <section className="ax-home-recent-card">
                    <div className="ax-home-section-heading"><strong>최근 작업</strong><button type="button" onClick={() => current && open(current,'plan')}>작업 목록 보기 →</button></div>
                    <div className="ax-home-recent-grid">
                      {projects.slice(0, 3).map((item, index) => (
                        <button type="button" key={item.id} onClick={() => open(item)} className="ax-home-recent-item">
                          <span className={`ax-home-recent-thumb thumb-${index % 3}`}>{initials(item.title)}</span>
                          <span><small className="ax-home-mini-tag">{complete(item) ? '완료' : '진행 중'}</small><strong>{item.title}</strong><small>{dateLabel(item.updatedAt)}</small></span>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
                <section className="ax-home-project-section">
                  <div className="ax-home-project-heading"><div><h2>내 프로젝트</h2><div className="ax-home-filters">
                    <button className={filter === 'all' ? 'selected' : ''} type="button" onClick={() => setFilter('all')}>전체 {projects.length}</button>
                    <button className={filter === 'progress' ? 'selected' : ''} type="button" onClick={() => setFilter('progress')}>진행 중 {inProgressCount}</button>
                    <button className={filter === 'done' ? 'selected' : ''} type="button" onClick={() => setFilter('done')}>완료 {completedCount}</button>
                  </div></div><button type="button" className="ax-home-new-button" onClick={start}>+ 새 프로젝트</button></div>
                  <div className="ax-home-project-grid">
                    {filtered.map((project, index) => {
                      const step = finishedStageCount(project);
                      const finished = complete(project);
                      return <div key={project.id} className={'ax-home-project-card' + (finished ? ' is-completed' : '')}>
                        <button type="button" className="ax-home-project-open" onClick={() => open(project)} aria-label={`${project.title} 프로젝트 열기`}>
                        <div className="ax-home-project-title">
                          <span className={`ax-home-project-icon icon-${index % 4}`}>{initials(project.title)}</span>
                          <span>
                            <strong title={project.title || '새 프로젝트'}>{project.title || '새 프로젝트'}</strong>
                            <small className={finished ? 'done' : ''}
                              title={finished ? '첫 판매 준비 완료' : `${stageNames[Math.min(4, step)]} 진행 중`}>
                              {finished ? '첫 판매 준비 완료' : `${stageNames[Math.min(4, step)]} 진행 중`}
                            </small>
                          </span>
                        </div>
                        <div className="ax-home-project-progress" aria-label={`${step} / ${TOTAL_STAGES}단계 완료`}>{Array.from({ length: TOTAL_STAGES }, (_, i) => <span key={i} className={i < step ? (finished ? 'done' : 'filled') : ''} />)}</div>
                        <div className="ax-home-project-meta"><span>{finished ? '✓ 모든 단계 완료' : `${step} / ${TOTAL_STAGES}단계 완료`}</span><small title={dateLabel(project.updatedAt)} aria-label={dateLabel(project.updatedAt)}>{projectDateLabel(project.updatedAt)}</small></div>
                        </button>
                        <button
                          type="button"
                          className="ax-home-project-delete"
                          aria-label={`${project.title} 프로젝트 삭제`}
                          onClick={() => { setPendingDeletion(project); setDeleteError(''); }}
                        >삭제</button>
                      </div>;
                    })}
                    <button type="button" className="ax-home-project-add" onClick={start}><span>+</span>새 프로젝트 만들기</button>
                  </div>
                  {filtered.length === 0 && <p className="ax-home-empty-filter">해당 상태의 프로젝트가 없습니다.</p>}
                </section>
              </>
            ) : (
              <div className="ax-home-first-grid">
                <section className="ax-home-first-card"><span className="ax-home-first-plus">+</span><h2>어떤 작품을 팔아 볼까요?</h2><p>작품 이름과 사진 한 장으로 시작할 수 있어요. 나머지는 하나씩 같이 채워요.</p><div className="ax-home-chips">{['향수','도자기','일러스트 굿즈','가죽 소품','직접 입력'].map(item => <button type="button" key={item} onClick={start}>{item}</button>)}</div><button type="button" className="ax-home-start-button" onClick={start}>시작하기 →</button></section>
                <div className="ax-home-first-side">
                  <button type="button" className="ax-home-example-card" onClick={() => setExampleOpen(true)}><span className="ax-home-example-picture" /><span><small>예시</small><strong>첫 프로젝트 예시</strong><small>판매 준비가 어떻게 진행되는지 살펴보세요.</small><b>둘러보기 →</b></span></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {pendingDeletion && (
        <div className="ax-home-modal-backdrop" role="presentation" onMouseDown={() => { if (!deleting) setPendingDeletion(null); }}>
          <section className="ax-home-modal ax-home-delete-dialog" role="alertdialog" aria-modal="true"
            aria-labelledby="ax-project-delete-title" aria-describedby="ax-project-delete-description"
            onMouseDown={e => e.stopPropagation()}>
            <h2 id="ax-project-delete-title">프로젝트를 삭제하시겠습니까?</h2>
            <p id="ax-project-delete-description"><strong>{pendingDeletion.title}</strong> 프로젝트와 저장된 작업 내용이 삭제됩니다. 삭제 후에는 복구할 수 없습니다.</p>
            {deleteError && <p role="alert" className="ax-home-delete-error">{deleteError}</p>}
            <div className="ax-home-delete-actions">
              <button type="button" disabled={deleting} onClick={() => setPendingDeletion(null)}>취소</button>
              <button type="button" className="danger" disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? '삭제 중...' : '삭제하기'}
              </button>
            </div>
          </section>
        </div>
      )}
      {exampleOpen && <div className="ax-home-modal-backdrop" role="presentation" onMouseDown={() => setExampleOpen(false)}>
        <section className="ax-home-modal" role="dialog" aria-modal="true" aria-label="예시 프로젝트" onMouseDown={e => e.stopPropagation()}>
          <button type="button" className="ax-home-modal-close" onClick={() => setExampleOpen(false)} aria-label="닫기">×</button>
          <small>프로젝트 예시 · 실제 저장 데이터가 아닙니다</small><h2>수제 향수 첫 판매</h2><p>상품기획부터 브랜딩, 판매 계획, 제작·배송, SNS 홍보까지 단계별로 준비할 수 있어요.</p>
          <ol><li>상품 정보와 타깃 고객 정리</li><li>브랜드 이름과 슬로건 확정</li><li>판매가와 예상 수익 계산</li><li>제작 수량과 출고 일정 준비</li><li>SNS 홍보 콘텐츠 만들기</li></ol>
          <button type="button" className="ax-home-start-button" onClick={() => { setExampleOpen(false); start(); }}>내 프로젝트 만들기 →</button>
        </section>
      </div>}
    </div>
  );
}
