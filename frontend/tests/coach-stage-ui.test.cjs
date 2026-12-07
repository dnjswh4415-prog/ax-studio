const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const modules = new Map();
function load(relative) {
  const file = relative.replace(/\.ts$/, '') + '.ts';
  if (modules.has(file)) return modules.get(file).exports;
  const module = { exports: {} }; modules.set(file, module);
  const js = ts.transpileModule(read('src/' + file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(js, { module, exports: module.exports,
    require: imported => {
      if (!imported.startsWith('./')) throw new Error('Unknown dependency '+imported);
      return load(path.posix.normalize(path.posix.join(path.posix.dirname(file), imported)));
    },
  });
  return module.exports;
}

test('micro progress covers all five AX stages, with exact labels and positions', () => {
  const { stageMicroProgress } = load('stageMicroProgress');
  const samples = [
    ['product', {}, 0, 3],
    ['target', {}, 1, 3],
    ['target_applied', {}, 2, 3],
    ['brand', {}, 0, 2],
    ['brand_b', {}, 0, 2],
    ['naming', {}, 1, 2],
    ['naming_selected', {}, 1, 2],
    ['naming_manual', {}, 0, 1],
    ['pricing', {pricingSubstep:'analysis'}, 1, 3],
    ['pricing', {pricingSubstep:'confirm'}, 2, 3],
    ['shipping', {shippingSubstep:'review'}, 1, 3],
    ['sns_channel', {}, 0, 5],
    ['sns_youtube', { youtubeView:'coach' }, 2, 5],
    ['sns_youtube', { youtubeView:'video' }, 3, 5],
    ['sns_youtube', { youtubeView:'publish' }, 4, 5],
  ];
  for (const [screen, values, index, count] of samples) {
    const result = stageMicroProgress(screen, values);
    assert.equal(result.index, index, screen);
    assert.equal(result.labels.length, count, screen);
    assert.equal(result.current, result.labels[index]);
  }
  assert.equal(stageMicroProgress('landing', {}), null);
});

test('coach apply only changes allowlisted current step and advises dependent content review', () => {
  const { applyCoachPatch } = load('coachApply');
  const current = { productName: '옛 이름', material: '유리', p1:'완료', p2:'완료', p4:'완료', p5:'완료', p3:'완료' };
  const result = applyCoachPatch('product', current,
    { productName:'새로운 향수', password:'bad', p1:'완료', unitPrice:'1000' });
  assert.equal(result.next.productName,'새로운 향수');
  assert.equal(result.next.p1,'');
  assert.equal(result.next.p2,'완료');
  assert.equal(result.next.p3,'완료');
  assert.equal(result.next.advisorySteps,'brand|sns_channel');
  assert.equal(result.next.password,undefined);
  assert.equal(result.next.unitPrice,undefined);
  assert.equal(result.applied.join(','),'productName');
  assert.equal(applyCoachPatch('home', current, { productName:'unauthorized' }).applied.length, 0);
});

test('refuse unsafe numeric price and blank text changes', () => {
  const { applyCoachPatch } = load('coachApply');
  const current={unitPrice:'1000',p4:'완료'};
  assert.equal(applyCoachPatch('pricing',current,{unitPrice:'-3'}).applied.length,0);
  assert.equal(applyCoachPatch('pricing',current,{unitPrice:'NaN'}).applied.length,0);
  assert.equal(applyCoachPatch('pricing',current,{unitPrice:'2,000'}).next.unitPrice,'2,000');
  assert.equal(applyCoachPatch('product',{}, {productName:'   '}).applied.length,0);
});

test('Instagram applies full captions only to Instagram and preserves other workflow data', () => {
  const { applyCoachPatch } = load('coachApply');
  const caption = '가'.repeat(2200);
  const original = { instagramCaption: '기존', youtubeTitle: '유튜브', p1: '완료', p3: '완료' };
  const result = applyCoachPatch('sns_instagram', original,
    { instagramCaption: caption, instagramTitle: '나'.repeat(31), youtubeTitle: '변경 금지', password: 'secret' });
  assert.equal(result.applied.join(','), 'instagramCaption');
  assert.equal(result.next.instagramCaption, caption);
  assert.equal(result.next.youtubeTitle, '유튜브');
  assert.equal(result.next.p1, '완료'); assert.equal(result.next.p3, '');
  assert.equal(original.instagramCaption, '기존');
  assert.equal(applyCoachPatch('sns_youtube', original, { instagramCaption: caption }).applied.length, 0);
  assert.equal(applyCoachPatch('sns_instagram', original, { instagramCaption: '가'.repeat(2201) }).applied.length, 0);
});

test('AX drawer toggles from header and legacy Figma panels are hidden', () => {
  const hdr=read('src/components/ProjectHeader.tsx');
  const flow=read('src/StudioFlow.tsx');
  const css=read('src/ax-unified-coach-ui.css');
  assert.match(hdr, /ax-header-coach-toggle/);
  assert.match(hdr, /ctx\.chat\?\.setOpen\(!ctx\.chat\.open\)/);
  assert.match(flow, /<aside className="ax-coach-drawer" role="complementary"/);
  assert.doesNotMatch(flow, /chat\\.open && <div className="ax-coach-drawer-overlay"/);
  assert.match(css, /\.ax-entry-root \.ax-coach-chat \{ display: none !important; \}/);
  assert.match(css, /font-family: 'Asta Sans'/);
});

test('the workspace uses one viewport, independent rails, and a reserved footer', () => {
  const css=read('src/ax-workspace-fixes.css');
  const flow=read('src/StudioFlow.tsx');
  assert.ok(css.includes('top:var(--ax-rails-end)!important'));
  assert.ok(css.includes('bottom:var(--ax-footer-reserve)!important'));
  assert.ok(css.includes('--ax-footer-reserve:74px'));
  assert.ok(css.includes('position:static!important'));
  assert.ok(css.includes('overflow-y:auto!important'));
  assert.ok(css.includes('overflow:visible!important'));
  assert.ok(flow.includes("const coachAvailable = workspaceScreen || detailScreen || screen === 'home'"));
  assert.ok(flow.includes("const coachVisible = coachAvailable && chat.open"));
  assert.ok(flow.includes("const coachDocked = coachVisible && viewport.width >= 1200"));
  assert.ok(flow.includes("const fluidWorkspace = workspaceScreen;"));
  assert.ok(flow.includes("const canvasHeight = viewportScreen ? viewport.height / scale : meta.height"));
  assert.ok(flow.includes("overflow: viewportScreen ? 'hidden' : 'auto'"));
  assert.ok(flow.includes("transform: landing ? 'none'"));
  assert.ok(flow.includes("WorkflowFooterNav"));
});

test('landing has no coach reservation and shipping reuses the real SVG style', () => {
  const css=read('src/ax-workspace-fixes.css');
  const shipping=read('src/pages/ShippingPage.tsx');
  const icons=read('src/components/PricingIcon.tsx');
  assert.ok(css.includes('.ax-entry-root.ax-landing-screen .ax-landing-scroll'));
  for (const name of ['factory','calendar','inventory','delivery','lock']) {
    assert.ok(shipping.includes('kind="' + name + '"'), name);
    assert.ok(icons.includes(name + ':'), name);
  }
});

test('signup consent is a real controlled checkbox', () => {
  const signup=read('src/pages/SignupPage.tsx');
  assert.match(signup, /type="checkbox"/);
  assert.match(signup, /checked=\{agreed\}/);
  assert.match(signup, /studio\?\.setValue\('termsAgreed', event\.target\.checked\)/);
  assert.match(signup, /required/);
});

test('pricing uses a visible SVG icon for every input and result card', () => {
  const pricing=read('src/pages/PricingPage.tsx');
  const icons=read('src/components/PricingIcon.tsx');
  for(const kind of ['product','sale','delivery','cost','summary']) {
    assert.ok(pricing.includes('kind="' + kind + '"'), kind);
    assert.ok(icons.includes(kind + ':'), kind);
  }
  assert.match(icons, /<svg viewBox/);
});

test('shared back and forward navigation respects original stage validations', () => {
  const nav=read('src/components/WorkflowFooterNav.tsx');
  const flow=read('src/StudioFlow.tsx');
  assert.match(nav, /studio\.navigate\(route\.next\)/);
  assert.match(nav, /disabled=\{!route\.next \|\| studio\.draftStatus === 'saving'\}/);
  assert.match(flow, /validateProductData\(currentValues\)/);
  assert.match(flow, /saveProductTarget\(/);
});

test('assistant reply apply calls a server-verified suggestion endpoint', () => {
  const panel=read('src/components/AXCoachPanel.tsx');
  const api=read('src/coachApi.ts');
  const flow=read('src/StudioFlow.tsx');
  assert.match(panel, /바로 적용하기/);
  assert.match(panel, /suggestCoachChanges\(chat\.projectId/);
  assert.match(api, /\/coach\/suggestions/);
  assert.match(flow, /applyCoachPatch\(screen, latestValuesRef\.current, changes\)/);
  assert.match(flow, /await saveAxDraft\(screen, projectValues\(next\)\)/);
});

test('substep bars are positioned outside the scrollable task surface', () => {
  const css=read('src/ax-workspace-fixes.css');
  const source=read('src/components/StageProgress.tsx');
  assert.ok(css.includes('> .ax-global-substep{'));
  assert.match(css, /position:absolute!important/);
  assert.match(css, /Task content/);
  assert.match(source, /stageMicroProgress\(ctx\.screen, ctx\.values\)/);
});

 test('coach sees current shipping and YouTube values without credentials or example values', () => {
  const { currentCoachWriting } = load('coachWriting');
  const shipping = currentCoachWriting('shipping', {
    shippingStartDate:'2026-12-01', shippingDailyCapacity:18, shippingSampleCount:0,
    shippingBufferDays:3, password:'secret'
  }, { shippingBufferDays:3 });
  assert.equal(shipping.shippingStartDate,'2026-12-01');
  assert.equal(shipping.shippingDailyCapacity,18);
  assert.equal(shipping.shippingSampleCount,0);
  assert.equal(shipping.shippingBufferDays,undefined);
  assert.equal(shipping.password,undefined);
  const youtube = currentCoachWriting('sns_youtube', {
    youtubeTitle:'현재 제목', youtubeDescription:'가'.repeat(3500), accessToken:'secret'
  }, {});
  assert.equal(youtube.youtubeTitle,'현재 제목');
  assert.equal(youtube.youtubeDescription.length,3500);
  assert.equal(youtube.accessToken,undefined);
  assert.equal(currentCoachWriting('sns_instagram', {youtubeTitle:'다른 채널'}, {}).youtubeTitle,undefined);
});
