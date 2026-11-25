const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function setup(response,stored='token'){
 const calls=[],statuses=[];
 const source=fs.readFileSync(path.join(__dirname,'../src/api/axHttp.ts'),'utf8');
 const module={exports:{}};
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module,exports:module.exports,Headers,sessionStorage:{getItem:()=>stored},require:()=>({handleProtectedUnauthorized:(...a)=>statuses.push(a)}),fetch:async(...a)=>{calls.push(a);return response;}});
 return {...module.exports,calls,statuses};
}
test('shared transport keeps bearer, multipart and binary response without inventing content type',async()=>{
 const response=new Response('ok');
 const h=setup(response);
 const body=new FormData();body.set('prompt','test');
 assert.equal(await h.checkedAxFetch('/api/ax/projects/1/video',{method:'POST',body}),response);
 assert.equal(h.calls[0][1].headers.get('Authorization'),'Bearer token');
 assert.equal(h.calls[0][1].headers.get('Content-Type'),null);
 assert.equal(h.calls[0][1].body,body);
 assert.deepEqual(h.statuses,[[200,'token']]);
});
test('shared transport preserves API errors and checks unauthorized token',async()=>{
 const h=setup(new Response(JSON.stringify({detail:'만료'}),{status:401}));
 await assert.rejects(h.checkedAxFetch('/api/ax/projects/1/detail-page'),/만료/);
 assert.deepEqual(h.statuses,[[401,'token']]);
});
test('missing login, invalid project and external path are rejected before fetch',async()=>{
 const h=setup(new Response('ok'),'');
 await assert.rejects(h.checkedAxFetch('/api/ax/projects/1/detail-page'),/로그인/);
 assert.throws(()=>h.projectApiPath(0,'detail-page'),/프로젝트/);
 await assert.rejects(h.axFetch('https://example.com',{},'token'),/Invalid AX API/);
 assert.equal(h.calls.length,0);
});
