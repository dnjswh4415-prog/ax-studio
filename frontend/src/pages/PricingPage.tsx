import { useContext, useEffect, useMemo, useState } from 'react';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { StageProgress } from '../components/StageProgress';
import { activeProjectId } from '../workspaceApi';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { calculatePricing } from '../pricing';
import '../pricing-figma.css';

type Field = 'unitCost'|'productionQuantity'|'expectedSales'|'unitPrice'|
  'shippingCost'|'shippingCharged'|'fixedCost'|'salesFeePercent';
type PlanInputs = Record<Field, string>;
type View = 'input'|'result'|'review'|'done';

interface Calculation {
  revenue: number; expenses: number; profit: number;
  breakeven: number|null; production: number; delivery: number;
  commission: number; fixed: number; quantity: number; sold: number;
  profitableAtExpectedSales: boolean; breaksEvenWithinProduction: boolean;
}
interface SalesResponse {
  status: string;
  inputs: Record<Field, number>;
  calculation: Calculation;
}
const blank: PlanInputs = {
  unitCost:'', productionQuantity:'', expectedSales:'', unitPrice:'',
  shippingCost:'', shippingCharged:'', fixedCost:'', salesFeePercent:'',
};
const required = Object.keys(blank) as Field[];
const won = (n: number) => Math.round(n).toLocaleString('ko-KR');
const fieldLimits: Record<Field, number> = {
  unitCost:1_000_000_000, productionQuantity:1_000_000, expectedSales:1_000_000,
  unitPrice:1_000_000_000, shippingCost:1_000_000_000,
  shippingCharged:1_000_000_000, fixedCost:1_000_000_000, salesFeePercent:100,
};
const apiPath = () => {
  const id = activeProjectId();
  if (!id) throw new Error('로그인 후 프로젝트를 먼저 선택해주세요.');
  return `/api/ax/projects/${id}/sales-plan`;
};
async function api<T>(method: 'GET'|'PUT'|'POST', suffix = '', data?: object): Promise<T> {
  const token = sessionStorage.getItem('ax_access_token');
  if (!token) throw new Error('로그인이 필요합니다.');
  let response: Response;
  try {
    response = await fetch(apiPath() + suffix, {
      method, headers: { Authorization:`Bearer ${token}`,
        ...(data ? {'Content-Type':'application/json'} : {}) },
      ...(data ? {body:JSON.stringify(data)} : {}),
    });
  } catch { throw new Error('Spring Boot 서버에 연결하지 못했습니다.'); }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as {message?:string;detail?:string}|null;
    throw new Error(body?.detail || body?.message || `판매 계획 요청 실패 (HTTP ${response.status})`);
  }
  return response.json() as Promise<T>;
}
function toRequest(v:PlanInputs) {
  return Object.fromEntries(required.map(k=>[k,Number(v[k])])) as Record<Field,number>;
}
function validate(v:PlanInputs): string | null {
  if (required.some(k=>v[k].trim()==='')) return '판매 정보 8개 항목을 모두 입력해주세요.';
  for(const key of required) {
    const number=Number(v[key]);
    if(!Number.isFinite(number)||number<0||number>fieldLimits[key]) return '입력값의 숫자 범위를 확인해주세요.';
    if(key!=='salesFeePercent' && !Number.isInteger(number)) return '금액과 수량은 정수로 입력해주세요.';
  }
  if(Number(v.salesFeePercent)>100 || !/^\d+(\.\d{1,2})?$/.test(v.salesFeePercent)) return '수수료는 0~100%, 소수점 둘째 자리까지만 입력해주세요.';
  if(Number(v.productionQuantity)<1) return '제작 수량은 1개 이상이어야 합니다.';
  if(Number(v.unitPrice)<1) return '판매 가격은 1원 이상이어야 합니다.';
  if(Number(v.expectedSales)>Number(v.productionQuantity)) return '예상 판매 수량이 제작 수량을 초과할 수 없습니다.';
  return null;
}
function FieldInput({label,value,onChange,unit='원',hint,invalid=false}:{
  label:string;value:string;onChange:(s:string)=>void;unit?:string;hint?:string;invalid?:boolean;
}) {
  return <label className={'ax-price-field'+(invalid?' has-error':'')}>
    <span>{label} <span className="ax-price-info" title={hint||label}>ⓘ</span></span>
    <span className="ax-price-input-wrap">
      <input inputMode={unit==='%'?'decimal':'numeric'} value={value === ''?'':Number.isFinite(Number(value))? Number(value).toLocaleString('ko-KR',{maximumFractionDigits:2}):value}
        onChange={e=>{const clean=e.target.value.replaceAll(',','').replace(/[^\d.]/g,'');onChange(clean);}}
        placeholder={unit==='%'?'예: 5':'예: 12,000'} />
      <small>{unit}</small>
    </span>
    {hint && <em>{hint}</em>}
  </label>;
}
function Breakdown({data}:{data:Calculation}) {
  const parts=[{label:'제작비',v:data.production},{label:'배송비',v:data.delivery},
    {label:'고정비',v:data.fixed},{label:'수수료',v:data.commission}];
  const sum=parts.reduce((a,b)=>a+b.v,0);
  return <div className="ax-price-breakdown">
    <div className="ax-price-color-bar">
      {parts.map((p,i)=><div key={p.label} style={{width:`${sum>0?p.v/sum*100:0}%`,background:['#aa5339','#ca8671','#e2b3a4','#f0d9d2'][i]}} />)}
    </div>
    {parts.map((p,i)=><div key={p.label} className="ax-price-cost-row">
      <i style={{background:['#aa5339','#ca8671','#e2b3a4','#f0d9d2'][i]}}/>
      <span>{p.label}</span><strong>{won(p.v)}원</strong>
    </div>)}
  </div>;
}
export default function PricingPage({ variant: _variant = 'pricing' }: {variant?:string}) {
  const studio=useContext(StudioContext);
  const projectId=activeProjectId();
  const [values,setValues]=useState<PlanInputs>(blank);
  const [view,setView]=useState<View>('input');
  const [shippingMode,setShippingMode]=useState<'free'|'partial'|'paid'>('partial');
  const [feeMode,setFeeMode]=useState<'direct'|'none'>('direct');
  const [calculation,setCalculation]=useState<Calculation|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [confirmOpen,setConfirmOpen]=useState(false);

  useEffect(()=>{
    if(!projectId)return;
    let active=true;
    void api<SalesResponse>('GET').then(response=>{
      if(!active)return;
      const v=Object.fromEntries(required.map(k=>[k,String(response.inputs[k]??'')])) as PlanInputs;
      setValues(v);setCalculation(response.calculation);
      setShippingMode(response.inputs.shippingCharged===0?'free':response.inputs.shippingCharged===response.inputs.shippingCost?'paid':'partial');
      setFeeMode(response.inputs.salesFeePercent===0?'none':'direct');
      if(response.status==='CONFIRMED')setView('done');
    }).catch(()=>{/* No saved plan is a valid first-visit state. */});
    return ()=>{active=false};
  },[projectId]);

  const completed=required.filter(k=>values[k].trim()!=='').length;
  const errorText=validate(values);
  const local=useMemo(()=> !errorText?calculatePricing(values):null,[values,errorText]);
  const set=(key:Field,val:string)=>{
    setValues(v=>({...v,[key]:val}));
    setError('');
    setCalculation(null);
  };
  const changeShipping=(mode:typeof shippingMode)=>{
    setShippingMode(mode);
    if(mode==='free')set('shippingCharged','0');
    if(mode==='paid')set('shippingCharged',values.shippingCost);
  };
  const changeFee=(mode:typeof feeMode)=>{
    setFeeMode(mode);
    if(mode==='none')set('salesFeePercent','0');
  };
  const calculate=async()=>{
    if(errorText){setError(errorText);return;}
    setLoading(true);setError('');
    try {
      const request=toRequest(values);
      const data=await api<Calculation>('POST','/calculate',request);
      await api<SalesResponse>('PUT','',request);
      setCalculation(data);setView('result');
    } catch(e){setError(e instanceof Error?e.message:'손익 계산에 실패했습니다.');}
    finally{setLoading(false);}
  };
  const openReview=async()=>{
    if(!calculation)return;
    setLoading(true);setError('');
    try{
      await api<SalesResponse>('PUT','',toRequest(values));
      setView('review');
    }catch(e){setError(e instanceof Error?e.message:'판매 계획을 저장하지 못했습니다.');}
    finally{setLoading(false);}
  };
  const confirm=async()=>{
    setLoading(true);setError('');
    try{
      const response=await api<SalesResponse>('POST','/confirm');
      // 실제 서버가 확정된 이후에만 7단계 체크 표시를 완료 처리합니다.
      const nextValues={...studio?.values,...toRequest(values),p4:'완료'} as Record<string,string|number|boolean>;
      await saveAxDraft('shipping',projectValues(nextValues));
      studio?.setValue('p4','완료');
      setCalculation(response.calculation);
      setConfirmOpen(false);setView('done');
    }catch(e){setError(e instanceof Error?e.message:'판매 계획 확정에 실패했습니다.');}
    finally{setLoading(false);}
  };
  const viewResult=calculation || (local ? {
    ...local,
    profitableAtExpectedSales:local.profit>=0,
    breaksEvenWithinProduction:local.breakeven!==null && local.breakeven<=local.quantity,
  } as Calculation : null);
  const preview=viewResult;

  return <DesignNode className="ax-c617493620" data-name="05-01 · pricing / Figma 판매 계획 4단계">
    <DesignNode className="ax-6540ca6d95" data-name="Workspace">
      <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
        <StageProgress variant="pricing"/>
        <div className="ax-price-page" data-name="판매 계획 4-1~4-3">
          <div className="ax-price-substep">
            <span className={view==='input'?'active':''}/><span className={view==='result'?'active':''}/><span className={view==='review'||view==='done'?'active':''}/>
            {view==='input'?'판매 정보 입력':view==='result'?'예상 손익 계산':view==='review'?'판매 계획 확정':'판매 계획 완료'}
          </div>
          {view==='done' ? <div className="ax-price-finish">
            <div className="ax-price-success-icon">✓</div>
            <h2>판매 계획을 확정했어요</h2>
            <p>다음은 제작과 배송 준비예요. 확정한 수량과 예상 손익을 다음 단계에서도 참고할 수 있어요.</p>
            <div className="ax-price-finish-stats">
              <div><small>제작 수량</small><b>{won(Number(values.productionQuantity))}개</b></div>
              <div><small>예상 판매</small><b>{won(Number(values.expectedSales))}개</b></div>
              <div><small>예상 손익</small><b className={(preview?.profit??0)>=0?'profit':'loss'}>{preview?.profit!==undefined?won(preview.profit)+'원':'—'}</b></div>
            </div>
            <footer className="ax-price-actions">
              <button className="secondary" onClick={()=>setView('review')}>확정 내용 다시 보기</button>
              <button className="primary" onClick={()=>studio?.navigate('shipping')}>제작·배송 시작하기 →</button>
            </footer>
          </div> : <>
            <header className="ax-price-title">
              <small>판매 계획</small>
              <h2>{view==='input'?'판매에 필요한 정보를 입력해요':view==='result'?'예상 손익을 확인해요':'판매 계획을 확정해요'}</h2>
              <p>{view==='input'?'입력하는 대로 오른쪽에서 예상 손익이 바로 계산돼요.':
                view==='result'?'입력한 값으로 계산한 결과예요. 수량이 달라지면 손익이 어떻게 바뀌는지 볼 수 있어요.':
                '아래 내용으로 다음 단계를 진행해요. 고칠 곳은 수정한 뒤 다시 확정할 수 있어요.'}</p>
            </header>
            {view==='input' ? <div className="ax-price-entry">
              <div className="ax-price-cards">
                <section className="ax-price-card"><h3>⬡ 상품</h3>
                  <FieldInput label="개당 상품 원가" value={values.unitCost} onChange={v=>set('unitCost',v)}/>
                  <FieldInput label="제작 수량" value={values.productionQuantity} onChange={v=>set('productionQuantity',v)} unit="개"/>
                </section>
                <section className="ax-price-card"><h3>♢ 판매</h3>
                  <FieldInput label="개당 판매 가격" value={values.unitPrice} onChange={v=>set('unitPrice',v)}/>
                  <FieldInput label="예상 판매 수량" value={values.expectedSales} onChange={v=>set('expectedSales',v)} unit="개"
                    invalid={values.expectedSales!=='' && values.productionQuantity!=='' && Number(values.expectedSales)>Number(values.productionQuantity)} />
                </section>
                <section className="ax-price-card"><h3>♧ 배송</h3>
                  <div className="ax-price-choice">{(['free','partial','paid'] as const).map(mode=><button type="button" key={mode} className={shippingMode===mode?'selected':''} onClick={()=>changeShipping(mode)}>{mode==='free'?'무료배송':mode==='partial'?'일부 부담':'고객 부담'}</button>)}</div>
                  <FieldInput label="건당 실제 배송비" value={values.shippingCost} onChange={v=>{setValues(old=>({...old,shippingCost:v,...(shippingMode==='paid'?{shippingCharged:v}:{})}));setError('');setCalculation(null)}}/>
                  <FieldInput label="고객에게 받는 배송비" value={values.shippingCharged} onChange={v=>set('shippingCharged',v)}/>
                </section>
                <section className="ax-price-card"><h3>▣ 비용</h3>
                  <FieldInput label="초기 고정비" value={values.fixedCost} onChange={v=>set('fixedCost',v)}/>
                  <div className="ax-price-choice align-right">{(['direct','none'] as const).map(mode=><button type="button" className={feeMode===mode?'selected':''} key={mode} onClick={()=>changeFee(mode)}>{mode==='direct'?'직접 입력':'수수료 없음'}</button>)}</div>
                  <FieldInput label="판매 수수료" value={values.salesFeePercent} unit="%" onChange={v=>set('salesFeePercent',v)}
                    hint={feeMode==='none'?'수수료를 0%로 계산합니다.':'모르면 오른쪽 AX 코치에게 물어보세요.'}/>
                </section>
              </div>
              <aside className="ax-price-live">
                <h3>▤ 지금 입력하면</h3><small>예상 손익</small>
                <strong className={local?(local.profit>=0?'profit':'loss'):''}>{local?(local.profit>=0?'+':'')+won(local.profit)+'원':'—'}</strong>
                <p>{local?'손익분기 '+(local.breakeven===null?'계산 불가':local.breakeven+'개')+' · 예상 판매 '+values.expectedSales+'개':'숫자를 입력해 보세요'}</p>
                <hr/><div>예상 매출 <b>{local?won(local.revenue)+'원':'—'}</b></div>
                <div>총 지출 <b>{local?won(local.expenses)+'원':'—'}</b></div>
                {local&&<Breakdown data={{...local,profitableAtExpectedSales:local.profit>=0,breaksEvenWithinProduction:false}}/>}
                <p className="note">ⓘ 세금과 반품 비용은 계산에 포함되지 않아요.</p>
              </aside>
            </div> : null}
            {(view==='result'||view==='review')&&preview ? <div className="ax-price-result">
              <div className="ax-price-metrics">
                <div><small>예상 매출</small><strong>{won(preview.revenue)}원</strong></div>
                <div><small>총 지출</small><strong>{won(preview.expenses)}원</strong></div>
                <div className={preview.profit>=0?'is-profit':'is-loss'}><small>예상 손익</small><strong>{preview.profit>=0?'+':''}{won(preview.profit)}원</strong></div>
                <div><small>손익분기</small><strong>{preview.breakeven===null?'계산 불가':preview.breakeven+'개'}</strong></div>
              </div>
              {view==='result'?<>
                <div className="ax-price-charts">
                  <section className="ax-price-card"><h3>지출은 이렇게 나가요</h3><Breakdown data={preview}/></section>
                  <section className="ax-price-card"><h3>몇 개부터 이익일까요?</h3>
                    <p>손익분기 {preview.breakeven===null?'계산 불가':preview.breakeven+'개'} / 제작 {preview.quantity}개</p>
                    <div className="ax-price-track"><span style={{width:`${preview.quantity?Math.min(100,(preview.breakeven??0)/preview.quantity*100):0}%`}}/></div>
                    <p className="ax-price-status">{preview.profit>=0?'✓ 현재 예상 판매량에서 흑자가 예상됩니다.':'⚠ 예상 판매량으로는 비용을 회수하기 어렵습니다.'}</p>
                  </section>
                </div>
                <section className="ax-price-scenarios"><h3>판매 수량이 달라지면?</h3>
                  <div>{[Math.max(0,Math.min(preview.quantity,Math.floor(preview.sold*.65))),preview.sold,preview.quantity].map((q,i)=>{
                    const change=calculatePricing({...toRequest(values),expectedSales:q});
                    return <article key={i}><small>{q}개 {i===1?'(예상)':''}</small><strong className={change.profit>=0?'profit':'loss'}>{change.profit>=0?'+':''}{won(change.profit)}원</strong></article>;
                  })}</div>
                </section>
              </>:<>
                <div className="ax-price-summary-grid">
                  <section className="ax-price-card"><h3>상품</h3><p>개당 원가 <b>{won(Number(values.unitCost))}원</b></p><p>제작 수량 <b>{values.productionQuantity}개</b></p></section>
                  <section className="ax-price-card"><h3>판매</h3><p>판매 가격 <b>{won(Number(values.unitPrice))}원</b></p><p>예상 판매 <b>{values.expectedSales}개</b></p></section>
                  <section className="ax-price-card"><h3>배송</h3><p>실제 배송비 <b>{won(Number(values.shippingCost))}원</b></p><p>고객 배송비 <b>{won(Number(values.shippingCharged))}원</b></p></section>
                  <section className="ax-price-card"><h3>비용</h3><p>초기 고정비 <b>{won(Number(values.fixedCost))}원</b></p><p>판매 수수료 <b>{values.salesFeePercent}%</b></p></section>
                </div>
                <p className="ax-price-status">ⓘ 확정 후에도 수정할 수 있어요. 수정하면 다시 계산하고 확정해야 합니다.</p>
              </>}
            </div> : null}
            {error&&<p className="ax-price-error" role="alert">{error}</p>}
            <footer className="ax-price-actions">
              <button className="secondary" type="button" onClick={()=>{
                if(view==='input')studio?.navigate('sns_preview');
                else if(view==='result')setView('input');
                else setView('result');
              }}>{view==='input'?'이전 단계':view==='result'?'판매 정보 수정':'예상 손익 보기'}</button>
              <span>{view==='input'?`${completed} / 8칸 입력`:''}</span>
              <button type="button" className="primary" disabled={loading || (view==='input'&&Boolean(errorText))}
                onClick={()=>{if(view==='input')void calculate();else if(view==='result')void openReview();else setConfirmOpen(true)}}>
                {loading?'처리 중...':view==='input'?'예상 손익 확인하기 →':view==='result'?'판매 계획 확정하기 →':'판매 계획 확정하기 →'}
              </button>
            </footer>
          </>}
        </div>
        <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
          <AXCoachPanel variant="pricing" />
        </DesignNode>
      </DesignNode>
    </DesignNode>
    <WorkspaceSidebar/>
    <ProjectHeader variant="pricing"/>
    {confirmOpen&&<div className="ax-price-modal-backdrop" role="presentation" onMouseDown={()=>setConfirmOpen(false)}>
      <section className="ax-price-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="price-confirm-title"
        onMouseDown={e=>e.stopPropagation()}>
        <div className="ax-price-dialog-icon">▤</div>
        <h3 id="price-confirm-title">판매 계획을 확정할까요?</h3>
        <p>확정하면 다음 단계인 제작·배송에서 이 수량을 그대로 사용해요. 내용은 수정한 뒤 다시 확정할 수 있어요.</p>
        <div className="ax-price-dialog-summary">
          <div>제작 수량 <strong>{values.productionQuantity}개</strong></div>
          <div>예상 판매 수량 <strong>{values.expectedSales}개</strong></div>
          <div>예상 손익 <strong>{preview?.profit!==undefined?won(preview.profit)+'원':'—'}</strong></div>
        </div>
        {error&&<p className="ax-price-error">{error}</p>}
        <footer><button type="button" disabled={loading} onClick={()=>setConfirmOpen(false)}>다시 확인</button>
          <button type="button" className="primary" disabled={loading} onClick={()=>void confirm()}>{loading?'확정 중...':'확정하기'}</button></footer>
      </section>
    </div>}
  </DesignNode>;
}
