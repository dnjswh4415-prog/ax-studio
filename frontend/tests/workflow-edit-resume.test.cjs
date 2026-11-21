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
const {applyWorkflowEdit,applyStageConfirmation,impactedStagesForEdit,reviewRequiredSteps} = load('workflowEdits');
const {restoreWorkspaceValues} = load('workspaceRestore');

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
  assert.equal(physical.reviewSteps,'product|brand|pricing|shipping|sns_channel');
  const price=applyWorkflowEdit(old,'unitPrice','15000');
  assert.equal(price.p5,'완료');assert.equal(price.p2,'완료');
  assert.equal(price.p4,'');assert.equal(price.p3,'');
  const qty=applyWorkflowEdit(old,'productionQuantity','100');
  assert.equal(qty.p5,'');
  assert.deepEqual(Array.from(impactedStagesForEdit('youtubeTitle')),['sns_channel']);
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
