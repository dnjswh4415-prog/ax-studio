const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const read = relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');
const moduleText = read('src/productValidation.ts');
const compiled = ts.transpileModule(moduleText, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const script = { exports: {} };
vm.runInNewContext(compiled, { module: script, exports: script.exports });
const { validateProductData, requiredProductFields } = script.exports;

const complete = {
  productName: '향수 15mL',
  material: '향수 원액 · 유리 용기',
  productContents: '유리병 · 펌프 · 캡',
  dimensions: '15mL',
  usageInstructions: '실내에 1~2회 분사',
  creativeIntent: '일상의 공간에 향을 더하기',
};

test('six actual product fields are required', () => {
  assert.equal(requiredProductFields.length, 6);
  for (const { key, label } of requiredProductFields) {
    const values = { ...complete, [key]: '  ' };
    const result = validateProductData(values);
    assert.equal(result.ok, false, key);
    assert.equal(result.firstKey, key);
    assert.match(result.message, new RegExp(label));
  }
});

test('blank and whitespace-only inputs never pass validation', () => {
  const result = validateProductData({});
  assert.equal(result.ok, false);
  assert.match(result.message, /상품명/);
});

test('valid inputs are trimmed before saving and AI assessment', () => {
  const result = validateProductData({ ...complete, productName: '  향수 15mL  ' });
  assert.equal(result.ok, true);
  assert.equal(result.data.productName, '향수 15mL');
  assert.equal(result.data.material, complete.material);
});

test('validate product text length against actual backend column limits', () => {
  const result = validateProductData({ ...complete, material: 'x'.repeat(501) });
  assert.equal(result.ok, false);
  assert.match(result.message, /500자/);
});

test('product heading separates Save from AI review', () => {
  const source = read('src/components/TaskHeading.tsx');
  const product = source.split('  product: {')[1].split('  target: {')[0];
  assert.match(product, /content3: 'AI 제안 확인'/);
  assert.match(product, /nameInteraction: \{ type: 'navigate', screen: 'target_applied' \}/);
  assert.match(product, /content4: '저장'/);
  assert.match(product, /name2Interaction: \{ type: 'navigate', screen: 'target' \}/);
});

test('product actions save current data before moving or requesting AI', () => {
  const source = read('src/StudioFlow.tsx');
  const first = source.indexOf("if (screen === 'product' && (target === 'target' || target === 'target_applied'))");
  const last = source.indexOf('// 타깃 확정', first);
  const flow = source.slice(first, last);
  assert.ok(first >= 0);
  assert.ok(last > first);
  assert.ok(flow.indexOf('validateProductData(values)') < flow.indexOf('await saveProduct(check.data)'));
  assert.ok(flow.indexOf('await saveProduct(check.data)') < flow.indexOf('await getOrGenerateTargetSuggestions()'));
  assert.ok(flow.indexOf('await getOrGenerateTargetSuggestions()') < flow.indexOf('await saveAxDraft(to, snapshot)'));
  assert.ok(flow.indexOf('await saveAxDraft(to, snapshot)') < flow.indexOf('completeNavigation(to, set)'));
  const saveSource = source.split('  const save = () => {')[1].split('  const returnToWork =')[0];
  assert.ok(saveSource.includes('persistDraftNow(true'));
  assert.ok(!saveSource.includes("navigate('target')"), 'Save must not change pages');
});

test('Spring API validates all six fields too', () => {
  const dto = read('../src/main/java/com/localfunding/ax/dto/AxProductDetailRequest.java');
  for (const key of requiredProductFields.map(x => x.key)) {
    assert.match(dto, new RegExp('@NotBlank[^\\n]*\\bString ' + key + '\\b'));
  }
});
