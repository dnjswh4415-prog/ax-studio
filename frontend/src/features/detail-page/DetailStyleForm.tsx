import type { DetailDraft } from '../../detailPageApi';
import { styleOptions, layoutOptions, focusOptions } from './detailOptions';
type Props={draft:DetailDraft;busy:boolean;loadingDraft:boolean;hasProductPhotos:boolean;mutate:(change:Partial<DetailDraft>)=>void;createAiCopy:()=>Promise<void>};
export default function DetailStyleForm({draft,busy,loadingDraft,hasProductPhotos,mutate,createAiCopy}:Props){
 return (<>            <div className="ax-detail-heading">
              <span>STEP 04 / 05 · 상세페이지 구성</span>
              <h1>어떤 분위기로 제작할까요?</h1>
              <p>복잡한 편집기를 사용하지 않고 디자인 스타일과 강조 내용을 선택하면 돼요.</p>
            </div>
            <h2 className="ax-detail-label">디자인 스타일</h2>
            <div className="ax-detail-style-grid">
              {styleOptions.map(item => <button key={item.key} type="button" aria-pressed={draft.style === item.key}
                disabled={busy} onClick={() => mutate({style:item.key})}
                className={'ax-detail-style-card style-' + item.key +
                  (draft.style === item.key ? ' selected' : '')}>
                <span className="ax-detail-style-art">
                  <span/><span/><span/>
                </span>
                <strong>{item.title}</strong>
                <small>{item.summary}</small>
                <i>{draft.style === item.key ? '✓ 선택됨' : '선택하기'}</i>
              </button>)}
            </div>
            <h2 className="ax-detail-label">상세페이지 구성 방식</h2>
            <div className="ax-detail-focus">
              {layoutOptions.map(item=><button key={item.key} type="button"
                aria-pressed={(draft.layout||'auto')===item.key} disabled={busy}
                className={'ax-detail-layout-choice'+((draft.layout||'auto')===item.key?' selected':'')}
                onClick={()=>mutate({layout:item.key})}>
                <strong>{item.title}</strong><small>{item.summary}</small>
              </button>)}
            </div>
            <h2 className="ax-detail-label">상세페이지 길이</h2>
            <div className="ax-detail-focus">
              {(['standard','extended'] as const).map(length=><button key={length} type="button" disabled={busy}
                aria-pressed={(draft.length||'extended')===length}
                className={'ax-detail-layout-choice'+((draft.length||'extended')===length?' selected':'')}
                onClick={()=>mutate({length})}><strong>{length==='standard'?'일반형':'확장형'}</strong>
                <small>{length==='standard'?'본문 5~6개 목표 · AI 이미지 4장 이상 권장':'본문 7~9개 목표 · AI 이미지 6장 이상 권장'}</small></button>)}
            </div>
            <h2 className="ax-detail-label">강조하고 싶은 내용</h2>
            <div className="ax-detail-focus">
              {focusOptions.map(option => <label key={option}>
                <input type="checkbox" disabled={busy} checked={draft.focus.includes(option)}
                  onChange={e => mutate({ focus: e.target.checked
                    ? [...draft.focus, option] : draft.focus.filter(f => f !== option) })}/>
                {option}
              </label>)}
            </div>
            <label className="ax-detail-notes-label">실제로 확인된 추가 상품 정보 (선택)
              <textarea maxLength={1500} rows={5} disabled={busy}
                placeholder={'향 노트: 실제 확인한 향 정보\n제작 과정: 직접 진행한 제작 과정\n주의사항: 확인된 사용 안내'}
                value={draft.extraFacts||''} onChange={e=>mutate({extraFacts:e.target.value})}/>
              <small>한 줄에 '항목명: 내용' 형식으로 최대 8개. 향의 지속시간·성분·시험 결과 등은 확인된 사실만 적어 주세요. 아래 AI 디자인 요청과 구분하여 상품 정보로 활용합니다.</small>
            </label>
            <label className="ax-detail-notes-label">AI에게 추가로 알려줄 내용 (선택)
              <textarea maxLength={500} rows={3} placeholder="예: 브랜드의 따뜻한 분위기를 강조해 주세요. 실제 작성되지 않은 제품 효과나 할인은 사용하지 마세요."
                disabled={busy} value={draft.notes} onChange={e => mutate({ notes: e.target.value })}/>
            </label>
            <div className="ax-detail-tip">
              <strong>더 풍부한 상세페이지를 제작해요</strong>
              <p>GPT-6.2가 상품 유형별 구매 질문과 근거 정보를 연결해 기획안을 먼저 만들어요. 기획안을 확인하고 광고 이미지 수를 선택할 수 있습니다. 사진은 학교 Gateway로 전송되며 기획과 선택한 이미지 생성마다 학교 크레딧이 사용돼요. 선택한 길이를 우선 반영하고 확인된 정보만으로 부족한 지면을 보완해요. 목표를 채우지 못한 경우에는 이유를 표시합니다.</p>
            </div>
            <div className="ax-detail-actions" style={{justifyContent:'flex-start'}}>
              <button type="button" className="ax-detail-secondary" disabled={busy||loadingDraft||!hasProductPhotos} onClick={()=>{void createAiCopy();}}>{busy?'학교 AI 작업 중...':draft.result?.aiGenerated?'기획안 다시 만들기':'✦ AI 상세페이지 기획하기 →'}</button>
            </div>
</>);
}
