const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function client(payload) {
  const module = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, '../src/targetAiApi.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(js, {
    module, exports: module.exports,
    require: name => {
      assert.equal(name, './workspaceApi');
      return { activeProjectId: () => 123 };
    },
    sessionStorage: { getItem: () => 'test-only' },
    fetch: async () => ({ ok: true, status: 200, json: async () => payload }),
  });
  return module.exports;
}

test('malformed target response rejects with guidance instead of reaching the page renderer', async () => {
  for (const payload of [null, { saved: true }, { suggestions: {} }]) {
    await assert.rejects(client(payload).getOrGenerateTargetSuggestions(), /AI 타깃 추천 응답/);
  }
});

test('valid target suggestions reach the page unchanged', async () => {
  const payload = { analysis: '고객 가설', sourceHash: 'test', suggestions: [] };
  assert.equal(await client(payload).getOrGenerateTargetSuggestions(), payload);
});
