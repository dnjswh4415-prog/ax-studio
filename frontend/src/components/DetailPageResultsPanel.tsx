import { useContext, useEffect, useState } from 'react';
import { StudioContext } from '../interaction';
import { activeProjectId } from '../workspaceApi';
import { listDetailVersions, type DetailVersion } from '../detailPageApi';
import '../detail-results.css';

/** Real saved product-page versions on the existing Results collection page. */
export default function DetailPageResultsPanel() {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const [versions, setVersions] = useState<DetailVersion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const registerCoachWriting=studio?.registerCoachWriting;
  useEffect(()=>{
    if(!registerCoachWriting||!projectId||loading||error)return;
    return registerCoachWriting('document',projectId,{
      detailSavedCount:versions.length,
      detailSavedTitles:versions.slice(0,10).map(v=>v.title+' ('+v.createdAt.slice(0,10)+')').join('\n').slice(0,900)
    });
  },[registerCoachWriting,projectId,versions,loading,error]);

  useEffect(() => {
    let alive = true;
    if (!projectId) { setVersions([]); setLoading(false); return; }
    setLoading(true);
    void listDetailVersions(projectId).then(items => {
      if (alive) setVersions(items);
    }).catch(reason => {
      if (alive) setError(reason instanceof Error ? reason.message : '결과물 조회 실패');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [projectId]);

  const open = (id: number) => {
    if (!projectId) return;
    sessionStorage.setItem('ax_detail_page_open_project', String(projectId));
    sessionStorage.setItem('ax_detail_open_version', String(id));
    studio?.navigate('detail_page');
  };

  return <section className="ax-detail-results-panel" aria-label="저장된 상품 상세페이지">
    <div className="ax-detail-results-heading">
      <div><small>DETAIL PAGE</small><h2>상품 상세페이지 결과물</h2></div>
      <button type="button" onClick={() => studio?.navigate('detail_page')}>+ 새 상세페이지 제작</button>
    </div>
    {loading && <p role="status">상세페이지 결과물을 불러오는 중...</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {!loading && !error && versions.length === 0 &&
      <p>아직 저장된 상세페이지가 없어요. 기존 프로젝트 정보를 활용해 첫 번째 결과물을 만들어 보세요.</p>}
    {!loading && !error && versions.length > 0 &&
      <div className="ax-detail-results-list">{versions.map(item =>
        <button type="button" key={item.id} onClick={() => open(item.id)}>
          <span><strong>{item.title}</strong><small>저장일 {item.createdAt.slice(0,10)}</small></span>
          <b>열기 →</b>
        </button>)}</div>}
  </section>;
}
