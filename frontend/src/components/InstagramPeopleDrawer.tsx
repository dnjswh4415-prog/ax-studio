import {useEffect,useRef,useState} from 'react';
export function InstagramPeopleDrawer({kind,names,close,save}:{kind:'tags'|'collaborators';names:string[];close:()=>void;save:(names:string[])=>Promise<void>}){
  const dialog=useRef<HTMLDialogElement>(null);const [selected,setSelected]=useState(names),[query,setQuery]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const title=kind==='tags'?'인물 태그':'공동 작업자 초대',limit=kind==='tags'?20:3;
  useEffect(()=>{dialog.current?.showModal();},[]);
  const add=()=>{const value=query.replace(/^@/,'').trim();if(!/^[A-Za-z0-9._]{1,30}$/.test(value)){setError('정확한 Instagram 사용자 이름을 입력해 주세요.');return;}if(selected.length>=limit){setError(`최대 ${limit}명까지 선택할 수 있어요.`);return;}setSelected([...new Set([...selected,value])]);setQuery('');setError('');};
  return <dialog ref={dialog} className="ig-dialog ig-people-drawer" aria-labelledby="ig-people-title" onCancel={close} onClose={close}>
    <button type="button" className="ig-dialog-close" aria-label="닫기" onClick={close}>×</button><h2 id="ig-people-title">{title}</h2>
    <p>{kind==='tags'?'카드에 함께 나온 사람의 계정을 태그해요.':'함께 게시할 계정을 초대해요. 상대방이 수락해야 표시돼요.'}</p>
    <form onSubmit={e=>{e.preventDefault();add();}}><label htmlFor="ig-people-query">Instagram 사용자 이름</label><div className="ig-people-search"><input id="ig-people-query" value={query} maxLength={31} onChange={e=>setQuery(e.target.value)} placeholder="@사용자 이름"/><button type="submit" className="ig-secondary">선택</button></div></form>
    <p>선택한 계정 {selected.length} / {limit}</p><div className="ig-people-chips">{selected.map(name=><button type="button" key={name} onClick={()=>setSelected(selected.filter(value=>value!==name))}>@{name} ×</button>)}</div>
    <p className="ig-muted">Meta API는 전체 사용자 검색을 제공하지 않습니다. 정확한 사용자 이름을 입력해 주세요. 비공개 계정 등 제한은 게시 시 확인됩니다.</p>{error&&<p role="alert">{error}</p>}
    <div className="ig-dialog-actions"><button type="button" className="ig-secondary" disabled={busy} onClick={close}>취소</button><button type="button" className="ig-primary" disabled={busy} onClick={()=>{setBusy(true);void save(selected).then(close).catch(e=>{setError(e instanceof Error?e.message:'저장하지 못했어요.');setBusy(false);});}}>완료</button></div>
  </dialog>;
}
