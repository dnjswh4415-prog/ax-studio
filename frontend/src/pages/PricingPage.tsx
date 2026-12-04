import { useContext, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { PricingIcon } from '../components/PricingIcon';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { activeProjectId } from '../workspaceApi';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { applyStageConfirmation } from '../workflowEdits';
import { calculatePricing } from '../pricing';
import {
  loadSalesPlan, saveSalesPlanDraft, previewSalesPlan, confirmSalesPlan,
  salesPlanToStudioValues,
  type SalesPlanInputs, type SalesPlanCalculation,
} from '../salesPlanApi';
import '../pricing-figma.css';
import '../feedback-ui.css';

type PriceField = keyof SalesPlanInputs;
type Section = 'input' | 'analysis' | 'confirm' | 'done';
type ShippingOption = '무료배송' | '일부 부담' | '고객 부담';
const priceFields: PriceField[] = [
  'unitCost', 'productionQuantity', 'expectedSales', 'unitPrice',
  'shippingCost', 'shippingCharged', 'fixedCost', 'salesFeePercent',
];
const labels: Record<PriceField, string> = {
  unitCost: '개당 상품 원가', productionQuantity: '제작 수량',
  expectedSales: '예상 판매 수량', unitPrice: '개당 판매 가격',
  shippingCost: '건당 실제 배송비', shippingCharged: '고객에게 받는 배송비',
  fixedCost: '초기 고정비', salesFeePercent: '판매 수수료',
};
const maxValues: Record<PriceField, number> = {
  unitCost: 1_000_000_000, productionQuantity: 1_000_000,
  expectedSales: 1_000_000, unitPrice: 1_000_000_000,
  shippingCost: 1_000_000_000, shippingCharged: 1_000_000_000,
  fixedCost: 1_000_000_000, salesFeePercent: 100,
};
const money = (number: number) => Math.round(number).toLocaleString('ko-KR') + '원';
const count = (number: number) => Math.round(number).toLocaleString('ko-KR') + '개';
const numeric = (raw: unknown) => Number(String(raw ?? '').replaceAll(',', ''));
const n = (raw: unknown) => Number.isFinite(numeric(raw)) ? numeric(raw) : 0;
const min0 = (value: number) => Math.max(0, value);
const titles: Record<Section, string> = {
  input: '판매에 필요한 정보를 입력해요',
  analysis: '예상 손익을 확인해요',
  confirm: '판매 계획을 확정해요',
  done: '판매 계획을 확정했어요',
};
const descriptions: Record<Section, string> = {
  input: '입력하는 대로 오른쪽에서 예상 손익이 바로 계산돼요.',
  analysis: '입력한 조건으로 계산한 결과예요. 수량이 달라지면 손익이 어떻게 바뀌는지 볼 수 있어요.',
  confirm: '아래 내용으로 다음 단계를 진행해요. 계획을 수정하려면 다시 확인해주세요.',
  done: '다음은 제작·배송 준비예요. 확정한 수량과 비용을 바탕으로 이어서 진행할 수 있어요.',
};

export default function PricingPage() {
  const studio = useContext(StudioContext);
  const projectId = activeProjectId();
  const [section, setSection] = useState<Section>('input');
  useEffect(() => {
    studio?.setValue('pricingSubstep', section);
    // Only when a real substep changes; do not re-run after unrelated form edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);
  const [loaded, setLoaded] = useState(false);
  const [working, setWorking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [official, setOfficial] = useState<SalesPlanCalculation | null>(null);
  const [shippingOption, setShippingOption] = useState<ShippingOption>('일부 부담');
  const [feeNone, setFeeNone] = useState(false);

  const values = studio?.values || {};
  const fieldComplete = (field: PriceField) => {
    const value = String(values[field] ?? '').trim();
    return value !== '' && Number.isFinite(numeric(value)) &&
      numeric(value) >= 0 && numeric(value) <= maxValues[field] &&
      (field === 'salesFeePercent' ? /^\d{1,3}(?:\.\d{1,2})?$/.test(value) : Number.isInteger(numeric(value))) &&
      (!['productionQuantity','unitPrice'].includes(field) || numeric(value)>0);
  };
  const allFilled = priceFields.every(fieldComplete);
  const pairClass = (a:PriceField,b:PriceField) => 'ax-p4-panel'+(fieldComplete(a)&&fieldComplete(b)&&
    !(a==='unitPrice'&&fieldComplete('productionQuantity')&&numeric(values.expectedSales)>numeric(values.productionQuantity))?' ax-feedback-complete':'');
  const input = useMemo((): SalesPlanInputs => Object.fromEntries(
    priceFields.map(field => [field, min0(n(values[field]))]),
  ) as unknown as SalesPlanInputs, [
    values.unitCost, values.productionQuantity, values.expectedSales,
    values.unitPrice, values.shippingCost, values.shippingCharged,
    values.fixedCost, values.salesFeePercent,
  ]);
  const exceedsProduction = fieldComplete('expectedSales') && fieldComplete('productionQuantity') && input.expectedSales > input.productionQuantity;
  const valid = allFilled && !exceedsProduction && input.productionQuantity > 0 && input.unitPrice > 0 &&
    Number.isInteger(input.productionQuantity) && Number.isInteger(input.expectedSales) &&
    Number.isInteger(input.unitCost) && Number.isInteger(input.unitPrice) &&
    Number.isInteger(input.shippingCost) && Number.isInteger(input.shippingCharged) &&
    Number.isInteger(input.fixedCost);
  // 화면에서 즉시 보여주는 값: 백엔드와 동일한 비용 가정.
  const preview = valid ? calculatePricing(values) : null;
  const calc = official || preview;
  const countFilled = priceFields.filter(fieldComplete).length;
  const invalidFields=priceFields.filter(field=>!fieldComplete(field));
  const salesRatio = input.productionQuantity > 0
    ? Math.min(100, Math.round(input.expectedSales / input.productionQuantity * 100)) : 0;

  useEffect(() => {
    if (!projectId || !studio || loaded) return;
    let cancelled = false;
    void loadSalesPlan().then(record => {
      if (cancelled) return;
      if (!record || record.status !== 'CONFIRMED') {
        studio.setValue('p4', '');
      }
      if (!record) return;
      // Load persisted inputs without marking them as user edits or invalidating completed stages.
      studio.hydratePageValues(salesPlanToStudioValues(record.inputs));
      setOfficial(record.calculation);
      setFeeNone(record.inputs.salesFeePercent === 0);
      setShippingOption(record.inputs.shippingCharged === 0 ? '무료배송' : record.inputs.shippingCharged >= record.inputs.shippingCost ? '고객 부담' : '일부 부담');
      if (record.status === 'CONFIRMED' && values.p4 === '완료') {
        // A previously invalidated parent stage must not re-approve stale saved pricing.
        setSection('input'); // editable revisit, never force a results-only screen
      }
    }).catch(err => {
      if (cancelled) return;
      const message = err instanceof Error ? err.message : '';
      if (!message.includes('아직 저장한 판매 계획이 없습니다.')) setError(message);
    }).finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [projectId, loaded]);

  const setPrice = (key: PriceField, raw: string) => {
    if (!studio) return;
    const cleaned = raw.replaceAll(',', '').replace(key === 'salesFeePercent' ? /[^\d.]/g : /\D/g, '');
    const normalized = key === 'salesFeePercent'
      ? (cleaned.match(/^\d{0,3}(?:\.\d{0,2})?/)?.[0] ?? '')
      : cleaned.slice(0, 12);
    studio.setValue(key, normalized);
    if (values.p4 === '완료') studio.setValue('p4', '');
    setOfficial(null);
    setError('');
  };
  const adjust = (key: 'productionQuantity' | 'expectedSales', amount: number) => {
    setPrice(key, String(Math.max(0, Math.min(1_000_000, min0(n(values[key])) + amount))));
  };
  const chooseShipping = (option: ShippingOption) => {
    setShippingOption(option);
    if (option === '무료배송') setPrice('shippingCharged', '0');
    if (option === '고객 부담') setPrice('shippingCharged', String(n(values.shippingCost)));
    if (option === '일부 부담' && shippingOption === '무료배송') setPrice('shippingCharged', '');
  };
  const chooseFee = (none: boolean) => {
    setFeeNone(none);
    if (none) setPrice('salesFeePercent', '0');
    else if (!n(values.salesFeePercent)) setPrice('salesFeePercent', '');
  };
  const calculate = async () => {
    if (!valid || !studio || working) return;
    setWorking(true); setError('');
    try {
      const result = await previewSalesPlan(input);
      const saved = await saveSalesPlanDraft(input);
      if (saved.status !== 'CONFIRMED') studio.setValue('p4', '');
      setOfficial(result);
      setSection('analysis');
    } catch (e) {
      setError(e instanceof Error ? e.message : '예상 손익을 계산하지 못했습니다.');
    } finally { setWorking(false); }
  };
  const nextConfirm = () => {
    if (!valid || !calc) return;
    setSection('confirm');
    setError('');
  };
  const finish = async () => {
    if (!valid || !studio || working) return;
    setWorking(true); setError('');
    try {
      await saveSalesPlanDraft(input);
      const result = await confirmSalesPlan();
      await saveAxDraft('pricing', projectValues(applyStageConfirmation({
        ...studio.values,
        ...salesPlanToStudioValues(input),
      }, 'pricing')));
      studio.setValue('p4', '완료');
      setOfficial(result.calculation);
      setSection('done');
      setConfirmOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : '판매 계획을 확정하지 못했습니다.');
      setConfirmOpen(false);
    } finally { setWorking(false); }
  };
  const goShipping = async () => {
    if (!studio || working || values.p4!=='완료') return;
    setWorking(true);setError('');
    try{
      await saveAxDraft('shipping',projectValues({...studio.values,pricingSubstep:'done'}));
      studio.navigate('shipping');
    }catch(e){setError(e instanceof Error?e.message:'다음 단계로 이동하지 못했어요. 다시 시도해주세요.');}
    finally{setWorking(false);}
  };

  const field = (key: PriceField) => {
    const qty = key === 'productionQuantity' || key === 'expectedSales';
    const fee = key === 'salesFeePercent';
    return (
      <label className="ax-p4-field" key={key}>
        <span className="ax-p4-label">{labels[key]} <span title={qty ? '총 제작 및 예상 판매 개수를 입력합니다.' : '판매 계획의 계산에 사용되는 항목입니다.'} className="ax-p4-hint">ⓘ</span></span>
        <span className="ax-p4-input-wrap">
          <input
            aria-label={labels[key]}
            inputMode={fee ? 'decimal' : 'numeric'}
            placeholder={qty ? '예: 100' : fee ? '예: 5' : '예: 12,000'}
            value={fee ? String(values[key] ?? '') : String(values[key] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            disabled={fee && feeNone}
            onChange={event => setPrice(key, event.target.value)}
          />
          {qty && <span className="ax-p4-stepper">
            <button type="button" aria-label={labels[key] + ' 감소'} onClick={() => adjust(key, -1)}>−</button>
            <button type="button" aria-label={labels[key] + ' 증가'} onClick={() => adjust(key, 1)}>+</button>
          </span>}
          <span className="ax-p4-unit">{qty ? '개' : fee ? '%' : '원'}</span>
        </span>
        {key === 'expectedSales' && (
          <span className="ax-p4-invalid" role={exceedsProduction ? 'alert' : 'note'}>
            {exceedsProduction
              ? '예상 판매 수량이 제작 수량을 초과했습니다. 값을 수정해주세요.'
              : '예상 판매 수량은 제작 수량보다 높을 수 없습니다.'}
          </span>
        )}
      </label>
    );
  };

  const summaryMini = (name: string, val: string, className = '') => (
    <div className={'ax-p4-metric ' + className}>
      <span>{name}</span>
      <strong>{val}</strong>
    </div>
  );

  const comparison = (sold: number) => {
    if (!valid) return 0;
    return calculatePricing({...values, expectedSales: sold}).profit;
  };

  return (
    <DesignNode className="ax-c617493620" data-name="05-01 · pricing / 3단계 판매 계획">
      <DesignNode className="ax-6540ca6d95" data-name="Workspace">
        <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
          <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
            <section className="ax-p4-page" aria-label="판매 계획 3단계">
              <div className="ax-p4-substep">
                <span className={'ax-p4-dash '+(section==='input'?'active':'')}/>
                <span className={'ax-p4-dash '+(section==='analysis'?'active':'')}/>
                <span className={'ax-p4-dash '+(['confirm','done'].includes(section)?'active':'')}/>
                <b>{section==='done'?'판매 계획 완료':section==='input'?'판매 정보 입력':section==='analysis'?'예상 손익 계산':'판매 계획 확정'}</b>
              </div>
              <div className="ax-p4-title">
                <small>판매 계획</small>
                <h2>{titles[section]}</h2>
                <p>{descriptions[section]}</p>
              </div>

              {section==='input' && (
                <>
                  <div className="ax-p4-main-grid">
                    <div className="ax-p4-field-grid">
                      <div className={pairClass("unitCost","productionQuantity")}>
                        <h3 className="ax-p4-card-heading"><PricingIcon kind="product" />상품</h3>{field('unitCost')}{field('productionQuantity')}
                      </div>
                      <div className={pairClass("unitPrice","expectedSales")}>
                        <h3 className="ax-p4-card-heading"><PricingIcon kind="sale" />판매</h3>{field('unitPrice')}{field('expectedSales')}
                        {valid && <span className="ax-p4-good">✓ 제작 수량의 {salesRatio}%</span>}
                      </div>
                      <div className={pairClass("shippingCost","shippingCharged")}>
                        <div className="ax-p4-panel-title">
                          <h3 className="ax-p4-card-heading"><PricingIcon kind="delivery" />배송</h3>
                          <div className="ax-p4-options">
                            {(['무료배송','일부 부담','고객 부담'] as const).map(option =>
                              <button type="button" key={option}
                                className={shippingOption===option?'selected':''}
                                onClick={() => chooseShipping(option)}>{option}</button>)}
                          </div>
                        </div>
                        {field('shippingCost')}{field('shippingCharged')}
                      </div>
                      <div className={pairClass("fixedCost","salesFeePercent")}>
                        <h3 className="ax-p4-card-heading"><PricingIcon kind="cost" />비용</h3>{field('fixedCost')}
                        <div className="ax-p4-panel-title">
                          <span className="ax-p4-label">판매 수수료</span>
                          <div className="ax-p4-options">
                            <button type="button" className={!feeNone?'selected':''}
                              onClick={() => chooseFee(false)}>직접 입력</button>
                            <button type="button" className={feeNone?'selected':''}
                              onClick={() => chooseFee(true)}>수수료 없음</button>
                          </div>
                        </div>
                        {field('salesFeePercent')}
                        <small>모르면 오른쪽 AX 코치에게 물어보세요.</small>
                      </div>
                    </div>
                    <aside className="ax-p4-live">
                      <h3 className="ax-p4-card-heading"><PricingIcon kind="summary" />지금 입력하면</h3>
                      <small>예상 손익</small>
                      {preview ? (
                        <>
                          <strong className={preview.profit>=0?'positive':'negative'}>
                            {preview.profit>=0?'+':'−'}{money(Math.abs(preview.profit))}
                          </strong>
                          <span className="ax-p4-live-info">
                            {preview.breakeven!==null ?
                              `손익분기 ${count(preview.breakeven)} · 예상 판매 ${count(input.expectedSales)}` :
                              '현재 가격으로 손익분기가 어렵습니다'}
                          </span>
                          <div className="ax-p4-mini-row"><span>예상 매출</span><b>{money(preview.revenue)}</b></div>
                          <div className="ax-p4-mini-row"><span>총 지출</span><b>{money(preview.expenses)}</b></div>
                          <div className="ax-p4-costbar">
                            {[preview.production,preview.delivery,preview.fixed,preview.commission].map((cost,i)=>
                              <span key={i} style={{width:(preview.expenses?cost/preview.expenses*100:0)+'%'}} />)}
                          </div>
                          {[
                            ['제작비',preview.production],
                            ['배송비',preview.delivery],
                            ['고정비',preview.fixed],
                            ['수수료',preview.commission],
                          ].map(([name,val]) => (
                            <div className="ax-p4-mini-row" key={name}><span>{name}</span><span>{money(Number(val))}</span></div>
                          ))}
                        </>
                      ) : (
                        <>
                          <strong className="empty">—</strong>
                          <span className="ax-p4-live-info">숫자를 모두 입력해 보세요</span>
                          <hr />
                          <div className="ax-p4-mini-row"><span>예상 매출</span><b>—</b></div>
                          <div className="ax-p4-mini-row"><span>총 지출</span><b>—</b></div>
                          {['제작비','배송비','고정비','수수료'].map(item=>
                            <div className="ax-p4-mini-row" key={item}><span>{item}</span><span>—</span></div>)}
                        </>
                      )}
                      <p className="ax-p4-tax-info">ⓘ 세금과 반품 비용은 계산에 포함되지 않아요.</p>
                    </aside>
                  </div>
                  {!valid&&<p className="ax-p4-validation-note" role="status">{exceedsProduction?'예상 판매 수량은 제작 수량 이하여야 해요.':`입력 또는 범위를 확인해 주세요: ${invalidFields.map(field=>labels[field]).join(', ')}`}</p>}
                  <footer className="ax-p4-footer">
                    <button type="button" className="ax-p4-light" onClick={()=>studio?.navigate(studio?.values.brandingExists === 'YES' ? 'plan' : 'naming')}>이전 단계</button>
                    <div>
                      <span className={valid?'complete':exceedsProduction?'invalid':''}>
                        {countFilled} / 8칸 입력 {exceedsProduction?' · 수량 확인 필요':valid?'완료':''}
                      </span>
                      <button type="button" className="ax-p4-primary" disabled={!valid||working}
                        onClick={()=>void calculate()}>
                        {working?'계산 중...':'예상 손익 확인하기 →'}
                      </button>
                    </div>
                  </footer>
                </>
              )}

              {section==='analysis' && calc && (
                <>
                  <div className="ax-p4-results">
                    {summaryMini('예상 매출',money(calc.revenue))}
                    {summaryMini('총 지출',money(calc.expenses))}
                    {summaryMini('예상 손익',(calc.profit>=0?'+':'−')+money(Math.abs(calc.profit)),calc.profit>=0?'green':'orange')}
                    {summaryMini('손익분기',calc.breakeven===null?'계산 불가':count(calc.breakeven))}
                  </div>
                  <div className="ax-p4-charts">
                    <div className="ax-p4-panel">
                      <h3>◴ 지출은 이렇게 나가요</h3>
                      <div className="ax-p4-costbar tall">
                        {[calc.production,calc.delivery,calc.fixed,calc.commission].map((cost,i)=>
                          <span key={i} style={{width:(calc.expenses?cost/calc.expenses*100:0)+'%'}} />)}
                      </div>
                      {[['제작비',calc.production],['배송비',calc.delivery],['고정비',calc.fixed],['수수료',calc.commission]].map(([label,cost])=>
                        <div key={label} className="ax-p4-mini-row"><span>{label}</span><b>{money(Number(cost))}</b></div>)}
                    </div>
                    <div className="ax-p4-panel">
                      <h3>◎ 몇 개부터 이익일까요?</h3>
                      <div className="ax-p4-breakeven">
                        <span>0개</span>
                        <strong>{calc.breakeven===null?'기여이익 부족':`손익분기 ${count(calc.breakeven)}`}</strong>
                        <span>{count(input.productionQuantity)}</span>
                      </div>
                      <div className="ax-p4-breakbar">
                        <span style={{width:Math.min(100,calc.breakeven===null?100:calc.breakeven/input.productionQuantity*100)+'%'}}/>
                        <i style={{left:Math.min(100,input.expectedSales/input.productionQuantity*100)+'%'}}/>
                      </div>
                      <p className={calc.profit>=0?'ax-p4-good':'ax-p4-invalid'}>
                        {calc.breakeven===null?'현재 조건으로는 이익을 내기 어렵습니다.':
                          calc.profit >= 0 ?
                            `예상 ${count(input.expectedSales)} 판매 시 흑자입니다.` :
                            `손익분기까지 ${count(Math.max(0,calc.breakeven-input.expectedSales))} 더 판매해야 해요.`}
                      </p>
                    </div>
                  </div>
                  <div className="ax-p4-panel ax-p4-scenarios">
                    <h3>판매 수량이 달라지면?</h3>
                    <div className="ax-p4-scenario-grid">
                      {Array.from(new Set([Math.min(input.productionQuantity,Math.round(input.expectedSales/2)),
                        input.expectedSales,input.productionQuantity])).sort((a,b)=>a-b).map(sold=>
                        <div className={sold===input.expectedSales?'selected':''} key={sold}>
                          <span>{count(sold)} {sold===input.expectedSales?'(예상)':''}</span>
                          <strong className={comparison(sold)>=0?'positive':'negative'}>
                            {comparison(sold)>=0?'+':'−'}{money(Math.abs(comparison(sold)))}
                          </strong>
                        </div>)}
                    </div>
                  </div>
                  <footer className="ax-p4-footer">
                    <button type="button" className="ax-p4-light" onClick={()=>setSection('input')}>판매 정보 수정</button>
                    <button type="button" className="ax-p4-primary" onClick={nextConfirm}>판매 계획 확정하기 →</button>
                  </footer>
                </>
              )}

              {section==='confirm' && calc && (
                <>
                  <div className="ax-p4-confirm-grid">
                    <div className="ax-p4-panel"><h3>상품</h3><div className="ax-p4-mini-row"><span>개당 상품 원가</span><b>{money(input.unitCost)}</b></div><div className="ax-p4-mini-row"><span>제작 수량</span><b>{count(input.productionQuantity)}</b></div></div>
                    <div className="ax-p4-panel"><h3>판매</h3><div className="ax-p4-mini-row"><span>개당 판매 가격</span><b>{money(input.unitPrice)}</b></div><div className="ax-p4-mini-row"><span>예상 판매 수량</span><b>{count(input.expectedSales)}</b></div></div>
                    <div className="ax-p4-panel"><h3>배송</h3><div className="ax-p4-mini-row"><span>배송비 방식</span><b>{shippingOption}</b></div><div className="ax-p4-mini-row"><span>건당 실제 배송비</span><b>{money(input.shippingCost)}</b></div><div className="ax-p4-mini-row"><span>고객에게 받는 배송비</span><b>{money(input.shippingCharged)}</b></div></div>
                    <div className="ax-p4-panel"><h3>비용</h3><div className="ax-p4-mini-row"><span>초기 고정비</span><b>{money(input.fixedCost)}</b></div><div className="ax-p4-mini-row"><span>판매 수수료</span><b>{input.salesFeePercent}%</b></div></div>
                    <div className="ax-p4-panel ax-p4-final-metric"><h3>예상 결과</h3><small>예상 손익</small><strong className={calc.profit>=0?'positive':'negative'}>{calc.profit>=0?'+':'−'}{money(Math.abs(calc.profit))}</strong><small>예상 매출 {money(calc.revenue)} / 지출 {money(calc.expenses)}</small></div>
                  </div>
                  <div className="ax-p4-notice">ⓘ 확정 후에도 수정할 수 있어요. 수정하면 판매 계획을 다시 저장하고 확정해야 해요.</div>
                  <footer className="ax-p4-footer">
                    <button type="button" className="ax-p4-light" onClick={()=>setSection('analysis')}>예상 손익 보기</button>
                    <button type="button" className="ax-p4-primary" disabled={working} onClick={()=>setConfirmOpen(true)}>판매 계획 확정하기 →</button>
                  </footer>
                </>
              )}

              {section==='done' && calc && (
                <div className="ax-p4-success">
                  <span className="ax-p4-checkmark">✓</span>
                  <h2>판매 계획을 확정했어요</h2>
                  <p>다음은 제작·배송 준비예요. 확정한 수량과 비용을 바탕으로 그대로 이어져요.</p>
                  <div className="ax-p4-success-metrics">
                    {summaryMini('제작 수량',count(input.productionQuantity))}
                    {summaryMini('예상 판매',count(input.expectedSales))}
                    {summaryMini('예상 손익',(calc.profit>=0?'+':'−')+money(Math.abs(calc.profit)),'green')}
                  </div>
                  <footer className="ax-p4-footer">
                    <button type="button" className="ax-p4-light" onClick={()=>setSection('confirm')}>확정 내용 다시 보기</button>
                    <button type="button" className="ax-p4-primary" disabled={working} onClick={()=>void goShipping()}>{working?'이동 준비 중…':'제작·배송 시작하기 →'}</button>
                  </footer>
                </div>
              )}

              {error && <p className="ax-p4-error" role="alert">{error}</p>}
              {confirmOpen && createPortal(
                <div className="ax-pricing-confirm-layer"><div className="ax-p4-modal-cover" role="presentation">
                  <div className="ax-p4-modal" role="dialog" aria-modal="true" aria-labelledby="ax-confirm-heading">
                    <div className="ax-p4-modal-icon">▤</div>
                    <h3 id="ax-confirm-heading">판매 계획을 확정할까요?</h3>
                    <p>확정하면 다음 단계인 제작·배송에서 이 수치를 그대로 사용해요. 내용은 수정하면 다시 확정해야 해요.</p>
                    <div className="ax-p4-modal-details">
                      <div><span>제작 수량</span><strong>{count(input.productionQuantity)}</strong></div>
                      <div><span>예상 판매 수량</span><strong>{count(input.expectedSales)}</strong></div>
                      <div><span>예상 손익</span><strong>{calc?(calc.profit>=0?'+':'−')+money(Math.abs(calc.profit)):'—'}</strong></div>
                    </div>
                    <div className="ax-p4-modal-actions">
                      <button type="button" disabled={working} onClick={()=>setConfirmOpen(false)}>다시 확인</button>
                      <button type="button" disabled={working} onClick={()=>void finish()}>{working?'저장 중...':'확정하기'}</button>
                    </div>
                  </div>
                </div></div>,document.body)}
            </section>
          </DesignNode>
        </DesignNode>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="pricing" />
        </DesignNode>
      </DesignNode>
      <WorkspaceSidebar />
      <ProjectHeader variant="pricing" />
    </DesignNode>
  );
}
