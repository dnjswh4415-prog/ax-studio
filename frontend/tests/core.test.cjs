const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
// Load the pure TypeScript modules without adding a test runtime dependency.
const modules = new Map();
function load(name) {
  const filename = path.resolve(__dirname, '../src', name + '.ts');
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInThisContext('(function(exports, require, module) {' + code + '\n})', { filename })(
    module.exports,
    request => request.startsWith('./') ? load(request.slice(2)) : require(request),
    module,
  );
  return module.exports;
}
const { normalizeValues, projectValues, isSensitiveField, hydrateMissingFields } = load('fields');
const { calculatePricing } = load('pricing');
const { runInteraction } = load('actions');
const { currentCoachWriting } = load('coachWriting');
const { workflowStepForScreen } = load('workflow');

test('coach workflow follows the current page, including stage variants', () => {
  const screens = {
    target_revised: 'product', naming_manual: 'brand', sns_format_variant_b: 'sns_channel',
    pricing: 'pricing', shipping: 'shipping', preview_mobile: undefined, check_ready: undefined,
    brand_goal: undefined, plan: undefined,
  };
  for (const [screen, step] of Object.entries(screens)) {
    assert.equal(workflowStepForScreen(screen), step);
  }
});

test('legacy fields migrate; canonical values win regardless of insertion order', () => {
  for (const input of [
    { '이메일': 'old@example.com', email: 'new@example.com', '프로젝트 이름 · 필수': 'A' },
    { email: 'new@example.com', '이메일': 'old@example.com', '프로젝트 이름 · 필수': 'A' },
  ]) {
    const result = normalizeValues(input);
    assert.equal(result.email, 'new@example.com');
    assert.equal(result.projectName, 'A');
    assert.ok(!Object.hasOwn(result, '이메일'));
    assert.deepEqual(normalizeValues(result), result);
  }
});

test('DB hydration only fills missing fields and cannot overwrite user edits', () => {
  const current = { productName: '직접 입력한 작품', material: '유리', p1: '완료' };
  const saved = { productName: '오래된 저장값', dimensions: '15mL' };
  const merged = hydrateMissingFields(current, saved);
  assert.deepEqual(merged, {
    productName: '직접 입력한 작품', material: '유리', p1: '완료', dimensions: '15mL',
  });
  assert.equal(merged.p1, '완료');
  assert.notEqual(merged, current);
  assert.equal(hydrateMissingFields(current, { productName: '외부 값' }), current);
});

test('drafts omit credentials and personal authentication fields after migration', () => {
  const result = projectValues({
    '이메일': 'private@example.com', password: 'secret', '비밀번호 확인': 'secret',
    apiToken: 'token', refresh_token: 'token', clientSecret: 'secret',
    name: 'Name', phone: '010', rememberMe: true, projectName: 'Public project',
    coachQuestion: 'Private conversation', coachAnswer: 'Private coaching',
  });
  assert.deepEqual(result, { projectName: 'Public project' });
  assert.equal(isSensitiveField('passwordConfirmation'), true);
});

test('coaching sends only current page writing, without sample values or credentials', () => {
  const values = {
    storyTitle: 'Example', storyBody: '공예품'.repeat(500), material: 'Cotton',
    unitPrice: 0, password: 'secret', coachQuestion: 'Previous question',
  };
  const story = currentCoachWriting('story_edit', values, { storyTitle: 'Example' });
  assert.deepEqual(story, { storyBody: '공예품'.repeat(300) });
  assert.deepEqual(currentCoachWriting('pricing', values, {}), { unitPrice: 0 });
  assert.deepEqual(currentCoachWriting('login', values, {}), {});
});

test('pricing accepts migrated and legacy values with the same financial result', () => {
  const legacy = { '개당 상품 원가 (원)': '12,000', '예상 판매 수량 (개)': '80' };
  assert.deepEqual(calculatePricing(legacy), calculatePricing(normalizeValues(legacy)));
  assert.equal(calculatePricing(legacy).profit, 424000);
  assert.equal(calculatePricing({ expectedSales: 0 }).profit, -1400000);
  assert.equal(calculatePricing({ unitPrice: 0, shippingCharged: 0 }).breakeven, null);
  assert.equal(calculatePricing({ productionQuantity: 0 }).salesRatio, 0);
});

test('explicit actions navigate, save, and send payloads without UI labels', () => {
  const calls = [];
  const context = {
    screen: 'sns_format', values: { showPassword: false },
    navigate: (...args) => calls.push(['navigate', ...args]),
    action: (...args) => calls.push(['action', ...args]),
    setValue: (...args) => calls.push(['set', ...args]),
    save: () => calls.push(['save']),
  };
  runInteraction({ type: 'next' }, context);
  runInteraction({ type: 'action', name: 'generateContent', values: { kind: 'sns' } }, context);
  runInteraction({ type: 'toggle', key: 'showPassword' }, context);
  runInteraction({ type: 'save' }, context);
  assert.deepEqual(calls, [
    ['navigate', 'sns_settings'], ['action', 'generateContent', { kind: 'sns' }],
    ['set', 'showPassword', true], ['save'],
  ]);
});
