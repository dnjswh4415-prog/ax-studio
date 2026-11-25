import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StudioContext } from '../interaction';
import { coachmarkGuides, coachmarkGuideForScreen, coachmarkUserId, coachmarkStorage,
  loadSeenCoachmarks, persistCoachmark, rememberCoachmark, spotlightRect, type SpotlightRect } from '../coachmarks';
import './stage-coachmarks.css';

/** Draw only an overlay over live elements; never render a second copy of the workspace. */
export function StageCoachmarks({enabled}: {enabled:boolean}) {
  const studio = useContext(StudioContext);
  const guide = coachmarkGuideForScreen(studio?.screen || '');
  const user = coachmarkUserId(sessionStorage);
  const token = sessionStorage.getItem('ax_access_token');
  const project = studio?.chat?.projectId;
  const [tour,setTour] = useState<{user:string;token:string;guide:string;project:number;index:number}|null>(null);
  const [rect,setRect] = useState<SpotlightRect|null>(null);
  const [placement,setPlacement] = useState({left:24,top:100});
  const dialog = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const maskId = useId().replaceAll(':','');
  const step = tour ? coachmarkGuides[tour.guide][tour.index] : null;
  const active = enabled && tour?.user === user && tour?.token === token && tour?.guide === guide && tour?.project === project;

  useEffect(() => {
    setTour(null);
    if (!enabled || !guide || !user || !token || !project) return;
    const controller = new AbortController();
    // No overlay until the authenticated account's history has loaded.
    // A failed lookup must not block the workspace with repeated onboarding.
    void loadSeenCoachmarks(coachmarkStorage(), user, token, controller.signal)
      .then(seen => {
        if (!controller.signal.aborted && !seen.has(guide)
          && sessionStorage.getItem('ax_access_token') === token
          && coachmarkUserId(sessionStorage) === user)
          setTour({user,token,guide,project,index:0});
      }).catch(() => {});
    return () => controller.abort();
  },[enabled,guide,user,token,project]);

  const remember = () => {
    if (!tour) return;
    if (sessionStorage.getItem('ax_access_token') !== tour.token
        || coachmarkUserId(sessionStorage) !== tour.user) return;
    rememberCoachmark(coachmarkStorage(),tour.user,tour.guide);
    // Keep local dismissal immediate; keepalive can finish even during navigation.
    void persistCoachmark(tour.token,tour.guide).catch(() => {});
  };
  const close = () => { remember(); setTour(null); };
  const next = () => {
    remember(); // A first click also survives reloads midway through this guide.
    if (tour && tour.index+1 < coachmarkGuides[tour.guide].length) setTour({...tour,index:tour.index+1});
    else setTour(null);
  };

  useLayoutEffect(() => {
    if (!active || !step) { setRect(null); return; }
    let frame = 0;
    let target: HTMLElement | null = null;
    const resize = new ResizeObserver(() => schedule());
    const update = () => {
      const found = step.target.split(',').map(selector =>
        Array.from(document.querySelectorAll<HTMLElement>(selector.trim())).find(el => {
          const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0;
        })).find(Boolean) || null;
      if (found !== target) {
        resize.disconnect(); target = found;
        if (target) {
          const b = target.getBoundingClientRect();
          if (b.bottom < 40 || b.top > innerHeight-40) target.scrollIntoView({block:'center'});
          resize.observe(target);
        }
      }
      if (!target) { setRect(null); return; }
      const bounds = spotlightRect(target.getBoundingClientRect(),innerWidth,innerHeight);
      if (!bounds.width || !bounds.height) { setRect(null); return; }
      setRect(bounds);
      const w = tip.current?.offsetWidth || Math.min(440,innerWidth-48);
      const h = tip.current?.offsetHeight || 180;
      const left = Math.max(24,Math.min(bounds.left,innerWidth-w-24));
      const below = bounds.top+bounds.height+22;
      const top = below+h <= innerHeight-24 ? below : bounds.top-h-22 >= 24
        ? bounds.top-h-22 : Math.max(24,innerHeight-h-24);
      setPlacement({left,top});
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    const content = document.querySelector('.ax-studio-host');
    const mutation = new MutationObserver(schedule);
    if (content) mutation.observe(content,{childList:true,subtree:true});
    window.addEventListener('resize',schedule);
    window.addEventListener('scroll',schedule,true);
    document.addEventListener('transitionend',schedule,true);
    update();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); mutation.disconnect();
      window.removeEventListener('resize',schedule);
      window.removeEventListener('scroll',schedule,true);
      document.removeEventListener('transitionend',schedule,true);
    };
  },[active,step]);

  const visible = Boolean(active && step && rect);
  useEffect(() => {
    if (!visible) return;
    const previous = document.activeElement as HTMLElement|null;
    const root = document.getElementById('root');
    const wasInert = root?.inert;
    if (root) root.inert = true;
    dialog.current?.querySelector<HTMLButtonElement>('[data-coachmark-next]')?.focus({preventScroll:true});
    return () => {
      if (root) root.inert = Boolean(wasInert);
      if (previous?.isConnected) previous.focus({preventScroll:true});
    };
  },[visible,step]);

  useLayoutEffect(() => {
    if (!visible || !rect || !tip.current) return;
    const {offsetWidth:w,offsetHeight:h} = tip.current;
    const left = Math.max(24,Math.min(rect.left,innerWidth-w-24));
    const below = rect.top+rect.height+22;
    const top = below+h <= innerHeight-24 ? below : rect.top-h-22 >= 24
      ? rect.top-h-22 : Math.max(24,innerHeight-h-24);
    setPlacement(previous => previous.left===left && previous.top===top ? previous : {left,top});
  },[visible,rect,step]);

  if (!visible || !tour || !step || !rect) return null;
  const steps = coachmarkGuides[tour.guide];
  return createPortal(<div className="ax-stage-coachmarks" ref={dialog} role="dialog" aria-modal="true"
    aria-label="처음 사용하는 분을 위한 안내" aria-labelledby={`${maskId}-title`} aria-describedby={`${maskId}-description`}
    onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'Tab') {
        const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || []);
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        event.preventDefault(); buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
      }
    }}>
    <svg className="ax-stage-coachmarks-dim" width="100%" height="100%" aria-hidden="true">
      <defs><mask id={maskId}><rect width="100%" height="100%" fill="white"/>
        <rect x={rect.left} y={rect.top} width={rect.width} height={rect.height} rx="14" fill="black"/>
      </mask></defs>
      <rect width="100%" height="100%" fill="black" fillOpacity=".75" mask={`url(#${maskId})`}/>
      <rect x={rect.left} y={rect.top} width={rect.width} height={rect.height} rx="14" fill="none" stroke="white" strokeWidth="2"/>
    </svg>
    <button type="button" className="ax-stage-coachmarks-close" aria-label="안내 닫기" onClick={close}>×</button>
    <div ref={tip} className="ax-stage-coachmarks-tip" style={placement} key={`${tour.guide}-${tour.index}`}>
      <div className="ax-stage-coachmarks-progress" aria-label={`안내 ${tour.index+1}/${steps.length}`}>
        {steps.map((_,i)=><span key={i} className={i===tour.index?'active':''}/>)}
        <small>{tour.index+1} / {steps.length}</small>
      </div>
      <h2 id={`${maskId}-title`}>{step.title}</h2>
      <p id={`${maskId}-description`}>{step.description}</p>
      <div className="ax-stage-coachmarks-actions">
        <button type="button" onClick={close}>그만 보기</button>
        {tour.index>0 && <button type="button" onClick={()=>setTour({...tour,index:tour.index-1})}>이전</button>}
        <button type="button" data-coachmark-next className="primary" onClick={next}>{tour.index+1===steps.length?'확인':'다음'}</button>
      </div>
    </div>
  </div>,document.body);
}
