const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {renderToStaticMarkup}=require('react-dom/server');
const React=require('react');
function load(name){
 const base=path.join(__dirname,'../src',name);
 const source=fs.readFileSync(fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx','utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const module={exports:{}};
 vm.runInNewContext(compiled,{module,exports:module.exports,require:id=>id.startsWith('.')?load(path.posix.normalize(path.posix.join(path.posix.dirname(name),id))):require(id)});
 return module.exports;
}
const valid='data:image/jpeg;base64,AAAA';
const section=(title,role,purpose='detail')=>({title,body:'등록한 상품의 확인된 정보를 자세히 살펴보세요.',imageSlot:-1,imageRole:role,purpose,module:'story',evidence:[]});
function draft(version=16){return {style:'warm',layout:'photo',length:'extended',photos:[{name:'실제 상품',role:'hero',data:valid}],focus:[],notes:'',planApproved:true,approvedRoles:['detail','story'],result:{engineVersion:version,aiGenerated:true,headline:'책을 펴기 전, 나만의 신호',subheading:'일상의 시작을 알리는 향',brandName:'Between',imageRoles:['detail','story'],sections:[section('소재를 살펴보세요','detail'),section('일상에서 만나는 순간','story','use')],design:{heroSlot:0,productPhotoSlots:[0],photoRoles:['hero'],consistencyVersion:'2.0',visualQualityVersion:'1.0',production:version===16?{version:'1.0',length:'extended',bodyTarget:7,bodyMax:9,bodyActual:2,visualTarget:6,visualActual:3,originalSections:1,generatedRoles:['detail','story'],informationShortfall:true,visualShortfall:true}:undefined},campaignImages:[{role:'detail',data:'data:image/jpeg;base64,BBBB',qualityStatus:'ready'},{role:'story',data:'data:image/jpeg;base64,CCCC',qualityStatus:'ready'}]}};}
test('V16 routes through artboards and makes the campaign large while detail remains inset',()=>{
 const {buildDetailPageHtml}=load('detailPageTemplate');const html=buildDetailPageHtml(draft(),'향수');
 assert.match(html,/v16-production/);
 assert.match(html,/v4-cover v16-full-bleed v4-stack/);
 assert.match(html,/v16-inset/);assert.match(html,/v16-full-bleed/);
 assert.ok(html.indexOf('실제 상품 사진')<html.indexOf('책을 펴기 전'));
 assert.match(html,/BBBB/);assert.match(html,/CCCC/);
 assert.doesNotMatch(buildDetailPageHtml(draft(15),'향수'),/v16-production|v16-full-bleed|v16-inset/);
});
test('V16 never fills a missing shot with an unreviewed generated image',()=>{
 const d=draft();d.result.campaignImages[1].qualityStatus=undefined;
 const {buildDetailPageHtml}=load('detailPageTemplate');
 assert.doesNotMatch(buildDetailPageHtml(d,'향수'),/CCCC/);
 const state=load('features/detail-page/detailProduction').productionInventory(d.result,d.approvedRoles);
 assert.equal(state.ready.length,1);assert.equal(state.missing.join(','),'story');assert.equal(state.complete,false);
});
test('selected-only inventory cannot count unselected, duplicate or invalid assets as completion',()=>{
 const d=draft();d.result.campaignImages.push(d.result.campaignImages[0],{role:'finish',data:valid,qualityStatus:'ready'});
 const api=load('features/detail-page/detailProduction');
 assert.equal(api.productionInventory(d.result,['detail']).ready.length,1);
 d.result.campaignImages[1].data='https://example.com/untrusted.jpg';
 assert.equal(api.productionInventory(d.result,d.approvedRoles).missing.join(','),'story');
});
test('partial production shows missing roles and an explicit retry without changing the approved plan',()=>{
 const d=draft();d.result.campaignImages.pop();d.productionStatus={failed:[{role:'story',message:'검수 미통과'}]};
 const before=JSON.stringify(d.result);
 const Component=load('features/detail-page/DetailProductionStatus').default;
 const html=renderToStaticMarkup(React.createElement(Component,{draft:d,busy:false,retry:()=>{}}));
 assert.match(html,/검수 통과 1장/);assert.match(html,/미포함 1장/);assert.match(html,/검수 미통과/);assert.match(html,/크레딧 사용/);
 assert.equal(JSON.stringify(d.result),before);
 d.result.campaignImages.push({role:'story',data:valid,qualityStatus:'ready'});
 const complete=renderToStaticMarkup(React.createElement(Component,{draft:d,busy:false,retry:()=>{}}));
 assert.match(complete,/선택한 AI 이미지 제작 완료/);assert.doesNotMatch(complete,/검수 미통과|제작하기/);
});

test('enhanced campaign retry is restricted to review rejections, one per shot and two per run',async()=>{
 const {campaignRetryBudget,withCampaignRetry}=load('features/detail-page/detailCampaignRetry');
 const budget=campaignRetryBudget();let calls=[];let notices=0;
 const create=async feedback=>{calls.push(feedback);if(!feedback)throw new Error('review');return 'verified';};
 const classify=e=>e.message==='review'?'make label clear':null;
 for(let i=0;i<2;i++)assert.equal(await withCampaignRetry(create,budget,classify,()=>notices++),'verified');
 await assert.rejects(withCampaignRetry(create,budget,classify,()=>notices++),/review/);
 assert.equal(notices,2);assert.equal(calls.length,5);assert.equal(calls[1],'make label clear');
 const fresh=campaignRetryBudget();let apiCalls=0;
 await assert.rejects(withCampaignRetry(async()=>{apiCalls++;throw Error('network');},fresh,classify,()=>{}),/network/);
 assert.equal(apiCalls,1);assert.equal(fresh.remaining,2);
 let failed=0;await assert.rejects(withCampaignRetry(async()=>{failed++;throw Error('review');},fresh,classify,()=>{}),/review/);assert.equal(failed,2);
});
test('enhanced prompt keeps individual art direction and reserves correction within server limit',()=>{
 const {campaignPrompt}=load('features/detail-page/detailOptions');const d=draft();
 d.result.design.production.enhancementVersion='1.1';
 d.result.design.storyPrompt='Use a diagonal morning window composition, low camera angle. '+ 'soft warm light '.repeat(100);
 const prompt=campaignPrompt(d.result,'story','Make label visible');
 assert.match(prompt,/diagonal morning window/);assert.match(prompt,/Make label visible/);assert.match(prompt,/Exact reference shape/);assert.ok(prompt.length<=750);
});
test('enhanced category treatments are distinct without changing photo widths or old V16 plans',()=>{
 const {buildDetailPageHtml}=load('detailPageTemplate');const d=draft();
 d.result.design.production.enhancementVersion='1.1';d.result.design.patternId='fragrance';
 const fragrance=buildDetailPageHtml(d,'향수');assert.match(fragrance,/v16-category-fragrance/);
 d.result.design.patternId='electronics';const electronics=buildDetailPageHtml(d,'상품');assert.match(electronics,/v16-category-electronics/);
 assert.notEqual(fragrance,electronics);assert.match(electronics,/v16-full-bleed/);assert.match(electronics,/v16-inset/);
 delete d.result.design.production.enhancementVersion;assert.doesNotMatch(buildDetailPageHtml(d,'상품'),/v16-enhanced/);
});
