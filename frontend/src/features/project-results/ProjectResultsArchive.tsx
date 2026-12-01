import { lazy, Suspense, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { StudioContext } from '../../interaction';
import { activeProjectId, listAxProjects, type AxProjectSummary } from '../../workspaceApi';
import { listDetailVersions, type DetailVersion } from '../../detailPageApi';
import type { OmniVideoJob } from '../../omniVideoApi';
import DetailPageResultsPanel from '../../components/DetailPageResultsPanel';
import { archiveDate, downloadArchivedVideo, downloadArchiveFile, instagramPostUrl, listPostedInstagram, loadLatestSavedVideo } from './archiveData';
import { useArchiveLoad } from './useArchiveLoad';
import './project-results.css';

const SavedDetailView = lazy(() => import('./SavedDetailView'));
const previewStateKey = 'axResultsPreview';
const sortProjects = async () => [...await listAxProjects()].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
const sortVersions = async (projectId: number) => [...await listDetailVersions(projectId)].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);

function Feedback({ status, label, retry }: { status: 'loading' | 'ready' | 'error'; label: string; retry: () => void }) {
  if (status === 'loading') return <p className="ax-results-feedback" role="status">{label}을(를) 불러오는 중이에요.</p>;
  return status === 'error' ? <div className="ax-results-feedback" role="alert">
    <span>{label}을(를) 불러오지 못했어요.</span><button type="button" onClick={retry}>다시 시도</button>
  </div> : null;
}

function selectedVersion(projectId: number): DetailVersion | null {
  const value = window.history.state?.[previewStateKey] as { projectId?: number; id?: number; title?: string; createdAt?: string } | undefined;
  if (value?.projectId !== projectId || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0) return null;
  return { id: value.id, title: typeof value.title === 'string' ? value.title : '', createdAt: typeof value.createdAt === 'string' ? value.createdAt : '' };
}

function ResultContent({ project }: { project: AxProjectSummary }) {
  const studio = useContext(StudioContext);
  const projectId = project.id;
  const [detail, retryDetail] = useArchiveLoad(projectId, sortVersions);
  const [instagram, retryInstagram] = useArchiveLoad(projectId, listPostedInstagram);
  const [video, retryVideo] = useArchiveLoad(projectId, loadLatestSavedVideo);
  const [opened, setOpened] = useState(() => selectedVersion(projectId));
  const returnFocus = useRef<{ button: HTMLButtonElement; scroller: Element | null; scroll: number } | null>(null);
  const registerCoachWriting = studio?.registerCoachWriting;

  useEffect(() => {
    const restore = () => setOpened(selectedVersion(projectId));
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [projectId]);
  useLayoutEffect(() => {
    const target = returnFocus.current;
    if (opened || !target) return;
    target.button.focus({ preventScroll: true });
    if (target.scroller) target.scroller.scrollTop = target.scroll;
    returnFocus.current = null;
  }, [opened]);
  useEffect(() => {
    if (detail.status !== 'ready' || !registerCoachWriting) return;
    return registerCoachWriting('document', projectId, {
      detailSavedCount: detail.data.length,
      detailSavedTitles: detail.data.slice(0, 10).map(item => item.title + ' (' + item.createdAt.slice(0, 10) + ')').join('\n').slice(0, 900),
    });
  }, [detail, projectId, registerCoachWriting]);

  const open = (version: DetailVersion, button: HTMLButtonElement) => {
    if (activeProjectId() !== projectId) return;
    const scroller = button.closest('[data-name="Task content"]');
    returnFocus.current = { button, scroller, scroll: scroller?.scrollTop || 0 };
    window.history.pushState({ ...window.history.state, [previewStateKey]: { ...version, projectId } }, '', window.location.href);
    setOpened(version);
  };
  const close = () => {
    if (selectedVersion(projectId)) window.history.back();
    else setOpened(null);
  };
  const edit = (versionId: number) => {
    if (!studio || activeProjectId() !== projectId) return;
    // Only explicit edit hands off to the established wizard. Viewing never writes these keys.
    sessionStorage.setItem('ax_detail_page_open_project', String(projectId));
    sessionStorage.setItem('ax_detail_open_version', String(versionId));
    studio.navigate('detail_page');
  };

  return <>
    <div hidden={opened !== null}>
      <DetailPageResultsPanel versions={detail.status === 'ready' ? detail.data : undefined} onOpen={open}
        onCreate={() => studio?.navigate('detail_page')}>
        <Feedback status={detail.status} label="저장된 상세페이지" retry={retryDetail} />
      </DetailPageResultsPanel>
      <section className="ax-results-section" aria-label="인스타그램 게시 기록">
        <h2>인스타그램 게시 기록</h2>
        <Feedback status={instagram.status} label="인스타그램 게시 기록" retry={retryInstagram} />
        {instagram.status === 'ready' && (instagram.data.length ? <ul className="ax-results-rows">
          {instagram.data.map(item => {
            const link = instagramPostUrl(item.permalink);
            return <li key={item.id}>
              <span><strong>{item.mediaType === 'REELS' ? '인스타그램 릴스' : '인스타그램 게시물'}</strong><small>기록일 {archiveDate(item.createdAt)} · 게시 완료</small></span>
              {link ? <a href={link} target="_blank" rel="noopener noreferrer">게시물 보기 (새 창)</a> : <small>확인할 게시 링크 없음</small>}
            </li>;
          })}
        </ul> : <p>게시가 완료된 인스타그램 기록이 아직 없어요.</p>)}
      </section>
      <section className="ax-results-section" aria-label="최근 제작 영상">
        <h2>최근 제작 영상</h2>
        <Feedback status={video.status} label="최근 제작 영상" retry={retryVideo} />
        {video.status === 'ready' && (video.data ? <VideoRow projectId={projectId} job={video.data} />
          : <p>가장 최근 제작 작업에 내려받을 수 있는 영상이 아직 없어요.</p>)}
        <p className="ax-results-note">최근 제작 작업의 완료본만 표시해요. 전체 영상 이력은 아니에요.</p>
      </section>
      <details className="ax-results-section ax-results-tools">
        <summary>판매 준비서 및 공개 준비 도구</summary>
        <p>판매 준비서 예시는 보관된 결과물이 아니에요.</p>
        <div className="ax-results-actions">
          <button type="button" onClick={() => studio?.navigate('document_preview')}>판매 준비서 예시 보기</button>
          <button type="button" onClick={() => studio?.navigate('document_export')}>내보내기 설정</button>
          <button type="button" onClick={() => studio?.navigate('check')}>공개 준비 점검</button>
          <button type="button" onClick={() => studio?.navigate('share')}>검토용 링크 공유</button>
          <button type="button" onClick={() => studio?.navigate('external')}>외부 판매 링크</button>
          <button type="button" onClick={() => studio?.navigate('marketing_schedule')}>홍보 일정</button>
        </div>
      </details>
    </div>
    {opened && <Suspense fallback={<p role="status">저장본 보기 화면을 준비하는 중이에요.</p>}>
      <SavedDetailView key={opened.id} projectId={projectId} version={opened} onBack={close} onEdit={() => edit(opened.id)} />
    </Suspense>}
  </>;
}

function VideoRow({ projectId, job }: { projectId: number; job: OmniVideoJob }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(false);
  const live = useRef(true);
  const pending = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => { live.current = false; };
  }, []);
  const download = async () => {
    if (pending.current || activeProjectId() !== projectId) return;
    pending.current = true;
    setDownloading(true);
    setError(false);
    try {
      const file = await downloadArchivedVideo(projectId, job);
      if (!live.current || activeProjectId() !== projectId) return;
      const url = URL.createObjectURL(file);
      try { downloadArchiveFile(url, `ax-studio-video-${job.id}.mp4`); }
      finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch { if (live.current) setError(true); }
    finally { pending.current = false; if (live.current) setDownloading(false); }
  };
  return <>
    <ul className="ax-results-rows"><li><span><strong>AI 제작 영상</strong><small>제작 완료 · {job.durationSeconds}초 · MP4</small></span>
      <button type="button" disabled={downloading} onClick={() => { void download(); }}>{downloading ? '내려받는 중…' : 'MP4 다운로드'}</button>
    </li></ul>
    {error && <p className="ax-results-feedback" role="alert">영상을 내려받지 못했어요. 다시 시도해 주세요.</p>}
  </>;
}

