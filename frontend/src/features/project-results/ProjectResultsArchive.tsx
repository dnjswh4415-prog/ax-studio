import { lazy, Suspense, useContext, useEffect, useId, useState } from 'react';
import { StudioContext } from '../../interaction';
import { activeProjectId, listAxProjects, type AxProjectSummary } from '../../workspaceApi';
import { listDetailVersions } from '../../detailPageApi';
import DetailPageResultsPanel from '../../components/DetailPageResultsPanel';
import { ArchiveFeedback, ArchiveTools, InstagramResults, VideoResults } from './ArchiveSections';
import { listPostedInstagram, loadLatestSavedVideo } from './archiveData';
import { useArchiveLoad } from './useArchiveLoad';
import { useArchivePreview } from './useArchivePreview';
import './project-results.css';

const SavedDetailView = lazy(() => import('./SavedDetailView'));
const sortProjects = async () => [...await listAxProjects()].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.id - a.id);
const sortVersions = async (projectId: number) => [...await listDetailVersions(projectId)].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
const filters = [ ['all', '전체'], ['detail', '상세페이지'], ['instagram', '인스타그램'], ['video', '영상'] ] as const;
type Filter = typeof filters[number][0];

function ResultContent({ projectId }: { projectId: number }) {
  const studio = useContext(StudioContext);
  const registerCoachWriting = studio?.registerCoachWriting;
  const [filter, setFilter] = useState<Filter>('all');
  const [detail, retryDetail] = useArchiveLoad(projectId, sortVersions);
  const [instagram, retryInstagram] = useArchiveLoad(projectId, listPostedInstagram);
  const [video, retryVideo] = useArchiveLoad(projectId, loadLatestSavedVideo);
  const { openedId, open, close } = useArchivePreview(projectId);
  const versions = detail.status === 'ready' ? detail.data : undefined;
  const posts = instagram.status === 'ready' ? instagram.data : undefined;
  const savedVideo = video.status === 'ready' ? video.data : undefined;
  const counts = { all: undefined, detail: versions?.length, instagram: posts?.length, video: savedVideo === undefined ? undefined : Number(savedVideo !== null) };
  const opened = versions?.find(item => item.id === openedId);

  useEffect(() => {
    if (!versions || !registerCoachWriting) return;
    return registerCoachWriting('document', projectId, {
      detailSavedCount: versions.length,
      detailSavedTitles: versions.slice(0, 10).map(item => item.title + ' (' + item.createdAt.slice(0, 10) + ')').join('\n').slice(0, 900),
    });
  }, [versions, projectId, registerCoachWriting]);

  const edit = (versionId: number) => {
    if (!studio || activeProjectId() !== projectId) return;
    sessionStorage.setItem('ax_detail_page_open_project', String(projectId));
    sessionStorage.setItem('ax_detail_open_version', String(versionId));
    studio.navigate('detail_page');
  };
  return <>
    <div hidden={openedId !== null}>
      <div className="ax-results-filters" role="group" aria-label="결과물 유형">
        {filters.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
          {label}{counts[key] !== undefined && <span className="ax-results-filter-count" aria-label={`${counts[key]}개`}>{counts[key]}</span>}
        </button>)}
      </div>
      <div hidden={filter !== 'all' && filter !== 'detail'}>
        <DetailPageResultsPanel versions={versions} onOpen={(item, button) => open(item.id, button)} onCreate={() => studio?.navigate('detail_page')}>
          <ArchiveFeedback status={detail.status} loading="저장된 상세페이지를 불러오는 중이에요." failure="저장된 상세페이지를 불러오지 못했어요." retry={retryDetail} />
        </DetailPageResultsPanel>
      </div>
      <div hidden={filter !== 'all' && filter !== 'instagram'}><InstagramResults status={instagram.status} items={posts} retry={retryInstagram} /></div>
      <div hidden={filter !== 'all' && filter !== 'video'}><VideoResults status={video.status} job={savedVideo} projectId={projectId} retry={retryVideo} /></div>
      <ArchiveTools navigate={screen => studio?.navigate(screen)} />
    </div>
    {openedId !== null && (opened ? <Suspense fallback={<p role="status">저장본 보기 화면을 준비하는 중이에요.</p>}>
      <SavedDetailView key={opened.id} projectId={projectId} version={opened} onBack={close} onEdit={() => edit(opened.id)} />
    </Suspense> : <section className="ax-results-section" aria-label="저장본 찾기">
      <button type="button" onClick={close}>← 결과물 목록으로</button>
      <ArchiveFeedback status={detail.status} loading="저장본을 찾는 중이에요." failure="상세페이지 목록을 불러오지 못했어요." retry={retryDetail} />
      {versions && <p role="status">이 프로젝트의 목록에 해당 저장본이 없어요.</p>}
    </section>)}
  </>;
}

export default function ProjectResultsArchive() {
  const studio = useContext(StudioContext);
  const [projects, retryProjects] = useArchiveLoad(0, sortProjects);
  const activeId = activeProjectId();
  const pickerId = useId();
  const selected = projects.status === 'ready' ? projects.data.find(item => item.id === activeId) : undefined;
  return <main className="ax-results-archive" aria-label="결과물 모음">
    <header className="ax-results-title">
      <div><h1>결과물 모음</h1><p>저장한 상세페이지, 게시 기록, 최근 제작 영상을 다시 확인해요.</p></div>
      {projects.status === 'ready' && projects.data.length > 0 && <div className="ax-results-picker">
        <label htmlFor={pickerId}>프로젝트</label>
        <select id={pickerId} value={selected ? String(selected.id) : ''} onChange={event => {
          const next = projects.data.find(item => String(item.id) === event.currentTarget.value);
          if (next && next.id !== activeId) studio?.openProject?.(next, 'document');
        }}>
          <option value="" disabled>프로젝트를 선택해 주세요</option>
          {projects.data.map(project => <option key={project.id} value={project.id}>{project.title || '이름 없는 프로젝트'}</option>)}
        </select>
      </div>}
    </header>
    <ArchiveFeedback status={projects.status} loading="프로젝트 목록을 불러오는 중이에요." failure="프로젝트 목록을 불러오지 못했어요." retry={retryProjects} />
    {projects.status === 'ready' && !selected && <section className="ax-results-section">
      {projects.data.length ? <><h2>결과물을 볼 프로젝트를 선택해 주세요</h2><p>선택한 프로젝트의 기록만 표시돼요.</p></> : <>
        <h2>아직 프로젝트가 없어요</h2><p>프로젝트를 만든 뒤 결과물을 저장하면 여기에 표시돼요.</p>
        <button type="button" className="ax-results-primary" onClick={() => studio?.newProject?.()}>프로젝트 만들기</button>
      </>}
    </section>}
    {selected && <ResultContent key={selected.id} projectId={selected.id} />}
  </main>;
}
