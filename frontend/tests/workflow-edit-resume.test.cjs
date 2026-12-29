const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const src = path.join(__dirname, '..','src');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const module = {exports:{}}; cache.set(file,module);
  const text = fs.readFileSync(path.join(src, file+'.ts'),'utf8');
  const code = ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,
    require: relative => {if(!relative.startsWith('./'))throw Error(relative);return load(path.posix.normalize(path.posix.join(path.posix.dirname(file),relative)))},
  });
  return module.exports;
}
const {applyWorkflowEdit,applyStageConfirmation,impactedStagesForEdit,reviewRequiredSteps,applyBrandConceptSelection} = load('workflowEdits');
const {restoreWorkspaceValues} = load('workspaceRestore');
const {workflowStatus}=load('workflowStatus');
test('existing brand is not completed until manual name is saved; slogan optional',()=>{
  const pending={p1:'완료',brandingExists:'YES',brandingDirty:'YES',p2:'진행 중'};
  assert.equal(workflowStatus(pending).brand,'pending');
  const saved=applyStageConfirmation({...pending,brandingConcept:'MANUAL',brandName:'기존 브랜드',slogan:''},'brand');
  assert.equal(workflowStatus(saved).brand,'done');
  assert.equal(workflowStatus(applyWorkflowEdit(saved,'brandName','수정 브랜드')).brand,'pending');
  const flow=fs.readFileSync(path.join(src,'StudioFlow.tsx'),'utf8');
  const naming=fs.readFileSync(path.join(src,'pages/BrandNamingPage.tsx'),'utf8');
  assert.match(flow,/hasBrand \? 'naming_manual' : 'brand'/);
  assert.doesNotMatch(naming, /useEffect\(/);
  assert.match(naming, /onClick=\{\(\) => void regenerate\(\)\}/);
  const chosen = applyStageConfirmation({...pending, brandingConcept:'B', brandName:'새 이름', slogan:''}, 'brand');
  assert.equal(workflowStatus(chosen).brand, 'done');
});

test('editing a brand slogan does not invalidate sales and production',()=>{
  const old={brandName:'향기',slogan:'오늘의 향',p1:'완료',p2:'완료',p4:'완료',p5:'완료',p3:'완료',
    unitPrice:'12000',productionQuantity:'200',shippingDailyCapacity:'15'};
  const next=applyWorkflowEdit(old,'slogan','바뀐 문구');
  assert.equal(next.p1,'완료');
  assert.equal(next.p2,''); assert.equal(next.p3,'');
  assert.equal(next.p4,'완료');assert.equal(next.p5,'완료');
  assert.equal(next.unitPrice,'12000');assert.equal(next.productionQuantity,'200');
  assert.equal(next.reviewSteps,'brand|sns_channel');
  assert.equal(applyWorkflowEdit(next,'slogan','바뀐 문구'),next);
  const confirmed=applyStageConfirmation(next,'brand');
  assert.equal(confirmed.p2,'완료');
  assert.equal(confirmed.p3,'');
  assert.equal(confirmed.reviewSteps,'sns_channel');
});
test('edits invalidate only data-dependent confirmations, not saved values',()=>{
  const old={material:'유리',p1:'완료',p2:'완료',p4:'완료',p5:'완료',p3:'완료',unitCost:'9000',shippingBufferDays:'4'};
  const physical=applyWorkflowEdit(old,'material','종이');
  assert.equal(physical.unitCost,'9000'); assert.equal(physical.shippingBufferDays,'4');
  assert.equal(physical.reviewSteps,'product');
  assert.equal(physical.advisorySteps,'brand|pricing|shipping|sns_channel');
  assert.equal(physical.p2,'완료');assert.equal(physical.p4,'완료');assert.equal(physical.p5,'완료');assert.equal(physical.p3,'완료');
  const price=applyWorkflowEdit(old,'unitPrice','15000');
  assert.equal(price.p5,'완료');assert.equal(price.p2,'완료');
  assert.equal(price.p4,'');assert.equal(price.p3,'');
  const qty=applyWorkflowEdit(old,'productionQuantity','100');
  assert.equal(qty.p5,'');
  assert.deepEqual(Array.from(impactedStagesForEdit('youtubeTitle')),['sns_channel']);
});
test('external branding is not needlessly reset by editing an earlier product description',()=>{
  const old={brandingExists:'YES',brandingDirty:'NO',p1:'완료',p2:'보유 · 생략',
    p4:'완료',p5:'완료',p3:'완료',productName:'old'};
  const next=applyWorkflowEdit(old,'productName','new');
  assert.equal(next.brandingDirty,'NO');
  assert.equal(next.p2,'보유 · 생략');
  assert.equal(next.p4,'완료');assert.equal(next.p5,'완료');
  assert.equal(next.p1,'');assert.equal(next.p3,'완료');
  assert.equal(next.reviewSteps,'product');assert.equal(next.advisorySteps,'sns_channel');
});
test('old confirmation flags and cleared values do not turn into completion by editing',()=>{
  const old={slogan:'old',p2:'',p4:'완료',p5:'완료',p3:'완료',reviewSteps:'brand|sns_channel'};
  const next=applyWorkflowEdit(old,'slogan','');
  assert.equal(next.slogan,'');
  assert.equal(next.p4,'완료');assert.equal(next.p5,'완료');
  assert.equal(next.reviewSteps,'brand|sns_channel');
  const after=applyWorkflowEdit(next,'p2','완료');
  assert.equal(after.reviewSteps,'sns_channel');
  assert.equal(after.brandingDirty,'NO');
  assert.deepEqual(Array.from(reviewRequiredSteps(after)),['sns_channel']);
});
test('snapshot takes precedence over old official brand while intentional empty strings stay empty',()=>{
  const persisted={projectName:'DB',brandName:'공식 이름',slogan:'기존 문구',productionQuantity:'120'};
  const branding={brandName:'서버 이름',slogan:'서버 문구'};
  const draft={brandName:'사용자 편집',slogan:'',productionQuantity:'150',password:'DO_NOT_STORE',reviewSteps:'brand'};
  const res=restoreWorkspaceValues(persisted,branding,draft);
  assert.equal(res.brandName,'사용자 편집');assert.equal(res.slogan,'');
  assert.equal(res.productionQuantity,'150');assert.equal(res.reviewSteps,'brand');
  assert.equal(res.password,undefined);
  assert.equal(res.projectName,'DB');
});
test('empty and returned draft storage does not leak into another project',async()=>{
  const contents=fs.readFileSync(path.join(src,'draftApi.ts'),'utf8');
  assert.match(contents,/pendingByProject/);
  assert.match(contents,/pendingByProject\.set\(projectId, current\)/);
  assert.match(contents,/const payload = JSON\.stringify\(\{ screen, values \}\)/);
});
test('async saves for one project arrive in order, even if the first request is slow',async()=>{
  const raw=fs.readFileSync(path.join(src,'draftApi.ts'),'utf8');
  const js=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const m={exports:{}};
  let releaseFirst;
  const calls=[];
  const store={getItem(key){
    return key==='ax_access_token'?'demo-token':key==='ax_user'?JSON.stringify({id:1}):
      key==='ax_active_project_1'?'20':null;
  }};
  vm.runInNewContext(js,{module:m,exports:m.exports,sessionStorage:store,
    fetch:async(_url,request)=>{
      calls.push(JSON.parse(request.body));
      if(calls.length===1)await new Promise(resolve=>{releaseFirst=resolve;});
      return {ok:true,status:204};
    },
  });
  const draft=m.exports.saveAxDraft;
  const first=draft('product',{productName:'이전 입력'});
  const second=draft('pricing',{productName:'최신 입력'});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,1,'second write cannot overtake the first');
  releaseFirst();
  await Promise.all([first,second]);
  assert.equal(calls.length,2);
  assert.equal(calls[0].values.productName,'이전 입력');
  assert.equal(calls[1].values.productName,'최신 입력');
  assert.equal(calls[1].screen,'pricing');
});
test('a failed draft write must not block a later retry',async()=>{
  const raw=fs.readFileSync(path.join(src,'draftApi.ts'),'utf8');
  const js=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const m={exports:{}};
  let count=0;
  const store={getItem(key){
    return key==='ax_access_token'?'demo-token':key==='ax_user'?JSON.stringify({id:1}):
      key==='ax_active_project_1'?'20':null;
  }};
  vm.runInNewContext(js,{module:m,exports:m.exports,sessionStorage:store,
    fetch:async()=>{
      count++;
      return count===1?{ok:false,status:500,text:async()=> 'failed'}:{ok:true,status:204};
    },
  });
  await assert.rejects(m.exports.saveAxDraft('product',{productName:'old'}),/HTTP 500/);
  await m.exports.saveAxDraft('product',{productName:'new'});
  assert.equal(count,2);
});
test('flow preserves draft before route switch, and return navigation checks prerequisites',()=>{
  const flow=fs.readFileSync(path.join(src,'StudioFlow.tsx'),'utf8');
  const header=fs.readFileSync(path.join(src,'components/ProjectHeader.tsx'),'utf8');
  assert.match(flow,/returnToScreen/);
  assert.match(flow,/const returnToWork =/);
  assert.match(flow,/firstIncompletePrerequisite\(/);
  assert.match(flow,/persistDraftNow\(false, screen\)/);
  assert.match(flow,/window\.addEventListener\('beforeunload'/);
  assert.match(flow,/1400/);
  assert.match(flow,/restoreWorkspaceValues\(/);
  assert.match(header,/ax-header-return-to-work/);
  const figmaActions=fs.readFileSync(path.join(src,'components/AXPageFixes.tsx'),'utf8');
  assert.ok(figmaActions.includes("nextScreen = 'pricing'"), 'Figma naming confirmation must not skip to SNS');
});

test('reopening or reselecting an unchanged confirmed B keeps the name and later steps',()=>{
  const old={p1:'완료',p2:'완료',p4:'완료',p5:'완료',brandingDirty:'NO',
    brandingConcept:'B',brandingConceptName:'15ml 무드 포켓',brandName:'두번향',slogan:'오늘의 향',tone:'차분함'};
  const same=applyBrandConceptSelection(old,{conceptCode:'B',conceptName:'15ml 무드 포켓',
    status:'CONFIRMED',brandName:'두번향',slogan:'오늘의 향',tone:'차분함'});
  assert.equal(same.brandName,'두번향');
  assert.equal(workflowStatus(same).brand,'done');
  assert.equal(same.p4,'완료');assert.equal(same.p5,'완료');
  assert.equal(load('workflow').brandNamingScreen(same),'naming_b');
  assert.equal(load('workflow').brandNamingScreen({...same,brandingConcept:'A'}),'naming');
});
test('switching A/B clears the old name and draft, then explicit confirmation unlocks sales without clearing it',()=>{
  const old={p1:'완료',p2:'완료',p4:'완료',p5:'완료',p3:'완료',brandingDirty:'NO',
    brandingConcept:'B',brandingConceptName:'15ml 무드 포켓',brandName:'두번향',
    slogan:'옛 문구',tone:'옛 말투',brandTone:'옛 말투',unitPrice:'15000',shippingDailyCapacity:'15'};
  const switched=applyBrandConceptSelection(old,{conceptCode:'A',conceptName:'두 번의 전환',
    status:'CONCEPT_SELECTED',brandName:null,slogan:null,tone:null});
  assert.equal(switched.brandName,'');assert.equal(switched.slogan,'');
  assert.equal(switched.tone,'');assert.equal(switched.brandTone,'');
  assert.equal(workflowStatus(switched).brand,'pending');
  assert.equal(switched.p4,'완료');assert.equal(switched.p5,'완료');
  assert.equal(switched.reviewSteps,'brand|sns_channel');
  const restored=restoreWorkspaceValues({}, {brandName:'두번향'}, switched);
  assert.equal(restored.brandName,'');
  const confirmed=applyStageConfirmation({...restored,brandName:'새 이름'},'brand');
  assert.equal(workflowStatus(confirmed).brand,'done');
  assert.equal(load('workflowStatus').firstIncompletePrerequisite('pricing',workflowStatus(confirmed)),undefined);
  assert.equal(confirmed.unitPrice,'15000');assert.equal(confirmed.shippingDailyCapacity,'15');
  assert.equal(confirmed.p4,'완료');assert.equal(confirmed.p5,'완료');
  assert.equal(confirmed.reviewSteps,'sns_channel');
  const regenerated=applyBrandConceptSelection(old,{conceptCode:'B',conceptName:'새로운 B',
    status:'CONCEPT_SELECTED'});
  assert.equal(regenerated.brandName,'');assert.equal(workflowStatus(regenerated).brand,'pending');
});

test('undo survives draft reload and restores only locally invalidated stages',()=>{
  const old={p1:'완료',p2:'완료',p4:'완료',p5:'완료',p3:'완료',material:'유리',dimensions:'15ml',unitPrice:'15000'};
  let next=applyWorkflowEdit(old,'material','종이');
  next=applyWorkflowEdit(next,'dimensions','30ml');
  next=JSON.parse(JSON.stringify(next));
  next=applyWorkflowEdit(next,'material','유리');
  assert.equal(next.p1,'');assert.equal(next.advisorySteps,'brand|pricing|shipping|sns_channel');
  next=applyWorkflowEdit(next,'dimensions','15ml');
  assert.equal(next.p1,'완료');assert.equal(next.reviewSteps,'');assert.equal(next.advisorySteps,'');
  let price=applyWorkflowEdit(old,'unitPrice','20000');
  price=applyWorkflowEdit(price,'p4',''); // dedicated server reports DRAFT
  price=applyWorkflowEdit(price,'unitPrice','15000');
  assert.equal(price.p4,'');assert.equal(price.p5,'완료');
  assert.equal(applyWorkflowEdit(old,'unitPrice','15,000').p4,'완료');
});
test('existing rows may be opened while never-started rows remain sequential',()=>{
  const {stageEntryBlocker}=load('workflowStatus');
  const previous={p1:'완료',p2:'완료',p4:'완료',p5:'완료',material:'유리'};
  const edited=applyWorkflowEdit(previous,'material','종이');
  assert.equal(stageEntryBlocker('brand',edited),undefined);
  assert.equal(stageEntryBlocker('shipping',edited),undefined);
  assert.equal(stageEntryBlocker('sns_channel',edited),'product');
  assert.equal(stageEntryBlocker('shipping',edited,false),'product');
  const newProject={};
  assert.equal(stageEntryBlocker('pricing',newProject),'product');
  const changed=applyWorkflowEdit(previous,'productionQuantity','200');
  assert.equal(changed.p5,'');assert.equal(stageEntryBlocker('shipping',changed),undefined);
});

test('advisory changes do not prevent independent hard-edit undo',()=>{
  const old={p1:'완료',p2:'완료',p4:'완료',p5:'완료',p3:'완료',material:'유리',unitPrice:'15000'};
  let edited=applyWorkflowEdit(old,'material','종이');
  edited=applyWorkflowEdit(edited,'unitPrice','20000');
  edited=applyWorkflowEdit(edited,'unitPrice','15000');
  assert.equal(edited.p4,'완료');assert.equal(edited.p3,'완료');
  assert.equal(edited.reviewSteps,'product');
  assert.equal(edited.advisorySteps,'brand|pricing|shipping|sns_channel');
});
test('legacy approvals recover only when dedicated DB confirms matching saved inputs',()=>{
  const {reconcileOfficialStages}=load('workspaceRestore');
  const old={p1:'완료',p2:'',p4:'',p5:'',p3:'',brandingDirty:'YES',brandName:'두번향',
    unitPrice:'15000',productionQuantity:'100',shippingDailyCapacity:'10',reviewSteps:'brand|pricing|shipping|sns_channel'};
  const records=[{step:'brand',confirmed:true,fields:{brandName:'두번향'}},
    {step:'pricing',confirmed:true,fields:{unitPrice:'15000',productionQuantity:'100'}},
    {step:'shipping',confirmed:true,fields:{shippingDailyCapacity:'10'},dependencies:{productionQuantity:'100'}}];
  const repaired=reconcileOfficialStages(old,records);
  assert.equal(repaired.p2,'완료');assert.equal(repaired.p4,'완료');assert.equal(repaired.p5,'완료');
  assert.equal(repaired.p3,'');assert.equal(repaired.reviewSteps,'sns_channel');
  const changed=reconcileOfficialStages({...old,productionQuantity:'200'},records);
  assert.equal(changed.p4,'');assert.equal(changed.p5,'');assert.equal(changed.productionQuantity,'200');
  assert.equal(reconcileOfficialStages({...repaired,unitPrice:'20000'},records).p4,'');
  assert.equal(reconcileOfficialStages({...old,brandName:''},records).p2,'');
});

test('legacy stale review marker cannot prevent a real edit invalidating a confirmed stage',()=>{
  const original={p3:'완료',youtubeTitle:'기존 제목',reviewSteps:'sns_channel'};
  const edited=applyWorkflowEdit(original,'youtubeTitle','새 제목');
  assert.equal(edited.p3,'');
  assert.equal(applyWorkflowEdit(edited,'youtubeTitle','기존 제목').p3,'완료');
  const legacyBrand={brandingExists:'YES',brandName:'기존 브랜드'};
  assert.equal(workflowStatus(applyWorkflowEdit(legacyBrand,'brandName','새 이름')).brand,'pending');
});