export default function ProjectResultsArchive() {
  const studio = useContext(StudioContext);
  const [projects, retryProjects] = useArchiveLoad(0, sortProjects);
  const projectId = activeProjectId();
  const pickerId = useId();
  const selected = projects.status === 'ready' ? projects.data.find(item => item.id === projectId) : undefined;
  return <main className="ax-results-archive" aria-label="결과물 모음">
    <header className="ax-results-title">
      <div><h1>결과물 모음</h1><p>프로젝트에서 저장한 결과물과 완료된 게시 기록을 다시 확인할 수 있어요.</p></div>
      {projects.status === 'ready' && projects.data.length > 0 && <div className="ax-results-picker">
        <label htmlFor={pickerId}>프로젝트</label>
        <select id={pickerId} value={selected ? String(selected.id) : ''} onChange={event => {
          const next = projects.data.find(item => String(item.id) === event.currentTarget.value);
          if (next && next.id !== projectId) studio?.openProject?.(next, 'document');
        }}>
          <option value="" disabled>프로젝트를 선택해 주세요</option>
          {projects.data.map(project => <option key={project.id} value={project.id}>{project.title || '이름 없는 프로젝트'}</option>)}
        </select>
      </div>}
    </header>
    <Feedback status={projects.status} label="프로젝트 목록" retry={retryProjects} />
    {projects.status === 'ready' && !selected && <section className="ax-results-section">
      {projects.data.length ? <p>프로젝트를 선택하면 그 프로젝트의 결과물만 표시해요.</p> : <>
        <h2>아직 프로젝트가 없어요</h2><p>프로젝트를 만든 뒤 결과물을 저장하면 여기에 표시돼요.</p>
        <button type="button" className="ax-results-primary" onClick={() => studio?.newProject?.()}>프로젝트 만들기</button>
      </>}
    </section>}
    {selected && <ResultContent key={selected.id} project={selected} />}
  </main>;
}
