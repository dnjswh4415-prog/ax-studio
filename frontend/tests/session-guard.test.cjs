const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const file = fs.readFileSync(path.join(__dirname, '../src/sessionGuard.ts'), 'utf8');
const transpiled = ts.transpileModule(file, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

function jwt(expiresSeconds) {
  const payload = Buffer.from(JSON.stringify({ exp: expiresSeconds }), 'utf8')
    .toString('base64url');
  return 'header.' + payload + '.signature';
}

function setup({ storedToken, pathname = '/home', fetchStatus = 401, beforeResolve } = {}) {
  const values = new Map();
  if (storedToken) {
    values.set('ax_access_token', storedToken);
    values.set('ax_token_type', 'Bearer');
    values.set('ax_user', '{"id":18}');
  }
  const redirects = [];
  const sessionStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const listeners = {};
  const window = {
    location: {
      pathname, href: 'http://localhost:5173' + pathname,
      origin: 'http://localhost:5173',
      replace: next => redirects.push(next),
    },
    fetch: async () => {
      if (beforeResolve) beforeResolve(sessionStorage);
      return { status: fetchStatus };
    },
    addEventListener: (name, callback) => { listeners[name] = callback; },
  };
  const document = {
    visibilityState: 'visible',
    addEventListener: (name, callback) => { listeners[name] = callback; },
  };
  const exports = {};
  const context = {
    exports, module: { exports },
    window, document, sessionStorage,
    Request, Headers, URL, atob,
    setTimeout: () => 1,
    clearTimeout: () => {},
  };
  vm.runInNewContext(transpiled, context, { filename: 'sessionGuard.js' });
  return { guard: exports, window, sessionStorage, redirects, listeners };
}

test('expired JWT at app startup clears tab credentials and redirects', () => {
  const context = setup({ storedToken: jwt(Math.floor(Date.now() / 1000) - 30) });
  context.guard.installSessionGuard();
  assert.equal(context.sessionStorage.getItem('ax_access_token'), null);
  assert.equal(context.sessionStorage.getItem('ax_user'), null);
  assert.deepEqual(context.redirects, ['/login?session=expired']);
});

test('protected API 401 redirects but preserves non-auth project data', async () => {
  const token = jwt(Math.floor(Date.now() / 1000) + 3600);
  const context = setup({ storedToken: token });
  context.sessionStorage.setItem('ax_active_project_18', '15');
  context.guard.installSessionGuard();
  await context.window.fetch('/api/ax/projects', {
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.deepEqual(context.redirects, ['/login?session=expired']);
  assert.equal(context.sessionStorage.getItem('ax_access_token'), null);
  assert.equal(context.sessionStorage.getItem('ax_active_project_18'), '15');
});

test('wrong login credentials do not trigger session expiration', async () => {
  const context = setup({ storedToken: jwt(Math.floor(Date.now() / 1000) + 3600) });
  context.guard.installSessionGuard();
  await context.window.fetch('/api/auth/login', { method: 'POST' });
  assert.deepEqual(context.redirects, []);
});

test('403 does not count as expired login', async () => {
  const token = jwt(Math.floor(Date.now() / 1000) + 3600);
  const context = setup({ storedToken: token, fetchStatus: 403 });
  context.guard.installSessionGuard();
  await context.window.fetch('/api/ax/projects', {
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.deepEqual(context.redirects, []);
});

test('stale 401 from old token cannot log out a new session', async () => {
  const old = jwt(Math.floor(Date.now() / 1000) + 3600);
  const latest = jwt(Math.floor(Date.now() / 1000) + 7200);
  const context = setup({
    storedToken: old,
    beforeResolve: storage => storage.setItem('ax_access_token', latest),
  });
  context.guard.installSessionGuard();
  await context.window.fetch('/api/ax/projects', {
    headers: { Authorization: 'Bearer ' + old },
  });
  assert.deepEqual(context.redirects, []);
  assert.equal(context.sessionStorage.getItem('ax_access_token'), latest);
});

test('expired JWT must not interrupt an email password-reset link', () => {
  const context = setup({
    storedToken: jwt(Math.floor(Date.now() / 1000) - 50),
    pathname: '/reset-password',
  });
  context.guard.installSessionGuard();
  assert.deepEqual(context.redirects, []);
  assert.equal(context.sessionStorage.getItem('ax_access_token'), null);
});

test('browser Back cannot reopen workspace after auth has been cleared', () => {
  const context = setup({ pathname: '/product' });
  context.guard.installSessionGuard();
  assert.deepEqual(context.redirects, []);
  context.listeners.popstate();
  assert.deepEqual(context.redirects, ['/login']);
});
