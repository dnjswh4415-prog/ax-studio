const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const java = name => fs.readFileSync(path.join(__dirname, '../../src/main/java/com/localfunding/ax', name), 'utf8');
const compile = file => {
  const source = read(file);
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(js, { module, exports: module.exports, require: () => ({}) });
  return module.exports;
};

test('root / shows the Figma public landing, with login and signup routes available', () => {
  const main = read('src/main.tsx');
  const routes = read('src/routing.ts');
  const manifest = JSON.parse(read('src/screen-manifest.json'));
  const index = read('src/pages/LandingPage.tsx');
  assert.match(main, /pathname \|\| queryScreen \|\| 'landing'/);
  assert.match(main, /selected === 'landing' \? '\/'/);
  assert.match(routes, /landing: \{ page: 'LandingPage'/);
  assert.ok(manifest.some(item => item.key === 'landing' && item.nodeId === '2896:1605'));
  assert.match(index, /go\(signedIn \? 'home' : 'login'\)/);
  assert.match(index, /go\(signedIn \? 'home' : 'signup'\)/);
  for (const label of ['만들었다면,', '이제 팔아 볼 차례','주요 기능','AX 코치','시작 가이드']) {
    assert.ok(index.includes(label), label);
  }
});

test('public index and social login buttons retain guarded routes', () => {
  const guard = read('src/sessionGuard.ts');
  const login = read('src/pages/LoginPage.tsx');
  const api = read('src/authApi.ts');
  assert.match(guard, /'landing', 'login'/);
  assert.ok(login.includes("interaction={{ type: 'action', name: 'kakao' }}"));
  assert.ok(login.includes("interaction={{ type: 'action', name: 'naver' }}"));
  assert.ok(api.includes("case 'kakao':") && api.includes("case 'naver':"));
});

test('completed project cards depend on five explicit saved stage flags, not last screen', () => {
  const backend = java('controller/AxProjectWorkspaceController.java');
  const home = read('src/pages/HomePage.tsx');
  const api = read('src/workspaceApi.ts');
  assert.match(backend, /draft_content/);
  for (const flag of ['p1', 'p2', 'p3', 'p4', 'p5']) {
    assert.ok(backend.includes('path("' + flag + '")'), flag);
  }
  assert.match(backend, /completedSteps == 5/);
  assert.match(backend, /row\.put\("fullyCompleted", complete\)/);
  assert.match(api, /fullyCompleted\?: boolean/);
  assert.match(home, /finishedStageCount\(project\)/);
  assert.match(home, /첫 판매 준비 완료/);
  assert.doesNotMatch(home, /stageFor\(project\.lastScreen\)/);
});

test('editing confirmed branding makes it pending until re-confirmed', () => {
  const { workflowStatus } = compile('src/workflowStatus.ts');
  const originallyDone = {p1: '완료', p2: '완료', brandName: '내 브랜드',
    slogan: '슬로건', brandingConcept: 'A'};
  assert.equal(workflowStatus(originallyDone).brand, 'done');
  assert.equal(workflowStatus({ ...originallyDone, brandingDirty: 'YES', p2: '' }).brand, 'pending');
  assert.equal(workflowStatus({ ...originallyDone, brandingDirty: 'NO' }).brand, 'done');
});

test('completed stages return to editable screens, not forced result pages', () => {
  const task = read('src/pages/TaskListPage.tsx');
  const price = read('src/pages/PricingPage.tsx');
  const shipping = read('src/pages/ShippingPage.tsx');
  const flow = read('src/StudioFlow.tsx');
  assert.match(task, /done \? '수정하기' : '시작하기'/);
  assert.ok(price.includes("setSection('input'); // editable revisit"));
  assert.match(shipping, /useState<Phase>\('edit'\)/);
  assert.match(flow, /brandingDirty: 'NO'/);
  assert.match(flow, /await saveAxDraft\('pricing', projectValues\(confirmedValues\)\)/);
  assert.match(flow, /const confirmingEditedBrand =/);
});

test('changing earlier product, brand, price or shipping values invalidates future confirmations', () => {
  const flow = read('src/StudioFlow.tsx');
  for (const expected of [
    "p1:'',p2:'',p4:'',p5:'',p3:'',brandingDirty:'YES'",
    "p2:'',p4:'',p5:'',p3:'',brandingDirty:'YES'",
    "p4:'',p5:'',p3:''",
    "p5:'',p3:''",
  ]) assert.ok(flow.includes(expected), expected);
  assert.match(flow, /if \(values\[canonical\] === value\) return/);
});

test('home completion presentation uses green state styling', () => {
  const css = read('src/pages/home-page.css');
  assert.match(css, /\.is-completed \.ax-home-project-progress>span/);
  assert.match(css, /#1e9878/);
});
