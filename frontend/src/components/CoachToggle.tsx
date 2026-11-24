import { useContext } from 'react';
import { StudioContext } from '../interaction';
import '../workspace-header.css';

/** Identical coach control in every authenticated topbar. */
export function CoachToggle(){
  const chat=useContext(StudioContext)?.chat;
  if(!chat)return null;
  return <button type="button" className="ax-workspace-header-button ax-header-coach-toggle"
    aria-label={chat.open?'AX 코치 닫기':'AX 코치 열기'} aria-expanded={chat.open}
    onClick={()=>chat.setOpen(!chat.open)}>
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
    </svg>
    AX 코치
  </button>;
}
