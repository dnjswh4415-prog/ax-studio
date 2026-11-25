import { useContext } from 'react';
import { StudioContext } from '../interaction';
import '../workspace-header.css';
import './coach-mark-icon.css';
import coachIcon from '../assets/29c3c2fe-c407-4fe8-9f55-daf8b3dbc6d3.svg';

/** Identical coach control in every authenticated topbar. */
export function CoachToggle(){
  const chat=useContext(StudioContext)?.chat;
  if(!chat)return null;
  return <button type="button" className="ax-workspace-header-button ax-header-coach-toggle" data-coachmark="coach-toggle"
    aria-label={chat.open?'AX 코치 닫기':'AX 코치 열기'} aria-expanded={chat.open}
    onClick={()=>chat.setOpen(!chat.open)}>
    <span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt="" /></span>
    AX 코치
  </button>;
}
