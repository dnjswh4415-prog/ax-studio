import { useCallback, useEffect, useRef, useState } from 'react';
import { activeProjectId } from '../../workspaceApi';
import { loadDetailVersion, type DetailDraft, type DetailVersion } from '../../detailPageApi';
import { useDetailPreview } from '../detail-page/useDetailPreview';
import DetailPreview from '../detail-page/DetailPreview';
import { archiveDate, downloadArchiveFile } from './archiveData';
import { ArchiveFeedback } from './ArchiveSections';
import { useArchiveLoad } from './useArchiveLoad';

async function getSnapshot(projectId: number, versionId: number) {
  const draft = await loadDetailVersion(projectId, versionId);
  if (!draft?.result || !draft.photos?.length) throw new Error('저장본을 열 수 없어요.');
  return draft;
}

type Props = { projectId: number; version: DetailVersion; onBack: () => void; onEdit: () => void };

export default function SavedDetailView({ projectId, version, onBack, onEdit }: Props) {
  const load = useCallback((id: number) => getSnapshot(id, version.id), [version.id]);
  const [snapshot, retry] = useArchiveLoad(projectId, load);
  const [renderAttempt, setRenderAttempt] = useState(0);
  const backButton = useRef<HTMLButtonElement>(null);
  const title = version.title.trim() || '상품 상세페이지';
  useEffect(() => { backButton.current?.focus(); }, []);

  return <section className="ax-results-section ax-results-snapshot" aria-label="저장본 보기">
    <div className="ax-results-actions"><button type="button" ref={backButton} onClick={onBack}>← 결과물 목록으로</button></div>
    <span className="ax-results-badge">읽기 전용</span>
    <h2>상세페이지를 확인해 주세요</h2>
    <p><strong>{title}</strong> · 저장일 {archiveDate(version.createdAt)} · 버전 #{version.id}</p>
    <p>이 화면에서 보거나 다운로드해도 현재 초안은 바뀌지 않아요.</p>
    <ArchiveFeedback status={snapshot.status} loading="저장본을 불러오는 중이에요." failure="저장본을 불러오지 못했어요. 목록으로 돌아가 다른 저장본을 열 수도 있어요." retry={retry} />
    {snapshot.status === 'ready' && <SnapshotContent key={renderAttempt} draft={snapshot.data} title={title}
      projectId={projectId} version={version} onEdit={onEdit} retryRender={() => setRenderAttempt(value => value + 1)} />}
  </section>;
}

function SnapshotContent({ draft, title, projectId, version, onEdit, retryRender }: {
  draft: DetailDraft; title: string; projectId: number; version: DetailVersion; onEdit: () => void; retryRender: () => void;
}) {
  const [error, setError] = useState('');
  const [confirmEdit, setConfirmEdit] = useState(false);
  // Reuse the versioned renderer, without binding the wizard or its autosave.
  const { pngParts, overview, overviewRatio, widePreview, setOverview, setWidePreview } = useDetailPreview(draft, 5, projectId, title, setError);
  const download = (index: number) => {
    if (activeProjectId() !== projectId || !pngParts[index]) return;
    const safeName = title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 50);
    downloadArchiveFile(pngParts[index], `${safeName}-v${version.id}${pngParts.length > 1 ? `-${index + 1}` : ''}.png`);
  };
  return <>
    <div className="ax-results-actions" aria-label="저장본 작업">
      {pngParts.map((_, index) => <button type="button" className="ax-results-primary" key={index} onClick={() => download(index)}>
        {pngParts.length === 1 ? 'PNG 다운로드' : `PNG ${index + 1} 다운로드`}
      </button>)}
      <button type="button" aria-expanded={confirmEdit} onClick={() => setConfirmEdit(value => !value)}>이 버전으로 이어서 편집</button>
    </div>
    {confirmEdit && <div className="ax-results-feedback ax-results-edit-notice">
      <span>이 저장본을 제작 화면에 불러와요. 이후 편집한 내용은 현재 초안에 저장될 수 있어요.</span>
      <button type="button" onClick={onEdit}>저장본으로 편집 시작</button>
    </div>}
    {error ? <ArchiveFeedback status="error" loading="" failure="저장본 이미지를 미리보기로 만들지 못했어요." retry={retryRender} /> :
      <div className="ax-results-snapshot-preview" data-wide={widePreview}>
        <DetailPreview pngParts={pngParts} overview={overview} overviewRatio={overviewRatio} widePreview={widePreview}
          inlineMedia={null} setOverview={setOverview} setWidePreview={setWidePreview} />
      </div>}
  </>;
}
