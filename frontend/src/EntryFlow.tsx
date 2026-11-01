'use client';
import { useState, useLayoutEffect, useRef, useEffect } from 'react';
import { screens, type EntryScreen } from './screens';
import { InteractionContext, type EntryValues, type EntryAction } from './interaction';
import manifest from './screen-manifest.json';
import './entry.css';
export type { EntryScreen } from './screens';
export type { EntryValues, EntryAction } from './interaction';
export interface EntryFlowProps {
  initialScreen?: EntryScreen;
  screen?: EntryScreen;
  onScreenChange?: (screen: EntryScreen) => void;
  onAction?: (action: EntryAction, values: Readonly<EntryValues>) => Promise<void> | void;
  /** true: 1920×1080 원본을 컨테이너 폭에 맞춰 축소. false: 원본 크기 스크롤. */
  fit?: boolean;
  showScreenPicker?: boolean;
}
const setupDefaults = { '프로젝트 이름 · 필수':'시그니처 향수 첫 판매','작품 소개 · 필수':'일상에 나만의 분위기를 더하는 시그니처 향수','판매 경험 / 준비한 자료':'첫 판매 · 샘플 제작 완료 · 상품 사진 준비 중','희망 일정 / 제약 조건 · 선택':'11월 공개 희망 · 혼자 제작하며 하루 최대 5개 제작 가능' };
export default function EntryFlow({initialScreen='login',screen:controlled,onScreenChange,onAction,fit=true,showScreenPicker=false}:EntryFlowProps) {
  const [internal,setInternal]=useState<EntryScreen>(initialScreen);
  const screen=controlled??internal;
  const [values,setValues]=useState<EntryValues>({...setupDefaults,termsAgreed:initialScreen==='signup_agreed'});
  const [showPassword,setShowPassword]=useState(initialScreen==='login_visible');
  const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  const host=useRef<HTMLDivElement>(null); const [scale,setScale]=useState(1);
  useLayoutEffect(()=>{if(!host.current)return;const el=host.current;const update=()=>setScale(fit?Math.min(1,el.clientWidth/1920):1);update();const observer=new ResizeObserver(update);observer.observe(el);return()=>observer.disconnect();},[fit]);
  useEffect(()=>{setShowPassword(screen==='login_visible'); if(screen==='signup_agreed')setValues(v=>({...v,termsAgreed:true}));},[screen]);
  useEffect(()=>{if(!message)return;const timeout=setTimeout(()=>setMessage(''),6000);return()=>clearTimeout(timeout);},[message]);
  const navigate=(next:string)=>{
    if(next in screens){
      if(next==='goal_selected')setValues(v=>({...v,goal:'온라인 판매'}));
      if(next==='brand_goal')setValues(v=>({...v,goal:'브랜드 정리'}));
      if(next==='channel_selected')setValues(v=>({...v,salesChannel:'펀딩 판매'}));
      if(next==='store_goal')setValues(v=>({...v,salesChannel:'온라인 스토어'}));
      const s=next as EntryScreen;setInternal(s);onScreenChange?.(s);
    }
  };
  const setValue=(key:string,value:string|boolean)=>setValues(v=>({...v,[key]:value}));
  const action=async(kind:EntryAction,extra?:string)=>{
    if(busy)return;
    const email=String(values['이메일']||'').trim();
    if(['login','signup','checkEmail','resetPassword'].includes(kind)&& !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setMessage('올바른 이메일을 입력해주세요.');return;}
    if(['login','signup'].includes(kind)&&!values['비밀번호']){setMessage('비밀번호를 입력해주세요.');return;}
    if(kind==='signup'&&(!values['이름']||!values['전화번호']||values['비밀번호']!==values['비밀번호 확인']||!values.termsAgreed)){setMessage('필수 정보, 비밀번호 일치 여부와 개인정보 동의를 확인해주세요.');navigate('signup_error');return;}
    if(kind==='resetPassword'&&!values['이름']){setMessage('이름을 입력해주세요.');return;}
    if(kind==='complete'&&(!String(values['프로젝트 이름 · 필수']||'').trim()||!String(values['작품 소개 · 필수']||'').trim())){setMessage('프로젝트 이름과 작품 소개를 입력해주세요.');return;}
    if(kind==='askCoach'&&!String(extra||values.coachQuestion||'').trim()){setMessage('질문을 입력해주세요.');return;}
    if(!onAction){setMessage('API 연결이 필요한 기능이에요. README의 onAction 예시를 연결해주세요.');return;}
    setBusy(true);
    try{
      await onAction(kind,{...values,...(extra?{coachQuestion:extra}:{})});
      if(kind==='login'||kind==='signup')navigate('goal');
      if(kind==='resetPassword')navigate('reset_sent');
      if(kind==='checkEmail')setMessage('이메일 확인이 완료되었어요.');
    }catch(error){
      if(kind==='login')navigate('login_error');
      if(kind==='signup')navigate('signup_error');
      setMessage(error instanceof Error?error.message:'처리하지 못했어요. 다시 시도해주세요.');
    }finally{setBusy(false);}
  };
  const Screen=screens[screen];
  return <>
    {showScreenPicker&&<nav className="ax-entry-gallery" aria-label="화면 목록">{manifest.map(m=><button key={m.key} aria-current={m.key===screen} onClick={()=>navigate(m.key)}>{m.name.split(' / ')[1]}</button>)}</nav>}
    <div ref={host} style={{width:'100%',overflow:fit?'hidden':'auto',minHeight:fit?1080*scale:1080}}>
      <InteractionContext.Provider value={{values,setValue,navigate,action:(kind,extra)=>void action(kind,extra),showPassword,togglePassword:()=>setShowPassword(v=>!v),screen,notice:setMessage}}>
        <main className="ax-entry-root" aria-busy={busy} onKeyDown={e=>{if(e.key==='Enter'&&e.target instanceof HTMLInputElement&&e.target.type!=='checkbox'){e.preventDefault();void action(screen.startsWith('login')?'login':screen.startsWith('signup')?'signup':screen==='forgot'?'resetPassword':'complete');}}} style={{width:1920,height:1080,transform:`scale(${scale})`,transformOrigin:'top left'}}><Screen key={screen}/></main>
      </InteractionContext.Provider>
    </div>
    {message&&<div className="ax-entry-notice" role="status">{message}</div>}
  </>;
}
