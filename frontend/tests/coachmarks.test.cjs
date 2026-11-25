const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function load() {
  const source = fs.readFileSync(path.join(__dirname,'../src/coachmarks.ts'),'utf8');
  const compiled = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const module = {exports:{}};
  vm.runInNewContext(compiled,{module,exports:module.exports});
  return module.exports;
}
const storage = () => {
  const data = new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
};
test('acknowledged guidance survives a new module session and stays scoped by user and stage',()=>{
  const first = load(), persistent = storage();
  assert.equal(first.hasSeenCoachmark(persistent,'11','pricing'),false);
  first.rememberCoachmark(persistent,'11','pricing');
  const afterReload = load();
  assert.equal(afterReload.hasSeenCoachmark(persistent,'11','pricing'),true);
  assert.equal(afterReload.hasSeenCoachmark(persistent,'22','pricing'),false);
  assert.equal(afterReload.hasSeenCoachmark(persistent,'11','shipping'),false);
});
test('unavailable browser storage still remembers dismissal within the tab',()=>{
  const api = load();
  const blocked = {getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
  assert.doesNotThrow(()=>api.rememberCoachmark(blocked,'33','brand'));
  assert.equal(api.hasSeenCoachmark(blocked,'33','brand'),true);
  assert.equal(api.hasSeenCoachmark(blocked,'44','brand'),false);
});
test('only work stages receive guidance; substeps share their stage history',()=>{
  const api = load();
  for (const screen of ['login','home','setup','brand_goal','detail_page','document']) {
    assert.equal(api.coachmarkGuideForScreen(screen),null);
  }
  assert.equal(api.coachmarkGuideForScreen('product'),'product');
  assert.equal(api.coachmarkGuideForScreen('target_edit'),'product');
  assert.equal(api.coachmarkGuideForScreen('naming_manual'),'brand');
});
test('account identity rejects malformed or missing session data',()=>{
  const api = load(), session = storage();
  assert.equal(api.coachmarkUserId(session),null);
  for (const value of ['{','null','{"id":0}','{"id":true}','{"id":-1}']) {
    session.setItem('ax_user',value);assert.equal(api.coachmarkUserId(session),null);
  }
  session.setItem('ax_user','{"id":12}');assert.equal(api.coachmarkUserId(session),'12');
});
test('spotlight uses actual bounds and stays within the viewport',()=>{
  const api = load();
  const rect = api.spotlightRect({left:-20,top:100,width:400,height:900},1200,700);
  assert.equal(rect.left,8);assert.equal(rect.top,94);
  assert.equal(rect.width,378);assert.equal(rect.top+rect.height,692);
});
test('video guidance matches the current supported range',()=>{
  const api = load();
  const text = api.coachmarkGuides.sns_youtube.map(step=>step.title+step.description).join(' ');
  assert.match(text,/15초·30초·1분·1~3분/);
  assert.doesNotMatch(text,/5~10분|10~20분|20분 이상/);
});
