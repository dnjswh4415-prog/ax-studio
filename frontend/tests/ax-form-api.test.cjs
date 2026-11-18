const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function apiModule(file, onFetch) {
  const filePath = path.join(__dirname, '../src', file);
  const source = fs.readFileSync(filePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const storage = new Map([
    ['ax_access_token', 'example-token'],
    ['ax_user', JSON.stringify({ id: 7 })],
    ['ax_active_project_7', '22'],
  ]);
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    module, exports: module.exports,
    sessionStorage: { getItem: key => storage.get(key) ?? null },
    fetch: onFetch,
    require: source => {
      if (source === './workspaceApi') return { activeProjectId: () => 22 };
      throw new Error('Unknown test dependency: ' + source);
    },
  }, { filename: file });
  return module.exports;
}

test('first product GET returns null for 204 without a rejected request', async () => {
  const calls = [];
  const api = apiModule('productApi.ts', async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 204 };
  });
  assert.equal(await api.loadProduct(), null);
  assert.equal(calls[0].url, '/api/ax/projects/22/product');
  assert.equal(calls[0].options.method, 'GET');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer example-token');
});

test('product PUT sends actual form fields for the active project', async () => {
  const calls = [];
  const api = apiModule('productApi.ts', async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, json: async () => ({ projectId: 22 }) };
  });
  await api.saveProduct({
    productName: '향수', material: '유리',
    productContents: '', dimensions: '', usageInstructions: '', creativeIntent: '',
  });
  assert.equal(calls[0].url, '/api/ax/projects/22/product');
  assert.equal(calls[0].options.method, 'PUT');
  assert.equal(JSON.parse(calls[0].options.body).productName, '향수');
  assert.equal(JSON.parse(calls[0].options.body).material, '유리');
});

test('nonexistent product project still surfaces an actual 404 error', async () => {
  const api = apiModule('productApi.ts', async () => ({
    ok: false, status: 404,
    json: async () => ({ message: '프로젝트를 찾을 수 없습니다.' }),
  }));
  await assert.rejects(api.loadProduct(), /프로젝트를 찾을 수 없습니다/);
});

test('first preparation GET returns null for 204', async () => {
  const api = apiModule('preparationApi.ts', async () => ({ ok: true, status: 204 }));
  assert.equal(await api.loadPreparation(), null);
});

test('first sales plan GET returns null for 204', async () => {
  const api = apiModule('salesPlanApi.ts', async () => ({ ok: true, status: 204 }));
  assert.equal(await api.loadSalesPlan(), null);
});

test('header save is rendered without portaling into a React-owned text node', () => {
  const header = fs.readFileSync(path.join(__dirname, '../src/components/ProjectHeader.tsx'), 'utf8');
  const fixes = fs.readFileSync(path.join(__dirname, '../src/components/AXPageFixes.tsx'), 'utf8');
  assert.match(header, /HeaderSaveButton/);
  assert.doesNotMatch(fixes, /createPortal\s*\(/);
});

test('Figma product example is only a placeholder', () => {
  const form = fs.readFileSync(path.join(__dirname, '../src/components/FormField.tsx'), 'utf8');
  assert.match(form, /const initial = '';/);
  assert.match(form, /placeholder=\{initial \? undefined : value\}/);
});
