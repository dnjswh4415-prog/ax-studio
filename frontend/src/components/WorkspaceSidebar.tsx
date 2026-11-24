import { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { StudioContext } from '../interaction';
import { listAxProjects } from '../workspaceApi';
import WorkspaceMenu, { type WorkspaceMenuKey } from './WorkspaceMenu';

export interface WorkspaceSidebarProps { variant?: string }

function nameFromSession():string {
  try {
    const user=JSON.parse(sessionStorage.getItem('ax_user')||'null');
    return typeof user?.name==='string'?user.name.trim().replace(/님$/,'')||'창작자':'창작자';
  } catch { return '창작자'; }
}

/** Legacy Figma pages reserve 200 CSS px at left. Mount the same home menu
 * outside their transformed/scrolling canvas, so its size and logout never move. */
export function WorkspaceSidebar({variant='default'}:WorkspaceSidebarProps){
  const studio=useContext(StudioContext);
  const [count,setCount]=useState<number|undefined>(undefined);
  const screen=studio?.screen||variant;
  useEffect(()=>{
    let alive=true;
    if(sessionStorage.getItem('ax_access_token'))void listAxProjects().then(projects=>{
      if(alive)setCount(projects.length?projects.filter(p=>typeof p.fullyCompleted==='boolean'?!p.fullyCompleted:!['COMPLETED','COMPLETE','DONE'].includes(p.status.toUpperCase())).length:undefined);
    }).catch(()=>{});
    return()=>{alive=false;};
  },[screen]);
  const active:WorkspaceMenuKey=screen==='home'?'home':screen==='detail_page'?'detail_page':
    screen.startsWith('document')?'document':screen==='analytics'?'analytics':'plan';
  return createPortal(<WorkspaceMenu fixed name={nameFromSession()} active={active} count={count}
    onNavigate={menu=>studio?.navigate(menu)}/>,document.body);
}
