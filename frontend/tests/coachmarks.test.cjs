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

test('DB history applies on a fresh browser, scoped to the authenticated token', async()=>{
  const api = load(), fresh = storage();
  const requests = [];
  const request = async (url, options) => {
    requests.push([url, options.headers.Authorization]);
    return {ok:true,status:200,json:async()=>['product','brand']};
  };
  const seen = await api.loadSeenCoachmarks(fresh,'11','new-device-token',new AbortController().signal,request);
  assert.equal(seen.has('product'),true);
  assert.equal(seen.has('brand'),true);
  assert.equal(seen.has('shipping'),false);
  assert.deepEqual(requests,[['/api/ax/coachmarks','Bearer new-device-token']]);
});
test('legacy and failed-write flags migrate only for the current account', async()=>{
  const api = load(), local = storage();
  api.rememberCoachmark(local,'11','pricing');
  api.rememberCoachmark(local,'22','brand');
  const requests = [];
  let fail = true;
  const request = async (url, options) => {
    requests.push([url,options.method,options.headers.Authorization]);
    if (options.method === 'PUT') return {status:fail?503:204};
    return {ok:true,status:200,json:async()=>[]};
  };
  const seen = await api.loadSeenCoachmarks(local,'11','account11',new AbortController().signal,request);
  assert.equal(seen.has('pricing'),true);
  assert.equal(seen.has('brand'),false);
  fail = false;
  await api.loadSeenCoachmarks(local,'11','account11',new AbortController().signal,request);
  assert.equal(requests.filter(r=>r[0]==='/api/ax/coachmarks/pricing'&&r[2]==='Bearer account11').length,2);
  assert.equal(requests.some(r=>r[0].endsWith('/brand')),false);
});
test('lookup failure and aborted account requests never authorize an overlay', async()=>{
  const api = load(), local = storage(), signal = new AbortController();
  await assert.rejects(api.loadSeenCoachmarks(local,'11','token',signal.signal,async()=>({ok:false,status:503})),/lookup failed/);
  await assert.rejects(api.loadSeenCoachmarks(local,'11','token',signal.signal,async()=>({ok:true,json:async()=>({})})),/Invalid/);
  signal.abort();
  await assert.rejects(api.loadSeenCoachmarks(local,'11','token',signal.signal,async()=>({ok:true,json:async()=>[]})),/cancelled/);
});
test('acknowledgement PUT is idempotent by API contract and never accepts arbitrary guide keys', async()=>{
  const api = load(), requests = [];
  const request = async (url, options)=>{ requests.push([url,options.method,options.keepalive]);return {status:204}; };
  await api.persistCoachmark('token','shipping',request);
  await assert.rejects(api.persistCoachmark('token','__proto__',request),/Unknown/);
  assert.deepEqual(requests,[['/api/ax/coachmarks/shipping','PUT',true]]);
});

test('project entry introduction is account-level and has priority over stage guidance',()=>{
  const api=load();
  assert.equal(api.nextCoachmarkGuide(null,true,new Set()),'coach_intro');
  assert.equal(api.nextCoachmarkGuide('product',true,new Set()),'coach_intro');
  assert.equal(api.nextCoachmarkGuide('product',true,new Set(['coach_intro'])),'product');
  assert.equal(api.nextCoachmarkGuide('product',true,new Set(['coach_intro','product'])),null);
  assert.equal(api.nextCoachmarkGuide(null,false,new Set()),null);
  assert.equal(api.coachmarkGuides.coach_intro.length,2);
});
test('coachmark arrow follows the highlighted edge above, below and to the side',()=>{
  const api=load(), target={left:100,top:100,width:300,height:100};
  assert.match(api.coachmarkArrowPath(target,{left:100,top:242,width:280,height:120}),/132 203$/);
  assert.match(api.coachmarkArrowPath(target,{left:100,top:0,width:280,height:60}),/132 97$/);
  assert.match(api.coachmarkArrowPath(target,{left:442,top:100,width:280,height:120}),/403 132$/);
});
