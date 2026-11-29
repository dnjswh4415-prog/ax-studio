const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function api(fetch, token = 'session-token') {
  const unauthorized = [];
  // Load the real shared HTTP transport instead of mocking away the new dependency.
  const load = name => {
    const mod = { exports: {} };
    const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', name + '.ts'), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(compiled, {
      module: mod, exports: mod.exports, fetch, AbortController, Headers,
      sessionStorage: { getItem: () => token }, window: { setTimeout, clearTimeout },
      require: id => {
        if (id === './api/axHttp') return load('api/axHttp');
        if (id === '../sessionGuard') return { handleProtectedUnauthorized: (...args) => unauthorized.push(args) };
        throw new Error('Unexpected test dependency: ' + id);
      },
    });
    return mod.exports;
  };
  return { ...load('instagramApi'), unauthorized };
}

test('Instagram API uses authenticated project-specific endpoints and account-specific disconnect', async () => {
  const calls = [];
  const client = api(async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, json: async () => ({ connected: false, publishPermission: false, accounts: [] }) };
  });
  await client.getInstagramStatus(42);
  await client.startInstagramOAuth(42);
  await client.disconnectInstagram(42, 7);
  assert.deepEqual(calls.map(c => [c.url, c.options.method]), [
    ['/api/ax/projects/42/instagram/status', 'GET'],
    ['/api/ax/projects/42/instagram/authorize', 'POST'],
    ['/api/ax/projects/42/instagram/connection?accountId=7', 'DELETE'],
  ]);
  assert.ok(calls.every(c => c.options.headers.get('Authorization') === 'Bearer session-token'));
});

test('Instagram API rejects missing session or invalid project without sending requests', async () => {
  const client = api(() => assert.fail('must not fetch'));
  await assert.rejects(client.getInstagramStatus(0), /프로젝트/);
  await assert.rejects(client.getInstagramStatus(NaN), /프로젝트/);
  await assert.rejects(api(() => assert.fail('must not fetch'), null).startInstagramOAuth(1), /로그인/);
});

test('Instagram API surfaces backend errors and invokes the existing expired-session handler', async () => {
  const client = api(async () => ({ ok: false, status: 401, json: async () => ({ message: '로그인이 만료됐습니다.' }) }));
  await assert.rejects(client.getInstagramStatus(1), /로그인이 만료/);
  assert.equal(client.unauthorized[0][0], 401);
  assert.equal(client.unauthorized[0][1], 'session-token');
});

test('Instagram API rejects malformed success responses', async () => {
  const client = api(async () => ({ ok: true, status: 200, json: async () => { throw new Error('invalid JSON'); } }));
  await assert.rejects(client.startInstagramOAuth(1), /응답을 확인하지 못했습니다/);
});

test('Instagram status rejects unexpected response shapes without crashing the workspace', async () => {
  for(const body of [[],{connected:false},{connected:false,publishPermission:false,accounts:null}]) {
    const client=api(async()=>({ok:true,status:200,json:async()=>body}));
    await assert.rejects(client.getInstagramStatus(42),/계정 상태 응답이 올바르지/);
  }
});
