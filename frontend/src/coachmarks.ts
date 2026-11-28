export type CoachmarkStep = { target: string; title: string; description: string };
export const coachmarkGuides: Record<string, readonly CoachmarkStep[]> = {
  coach_intro: [
    { target:'.ax-header-coach-toggle', title:'AX 코치와 함께 시작해 보세요', description:'지금 선택한 프로젝트의 상품 정보와 작업 단계를 참고해 필요한 설명과 다음 작업을 안내해요.' },
    { target:'.ax-coach-drawer .ax-coach-form, .ax-header-coach-toggle', title:'궁금한 내용은 바로 질문해 보세요', description:'오른쪽 AX 코치에 질문을 적고 보내면 답변을 받을 수 있어요. 추천 내용은 확인한 뒤 지원되는 항목에서 바로 적용하거나 직접 수정할 수 있어요. 코치는 상단 버튼으로 언제든 열고 닫을 수 있어요.' },
  ],
  product: [
    { target:'[data-coachmark="product-fields"], #ax-target-direct, .ax-target-ai', title:'상품의 기본 정보를 입력해요', description:'상품명, 소재, 구성과 사용 방법을 적으면 다음 단계에서도 활용해요.' },
    { target:'[data-coachmark="coach-toggle"]', title:'막히는 부분은 AX 코치에게 물어보세요', description:'지금 작성한 내용을 바탕으로 설명을 다듬거나 보완할 점을 물어볼 수 있어요.' },
  ],
  brand: [
    { target:'.ax-ai-brand-cards, .ax-ai-manual, .ax-ai-brand-head', title:'고객에게 전할 브랜드의 느낌을 정해요', description:'추천 콘셉트를 고르거나 브랜드명과 슬로건을 직접 작성할 수 있어요.' },
    { target:'[data-coachmark="coach-toggle"]', title:'브랜드의 톤과 문구도 함께 다듬어요', description:'이름과 슬로건이 상품의 분위기에 잘 맞는지 AX 코치에게 물어보세요.' },
  ],
  pricing: [
    { target:'.ax-p4-field-grid', title:'상품 정보와 판매 조건을 입력해요', description:'① 상품: 개당 원가·제작 수량 → ② 판매: 판매가·예상 판매 수량 → ③ 배송: 실제 배송비·고객 부담액 → ④ 비용: 고정비·수수료 순서로 작성해요. 두 항목이 유효하면 영역이 초록색으로 바뀌어요.' },
    { target:'.ax-p4-live', title:'입력하는 대로 예상 손익이 계산돼요', description:'현재 화면의 예상 매출과 지출을 확인한 뒤 판매 계획을 검토해 주세요.' },
  ],
  shipping: [
    { target:'.ax-ship-input-grid', title:'제작과 배송에 필요한 조건을 입력해요', description:'판매 계획에서 가져온 수량과 배송비는 그대로 두고, 제작 일정과 준비 기간을 정해요.' },
    { target:'.ax-ship-side', title:'출고 예정일을 한눈에 확인해요', description:'제작 시작일과 여유 기간, 발송 준비 기간을 정해요. 샘플·불량 대비 수량은 기본 0개이며 필요할 때만 바꾸세요. 출고 예정일을 확인한 뒤 확정해 주세요.' },
  ],
  sns_channel: [
    { target:'.ax-yt-channel-card:first-child', title:'사진과 짧은 글은 인스타그램에서', description:'사진과 문구로 상품과 브랜드의 분위기를 전할 수 있어요.' },
    { target:'.ax-yt-channel-card:last-child', title:'영상으로 더 자세히 보여주려면 유튜브에서', description:'상품 소개와 사용 장면을 영상으로 준비할 수 있어요.' },
  ],
  sns_youtube: [
    { target:'[data-coachmark="video-brief"]', title:'영상 주제와 길이부터 정해요', description:'브랜드 문구로 주제를 채우고, 보여주고 싶은 강점과 장면 순서를 적어 주세요.' },
    { target:'[data-coachmark="video-length"]', title:'AI 영상은 15초부터 최대 3분까지 만들어요', description:'15초·30초·1분·1~3분 중에서 골라요. 1~3분은 제작 화면에서 최종 길이를 정할 수 있어요.' },
  ],
};

export function coachmarkGuideForScreen(screen: string): string | null {
  if (/^(product|target)(_|$)/.test(screen)) return 'product';
  if (/^(brand|naming)(_|$)/.test(screen) && screen !== 'brand_goal') return 'brand';
  return ['pricing','shipping','sns_channel','sns_youtube'].includes(screen) ? screen : null;
}

/** Prioritize the one-time account introduction, then the current stage's existing guide. */
export function nextCoachmarkGuide(stage:string|null,introEligible:boolean,seen:ReadonlySet<string>):string|null {
  if(introEligible&&!seen.has('coach_intro')) return 'coach_intro';
  return stage&&!seen.has(stage)?stage:null;
}

