import { useContext } from 'react';
import { StudioContext } from '../interaction';
import '../pages/home-page.css';
import { logoutSession } from '../sessionGuard';
import { activeProjectId } from '../workspaceApi';

export type WorkspaceMenuKey = 'home' | 'plan' | 'detail_page' | 'document' | 'analytics';
type Menu = WorkspaceMenuKey;
type Props = {name:string; active:Menu; count?:number; fixed?:boolean; onNavigate:(menu:Menu)=>void};
const items: {key:Menu; icon:string; label:string}[] = [
  {key:'home',icon:'⌂',label:'홈'},
  {key:'plan',icon:'☷',label:'작업 목록'},
  {key:'detail_page',icon:'▧',label:'상세페이지 제작'},
  {key:'document',icon:'▤',label:'결과물 모음'},
  {key:'analytics',icon:'⌁',label:'성과 확인'},
];
/** The home sidebar, shared by the workspaces and the detail builder. */
export default function WorkspaceMenu({name,active,count,fixed=false,onNavigate}:Props) {
  const studio=useContext(StudioContext);
  const navigate = (menu: Menu) => {
    // The archive owns the unselected/empty states; don't start a new project or guess a project from Home.
    if (active === 'home' && menu === 'document' && !activeProjectId() && studio) studio.navigate(menu);
    else onNavigate(menu);
  };
  return <aside className={"ax-home-sidebar ax-shared-workspace-menu"+(fixed?" ax-fixed-workspace-sidebar":"")} aria-label="주 메뉴">
    <button type="button" className="ax-home-logo" onClick={()=>studio?.navigate('landing')} aria-label="AX Studio 서비스 소개로 이동">
      <img className="ax-studio-icon" src="/favicon.svg?v=32" width={32} height={32} alt=""/>
        <img className="ax-studio-wordmark" src="/ax-studio.svg" width={122} height={22} alt="AX Studio"/>
    </button>
    <div className="ax-home-workspace"><span>WORKSPACE</span><strong>{name}님의 작업 공간</strong><small>1인 창작자의 첫 판매 준비</small></div>
    <nav className="ax-home-nav" data-name="Navigation - 워크스페이스">
      {items.map(item=><button key={item.key} type="button" className={'ax-sidebar-nav-item'+(active===item.key?' active':'')}
        aria-current={active===item.key?'page':undefined} onClick={()=>navigate(item.key)}>
        <span aria-hidden="true">{item.icon}</span>{item.label}
        {item.key==='plan' && count!==undefined && <em>{count}</em>}
      </button>)}
    </nav>
    <div className="ax-home-person"><span className="ax-home-avatar">{name.slice(0,1)}</span><span><strong>{name}님</strong><small>개인 워크스페이스</small></span></div>
    {sessionStorage.getItem('ax_access_token') && <button type="button" className="ax-logout-button ax-sidebar-logout" onClick={logoutSession}><span aria-hidden="true">↪</span> 로그아웃</button>}
  </aside>;
}
