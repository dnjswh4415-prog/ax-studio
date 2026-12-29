import { useId, useState, type ReactNode } from 'react';
import type { DetailVersion } from '../detailPageApi';
import { archiveDate } from '../features/project-results/archiveData';
import '../detail-results.css';

type Props = {
  versions?: DetailVersion[];
  children?: ReactNode;
  onOpen: (version: DetailVersion, button: HTMLButtonElement) => void;
  onCreate: () => void;
};

const titleOf = (item: DetailVersion) => item.title.trim() || '상품 상세페이지';

export default function DetailPageResultsPanel({ versions, children, onOpen, onCreate }: Props) {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const filter = query.trim().toLocaleLowerCase('ko-KR');
  const visible = (versions ?? []).filter(item => titleOf(item).toLocaleLowerCase('ko-KR').includes(filter));
  const hasVersions = (versions?.length ?? 0) > 0;
  return <section className="ax-detail-results-panel" aria-label="저장된 상품 상세페이지">
    <div className="ax-detail-results-heading">
      <div><h2>상품 상세페이지 결과물</h2><p>저장한 버전을 확인하고 PNG로 내려받을 수 있어요.</p></div>
      {versions && <button type="button" onClick={onCreate}>상세페이지 제작하기</button>}
    </div>
    {children}
    {versions?.length === 0 && <p className="ax-results-empty">아직 저장된 상세페이지가 없어요. 제작 화면에서 결과물 모음에 저장하면 여기에 표시돼요.</p>}
    {hasVersions && <>
      <div className="ax-results-search">
        <label htmlFor={searchId}>저장본 제목 검색</label>
        <div><input id={searchId} type="search" value={query} placeholder="저장본 제목 입력" onChange={event => setQuery(event.currentTarget.value)} />
          {query && <button type="button" onClick={() => { setQuery(''); document.getElementById(searchId)?.focus(); }}>검색 지우기</button>}</div>
        {filter && <span className="ax-results-note" role="status">검색 결과 {visible.length}개</span>}
      </div>
      {visible.length ? <ul className="ax-detail-results-list">{visible.map(item =>
        <li key={item.id}><button type="button" onClick={event => onOpen(item, event.currentTarget)}>
          <span><strong>{titleOf(item)}</strong><small>저장일 {archiveDate(item.createdAt)} · 버전 #{item.id}</small></span>
          <span className="ax-results-row-action">
            {item.id === versions?.[0]?.id && versions.length > 1 && <em className="ax-results-badge">최신</em>}
            <b>저장본 보기 <span aria-hidden="true">→</span></b>
          </span>
        </button></li>)}</ul> : <p className="ax-results-empty">일치하는 제목이 없어요. 다른 검색어로 찾아보세요.</p>}
    </>}
  </section>;
}