export type PreferenceStorage = Pick<Storage,'getItem'|'setItem'>;
const dismissed = new Set<string>();
export function coachmarkUserId(storage: Pick<Storage,'getItem'>): string | null {
  try {
    const id = JSON.parse(storage.getItem('ax_user') || 'null')?.id;
    return (typeof id === 'number' && Number.isSafeInteger(id) && id > 0) ||
      (typeof id === 'string' && /^[1-9]\d*$/.test(id)) ? String(id) : null;
  } catch { return null; }
}
function preferenceKey(user: string, guide: string): string {
  return `ax_coachmark_seen_v1:${user}:${guide}`;
}
export function hasSeenCoachmark(storage: PreferenceStorage, user: string, guide: string): boolean {
  const key = preferenceKey(user,guide);
  if (dismissed.has(key)) return true;
  try { return storage.getItem(key) === '1'; } catch { return false; }
}
export function rememberCoachmark(storage: PreferenceStorage, user: string, guide: string): void {
  const key = preferenceKey(user,guide);
  dismissed.add(key);
  try { storage.setItem(key,'1'); } catch { /* Keep this tab usable when browser storage is unavailable. */ }
}

/** Only the authenticated API decides which account's rows are read or written.
 *  Local flags are retained for legacy migration and retry after a failed write. */
export async function persistCoachmark(token: string, guide: string, request: typeof fetch = fetch): Promise<void> {
  if (!Object.hasOwn(coachmarkGuides, guide)) throw new Error('Unknown coachmark');
  const response = await request('/api/ax/coachmarks/' + encodeURIComponent(guide), {
    method: 'PUT', cache: 'no-store', keepalive: true,
    headers: {Authorization: 'Bearer ' + token},
  });
  if (response.status !== 204) throw new Error('Coachmark save failed: ' + response.status);
}

export async function loadSeenCoachmarks(storage: PreferenceStorage, user: string, token: string,
  signal: AbortSignal, request: typeof fetch = fetch): Promise<Set<string>> {
  const response = await request('/api/ax/coachmarks', {
    cache: 'no-store', signal, headers: {Authorization: 'Bearer ' + token},
  });
  if (!response.ok) throw new Error('Coachmark lookup failed: ' + response.status);
  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every(key => typeof key === 'string'))
    throw new Error('Invalid coachmark history');
  if (signal.aborted) throw new Error('Coachmark lookup cancelled');
  const seen = new Set<string>(data.filter(key=>Object.hasOwn(coachmarkGuides,key)));
  for (const guide of Object.keys(coachmarkGuides)) {
    if (!hasSeenCoachmark(storage, user, guide) || seen.has(guide)) continue;
    seen.add(guide);
    // Legacy flags and unsynced confirmations are retried on future visits.
    // The API is idempotent, and uses the captured JWT, never a supplied user ID.
    void persistCoachmark(token, guide, request).catch(() => {});
  }
  return seen;
}

export function coachmarkStorage(): PreferenceStorage {
  try { return localStorage; }
  catch { return {getItem:()=>null,setItem:()=>{}}; }
}

export type SpotlightRect = { left:number; top:number; width:number; height:number };
export function spotlightRect(rect: SpotlightRect, width:number, height:number): SpotlightRect {
  const left = Math.max(8,rect.left-6), top = Math.max(8,rect.top-6);
  return {left,top,width:Math.max(0,Math.min(width-8,rect.left+rect.width+6)-left),
    height:Math.max(0,Math.min(height-8,rect.top+rect.height+6)-top)};
}

/** Dotted curve points from the explanation toward the closest spotlight edge.
 * Coordinates are viewport-relative and shared by every tour. */
export function coachmarkArrowPath(rect:SpotlightRect,tip:SpotlightRect):string {
  const right=rect.left+rect.width,bottom=rect.top+rect.height;
  const tipRight=tip.left+tip.width,tipBottom=tip.top+tip.height;
  const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
  const x=clamp(tip.left+32,rect.left+Math.min(12,rect.width/2),right-Math.min(12,rect.width/2));
  const y=clamp(tip.top+32,rect.top+Math.min(12,rect.height/2),bottom-Math.min(12,rect.height/2));
  if(tip.top>=bottom+8){
    const start=clamp(x+36,tip.left+12,tipRight-12);
    return `M ${start} ${tip.top-3} Q ${x} ${tip.top-3} ${x} ${bottom+3}`;
  }
  if(tipBottom<=rect.top-8){
    const start=clamp(x+36,tip.left+12,tipRight-12);
    return `M ${start} ${tipBottom+3} Q ${x} ${tipBottom+3} ${x} ${rect.top-3}`;
  }
  if(tip.left>=right+8)return `M ${tip.left-3} ${y+20} Q ${tip.left-3} ${y} ${right+3} ${y}`;
  if(tipRight<=rect.left-8)return `M ${tipRight+3} ${y+20} Q ${tipRight+3} ${y} ${rect.left-3} ${y}`;
  // On small screens the explanation may overlap a tall spotlight. Point
  // toward its exposed upper or side region rather than hiding the arrow.
  const top=tip.top;
  if(top>=rect.top+26)return `M ${tip.left+50} ${top-3} Q ${tip.left+16} ${top-3} ${tip.left+16} ${top-24}`;
  if(tip.left>=rect.left+26)return `M ${tip.left-3} ${tip.top+50} Q ${tip.left-3} ${tip.top+16} ${tip.left-24} ${tip.top+16}`;
  return `M ${tip.left+50} ${tipBottom+3} Q ${tip.left+16} ${tipBottom+3} ${tip.left+16} ${tipBottom+24}`;
}
