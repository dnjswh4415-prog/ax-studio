const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file) {
  const module = { exports: {} };
  const source = fs.readFileSync(`${__dirname}/../src/${file}.ts`, 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module, exports: module.exports });
  return module.exports;
}
test('Instagram rewrite opens coaching and submits an explicit question without changing content', () => {
  const events = [];
  const values = { instagramCaption: '기존 캡션' };
  const studio = { values, chat: { projectId: 5, ready: true, setOpen: value => events.push(['open', value]) },
    setValue: (key, value) => events.push(['set', key, value]), action: (...args) => events.push(['action', ...args]) };
  load('instagramCoach').requestInstagramCaptionCoaching(studio);
  assert.equal(values.instagramCaption, '기존 캡션');
  assert.equal(events[0][1], 'coachQuestion');
  assert.equal(events[1][1], true);
  assert.equal(events[2][1], 'askCoach');
  assert.equal(events[2][2].coachQuestion, events[0][2]);
  assert.match(events[0][2], /캡션 수정안과 해시태그/);
});
test('loading or in-flight coaching preserves the prepared question without duplicate requests', () => {
  for (const state of [{ ready: false }, { ready: true, loading: true }, { ready: true, pending: {} }]) {
    let sends = 0, question = '', opened = false, notices = 0;
    load('instagramCoach').requestInstagramCaptionCoaching({ chat: { projectId: 5, ...state, setOpen: v => opened = v },
      setValue: (_, v) => question = v, action: () => sends++, notice: () => notices++ });
    assert.equal(sends, 0); assert.ok(question); assert.ok(opened); assert.equal(notices, 1);
  }
});
test('Instagram context carries full captions and bounded cards but never credentials', () => {
  const caption = '가'.repeat(2200), cards = '나'.repeat(7000);
  const writing = load('coachWriting').currentCoachWriting('sns_instagram',
    { instagramCaption: caption, instagramCards: cards, password: 'secret', accessToken: 'secret' }, {});
  assert.equal(writing.instagramCaption, caption); assert.equal(writing.instagramCards, cards);
  assert.equal(writing.password, undefined); assert.equal(writing.accessToken, undefined);
});
