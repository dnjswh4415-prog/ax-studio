import type { ReactNode, MouseEvent } from 'react';
import type { DetailVersion } from '../detailPageApi';
import { archiveDate } from '../features/project-results/archiveData';
import '../detail-results.css';

type Props = {
  versions?: DetailVersion[];
  children?: ReactNode;
  onOpen: (version: DetailVersion, button: HTMLButtonElement) => void;
  onCreate: () => void;
};

export default function DetailPageResultsPanel({ versions, children, onOpen, onCreate }: Props) {
  return <section className="ax-detail-results-panel" aria-label="저장된 상품 상세페이지">
    <div className="ax-detail-results-heading">
      <div><h2>상품 상세페이지 결과물</h2></div>
      <button type="button" onClick={onCreate}>상세페이지 제작하기</button>
    </div>
    {children}
    {versions?.length === 0 && <p>아직 저장된 상세페이지가 없어요. 제작 화면에서 결과물 모음에 저장하면 여기에 표시돼요.</p>}
    {!!versions?.length && <div className="ax-detail-results-list">{versions.map(item =>
      <button type="button" key={item.id} onClick={(event: MouseEvent<HTMLButtonElement>) => onOpen(item, event.currentTarget)}>
        <span><strong>{item.title || '상품 상세페이지'}</strong><small>저장일 {archiveDate(item.createdAt)} · 버전 #{item.id}</small></span>
        <b>저장본 보기 →</b>
      </button>)}</div>}
  </section>;
}
