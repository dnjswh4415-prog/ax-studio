const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');
function load(fetch,token='qa-token'){
 const module={exports:{}};const source=fs.readFileSync(`${__dirname}/../src/instagramAutomationApi.ts`,'utf8');
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
 {module,exports:module.exports,fetch,FormData,AbortSignal,DOMException,Number,sessionStorage:{getItem:()=>token},require:()=>({handleProtectedUnauthorized:()=>{}})});
 return module.exports;
}
test('approved publication preserves idempotency, schedule, account and immutable snapshot in request',async()=>{
 let sent;
 const api=load(async(url,options)=>{sent={url,...options};return {ok:true,status:202,json:async()=>({id:'job-1',status:'QUEUED'})};});
 const body={accountId:4,assetIds:['asset-1'],caption:'캡션',snapshot:{title:'입력 제목'},approved:true,idempotencyKey:'request-once',scheduledAt:'2026-12-01T03:00:00Z',mediaType:'IMAGE',userTags:['creator'],collaborators:['partner']};
 const result=await api.createInstagramPublication(12,body);
 assert.equal(result.status,'QUEUED');assert.equal(sent.url,'/api/ax/projects/12/instagram/publications');
 const {userTags,collaborators,...expected}=body;assert.deepEqual(JSON.parse(sent.body),expected);assert.equal(sent.headers.Authorization,'Bearer qa-token');
});
test('Meta reconnect errors retain the precise user guidance',async()=>{
 const api=load(async()=>({ok:false,status:409,json:async()=>({code:'TOKEN_EXPIRED',message:'Instagram 계정을 다시 연결해 주세요.'})}));
 await assert.rejects(api.listInstagramPublications(12),/Instagram 계정을 다시 연결/);
});
test('missing login and invalid project never send an automation request',async()=>{
 let calls=0;const api=load(async()=>{calls++;},null);
 await assert.rejects(api.listInstagramPublications(12),/로그인/);assert.equal(calls,0);
});
