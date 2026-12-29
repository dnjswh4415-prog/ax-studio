import { useEffect, useRef, useState } from 'react';
import type { InstagramPublication } from '../../instagramAutomationApi';
import type { OmniVideoJob } from '../../omniVideoApi';
import { activeProjectId } from '../../workspaceApi';
import { archiveDate, downloadArchivedVideo, downloadArchiveFile, instagramPostUrl } from './archiveData';

type LoadStatus = 'loading' | 'ready' | 'error';

export function ArchiveFeedback({ status, loading, failure, retry }: {
  status: LoadStatus; loading: string; failure: string; retry: () => void;
}) {
  if (status === 'loading') return <p className="ax-results-feedback" role="status">{loading}</p>;
  return status === 'error' ? <div className="ax-results-feedback" role="alert">
    <span>{failure}</span><button type="button" onClick={retry}>다시 시도</button>
  </div> : null;
}

export function InstagramResults({ status, items, retry }: { status: LoadStatus; items?: InstagramPublication[]; retry: () => void }) {
  return <section className="ax-results-section" aria-label="인스타그램 게시 기록">
    <h2>인스타그램 게시 기록</h2>
    <p>게시가 완료된 기록만 표시해요.</p>
    <ArchiveFeedback status={status} loading="인스타그램 게시 기록을 불러오는 중이에요." failure="인스타그램 게시 기록을 불러오지 못했어요." retry={retry} />
    {items && (items.length ? <ul className="ax-results-rows">{items.map(item => {
      const link = instagramPostUrl(item.permalink);
      return <li key={item.id}>
        <span><strong>{item.mediaType === 'REELS' ? '인스타그램 릴스' : '인스타그램 게시물'}</strong><small>기록일 {archiveDate(item.createdAt)} · 게시 완료</small></span>
        {link ? <a href={link} target="_blank" rel="noopener noreferrer">게시물 보기 (새 창)</a> : <small>게시 링크가 없어요</small>}
      </li>;
    })}</ul> : <p className="ax-results-empty">게시가 완료된 인스타그램 기록이 아직 없어요.</p>)}
  </section>;
}

export function VideoResults({ status, job, projectId, retry }: { status: LoadStatus; job?: OmniVideoJob | null; projectId: number; retry: () => void }) {
  return <section className="ax-results-section" aria-label="최근 제작 영상">
    <h2>최근 제작 영상</h2>
    <p>가장 최근 제작 작업의 완료본을 보여드려요. 전체 영상 이력은 아니에요.</p>
    <ArchiveFeedback status={status} loading="최근 제작 영상을 불러오는 중이에요." failure="최근 제작 영상을 불러오지 못했어요." retry={retry} />
    {status === 'ready' && (job ? <VideoRow projectId={projectId} job={job} />
      : <p className="ax-results-empty">가장 최근 작업에 내려받을 수 있는 영상이 없어요.</p>)}
  </section>;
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
    {downloading && <p className="ax-results-note" role="status">영상 파일을 불러오고 있어요.</p>}
    {error && <p className="ax-results-feedback" role="alert">영상을 내려받지 못했어요. 다시 시도해 주세요.</p>}
  </>;
}

const tools = [
  ['document_preview', '판매 준비서 예시 보기'], ['document_export', '내보내기 안내'],
  ['check', '공개 준비 점검'], ['share', '검토용 링크 공유'],
  ['external', '외부 판매 링크'], ['marketing_schedule', '홍보 일정'],
] as const;

export function ArchiveTools({ navigate }: { navigate: (screen: string) => void }) {
  return <details className="ax-results-section ax-results-tools">
    <summary>판매 준비서 및 공개 준비 도구</summary>
    <p>판매 준비서 예시는 프로젝트에 저장된 결과물이 아니에요.</p>
    <div className="ax-results-actions">{tools.map(([screen, label]) =>
      <button key={screen} type="button" onClick={() => navigate(screen)}>{label}</button>)}</div>
  </details>;
}
