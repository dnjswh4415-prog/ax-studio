import coachIcon from '../assets/29c3c2fe-c407-4fe8-9f55-daf8b3dbc6d3.svg';
import './coach-mark-icon.css';
/** Shared toolbar, header and assistant avatar. */
export function CoachMark({online=false}:{online?:boolean}){
  return <span className="ax-coach-mark-icon" aria-hidden="true"><img src={coachIcon} alt=""/>{online&&<i className="ax-coach-online-dot"/>}</span>;
}
