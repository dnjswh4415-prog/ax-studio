// Real DOM, PNG pixels and saved-version retry flow. All AI/API traffic is mocked.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {startBrowserFixture}=require('./browser-fixture-server.cjs');
const root=path.join(__dirname,'..'),fixture=path.join(root,'tests','production-fixture.qa.html');
const port=5193;
fs.writeFileSync(fixture,`<!doctype html><html lang="ko"><body style="margin:0"><div id="root"></div><script type="module">
import {createElement} from 'react';import {createRoot} from 'react-dom/client';
import StudioFlow from '/src/StudioFlow.tsx';
import {renderDetailPageParts} from '/src/detailPageCanvas.ts';
import {buildDetailPageHtml} from '/src/detailPageTemplate.ts';
import css from '/src/detailPageTemplate.css?raw';
const photo=(w,h,color)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,w,h);return c.toDataURL('image/jpeg',.95)};
const hero=photo(400,600,'#ef0080'),detail=photo(800,400,'#0050ef'),story=photo(600,400,'#00a050');
const section=(title,role,purpose,module='story')=>({title,body:'등록한 상품의 확인된 정보를 살펴보세요.',purpose,module,imageSlot:-1,imageRole:role,evidence:[]});
window.qaDraft={style:'warm',layout:'photo',length:'extended',focus:[],notes:'',photos:[{name:'상품 원본',role:'hero',data:hero}],planApproved:true,approvalId:'approved-v16',approvedRoles:['detail','story'],result:{engineVersion:16,aiGenerated:true,headline:'책을 펴기 전, 나만의 신호',subheading:'일상의 시작을 위한 향수',brandName:'Between',imageRoles:['detail','story'],design:{heroSlot:0,productPhotoSlots:[0],photoRoles:['hero'],consistencyVersion:'2.0',visualQualityVersion:'1.0',production:{version:'1.0',length:'extended',bodyTarget:7,bodyMax:9,bodyActual:2,visualTarget:6,visualActual:3,originalSections:1,generatedRoles:['detail','story'],informationShortfall:true,visualShortfall:true}},sections:[section('가까이 보는 상품','detail','detail','zoom'),section('일상에서 만나는 순간','story','use')],campaignImages:[{role:'detail',data:detail,qualityStatus:'ready'}]}};
if(new URLSearchParams(location.search).has('enhanced')){
 const plan=window.qaDraft.result.design.production;
 Object.assign(plan,{enhancementVersion:'1.1',generatedTarget:6,generatedActual:2,generatedShortfall:true});
 window.qaDraft.result.design.patternId='fragrance';
 window.qaDraft.result.design.storyPrompt='Diagonal morning window composition with the original product in focus.';
}
window.qaStory=story;window.qaRender=renderDetailPageParts;window.qaHtml=buildDetailPageHtml;window.qaCss=css;
sessionStorage.setItem('ax_access_token','local-production-test');sessionStorage.setItem('ax_user',JSON.stringify({id:1,name:'창작자'}));sessionStorage.setItem('ax_active_project_1','1');sessionStorage.setItem('ax_detail_open_version','1');
createRoot(document.getElementById('root')).render(createElement(StudioFlow,{initialScreen:'detail_page',initialCoachOpen:false}));
</script></body></html>`);
(async()=>{
 let browser,stop;
 try{
  stop=await startBrowserFixture(root,fixture,port);
  browser=await chromium.launch({headless:true,...(process.env.AX_BROWSER_EXECUTABLE?{executablePath:process.env.AX_BROWSER_EXECUTABLE,args:['--no-sandbox']}:{} )});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],calls=[],saves=[],prompts=[];
  page.on('pageerror',err=>errors.push(err.message));
  let reviews=0;
  await page.route('**/api/**',async route=>{
   const p=new URL(route.request().url()).pathname,method=route.request().method();
   if(p==='/api/ax/projects')return route.fulfill({json:[{id:1,title:'시그니처 향수',status:'DRAFT',completedSteps:4,updatedAt:'2026-11-29'}]});
   if(p.endsWith('/workspace'))return route.fulfill({json:{projectId:1,values:{productName:'시그니처 향수',brandName:'Between'}}});
   if(p.endsWith('/branding'))return route.fulfill({status:404,body:'{}'});
   if(p.endsWith('/preparation'))return route.fulfill({status:204,body:''});
   if(p==='/api/ax/coachmarks')return route.fulfill({json:['coach_intro','product','brand','pricing','shipping','sns_channel','sns_youtube']});
   if(p.endsWith('/detail-page/draft')){
    if(method==='PUT'){saves.push(JSON.parse(route.request().postData()));return route.fulfill({json:{saved:true}});}
    return route.fulfill({json:{exists:false}});
   }
   if(p.endsWith('/detail-page/versions'))return route.fulfill({json:[{id:1,title:'저장한 V16',createdAt:'2026-11-29'}]});
   if(p.endsWith('/detail-page/versions/1'))return route.fulfill({json:{content:await page.evaluate(()=>window.qaDraft)}});
   if(p.endsWith('/detail-page/images')){
    const payload=JSON.parse(route.request().postData());calls.push(payload.role);prompts.push(payload.prompt);
    assert.equal(payload.role,'story');assert.equal(payload.approvalId,'approved-v16');assert.ok(payload.photos.length);
    return route.fulfill({json:{role:'story',data:await page.evaluate(()=>window.qaStory)}});
   }
   if(p.endsWith('/detail-page/review')){
    reviews++;const payload=JSON.parse(route.request().postData());assert.equal(payload.assetRole,'story');
    return route.fulfill({json:reviews===1?{verdict:'revise',summary:'상품 확인 필요',issues:['상품이 보이지 않음']}:{verdict:'ready',summary:'상품 및 문구 일치',issues:[]}});
   }
   if(p.endsWith('/coach'))return route.fulfill({json:{messages:[],before:null}});
   return route.fulfill({json:{exists:false,enabled:false}});
  });
  await page.goto('http://127.0.0.1:'+port+'/tests/production-fixture.qa.html');
  const status=page.getByRole('status',{name:'상세페이지 제작 현황'});
  await status.waitFor();
  assert.match(await status.innerText(),/검수 통과 1장 · 미포함 1장/);
  await status.getByRole('button',{name:/미포함 1장 제작하기/}).click();
  await status.getByText(/검수 미통과/).waitFor();
  const neutral=page.locator('.ax-detail-alert.neutral');
  await neutral.waitFor();
  assert.match(await neutral.innerText(),/제작 결과 안내/);
  assert.equal(await page.locator('.ax-detail-alert.error').count(),0,'AI review rejection is not a red system error');
  assert.equal(await page.getByText(/상품이 보이지 않음/).count(),1,'the detailed review is displayed only in production feedback');
  assert.equal(saves.at(-1).productionStatus.failed[0].role,'story');
  assert.equal(saves.at(-1).result.campaignImages.length,1);
  await status.getByRole('button',{name:/미포함 1장 제작하기/}).click();
  await status.getByText('선택한 AI 이미지 제작 완료',{exact:true}).waitFor();
  assert.equal(await neutral.count(),0,'successful retry clears the previous neutral notice');
  assert.deepEqual(calls,['story','story']);assert.equal(reviews,2);
  assert.equal(saves.at(-1).result.campaignImages.length,2);
  assert.deepEqual(saves.at(-1).productionStatus.failed,[]);
  const approved=await page.evaluate(()=>window.qaDraft.result);
  const stripImages=({campaignImages,...plan})=>plan;
  assert.deepEqual(stripImages(saves.at(-1).result),stripImages(approved),'asset retries keep the exact approved plan');
  const geometry=await page.evaluate(async draft=>{
   const host=document.createElement('div');host.style.width='670px';const shadow=host.attachShadow({mode:'open'});
   shadow.innerHTML='<style>'+window.qaCss+'</style>'+window.qaHtml(draft,'향수');document.body.append(host);
   await Promise.all([...shadow.querySelectorAll('img')].map(i=>i.decode()));await document.fonts.ready;
   const frames=[...shadow.querySelectorAll('.v4-board>.v4-visual')].map(el=>({width:el.getBoundingClientRect().width,kind:el.parentElement.className}));
   const heading=getComputedStyle(shadow.querySelector('h1')).fontSize;
   const overflow=[...shadow.querySelectorAll('.v4-copy')].some(el=>el.scrollWidth>el.clientWidth+1);
   host.remove();return {frames,heading,overflow};
  },saves.at(-1));
  assert.equal(geometry.heading,'54px');assert.equal(geometry.overflow,false);
  assert.ok(geometry.frames.some(f=>f.kind.includes('v16-full-bleed')&&f.width===670));
  assert.ok(geometry.frames.some(f=>f.kind.includes('v16-inset')&&f.width===606));
  const exported=await page.evaluate(async draft=>{
   // A rich, long approved fixture must split at boards rather than truncate.
   const roles=['mood','benefit','routine','finish'];
   for(const [i,role] of roles.entries()){
    draft.result.sections.push({title:['향의 인상','상품의 특징','사용 방법','브랜드 이야기'][i],body:'확인한 상품 정보를 바탕으로 구성한 지면입니다.',imageSlot:-1,imageRole:role,purpose:['brand','benefit','use','brand'][i],module:'story',evidence:[]});
    draft.result.imageRoles.push(role);draft.approvedRoles.push(role);draft.result.campaignImages.push({role,data:window.qaDraft.photos[0].data,qualityStatus:'ready'});
   }
   const parts=await window.qaRender(draft,'향수');const sizes=[];
   for(const src of parts){const img=new Image();img.src=src;await img.decode();sizes.push([img.naturalWidth,img.naturalHeight]);}
   return {sizes,parts};
  },saves.at(-1));
  assert.ok(exported.sizes.length>=2);assert.ok(exported.sizes.every(([w,h])=>w===1340&&h>0&&h<=13000));
  if(process.env.AX_QA_OUTPUT_DIR){fs.mkdirSync(process.env.AX_QA_OUTPUT_DIR,{recursive:true});exported.parts.forEach((src,i)=>fs.writeFileSync(path.join(process.env.AX_QA_OUTPUT_DIR,'v16-export-'+(i+1)+'.png'),Buffer.from(src.split(',')[1],'base64')));}
  // Newly planned V16.1: a rejected first image is retried automatically,
  // while the existing V16 fixture above retains its manual retry behavior.
  calls.length=0;prompts.length=0;saves.length=0;reviews=0;
  await page.goto('http://127.0.0.1:'+port+'/tests/production-fixture.qa.html?enhanced=1');
  await status.waitFor();
  assert.match(await status.innerText(),/순수 AI 광고 목표 6장/);
  await status.getByRole('button',{name:/미포함 1장 제작하기/}).click();
  await status.getByText('선택한 AI 이미지 제작 완료',{exact:true}).waitFor();
  assert.deepEqual(calls,['story','story']);assert.equal(reviews,2);
  assert.match(prompts[0],/Diagonal morning window/);
  assert.match(prompts[1],/상품이 보이지 않음/);
  assert.ok(prompts.every(p=>p.length<=750));
  assert.equal(saves.at(-1).result.campaignImages.length,2);
  assert.deepEqual(saves.at(-1).productionStatus.failed,[]);
  assert.equal(await page.locator('.ax-detail-alert.error').count(),0);
  const enhancedApproved=await page.evaluate(()=>window.qaDraft.result);
  assert.deepEqual(stripImages(saves.at(-1).result),stripImages(enhancedApproved));
  assert.deepEqual(errors,[]);
  console.log('V16 browser passed: saved-version retry, rejected-image exclusion, approval stability, 670/606px photos, 54px heading, natural ratios, '+exported.sizes.length+' PNG parts at 1340px');
 }finally{if(browser)await browser.close();if(stop)await stop();fs.rmSync(fixture,{force:true});}
})().catch(err=>{console.error(err);process.exitCode=1});
