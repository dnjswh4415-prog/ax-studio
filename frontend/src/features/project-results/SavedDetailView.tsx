import { useEffect, useRef, useState } from 'react';
import { activeProjectId } from '../../workspaceApi';
import { EMPTY_DETAIL_DRAFT, loadDetailVersion, type DetailVersion } from '../../detailPageApi';
import { useDetailPreview } from '../detail-page/useDetailPreview';
import DetailPreview from '../detail-page/DetailPreview';
import { archiveDate, downloadArchiveFile } from './archiveData';
import { useArchiveLoad } from './useArchiveLoad';

async function getSnapshot(projectId: number, versionId: number) {
  const draft = await loadDetailVersion(projectId, versionId);
  if (!draft?.result || !draft.photos?.length) throw new Error('저장본을 열 수 없어요.');
  return draft;
}

export default function SavedDetailView({ projectId, version, onBack, onEdit }: {
  projectId: number; version: DetailVersion; onBack: () => void; onEdit: () => void;
}) {
  // Only a GET of the requested saved version. No load/save of the live draft, no AI.
  const [draft, setDraft] = useState(EMPTY_DETAIL_DRAFT);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmEdit, setConfirmEdit] = useState(false);
  const title = version.title || '상품 상세페이지';
  const backButton = useRef<HTMLButtonElement>(null);
  const { pngParts, overview, overviewRatio, widePreview, setOverview, setWidePreview } = useDetailPreview(draft, 5, projectId, title, setError);
  useEffect(() => { backButton.current?.focus(); }, []);
  useEffect(() => {
    let active = true;
    void getSnapshot(projectId, version.id).then(data => {
      if (active) setDraft(data);
    }).catch(() => { if (active) setError('저장본을 불러오지 못했어요. 삭제되었거나 접근할 수 없는 결과물일 수 있어요.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, version.id, attempt]);
  const download = (index: number) => {
    if (activeProjectId() !== projectId || !pngParts[index]) return;
    const safeName = title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 50);
    downloadArchiveFile(pngParts[index], `${safeName}-v${version.id}${pngParts.length > 1 ? `-${index + 1}` : ''}.png`);
  };
  return <section className="ax-results-section ax-results-snapshot" aria-label="저장본 보기">
    <div className="ax-results-actions"><button type="button" ref={backButton} onClick={onBack}>← 결과물 목록으로</button></div>
    <h2>상세페이지를 확인해 주세요</h2>
    <p><strong>{title}</strong> · 저장일 {archiveDate(version.createdAt)} · 버전 #{version.id}</p>
    <p>저장본 보기와 다운로드는 현재 작업 중인 초안을 변경하지 않아요.</p>
    {loading && <p role="status">저장본을 불러오는 중이에요.</p>}
    {error && <div className="ax-results-feedback" role="alert"><span>{error}</span><button type="button" onClick={() => {
      setDraft(EMPTY_DETAIL_DRAFT); setError(''); setLoading(true); setAttempt(value => value + 1);
    }}>다시 시도</button></div>}
    {!loading && !error && draft.result && <>
      <div className="ax-results-actions" aria-label="저장본 다운로드">
        {pngParts.map((_, index) => <button type="button" key={index} onClick={() => download(index)}>
          {pngParts.length === 1 ? 'PNG 다운로드' : `PNG ${index + 1} 다운로드`}
        </button>)}
        <button type="button" aria-expanded={confirmEdit} onClick={() => setConfirmEdit(value => !value)}>이 버전으로 이어서 편집</button>
      </div>
      {confirmEdit && <div className="ax-results-feedback">
        <span>편집을 시작하면 이 저장본을 작업 화면에 불러와요. 이후 변경 내용은 현재 초안에 저장될 수 있어요.</span>
        <button type="button" onClick={onEdit}>저장본으로 편집 시작</button>
      </div>}
      <DetailPreview pngParts={pngParts} overview={overview} overviewRatio={overviewRatio} widePreview={widePreview}
        inlineMedia={null} setOverview={setOverview} setWidePreview={setWidePreview} />
    </>}
  </section>;
}
