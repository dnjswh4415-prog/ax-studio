import type {DetailDraft} from '../../detailPageApi';
import {campaignLabels} from './detailOptions';
import {failedProductionRoles,productionInventory} from './detailProduction';
export default function DetailProductionStatus({draft,busy,retry}:{draft:DetailDraft;busy:boolean;retry:()=>void}){
  if((draft.result?.engineVersion||0)<16||!draft.result||!draft.planApproved)return null;
  const state=productionInventory(draft.result,draft.approvedRoles);
  const failures=failedProductionRoles(draft);
  return <div className="ax-detail-note" role="status" aria-label="상세페이지 제작 현황">
    <strong>{!state.selected.length?'AI 이미지 없이 원본 사진으로 구성했어요':state.complete?'선택한 AI 이미지 제작 완료':draft.productionStatus?'일부 AI 이미지가 아직 없어요':'원본 사진으로 보는 기획 미리보기'}</strong>
    <p>선택 {state.selected.length}장 · 검수 통과 {state.ready.length}장 · 미포함 {state.missing.length}장</p>
    {draft.result.design?.production?.generatedTarget!==undefined&&<p>순수 AI 광고 목표 {draft.result.design.production.generatedTarget}장 · 기획 {draft.result.design.production.generatedActual}장 · 선택 {state.selected.length}장 · 실제 완료 {state.ready.length}장. 원본 사진 제외. {state.ready.length<draft.result.design.production.generatedTarget?'목표 미달 상태예요.':''}</p>}
    {!!state.missing.length&&<p>미포함: {state.missing.map(role=>campaignLabels[role]).join(', ')}. 해당 컷을 제외한 현재 결과를 보고 있어요.</p>}
    {!!failures.length&&<details className="ax-detail-production-feedback" open>
      <summary>제작 및 검수 참고 사항 ({failures.length}장)</summary>
      <ul>{failures.map(item=><li key={item.role}><strong>{campaignLabels[item.role]}</strong><p>{item.message}</p></li>)}</ul>
      <p>AI 검수는 참고 의견이에요. 실제 상품과 비교한 뒤 필요하면 해당 사진을 다시 제작해 주세요.</p>
    </details>}
    {!!state.missing.length&&draft.result.design?.production?.enhancementVersion==='1.1'&&<p>검수 미통과 컷 자동 재제작 최대 2회 · 컷당 1회 · 추가 크레딧 사용.</p>}
    {!!state.missing.length&&<button type="button" className="ax-detail-secondary" disabled={busy} onClick={retry}>
      미포함 {state.missing.length}장 제작하기 · 크레딧 사용
    </button>}
  </div>;
}
