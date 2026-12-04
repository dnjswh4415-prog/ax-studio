import { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { DesignNode, StudioContext, type StudioValues } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { PricingIcon } from '../components/PricingIcon';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { InlineDateCalendar } from '../components/InlineDateCalendar';
import { activeProjectId } from '../workspaceApi';
import { loadSalesPlan, type SalesPlanInputs } from '../salesPlanApi';
import { confirmShippingPlan, loadShippingPlan, saveShippingPlanDraft, ShippingPlanNotFoundError,
  shippingPlanToStudioValues, type ShippingPlanCalculation, type ShippingPlanInputs } from '../shippingPlanApi';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { applyStageConfirmation } from '../workflowEdits';
import '../shipping-figma.css';
import '../feedback-ui.css';

type Phase = 'edit' | 'review' | 'done';
type QtyKey = 'shippingDailyCapacity' | 'shippingBufferDays' | 'shippingPackingDays'
  | 'shippingSampleCount' | 'shippingDefectCount';

const amount = (value: unknown): number => {
  const n = Number(String(value ?? '').replaceAll(',', ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const validDate = (text: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + 'T12:00:00');
  return !Number.isNaN(date.getTime()) &&
    date.getFullYear() === Number(text.slice(0, 4)) &&
    date.getMonth() + 1 === Number(text.slice(5, 7)) &&
    date.getDate() === Number(text.slice(8, 10));
};
const addDays = (text: string, count: number): string => {
  const date = new Date(text + 'T12:00:00');
  date.setDate(date.getDate() + count);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
};
const showDate = (text: string): string => validDate(text)
  ? new Date(text + 'T12:00:00').toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '—';
const countText = (n: number): string => Math.floor(n).toLocaleString('ko-KR');

export default function ShippingPage() {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const values: StudioValues = { shippingSampleCount: '0', shippingDefectCount: '0', ...studio?.values };
  const [phase, setPhase] = useState<Phase>('edit');
  useEffect(() => {
    studio?.setValue('shippingSubstep', phase);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [sales, setSales] = useState<SalesPlanInputs | null>(null);
  const [salesConfirmed, setSalesConfirmed] = useState(false);
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [salesMissing, setSalesMissing] = useState(false);
  const [serverCalc, setServerCalc] = useState<ShippingPlanCalculation | null>(null);

  useEffect(() => {
    if (!projectId) { setSalesLoading(false); return; }
    let active = true;
    setSalesLoading(true); setSalesError(''); setSavedNotice(''); setSalesMissing(false); setSales(null); setSalesConfirmed(false);
    void Promise.allSettled([loadSalesPlan(), loadShippingPlan()]).then(([salesResult, planResult]) => {
      if (!active) return;
      if (salesResult.status === 'fulfilled') {
        // 204 is a valid response for a new project with no sales plan yet.
        const record = salesResult.value;
        setSales(record?.inputs ?? null);
        setSalesConfirmed(record?.status === 'CONFIRMED');
        setSalesMissing(!record);
        if (record?.status !== 'CONFIRMED') {
          studio?.setValue('p4', '');
          studio?.setValue('p5', '');
        }
      } else {
        setSalesError(salesResult.reason instanceof Error ? salesResult.reason.message : '판매 계획 조회 실패');
      }
      if (planResult.status === 'fulfilled') {
        const saved = planResult.value;
        const restored = shippingPlanToStudioValues(saved.inputs);
        // Restore only missing values; DB hydration must never look like a fresh user edit.
        studio?.hydratePageValues(restored);
        setServerCalc(saved.calculation);
        if (saved.salesPlanChanged || !saved.salesPlanConfirmed) {
          setPhase('edit');
          studio?.setValue('p5', '');
          if (saved.salesPlanConfirmed && saved.salesPlanChanged)
            setSavedNotice('판매 계획이 변경되었어요. 현재 제작 수량·예상 판매 수량·배송비 기준으로 일정을 다시 확인하면 됩니다.');
        } else if (saved.status === 'CONFIRMED') {
          setPhase('edit'); // editable revisit, even when this row is confirmed
          // Respect the snapshot's invalidation state; don't revive an old completion.
        } else {
          setPhase('edit');
        }
      } else if (planResult.reason instanceof ShippingPlanNotFoundError) {
        studio?.hydratePageValues({shippingSampleCount:'0',shippingDefectCount:'0'});
        setPhase('edit');
        studio?.setValue('p5', '');
      } else {
        setSavedNotice(planResult.reason instanceof Error ? planResult.reason.message : '제작·배송 계획을 불러오지 못했어요.');
      }
    }).finally(() => { if (active) setSalesLoading(false); });
    return () => { active = false; };
  }, [projectId, reloadKey]);

  const quantity = sales?.productionQuantity ?? amount(values.productionQuantity);
  const expected = sales?.expectedSales ?? amount(values.expectedSales);
  const shippingCost = sales?.shippingCost ?? amount(values.shippingCost);
  const hasSales = Boolean(sales);
  const capacity = amount(values.shippingDailyCapacity);
  const bufferDays = amount(values.shippingBufferDays);
  const packingDays = amount(values.shippingPackingDays);
  const samples = amount(values.shippingSampleCount);
  const defects = amount(values.shippingDefectCount);
  const method = String(values.productionMethod || '직접 제작');
  const previousStart = String(values.startMonth || '');
  const startDate = String(values.shippingStartDate || (validDate(previousStart) ? previousStart : ''));
  const days = capacity > 0 ? Math.ceil(quantity / capacity) : 0;
  const prodDays = days + bufferDays;
  const available = Math.max(0, quantity - samples - defects);
  const endDate = validDate(startDate) && capacity > 0 ? addDays(startDate, prodDays) : '';
  // 저장 후 확인 화면에는 Java 백엔드 계산 결과를 우선 적용합니다.
  const authoritativeEndDate = serverCalc?.productionEndDate || endDate;
  const shipDate = endDate ? addDays(endDate, packingDays) : '';
  const authoritativeShipDate = serverCalc?.estimatedShippingDate || shipDate;
  const inputKeys: QtyKey[] = ['shippingDailyCapacity', 'shippingBufferDays',
    'shippingPackingDays', 'shippingSampleCount', 'shippingDefectCount'];
  const filledNumbers = inputKeys.filter(key => String(values[key] ?? '').trim() !== '').length;
  const completedCount = Number(hasSales && quantity > 0) + filledNumbers + Number(validDate(startDate))
    + Number(hasSales);
  const numberLabels: Record<QtyKey,string> = {shippingDailyCapacity:'하루 제작 가능 수량',shippingBufferDays:'여유 기간',shippingPackingDays:'발송 준비 기간',shippingSampleCount:'샘플·촬영용 수량',shippingDefectCount:'불량 대비 여유 수량'};
  const invalidNumbers = inputKeys.filter(key => {
    const raw=String(values[key]??'').replaceAll(',','').trim();
    const number=Number(raw);
    const min=key==='shippingDailyCapacity'?1:0;
    const max=key==='shippingBufferDays'||key==='shippingPackingDays'?3650:1000000;
    return !/^\d+$/.test(raw)||!Number.isInteger(number)||number<min||number>max;
  });
  const valid = quantity > 0 && validDate(startDate) && invalidNumbers.length === 0 &&
    available >= expected && samples + defects <= quantity && hasSales;
  const canReview = valid && salesConfirmed && !salesLoading && !salesError;
  const filled = (key:QtyKey) => !invalidNumbers.includes(key);
  const cardClass = (complete:boolean) => 'ax-ship-card'+(complete?' ax-feedback-complete':'');

  const inputIssues = [
    ...(!validDate(startDate)?['제작 시작일을 선택해 주세요.']:[]),
    ...invalidNumbers.map(key => numberLabels[key]+' : '+(key==='shippingDailyCapacity'?'1~1,000,000개':key==='shippingBufferDays'||key==='shippingPackingDays'?'0~3,650일':'0~1,000,000개')+' 사이의 정수를 입력해 주세요.'),
    ...(hasSales&&quantity<=0?['판매 계획의 제작 수량을 1개 이상으로 수정해 주세요.']:[]),
    ...(hasSales&&samples+defects>quantity?['샘플·불량 대비 합계 '+countText(samples+defects)+'개가 제작 수량 '+countText(quantity)+'개를 초과해요.']:[]),
    ...(hasSales&&available<expected&&samples+defects<=quantity?['판매 가능 '+countText(available)+'개가 예상 판매 '+countText(expected)+'개보다 '+countText(expected-available)+'개 부족해요. 샘플·불량 대비 수량 또는 판매 계획을 조정해 주세요.']:[]),
  ];
  const salesBlocker = salesLoading ? '' : !projectId ? '먼저 프로젝트를 선택해 주세요.' : salesError
    ? '판매 계획을 조회하지 못했어요. 다시 조회해 주세요.' : salesMissing
    ? '3단계 판매 계획이 서버에 저장되어 있지 않아요. 판매 계획을 저장하고 확정해 주세요.'
    : !salesConfirmed ? '3단계 판매 계획이 임시저장 상태예요. 판매 계획 화면에서 최종 확정한 뒤 돌아와 주세요.' : '';
  const blocked = Boolean(salesBlocker || inputIssues.length);


  const set = (key: string, value: string) => {
    studio?.setValue(key, value);
    if (values.p5 === '완료') studio?.setValue('p5', '');
    setError('');
    setSavedNotice('');
    setServerCalc(null);
    if (phase !== 'edit') setPhase('edit');
  };
  const changeQty = (key: QtyKey, value: string) => set(key, value.replace(/\D/g, '').slice(0, 7));
  const qtyInput = (key: QtyKey, unit: string) => (
    <div className="ax-ship-input-wrap">
      <input inputMode="numeric" type="text" placeholder="0" value={String(values[key] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
        onChange={event => changeQty(key, event.target.value)} />
      <div className="ax-ship-stepper">
        <button type="button" onClick={() => changeQty(key, String(Math.max(0, amount(values[key]) - 1)))} aria-label="1 감소">−</button>
        <button type="button" onClick={() => changeQty(key, String(amount(values[key]) + 1))} aria-label="1 증가">+</button>
      </div>
      <span className="ax-ship-unit">{unit}</span>
    </div>
  );
  const stat = (title: string, value: string) => (
    <div className="ax-ship-stat" key={title}><span>{title}</span><strong>{value}</strong></div>
  );
  const payload = (): ShippingPlanInputs => ({
    productionMethod: method === '제작 업체' ? '제작 업체' : '직접 제작',
    productionStartDate: startDate,
    dailyCapacity: capacity,
    bufferDays,
    packingDays,
    sampleQuantity: samples,
    defectQuantity: defects,
  });

  const review = async () => {
    if (!canReview || working) return;
    setWorking(true);
    setError('');
    try {
      const saved = await saveShippingPlanDraft(payload());
      setServerCalc(saved.calculation);
      setPhase('review');
      studio?.setValue('p5', '');
    } catch (e) {
      setError(e instanceof Error ? e.message : '제작·배송 정보를 저장하지 못했습니다.');
    } finally { setWorking(false); }
  };

  const commit = async () => {
    if (!canReview || !studio || working) return;
    setWorking(true);
    setError('');
    try {
      const confirmed = await confirmShippingPlan();
      setServerCalc(confirmed.calculation);
      const newValues = {
        ...studio.values, shippingStartDate: startDate,
        shippingDailyCapacity: String(capacity), shippingBufferDays: String(bufferDays),
        shippingPackingDays: String(packingDays), shippingSampleCount: String(samples),
        shippingDefectCount: String(defects), productionMethod: method,
        productionCapacity: String(capacity),
        productionSchedule: '제작 ' + confirmed.calculation.productionQuantity + '개, 작업 ' + confirmed.calculation.workingDays + '일, 여유 ' + bufferDays + '일',
        fulfillmentSchedule: showDate(confirmed.calculation.productionEndDate) + ' 제작 완료, ' + showDate(confirmed.calculation.estimatedShippingDate) + ' 출고',
        initialInventory: String(confirmed.calculation.availableQuantity),
        shippingPolicy: '건당 배송비 ' + countText(confirmed.calculation.shippingCost) + '원',
        shippingEstimatedDate: confirmed.calculation.estimatedShippingDate, p5: '완료',
      };
      // 전용 제작·배송 테이블 확정을 기준으로 삼고 공통 스냅샷은 화면 복원용으로 갱신합니다.
      try {
        await saveAxDraft('shipping', projectValues(applyStageConfirmation(newValues, 'shipping')));
      } catch {
        setSavedNotice('제작·배송 전용 DB 확정은 완료됐지만 작업 화면 임시저장에 실패했습니다.');
      }
      for (const key of ['productionCapacity', 'productionSchedule', 'fulfillmentSchedule',
        'initialInventory', 'shippingPolicy', 'shippingEstimatedDate']) {
        studio.setValue(key, String(newValues[key as keyof typeof newValues]));
      }
      studio.setValue('p5', '완료');
      setConfirmOpen(false);
      setPhase('done');
      studio.notice('제작·배송 계획이 저장되었습니다.');
    } catch (e) {
      setError(e instanceof Error ? e.message : '제작·배송 계획 저장 실패');
      setConfirmOpen(false);
    } finally { setWorking(false); }
  };

  return (
    <DesignNode className="ax-c617493620" data-name="4단계 제작·배송 / Figma 교체">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <div className="ax-ship-page">
              <header className="ax-ship-heading">
                <span className="ax-ship-overline">4단계 · 제작·배송 / {phase === 'edit' ? '정보 입력' : phase === 'review' ? '일정 확인' : '확정 완료'}</span>
                <h1>{phase === 'edit' ? '제작과 배송 조건을 입력해요' :
                  phase === 'review' ? '출고 일정을 확인해요' : '제작·배송 계획을 확정했어요'}</h1>
                <p>{phase === 'edit' ? '판매 계획에서 가져온 값은 잠겨 있어요. 나머지를 입력하면 출고일이 계산돼요.'
                  : phase === 'review' ? '입력한 조건으로 계산한 예상 일정이에요. 맞으면 확정해 주세요.'
                    : '판매 계획과 제작·배송 계획을 모두 정했어요. 언제든 다시 열어 수정할 수 있어요.'}</p>
              </header>

              {phase === 'edit' && <>
                <div className="ax-ship-columns">
                  <div className="ax-ship-input-grid">
                    <section className={cardClass(hasSales&&quantity>0&&filled('shippingDailyCapacity')&&capacity>0)}>
                      <h2><PricingIcon kind="factory" />제작 <span className="ax-ship-toggle">
                        {['직접 제작', '제작 업체'].map(option =>
                          <button type="button" key={option} className={method === option ? 'selected' : ''}
                            onClick={() => set('productionMethod', option)}>{option}</button>)}
                      </span></h2>
                      <label className="ax-ship-label">제작 수량 ⓘ</label>
                      <div className="ax-ship-locked"><strong>{quantity ? countText(quantity) : '—'}</strong><small><PricingIcon kind="lock" />판매 계획</small></div>
                      <p className="ax-ship-help">판매 계획에서 가져왔어요</p>
                      <label className="ax-ship-label">하루 제작 가능 수량 ⓘ</label>
                      {qtyInput('shippingDailyCapacity', '개/일')}
                      <p className={capacity > 0 ? 'ax-ship-good' : 'ax-ship-error'}>
                        {capacity > 0 ? countText(quantity) + '개 ÷ ' + countText(capacity) + '개 = 작업 ' + days + '일'
                          : '1개 이상이어야 일정을 계산할 수 있어요'}
                      </p>
                    </section>
                    <section className={cardClass(validDate(startDate)&&filled('shippingBufferDays'))}>
                      <h2><PricingIcon kind="calendar" />일정</h2>
                      <label className="ax-ship-label" htmlFor="ax-ship-start-date">제작 시작일 ⓘ</label>
                      <InlineDateCalendar id="ax-ship-start-date" value={startDate}
                        onChange={date => set('shippingStartDate', date)} />
                      <p className="ax-ship-help">제작을 시작할 날짜를 선택해주세요</p>
                      <label className="ax-ship-label">여유 기간 ⓘ</label>
                      {qtyInput('shippingBufferDays', '일')}
                      <p className="ax-ship-help">재료 수급이나 불량에 대비한 시간이에요</p>
                    </section>
                    <section className={cardClass(filled('shippingPackingDays')&&hasSales)}>
                      <h2><PricingIcon kind="delivery" />배송</h2>
                      <label className="ax-ship-label">발송 준비 기간 ⓘ</label>
                      {qtyInput('shippingPackingDays', '일')}
                      <p className="ax-ship-help">검수 → 포장 → 출고까지 걸리는 시간</p>
                      <label className="ax-ship-label">건당 배송비 ⓘ</label>
                      <div className="ax-ship-locked"><strong>{hasSales ? countText(shippingCost) : '—'}</strong><small><PricingIcon kind="lock" />판매 계획</small></div>
                      <p className="ax-ship-help">판매 계획에서 가져왔어요</p>
                    </section>
                    <section className={cardClass(hasSales&&filled('shippingSampleCount')&&filled('shippingDefectCount')&&samples+defects<=quantity&&available>=expected)}>
                      <h2><PricingIcon kind="inventory" />재고</h2>
                      <label className="ax-ship-label">샘플·촬영용 수량 ⓘ</label>
                      {qtyInput('shippingSampleCount', '개')}
                      <p className="ax-ship-help">판매하지 않고 남겨 두는 수량</p>
                      <label className="ax-ship-label">불량 대비 여유 수량 ⓘ</label>
                      {qtyInput('shippingDefectCount', '개')}
                      <p className={available < expected ? 'ax-ship-error' : 'ax-ship-good'}>
                        판매 가능 수량 {countText(available)}개
                      </p>
                    </section>
                  </div>
                  <aside className="ax-ship-side">
                    <h2><PricingIcon kind="calendar" />예상 일정</h2>
                    <span>출고 예정일</span>
                    <strong className="ax-ship-date">{showDate(shipDate)}</strong>
                    <p>{shipDate ? '제작 ' + prodDays + '일 + 출고 준비 ' + packingDays + '일'
                      : '시작일과 하루 제작 수량을 확인해주세요'}</p>
                    <div className="ax-ship-bar"><span style={{ width: prodDays + packingDays > 0
                      ? (prodDays / (prodDays + packingDays) * 100) + '%' : '0%' }} /></div>
                    <div className="ax-ship-side-values">
                      {stat('제작 시작', showDate(startDate))}
                      {stat('제작 완료', showDate(endDate))}
                      {stat('제작 수량', quantity ? countText(quantity) + '개' : '—')}
                      {stat('판매 가능', countText(available) + '개')}
                    </div>
                    <div className="ax-ship-tip">ⓘ 출고일은 입력한 조건으로 계산한 예상 일정이에요.</div>
                  </aside>
                </div>
                {salesLoading && <p className="ax-ship-message" role="status">판매 계획을 불러오는 중...</p>}
                {!salesLoading && blocked && <section className="ax-ship-blockers" role="status">
                  <strong>{valid ? '입력 완료 · 다음 단계 진행 조건 확인 필요' : '일정 확인 전에 수정할 항목'}</strong>
                  {salesBlocker && <p>{salesBlocker}</p>}
                  {salesError && <><p className="ax-ship-message">{salesError}</p><button type="button" className="ax-ship-plain" onClick={()=>setReloadKey(key=>key+1)}>판매 계획 다시 조회</button></>}
                  {inputIssues.length>0 && <ul>{inputIssues.map(issue=><li key={issue}>{issue}</li>)}</ul>}
                  {!salesError && salesBlocker && projectId && <button type="button" className="ax-ship-plain" onClick={()=>studio?.navigate('pricing')}>판매 계획 확정하러 가기 →</button>}
                </section>}
                {savedNotice && <p className="ax-ship-message" role="status">{savedNotice}</p>}
                <footer className="ax-ship-actions">
                  <button type="button" className="ax-ship-plain" onClick={() => studio?.navigate('pricing')}>판매 계획 보기</button>
                  <div><span className={canReview ? 'ax-ship-good' : 'ax-ship-message'}>{canReview ? '8 / 8칸 입력 완료 · 진행 가능' : String(completedCount) + ' / 8칸 입력 · '+(salesLoading?'판매 계획 확인 중':'진행 조건 확인 필요')}</span>
                    <button type="button" className="ax-ship-primary" disabled={!canReview || salesLoading || working}
                      onClick={() => { void review(); }}>{working ? '저장 중...' : '일정 확인하기 →'}</button></div>
                </footer>
              </>}

              {phase === 'review' && <>
                <div className="ax-ship-review">
                  <h2><PricingIcon kind="calendar" />예상 출고 일정</h2>
                  <div className="ax-ship-review-date"><strong>{showDate(authoritativeShipDate)}</strong><span>출고 예정</span></div>
                  <div className="ax-ship-timeline-legend">
                    <span>작업 {days}일</span><span>여유 {bufferDays}일</span><span>출고 준비 {packingDays}일</span>
                  </div>
                  <div className="ax-ship-timeline">
                    <span style={{ flex: days || 1 }} /><span style={{ flex: bufferDays || .1 }} />
                    <span style={{ flex: packingDays || .1 }} />
                  </div>
                  <div className="ax-ship-date-row">
                    <span>{showDate(startDate)}<small>제작 시작</small></span>
                    <span>{showDate(authoritativeEndDate)}<small>제작 완료</small></span>
                    <span>{showDate(authoritativeShipDate)}<small>출고</small></span>
                  </div>
                  <div className="ax-ship-review-grid">
                    <section><h3><PricingIcon kind="factory" />제작</h3>{stat('제작 수량', countText(quantity) + '개')}{stat('하루 제작', countText(capacity) + '개')}</section>
                    <section><h3><PricingIcon kind="inventory" />재고</h3>{stat('판매 가능', countText(available) + '개')}{stat('예상 판매', countText(expected) + '개 ✓')}</section>
                    <section><h3><PricingIcon kind="delivery" />배송</h3>{stat('발송 준비', countText(packingDays) + '일')}{stat('건당 배송비', countText(shippingCost) + '원')}</section>
                  </div>
                  <p className="ax-ship-tip">ⓘ 제작이 늦어지면 출고일도 함께 밀려요. 확정한 뒤에도 일정은 수정할 수 있어요.</p>
                </div>
                <footer className="ax-ship-actions">
                  <button type="button" className="ax-ship-plain" onClick={() => setPhase('edit')}>제작 정보 수정</button>
                  <button type="button" className="ax-ship-primary" disabled={!canReview} onClick={() => setConfirmOpen(true)}>
                    제작·배송 계획 확정하기 →
                  </button>
                </footer>
              </>}

              {phase === 'done' && <>
                <div className="ax-ship-done">
                  <span className="ax-ship-done-check">✓</span>
                  <h2>제작·배송 계획을 확정했어요</h2>
                  <p>판매 계획과 제작·배송 계획을 모두 정했어요. 언제든 다시 열어 수정할 수 있어요.</p>
                  <div className="ax-ship-done-stats">
                    <div><span>출고 예정</span><strong>{showDate(authoritativeShipDate || String(values.shippingEstimatedDate ?? ''))}</strong></div>
                    <div><span>판매 가능</span><strong>{countText(available)}개</strong></div>
                    <div><span>건당 배송비</span><strong>{countText(shippingCost)}원</strong></div>
                  </div>
                </div>
                <footer className="ax-ship-actions">
                  <button type="button" className="ax-ship-plain" onClick={() => setPhase('review')}>확정 내용 다시 보기</button>
                  <button type="button" className="ax-ship-primary"
                    onClick={() => studio?.navigate('sns_channel', { p5: '완료' })}>다음 단계: 홍보 및 SNS →</button>
                </footer>
                <button type="button" className="ax-ship-revise" onClick={() => setPhase('edit')}>제작·배송 정보 수정하기</button>
              </>}
              {error && <p className="ax-ship-warning" role="alert">{error}</p>}
            </div>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="shipping" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="shipping" />
      {confirmOpen && createPortal(
        <div className="ax-ship-modal-bg" onMouseDown={() => setConfirmOpen(false)}>
          <section role="dialog" aria-modal="true" aria-label="제작 배송 계획 확정" className="ax-ship-modal"
            onMouseDown={event => event.stopPropagation()}>
            <h2>제작·배송 계획을 확정할까요?</h2>
            <p>확정하면 이 일정과 수량으로 제작·배송을 준비해요. 나중에 수정하면 출고일이 달라질 수 있어요.</p>
            <div className="ax-ship-modal-stats">
              {stat('제작 시작', showDate(startDate))}
              {stat('출고 예정', showDate(authoritativeShipDate))}
              {stat('판매 가능 수량', countText(available) + '개')}
            </div>
            <div className="ax-ship-modal-actions">
              <button type="button" className="ax-ship-plain" disabled={working} onClick={() => setConfirmOpen(false)}>다시 확인</button>
              <button type="button" className="ax-ship-primary" disabled={working} onClick={() => { void commit(); }}>
                {working ? '저장 중...' : '확정하기'}
              </button>
            </div>
          </section>
        </div>, document.body,
      )}
    </DesignNode>
  );
}
