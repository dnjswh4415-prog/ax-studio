import {useEffect,useRef} from 'react';
import {EMPTY_DETAIL_DRAFT,saveDetailDraft,type DetailDraft} from '../../detailPageApi';

/** The API serializes writes per project. Ignore completions from a previous project or unmounted screen. */
export function useDetailAutosave(projectId:number|null,draft:DetailDraft,dirty:boolean,loadingDraft:boolean,setDirty:(dirty:boolean)=>void,setError:(message:string)=>void){
  const lastSavedRef = useRef('');
  const latestDraftRef = useRef<DetailDraft>(EMPTY_DETAIL_DRAFT);
  latestDraftRef.current = draft;

  const scope=useRef({projectId,mounted:true});
  scope.current.projectId=projectId;
  useEffect(()=>{scope.current.mounted=true;return()=>{scope.current.mounted=false;};},[]);
  // Debounced persistence of photo data and settings; never write to another project.
  useEffect(() => {
    if (!projectId || !dirty || loadingDraft) return;
    const snapshot = JSON.stringify(draft);
    if (snapshot === lastSavedRef.current) { setDirty(false); return; }
    const timer = window.setTimeout(() => {
      void saveDetailDraft(projectId, draft).then(() => {
        if(!scope.current.mounted||scope.current.projectId!==projectId)return;
        lastSavedRef.current = snapshot;
        // A previous save must not mark a newer, unsaved revision as clean.
        if (snapshot === JSON.stringify(latestDraftRef.current)) setDirty(false);
      }).catch(err => {if(scope.current.mounted&&scope.current.projectId===projectId)setError(err instanceof Error ? err.message : '임시저장에 실패했어요.');});
    }, 850);
    return () => window.clearTimeout(timer);
  }, [projectId, draft, dirty, loadingDraft]);


  return lastSavedRef;
}
