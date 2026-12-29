// Real Chromium geometry regression for the public landing and the workspace.
// A temporary Vite entry mounts StudioFlow directly with synthetic project data.
// No real API requests, authentication credentials, or persistent data are used.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startBrowserFixture } = require('./browser-fixture-server.cjs');
const root = path.join(__dirname, '..');
const fixture = path.join(root, 'tests', 'layout-fixture.qa.html');
const port = 5187;
const origin = 'http://127.0.0.1:' + port;
fs.writeFileSync(fixture, `<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div id="root"></div><script type="module">
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from '/src/StudioFlow.tsx';
const screen = new URLSearchParams(location.search).get('screen') || 'landing';
if (screen !== 'landing') {
  const qaUser = Number(new URLSearchParams(location.search).get('coachUser') || '1');
  sessionStorage.setItem('ax_access_token',qaUser === 1 ? 'layout-test-only' : 'coachmark-qa-'+qaUser);
  sessionStorage.setItem('ax_user',JSON.stringify({id:qaUser,name:'테스트'}));
  if(new URLSearchParams(location.search).get('noProject')==='1') sessionStorage.removeItem('ax_active_project_'+qaUser);
  else sessionStorage.setItem('ax_active_project_'+qaUser,'1');
}
createRoot(document.getElementById('root')).render(createElement(StudioFlow,{
  initialScreen: screen,
  initialCoachOpen: new URLSearchParams(location.search).get('coachOpen')==='1' ? undefined : false,
  initialValues:{p1:'완료',p2:'완료',p4:'완료',projectName:'레이아웃 테스트',productName:'도자기',
    productionQuantity:'120',expectedSales:'100',unitPrice:'15000',unitCost:'10000',shippingCost:'3000',
    shippingStartDate:'2026-12-15',shippingDailyCapacity:'15',shippingBufferDays:'4',
    shippingPackingDays:'4',shippingSampleCount:'5',shippingDefectCount:'10'}
}));
</script></body></html>`);

async function rect(page, selector) {
  return page.locator(selector).first().evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};
  });
}
async function viewportOnly(page) {
  const dimensions = await page.evaluate(()=>({
    w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight
  }));
  assert.ok(dimensions.sw<=dimensions.w+2, 'no document horizontal overflow: '+JSON.stringify(dimensions));
  assert.ok(dimensions.sh<=dimensions.h+2, 'no second document scrollbar: '+JSON.stringify(dimensions));
}
(async()=>{
  let browser, stopServer;
  try {
    stopServer=await startBrowserFixture(root,fixture,port);
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage({viewport:{width:1920,height:900}});
    const browserErrors=[];
    const savedDrafts=[];
    const createdProjects=[];
    const firstCoachPosts=[];
    const pricingInputs={unitCost:10000,productionQuantity:120,expectedSales:100,unitPrice:15000,shippingCost:3000,shippingCharged:0,fixedCost:0,salesFeePercent:0};
    const pricingCalculation={revenue:1500000,expenses:1500000,profit:0,breakeven:100,production:1200000,delivery:300000,commission:0,fixed:0,quantity:120,sold:100,salesRatio:.83,breakRatio:.83,contributionPerUnit:12000,breaksEvenWithinProduction:true,profitableAtExpectedSales:true};
    let pricingRecord=null;
    let layoutSalesStatus='CONFIRMED';
    let revisitMessages=[];
    let firstHistoryFailure=true;
    page.on('pageerror',error=>browserErrors.push(error.message));
    // Expected 404s for an empty draft are network errors, not React crashes.
    const coachmarkRows=new Map();
    const routeApi=async route=>{
      const url=new URL(route.request().url());
      const token=route.request().headers().authorization;
      if(url.pathname==='/api/ax/coachmarks' || url.pathname.startsWith('/api/ax/coachmarks/')){
        if(token==='Bearer layout-test-only') return route.fulfill({json:['coach_intro','product','brand','pricing','shipping','sns_channel','sns_youtube']});
        const rows=coachmarkRows.get(token)||new Set();
        coachmarkRows.set(token,rows);
        if(route.request().method()==='PUT'){
          rows.add(url.pathname.split('/').at(-1));
          return route.fulfill({status:204,body:''});
        }
        return route.fulfill({json:[...rows]});
      }
      if(url.pathname==='/api/ax/projects' && token==='Bearer coachmark-qa-43') return route.fulfill({json:[{id:1,title:'재진입 프로젝트',status:'DRAFT',goalType:'ONLINE_FUNDING',lastScreen:'pricing',updatedAt:'2026-11-29T00:00:00Z'}]});
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/workspace')return route.fulfill({json:{projectId:1,values:{p1:'완료',p2:'완료',projectName:'재진입 프로젝트',...pricingInputs}}});
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/branding')return route.fulfill({status:404,body:'{}'});
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/draft'&&route.request().method()==='GET')return route.fulfill({status:404,body:'{}'});
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/sales-plan/calculate')return route.fulfill({json:pricingCalculation});
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/sales-plan/confirm'){pricingRecord={projectId:1,status:'CONFIRMED',inputs:pricingInputs,calculation:pricingCalculation};return route.fulfill({json:pricingRecord});}
      if(token==='Bearer coachmark-qa-43'&&url.pathname==='/api/ax/projects/1/sales-plan'){
        if(route.request().method()==='PUT'){pricingRecord={projectId:1,status:'DRAFT',inputs:pricingInputs,calculation:pricingCalculation};return route.fulfill({json:pricingRecord});}
        return pricingRecord?route.fulfill({json:pricingRecord}):route.fulfill({status:204,body:''});
      }
      if(url.pathname==='/api/ax/projects' && token==='Bearer coachmark-qa-42') return route.fulfill({json:[{id:42,title:'기존 상품 프로젝트',status:'DRAFT',goalType:'ONLINE_FUNDING',lastScreen:'setup',updatedAt:'2026-11-29T00:00:00Z'}]});
      if(url.pathname==='/api/ax/projects/42/workspace')return route.fulfill({json:{projectId:42,values:{projectName:'기존 상품 프로젝트'}}});
      if(url.pathname==='/api/ax/projects/42/branding'||url.pathname==='/api/ax/projects/42/draft')return route.fulfill({status:404,body:'{}'});
      if(url.pathname==='/api/ax/projects/goal' && route.request().method()==='POST') {
        createdProjects.push(JSON.parse(route.request().postData()||'{}'));
        return route.fulfill({json:{projectId:987,goalType:'ONLINE_FUNDING',status:'DRAFT'}});
      }
      if(url.pathname.endsWith('/preparation') && route.request().method()==='GET') return route.fulfill({status:204,body:''});
      if(url.pathname.endsWith('/draft') && route.request().method()==='PUT') {
        savedDrafts.push(JSON.parse(route.request().postData() || '{}'));
        return route.fulfill({status:204,body:''});
      }
      if(url.pathname.endsWith('/sales-plan')&&token==='Bearer layout-test-only') return route.fulfill({json:{projectId:1,status:layoutSalesStatus,inputs:pricingInputs,calculation:pricingCalculation}});
      if(url.pathname.endsWith('/sales-plan')) return route.fulfill({status:204,body:''});
      if(url.pathname.endsWith('/shipping-plan')) return route.fulfill({status:404,contentType:'application/json',body:'{}'});
      if(/\/coach(?:\/|$)/.test(url.pathname)) {
        if(route.request().method()==='POST'){
          const body=JSON.parse(route.request().postData()||'{}');
          firstCoachPosts.push({path:url.pathname,body,token});
          if(token==='Bearer coachmark-qa-43'){
            const messages=[{id:revisitMessages.length+1,role:'user',content:body.message},{id:revisitMessages.length+2,role:'assistant',content:'재진입 답변 '+(revisitMessages.length/2+1)}];
            revisitMessages.push(...messages);
            return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'done',messages})+'\n'});
          }
          return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'delta',text:'첫 질문'})+'\n'+JSON.stringify({type:'done',messages:[{id:1,role:'user',content:body.message},{id:2,role:'assistant',content:'첫 질문에 답변했어요.'}]})+'\n'});
        }
        if(token==='Bearer coachmark-qa-43')return route.fulfill({json:{messages:revisitMessages,before:null}});
        if(url.pathname==='/api/ax/projects/42/coach'&&firstHistoryFailure){firstHistoryFailure=false;return route.fulfill({status:503,body:'{}'});}
        return route.fulfill({status:200,json:{messages:[],before:null}});
      }
      return route.fulfill({status:200,json:[]});
    };
    await page.route('**/api/**',routeApi);

    // Separate Chromium contexts simulate a different device with no browser history.
    const openCoachPage=async user=>{
      const p=await browser.newPage({viewport:{width:1440,height:900}});
      p.on('pageerror',error=>browserErrors.push(error.message));
      await p.route('**/api/**',routeApi);
      return p;
    };
    const coachUrl=user=>origin+'/tests/layout-fixture.qa.html?screen=product&coachUser='+user;
    const first=await openCoachPage(11);
    await first.goto(origin+'/tests/layout-fixture.qa.html?screen=setup&coachUser=11&coachOpen=1');
    const intro=first.locator('.ax-stage-coachmarks');
    await intro.getByRole('heading',{name:'AX 코치와 함께 시작해 보세요'}).waitFor();
    const introSaved=first.waitForResponse(r=>r.url().endsWith('/api/ax/coachmarks/coach_intro')&&r.request().method()==='PUT'&&r.status()===204);
    await intro.locator('.ax-stage-coachmarks-arrow path[marker-end]').waitFor();
    await intro.getByRole('button',{name:'다음',exact:true}).click();
    await introSaved;
    await intro.getByRole('heading',{name:'궁금한 내용은 바로 질문해 보세요'}).waitFor();
    await intro.getByRole('button',{name:'확인',exact:true}).click();
    await intro.waitFor({state:'hidden'});
    await first.goto(coachUrl(11));
    const coachDialog=first.locator('.ax-stage-coachmarks');
    await coachDialog.waitFor({timeout:15000});
    await coachDialog.locator('.ax-stage-coachmarks-arrow path[marker-end]').waitFor();
    const save=first.waitForResponse(r=>r.url().endsWith('/api/ax/coachmarks/product')&&r.request().method()==='PUT'&&r.status()===204);
    await coachDialog.getByRole('button',{name:'다음',exact:true}).click();
    await save;
    await coachDialog.getByRole('button',{name:'확인',exact:true}).click();
    await coachDialog.waitFor({state:'hidden'});
    assert.ok(coachmarkRows.get('Bearer coachmark-qa-11').has('product'));
    await first.context().close();

    const second=await openCoachPage(11);
    const loaded=second.waitForResponse(r=>r.url().endsWith('/api/ax/coachmarks')&&r.status()===200);
    await second.goto(coachUrl(11));
    assert.deepEqual(await (await loaded).json(),['coach_intro','product']);
    await second.locator('.ax-workspace-header').waitFor();
    await second.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await second.locator('.ax-stage-coachmarks').count(),0,'same account on fresh browser has no guide');
    assert.equal(await second.evaluate(()=>localStorage.getItem('ax_coachmark_seen_v1:11:product')),null,'no local history needed');
    await second.context().close();

    const other=await openCoachPage(22);
    await other.goto(coachUrl(22));
    await other.locator('.ax-stage-coachmarks').getByRole('heading',{name:'AX 코치와 함께 시작해 보세요'}).waitFor({timeout:15000});
    await other.keyboard.press('Escape');
    await other.locator('.ax-stage-coachmarks').waitFor({state:'hidden'});
    await other.context().close();
    console.log('Chromium coachmark account persistence across browser contexts: PASS');

    // Fresh authenticated sessions have no active project ID. Exercise the actual
    // project creation/selection flow, dismiss onboarding, and send the first question.
    const newUser=await openCoachPage(41);
    await newUser.goto(origin+'/tests/layout-fixture.qa.html?screen=home&coachUser=41&coachOpen=1&noProject=1');
    const newDrawer=newUser.locator('.ax-coach-drawer');
    await newDrawer.getByRole('button',{name:'＋ 새 프로젝트 만들기'}).click();
    await newUser.waitForURL('**/setup');
    await newUser.locator('.ax-stage-coachmarks').getByRole('button',{name:'다음',exact:true}).click();
    await newUser.locator('.ax-stage-coachmarks').getByRole('button',{name:'확인',exact:true}).click();
    await newUser.locator('.ax-stage-coachmarks').waitFor({state:'hidden'});
    await newDrawer.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('첫 상품 기획을 어떻게 시작할까요?');
    await newDrawer.getByRole('button',{name:'질문 보내기'}).click();
    await newDrawer.getByText('첫 질문에 답변했어요.',{exact:true}).waitFor();
    assert.equal(firstCoachPosts.at(-1).path,'/api/ax/projects/987/coach');
    assert.equal(firstCoachPosts.at(-1).body.after,0);
    assert.equal(firstCoachPosts.at(-1).token,'Bearer coachmark-qa-41');
    await newUser.context().close();
    // Reset only the test spy so later independent existing assertions stay intact.
    createdProjects.length=0;

    const existingUser=await openCoachPage(42);
    await existingUser.goto(origin+'/tests/layout-fixture.qa.html?screen=home&coachUser=42&coachOpen=1&noProject=1');
    const existingDrawer=existingUser.locator('.ax-coach-drawer');
    await existingDrawer.getByRole('button',{name:/기존 상품 프로젝트/}).click();
    await existingUser.waitForURL('**/setup');
    await existingUser.locator('.ax-stage-coachmarks').getByRole('button',{name:'안내 닫기'}).click();
    await existingDrawer.getByRole('button',{name:'대화 다시 연결하기'}).click();
    await existingDrawer.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('기존 프로젝트의 다음 작업은 무엇인가요?');
    await existingDrawer.getByRole('button',{name:'질문 보내기'}).click();
    await existingDrawer.getByText('첫 질문에 답변했어요.',{exact:true}).waitFor();
    assert.equal(firstCoachPosts.at(-1).path,'/api/ax/projects/42/coach');
    assert.equal(firstCoachPosts.at(-1).body.after,0);
    assert.equal(firstCoachPosts.at(-1).token,'Bearer coachmark-qa-42');
    await existingUser.context().close();
    console.log('Chromium first project creation, selection, recovery and coach send: PASS');

    const revisit=await openCoachPage(43);
    await revisit.setViewportSize({width:1280,height:800});
    await revisit.goto(origin+'/tests/layout-fixture.qa.html?screen=home&coachUser=43&coachOpen=1&noProject=1');
    const revisitDrawer=revisit.locator('.ax-coach-drawer');
    await revisitDrawer.getByRole('button',{name:/재진입 프로젝트/}).click();
    await revisit.waitForURL('**/pricing');
    await revisit.locator('.ax-stage-coachmarks').getByRole('button',{name:'안내 닫기'}).click();
    await revisitDrawer.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('첫 판매 계획 질문');
    await revisitDrawer.getByRole('button',{name:'질문 보내기'}).click();
    await revisitDrawer.getByText('재진입 답변 1',{exact:true}).waitFor();
    // The index -> home -> project path must reload the selected conversation.
    await revisit.getByRole('button',{name:'AX Studio 서비스 소개로 이동'}).click();
    await revisit.getByRole('button',{name:'내 작업 공간'}).click();
    await revisitDrawer.getByRole('button',{name:/재진입 프로젝트/}).click();
    await revisit.waitForURL('**/pricing');
    const pricingTour=revisit.locator('.ax-stage-coachmarks');
    await pricingTour.getByRole('button',{name:'안내 닫기'}).click();
    await revisitDrawer.getByText('재진입 답변 1',{exact:true}).waitFor();
    await revisitDrawer.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('두 번째 판매 계획 질문');
    await revisitDrawer.getByRole('button',{name:'질문 보내기'}).click();
    await revisitDrawer.getByText('재진입 답변 2',{exact:true}).waitFor();
    assert.equal(firstCoachPosts.at(-1).body.after,2);
    // The inline quantity warning is an error, not a permanent red hint.
    const produced=revisit.getByRole('textbox',{name:'제작 수량',exact:true});
    const expectedSales=revisit.getByRole('textbox',{name:'예상 판매 수량',exact:true});
    const quantityWarning=revisit.locator('.ax-p4-field').filter({has:expectedSales}).locator('.ax-p4-invalid');
    const calculateButton=revisit.getByRole('button',{name:/예상 손익 확인하기/});
    await produced.fill('100');
    await expectedSales.fill('95');
    assert.equal(await quantityWarning.count(),0,'valid quantity does not display an error');
    await expectedSales.fill('100');
    assert.equal(await quantityWarning.count(),0,'equal quantities do not display an error');
    await expectedSales.fill('101');
    await quantityWarning.waitFor();
    assert.equal(await quantityWarning.getAttribute('role'),'alert');
    assert.ok(await calculateButton.isDisabled(),'cannot calculate with sales above production');
    await produced.fill('120');
    await quantityWarning.waitFor({state:'detached'});
    assert.equal(await calculateButton.isDisabled(),false,'correcting production clears the error');
    await expectedSales.fill('121');
    await quantityWarning.waitFor();
    await expectedSales.fill('100');
    await quantityWarning.waitFor({state:'detached'});
    assert.equal(await calculateButton.isDisabled(),false,'correcting expected sales clears the error');
    // No forced clicks: the real footer and confirmation must be reachable
    // with the default-open coach at laptop resolution.
    await revisit.getByRole('button',{name:/예상 손익 확인하기/}).click();
    await revisit.getByRole('heading',{name:'예상 손익을 확인해요'}).waitFor();
    await revisit.getByRole('button',{name:/판매 계획 확정하기/}).click();
    await revisit.getByRole('heading',{name:'판매 계획을 확정해요'}).waitFor();
    await revisit.getByRole('button',{name:/판매 계획 확정하기/}).click();
    await revisit.getByRole('dialog',{name:'판매 계획을 확정할까요?'}).getByRole('button',{name:'확정하기',exact:true}).click();
    await revisit.getByRole('heading',{name:'판매 계획을 확정했어요'}).first().waitFor();
    await revisit.getByRole('button',{name:/제작·배송 시작하기/}).click();
    await revisit.waitForURL('**/shipping');
    assert.equal(pricingRecord.status,'CONFIRMED');
    assert.ok(savedDrafts.some(item=>item.screen==='shipping'&&item.values.p4==='완료'));
    await revisit.context().close();
    console.log('Chromium index reentry, coach continuity and full pricing transition: PASS');

    // Real UI regression: edit stage 1 from the work list; existing independent
    // stages remain open, and undo restores only the original confirmation.
    const workList=await openCoachPage(1);
    await workList.goto(origin+'/tests/layout-fixture.qa.html?screen=plan');
    const productRow=workList.locator('[data-ax-step="product"]');
    await productRow.getByText('수정하기',{exact:true}).click();
    await workList.waitForURL('**/product');
    const productInput=workList.locator('input[name="상품명 · 필수"]');
    await productInput.fill('수정된 도자기');
    await workList.getByRole('button',{name:/작업으로 복귀/}).click();
    await workList.waitForURL('**/plan');
    assert.equal(await productRow.getAttribute('data-ax-status'),'review');
    assert.equal(await workList.locator('[data-ax-step="brand"]').getAttribute('data-ax-status'),'done');
    const saleRow=workList.locator('[data-ax-step="pricing"]');
    assert.equal(await saleRow.getAttribute('data-ax-status'),'done');
    await saleRow.getByText('수정하기',{exact:true}).click();
    await workList.waitForURL('**/pricing');
    await workList.getByRole('button',{name:/작업으로 복귀/}).click();
    await workList.waitForURL('**/plan');
    await productRow.getByText('재확인하기',{exact:true}).click();
    await workList.waitForURL('**/product');
    await workList.locator('input[name="상품명 · 필수"]').fill('도자기');
    await workList.getByRole('button',{name:/작업으로 복귀/}).click();
    await workList.waitForURL('**/plan');
    assert.equal(await productRow.getAttribute('data-ax-status'),'done');
    await workList.context().close();
    console.log('Chromium work list independent approvals and undo: PASS');

    const defaultCoach=await openCoachPage(1);
    await defaultCoach.goto(origin+'/tests/layout-fixture.qa.html?screen=product&coachOpen=1');
    await defaultCoach.locator('.ax-coach-drawer').waitFor();
    await defaultCoach.locator('.ax-coach-header button').click();
    await defaultCoach.locator('.ax-coach-drawer').waitFor({state:'detached'});
    await defaultCoach.context().close();
    const feedback=await openCoachPage(1);
    await feedback.goto(origin+'/tests/layout-fixture.qa.html?screen=target');
    await feedback.locator('#ax-target-direct').waitFor();
    await feedback.getByRole('button',{name:'AI 추천받기',exact:true}).waitFor();
    await feedback.getByRole('textbox',{name:'타깃 고객',exact:true}).fill('직접 작성한 고객');
    assert.equal(await feedback.getByRole('textbox',{name:'타깃 고객',exact:true}).inputValue(),'직접 작성한 고객');
    await feedback.goto(origin+'/tests/layout-fixture.qa.html?screen=pricing');
    await feedback.locator('.ax-p4-panel.ax-feedback-complete').first().waitFor();
    await feedback.context().close();
    for (const size of [{width:1920,height:900},{width:1280,height:720},{width:550,height:660}]) {
      await page.setViewportSize(size);
      await page.goto(origin+'/tests/layout-fixture.qa.html?screen=landing');
      await page.locator('.ax-landing-hero').waitFor();
      const brand=page.locator('.ax-landing-brand');
      assert.equal(await brand.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','hero wordmark has no white background');
      assert.equal(await brand.evaluate(el=>getComputedStyle(el).boxShadow),'none','hero wordmark has no tile shadow');
      await brand.locator('img').evaluate(el=>el.decode());
      const hero=await rect(page,'.ax-landing-hero');
      assert.ok(hero.left<=1 && hero.right>=size.width-20, 'landing fills viewport: '+JSON.stringify(hero));
      await viewportOnly(page);
      const scroller=page.locator('.ax-landing-scroll');
      assert.ok(await scroller.evaluate(el=>el.scrollHeight>el.clientHeight));
      await scroller.evaluate(el=>el.scrollTop=200);
      assert.ok(await scroller.evaluate(el=>el.scrollTop>0));
    }
    await page.setViewportSize({width:1280,height:640});
    await page.goto(origin+'/tests/layout-fixture.qa.html?screen=shipping');
    try { await page.locator('.ax-ship-page').waitFor({timeout:9000}); }
    catch (error) {
      console.error('Shipping view failed',{url:page.url(),body:(await page.locator('body').innerText()).slice(0,1200),errors:browserErrors});
      throw error;
    }
    await page.getByRole('button',{name:'일정 확인하기 →'}).waitFor();
    await page.waitForFunction(()=>!document.querySelector('.ax-ship-primary')?.disabled);
    layoutSalesStatus='DRAFT';
    await page.reload();
    await page.locator('.ax-ship-blockers').waitFor();
    assert.match(await page.locator('.ax-ship-blockers').innerText(),/임시저장 상태/);
    assert.match(await page.locator('.ax-ship-actions').innerText(),/8 \/ 8칸 입력 · 진행 조건 확인 필요/);
    assert.equal(await page.getByRole('button',{name:'일정 확인하기 →'}).isDisabled(),true);
    assert.equal(await page.getByRole('button',{name:'판매 계획 확정하러 가기 →'}).count(),1);
    layoutSalesStatus='CONFIRMED';
    await page.reload();
    await page.waitForFunction(()=>!document.querySelector('.ax-ship-primary')?.disabled);
    assert.equal(await page.locator('.ax-ship-blockers').count(),0);
    const rail=await rect(page,'.ax-global-substep');
    const header=await rect(page,'.ax-workspace-header');
    const stageBar=await rect(page,'.ax-global-stage-bar');
    const canvasScale=await page.locator('.ax-entry-root').evaluate(el=>
      el.getBoundingClientRect().width/el.offsetWidth);
    const taskWorkspace=await rect(page,'[data-name="Workspace"]');
    assert.ok(Math.abs(taskWorkspace.left+22*canvasScale-stageBar.left)<2,
      'centered task and progress rail share the left inset');
    assert.ok(Math.abs(taskWorkspace.right-20*canvasScale-stageBar.right)<2,
      'centered task and progress rail share the right inset');
    assert.ok(stageBar.left>=header.left && stageBar.right<=header.right,
      'centered rail stays within the shared header width');
    assert.ok(Math.abs(rail.left-stageBar.left)<2 && Math.abs(rail.right-stageBar.right)<2,
      'both progress rails align with the centered task');
    assert.ok(header.bottom<stageBar.top, 'stage rail does not cover header buttons');
    const headerControls=await page.locator('.ax-workspace-header-actions > *').evaluateAll(nodes=>
      nodes.map(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right};}));
    assert.ok(headerControls.every((item,i)=>!i || item.left>=headerControls[i-1].right-1),
      'header controls never overlap');
    const saveButton=page.locator('.ax-workspace-header .ax-draft-save-button');
    assert.equal(await saveButton.count(),1,'one real save button');
    const saveBox=await rect(page,'.ax-workspace-header .ax-draft-save-button');
    assert.ok(saveBox.height>=32 && saveBox.width>=70,'save has a distinct button hit area');
    const progressLabel=await rect(page,'.ax-workspace-progress-count');
    const progressTrack=await rect(page,'.ax-workspace-progress-track');
    assert.ok(progressTrack.left-progressLabel.right<=18,'completion label and track stay close');
    const content=await rect(page,'[data-name="Task content"]');
    const heading=await rect(page,'.ax-ship-heading');
    assert.ok(heading.top>=rail.bottom-1 && content.top>=rail.bottom-1,'heading starts below rails');
    await viewportOnly(page);
    const scroller=page.locator('[data-name="Task content"]');
    assert.ok(await scroller.evaluate(el=>el.scrollHeight>el.clientHeight),'shipping content scrolls at short viewport');
    assert.ok(await page.locator('.ax-ship-card .ax-p4-card-icon svg').count()>=4,'shipping SVG icons visible');
    const warningOrCards=await rect(page,'.ax-ship-columns');
    const footer=await rect(page,'.ax-ship-actions');
    assert.ok(footer.top>=warningOrCards.bottom-1,'action row does not cover cards');
    await scroller.evaluate(el=>el.scrollTop=el.scrollHeight);
    assert.ok(await scroller.evaluate(el=>el.scrollTop>0));
    const railAfter=await rect(page,'.ax-global-substep');
    assert.ok(Math.abs(railAfter.top-rail.top)<1,'progress rail remains fixed during body scroll');
    const footerAfter=await rect(page,'.ax-ship-actions');
    assert.ok(footerAfter.bottom<=(await rect(page,'[data-name="Task content"]')).bottom+1,'footer reachable');
    await scroller.evaluate(el=>el.scrollTop=0);
    const toggle=page.locator('.ax-header-coach-toggle').first();
    const initialWidth=await rect(page,'.ax-studio-host');
    const initialHeader=await rect(page,'.ax-workspace-header');
    await toggle.click();
    await page.locator('.ax-coach-drawer').waitFor();
    const drawerMark=page.locator('.ax-coach-drawer .ax-coach-header .ax-coach-mark-icon');
    await drawerMark.waitFor();
    const markStyle=await drawerMark.evaluate(async el=>{
      const img=el.querySelector('img');
      await img.decode();
      const style=getComputedStyle(el), imageStyle=getComputedStyle(img);
      return {width:el.clientWidth,height:el.clientHeight,radius:style.borderRadius,
        background:style.backgroundImage,source:img.src,iconWidth:parseFloat(imageStyle.width),
        iconHeight:parseFloat(imageStyle.height),loaded:img.naturalWidth>0};
    });
    assert.equal(markStyle.width,44);
    assert.equal(markStyle.height,44);
    assert.equal(markStyle.radius,'50%');
    const answerMark=page.locator('.ax-coach-drawer .ax-coach-answer-heading .ax-coach-mark-icon').first();
    await answerMark.waitFor();
    const answerStyle=await answerMark.evaluate(el=>({background:getComputedStyle(el).backgroundImage,source:el.querySelector('img').src}));
    assert.match(markStyle.background,/linear-gradient/,'header uses the shared warm gradient');
    assert.equal(markStyle.background,answerStyle.background,'header and answer icons share the same gradient');
    assert.equal(markStyle.source,answerStyle.source,'header and answer use the same SVG');
    assert.equal(markStyle.iconWidth,23);
    assert.equal(markStyle.iconHeight,23);
    assert.ok(markStyle.loaded,'original Figma star asset loads');
    const drawer=page.locator('.ax-coach-drawer');
    await drawer.locator('.ax-coach-prompt-chips button').first().waitFor();
    const promptLayout=await drawer.locator('.ax-coach-prompt-chips').evaluate(el=>({
      bounds:el.getBoundingClientRect().toJSON(),
      buttons:[...el.querySelectorAll('button')].map(button=>({
        ...button.getBoundingClientRect().toJSON(),
        scrollWidth:button.scrollWidth,clientWidth:button.clientWidth,
        scrollHeight:button.scrollHeight,clientHeight:button.clientHeight,
        whiteSpace:getComputedStyle(button).whiteSpace
      }))
    }));
    const [leftPrompt,rightPrompt]=promptLayout.buttons;
    assert.equal(promptLayout.buttons.length,2);
    assert.ok(Math.abs(leftPrompt.top-rightPrompt.top)<1 && leftPrompt.right<=rightPrompt.left,'suggested questions sit side by side');
    assert.ok(promptLayout.buttons.every(b=>b.left>=promptLayout.bounds.left-1&&b.right<=promptLayout.bounds.right+1&&b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1&&b.whiteSpace==='normal'),'suggested question labels wrap without clipping');
    const geometry=await drawer.evaluate(el=>{
      const box=selector=>el.querySelector(selector).getBoundingClientRect();
      const form=box('.ax-coach-form'), input=box('.ax-coach-form textarea'), send=box('.ax-coach-form button[type=submit]'), history=box('.ax-coach-history'), card=box('.ax-coach-recommendation'), composer=box('.ax-coach-composer');
      return {inputTop:input.top,inputBottom:input.bottom,sendTop:send.top,sendBottom:send.bottom,formTop:form.top,formBottom:form.bottom,historyBottom:history.bottom,composerTop:composer.top,cardInside:el.querySelector('.ax-coach-history').contains(el.querySelector('.ax-coach-recommendation')),sendWidth:send.width,sendHeight:send.height};
    });
    assert.ok(geometry.cardInside,'recommendation scrolls with the conversation');
    assert.ok(geometry.inputTop>=geometry.formTop&&geometry.inputBottom<=geometry.sendTop&&geometry.sendBottom<=geometry.formBottom,'composer contains both input and send action');
    assert.ok(geometry.historyBottom<=geometry.composerTop+1,'composer remains outside scrollable history');
    assert.equal(geometry.sendWidth,36);assert.equal(geometry.sendHeight,36);
    assert.ok(await drawer.getByRole('button',{name:'질문 보내기'}).isDisabled());
    await drawer.getByRole('button',{name:'무엇을 준비하면 좋을까요?'}).click();
    assert.ok((await drawer.getByRole('textbox',{name:'AX 코치에게 질문'}).inputValue()).length>0);
    assert.equal(await drawer.getByRole('button',{name:'질문 보내기'}).isDisabled(),false);
    await drawer.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('');
    console.log('Chromium AX coach Figma header, composer and recommendation: PASS');
    // At 1280px the coach reserves real width instead of covering task buttons.
    const host=await rect(page,'.ax-studio-host');
    assert.ok(host.width<initialWidth.width,'laptop coach reserves its own space');
    assert.ok(host.right<=(await rect(page,'.ax-coach-drawer')).left+1,'laptop coach cannot cover task buttons');
    assert.ok(Math.abs((await rect(page,'.ax-workspace-header')).height-initialHeader.height)<1,
      'opening coach does not resize header text or controls');
    await viewportOnly(page);
    await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
    await page.locator('.ax-coach-drawer').waitFor({state:'detached'});
    assert.ok((await rect(page,'.ax-studio-host')).right>=1279,'workspace restores full width');

    // At 1700px, dock the coach beside a fluid workspace at 1:1 CSS scale.
    await page.setViewportSize({width:1700,height:850});
    await page.goto(origin+'/tests/layout-fixture.qa.html?screen=shipping');
    await page.locator('.ax-workspace-header').waitFor();
    const baseHost=await rect(page,'.ax-studio-host');
    const baseSave=await rect(page,'.ax-draft-save-button');
    await page.locator('.ax-header-coach-toggle').first().click();
    await page.locator('.ax-coach-drawer').waitFor();
    const dockedHost=await rect(page,'.ax-studio-host');
    const dockedDrawer=await rect(page,'.ax-coach-drawer');
    const dockedSave=await rect(page,'.ax-draft-save-button');
    assert.ok(dockedHost.right<=dockedDrawer.left+1,'desktop coach remains beside workspace');
    assert.ok(dockedHost.width<baseHost.width,'docked coach takes its own space');
    assert.ok(Math.abs(baseSave.height-dockedSave.height)<1,'save button keeps physical height');
    const effectiveScale=await page.locator('.ax-entry-root').evaluate(el=>
      el.getBoundingClientRect().width/el.offsetWidth);
    assert.ok(Math.abs(effectiveScale-1)<0.01,
      'workspace has a 1:1 CSS-pixel scale when coach docks');
    const saveStatus=page.locator('.ax-workspace-project .ax-workspace-save-status');
    assert.equal(await saveStatus.count(),1,'save indicator belongs with project status');
    assert.equal(await page.locator('.ax-workspace-header-actions .ax-workspace-save-status').count(),0,
      'no save indicator is wedged between buttons');
    await viewportOnly(page);
    await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
    await page.locator('.ax-coach-drawer').waitFor({state:'detached'});
    await page.setViewportSize({width:1280,height:640});
    // Navigate backward from stage 4 to stage 3 without clearing recorded values.
    await page.locator('.ax-global-stage-chip').nth(2).click();
    await page.locator('.ax-p4-page').waitFor({timeout:10000});
    const returnButton=page.locator('.ax-header-return-to-work').first();
    await returnButton.waitFor({timeout:5000});
    assert.ok((await returnButton.innerText()).includes('제작·배송'));
    await returnButton.click();
    await page.locator('.ax-ship-page').waitFor({timeout:10000});
    assert.ok(savedDrafts.some(row=>row.screen==='shipping'), 'return saves resumed screen');
    const daily=page.locator('.ax-ship-input-wrap input').first();
    await daily.fill('18');
    for(let i=0;i<15 && !savedDrafts.some(row=>String(row.values?.shippingDailyCapacity)==='18');i++){
      await new Promise(resolve=>setTimeout(resolve,250));
    }
    assert.ok(savedDrafts.some(row=>String(row.values?.shippingDailyCapacity)==='18'), 'input autosaved after debounce');
    // Verify shared toolbar placement on the previously inconsistent page variants.
    for (const screen of ['pricing','sns_channel']) {
      await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
      await page.locator('.ax-workspace-header').waitFor();
      const shared=await rect(page,'.ax-workspace-header');
      const steps=await rect(page,'.ax-global-stage-bar');
      const workspace=await rect(page,'[data-name="Workspace"]');
      assert.ok(Math.abs(workspace.right-20-steps.right)<2 && steps.right<=shared.right,
        'stage bar aligns with centered task on '+screen);
      const controls=await page.locator('.ax-workspace-header-actions > *').evaluateAll(nodes=>
        nodes.map(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right};}));
      assert.ok(controls.every((item,i)=>!i || item.left>=controls[i-1].right-1),
        'header controls do not overlap on '+screen);
      await viewportOnly(page);
    }
    // Promo Card design: accent-colored logo, tint tile by default, white
    // tile on selection, single selection and no hover override of selection.
    await page.goto(origin+'/tests/layout-fixture.qa.html?screen=sns_channel');
    const snsCards=page.locator('.ax-yt-channel-card');
    await snsCards.first().waitFor();
    assert.equal(await snsCards.count(),2,'both SNS channels render');
    const readSnsCard=card=>card.evaluate(el=>{
      const cardStyle=getComputedStyle(el);
      const tile=el.querySelector('.ax-yt-platform-icon');
      const glyph=tile.querySelector('.ax-yt-platform-glyph');
      const tileStyle=getComputedStyle(tile),glyphStyle=getComputedStyle(glyph);
      const canvas=document.createElement('canvas').getContext('2d');
      const color=value=>{canvas.fillStyle='#000';canvas.fillStyle=value.trim();return canvas.fillStyle;};
      const token=name=>color(cardStyle.getPropertyValue(name));
      return {
        cardColor:color(cardStyle.backgroundColor),borderColor:color(cardStyle.borderTopColor),
        borderWidth:cardStyle.borderTopWidth,opacity:cardStyle.opacity,
        tileColor:color(tileStyle.backgroundColor),glyphColor:color(glyphStyle.backgroundColor),
        mask:glyphStyle.maskImage,accent:token('--ax-accent'),tint:token('--ax-accent-tint'),
        surface:token('--ax-surface'),border:token('--ax-border'),faint:token('--ax-text-faint')
      };
    });
    const verifySnsCard=async(card,chosen,hovered=false)=>{
      const style=await readSnsCard(card);
      assert.equal(style.glyphColor,style.accent,'SNS logo uses design-system accent');
      assert.notEqual(style.mask,'none','SNS SVG mask is applied');
      assert.notEqual(style.glyphColor,style.tileColor,'SNS logo contrasts with icon tile');
      assert.equal(style.tileColor,chosen?style.surface:style.tint,'icon tile follows selection state');
      assert.equal(style.cardColor,chosen?style.tint:style.surface,'card background follows selection');
      assert.equal(style.borderWidth,chosen?'2px':'1px','card border follows selection');
      assert.equal(style.borderColor,chosen?style.accent:hovered?style.faint:style.border,'card border color follows state');
    };
    for(let i=0;i<2;i++){
      // Decode the real mask asset so an invalid or missing SVG fails the test.
      await snsCards.nth(i).locator('.ax-yt-platform-glyph').evaluate(async el=>{
        const mask=getComputedStyle(el).maskImage;
        const url=mask.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
        if(!url)throw new Error('Missing SNS mask URL: '+mask);
        const image=new Image();image.src=url;await image.decode();
      });
      await snsCards.nth(i).click();
      await page.waitForFunction(index=>document.querySelectorAll('.ax-yt-channel-card')[index]?.getAttribute('aria-pressed')==='true',i);
      assert.equal(await snsCards.nth(1-i).getAttribute('aria-pressed'),'false','only one channel is selected');
      await verifySnsCard(snsCards.nth(i),true,true);
      await verifySnsCard(snsCards.nth(1-i),false);
      await snsCards.nth(1-i).hover();
      await verifySnsCard(snsCards.nth(1-i),false,true);
      await verifySnsCard(snsCards.nth(i),true);
    }
    // Exercise the disabled appearance and native click guard without
    // disabling either available channel in the production screen.
    const disabledSnsCard=snsCards.first();
    await disabledSnsCard.evaluate(el=>{el.disabled=true;});
    assert.equal((await readSnsCard(disabledSnsCard)).opacity,'0.4','disabled card has 40% opacity');
    await disabledSnsCard.evaluate(el=>el.click());
    assert.equal(await disabledSnsCard.getAttribute('aria-pressed'),'false','disabled card cannot select');
    await disabledSnsCard.evaluate(el=>{el.disabled=false;});
    // All five stages use the same native scale and shared header with the
    // coach docked, not only shipping and pricing variants.
    await page.setViewportSize({width:1700,height:850});
    for (const screen of ['product','brand','pricing','shipping','sns_channel','sns_youtube']) {
      await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
      try { await page.locator('.ax-workspace-header').waitFor({timeout:10000}); }
      catch(error){console.error('Workspace header missing',{screen,url:page.url(),body:(await page.locator('body').innerText()).slice(0,1200),errors:browserErrors});throw error;}
      const bodyBefore=await rect(page,'[data-name="Workspace"]');
      const headerBefore=await rect(page,'.ax-workspace-header');
      const saveBefore=await rect(page,'.ax-workspace-header .ax-draft-save-button');
      await page.locator('.ax-header-coach-toggle').first().click();
      await page.locator('.ax-coach-drawer').waitFor();
      const scale=await page.locator('.ax-entry-root').evaluate(el=>
        el.getBoundingClientRect().width/el.offsetWidth);
      const headerAfter=await rect(page,'.ax-workspace-header');
      const saveAfter=await rect(page,'.ax-workspace-header .ax-draft-save-button');
      assert.ok(Math.abs(scale-1)<0.01,screen+' keeps font scale');
      assert.ok(Math.abs(headerBefore.height-headerAfter.height)<1,screen+' keeps header height');
      assert.ok(Math.abs(saveBefore.height-saveAfter.height)<1,screen+' keeps save size');
      const stageBar=await rect(page,'.ax-global-stage-bar');
      const bodyAfter=await rect(page,'[data-name="Workspace"]');
      assert.ok(Math.abs(bodyAfter.width-bodyBefore.width)<1,screen+' keeps task width');
      assert.ok(Math.abs(bodyAfter.right-20-stageBar.right)<2,screen+' aligns task and stage bar');
      await viewportOnly(page);
      await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
      await page.locator('.ax-coach-drawer').waitFor({state:'detached'});
    }
    // Regression: the original Figma sidebar used four absolute button
    // coordinates, and the new fifth menu visually overlapped another item.
    for (const workScreen of ['plan', 'shipping', 'sns_channel']) {
      await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+workScreen);
      const links=page.locator('[data-name="Navigation - 워크스페이스"] .ax-sidebar-nav-item');
      await links.first().waitFor();
      assert.equal(await links.count(),5, workScreen+' has all five menu items');
      const boxes=await links.evaluateAll(items=>items.map(item=>{
        const r=item.getBoundingClientRect();
        return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};
      }));
      assert.ok(boxes.every((item,i)=>item.height>=40 && (!i ||
        item.top>=boxes[i-1].bottom+3)),workScreen+' sidebar items never overlap');
      assert.ok(boxes.every(item=>item.left>=0 && item.right<=201),
        workScreen+' navigation stays within sidebar');
    }
    await page.locator('.ax-sidebar-nav-item').filter({hasText:'상세페이지 제작'}).click();
    await page.getByRole('heading',{name:'어떤 상품의 상세페이지를 만들까요?'}).waitFor();
    await page.locator('.ax-shared-workspace-menu nav button').filter({hasText:'작업 목록'}).click();
    await page.locator('[data-name="Navigation - 워크스페이스"] .ax-sidebar-nav-item').first().waitFor();
    await viewportOnly(page);
    // Preparation and auxiliary project screens must not fall back to the
    // legacy Figma header. The same toolbar is used for every stage variant.
    for(const width of [1700,1280,900]){
      await page.setViewportSize({width,height:900});
      let baseline;
      for(const screen of ['setup','plan','product','target','brand','naming','pricing','shipping','sns_channel','sns_youtube','document','share','analytics']){
        await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
        const header=page.locator('.ax-workspace-header');
        await header.waitFor();
        await page.locator('.ax-shared-workspace-menu').waitFor();
        assert.equal(await header.count(),1,screen+' has exactly one shared project header');
        assert.equal(await page.locator('.ax-entry-root [data-name="Header"]').count(),0,screen+' has no legacy toolbar');
        await page.evaluate(async()=>{await document.fonts.ready; await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
        const geometry=await header.evaluate(el=>{
          const r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height];};
          return [r(el),...['.ax-workspace-project-icon','.ax-header-coach-toggle','.ax-draft-save-button','.ax-workspace-share'].map(q=>r(el.querySelector(q)))];
        });
        if(!baseline)baseline=geometry;
        else geometry.forEach((g,i)=>g.forEach((v,j)=>assert.ok(Math.abs(v-baseline[i][j])<=2,
          screen+' shared header geometry '+i+'/'+j+' at '+width)));
        assert.equal(await header.locator('.ax-workspace-project-icon').innerText(),'');
        assert.equal(await header.locator('.ax-workspace-project-icon svg').count(),1);
        assert.ok(await header.locator('.ax-draft-save-button').isVisible());
        if(screen==='setup'){
          assert.equal(await page.locator('.ax-global-stage-bar').count(),0,'preparation does not bypass required setup');
          const field=page.locator('#ax-project-name');
          await field.fill('공통 헤더 테스트');
          assert.equal(await header.locator('.ax-workspace-project-copy strong').innerText(),'공통 헤더 테스트');
          assert.ok((await header.locator('.ax-workspace-project-copy').innerText()).includes('준비 상태 입력'));
          const form=await rect(page,'.ax-setup-readable [data-name="Page 3 / Main"]');
          assert.ok(form.top >= geometry[0][1]+geometry[0][3]-1,'preparation form starts below the toolbar');
        }
      }
    }
    // Home is the canonical sidebar: every work page must keep the same
    // measured width, brand, menu positions and bottom logout coordinates.
    for(const width of [1700,1280,900]){
      await page.setViewportSize({width,height:900});
      let baseline;
      for(const screen of ['home','detail_page','setup','plan','product','shipping','document','analytics']){
        await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
        const side=page.locator('.ax-shared-workspace-menu');
        await side.waitFor();
        assert.equal(await side.count(),1,screen+' only has one sidebar');
        const geometry=await side.evaluate(el=>{
          const selectors=['.ax-studio-wordmark','.ax-home-workspace','.ax-home-nav','.ax-home-person','.ax-sidebar-logout'];
          const rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
          return [rect(el),...selectors.map(q=>rect(el.querySelector(q)))];
        });
        assert.ok(Math.abs(geometry[0][2]-200)<1,screen+' keeps 200px navigation');
        if(!baseline)baseline=geometry;
        else geometry.forEach((r,i)=>r.forEach((v,j)=>assert.ok(Math.abs(v-baseline[i][j])<=2,
          screen+' sidebar geometry matches Home at '+width+'px: '+i+'/'+j)));
        assert.equal(await page.getByRole('button',{name:/로그아웃/}).count(),1);
        if(screen==='plan'){
          const cards=page.locator('[data-ax-step].ax-a527449903');
          await cards.first().waitFor();
          const aligned=()=>cards.evaluateAll(nodes=>nodes.every(card=>{
            const c=card.getBoundingClientRect(), b=card.querySelector('.ax-2e9f829509').getBoundingClientRect();
            return b.right<c.right&&c.right-b.right<32&&Math.abs((b.top+b.bottom)-(c.top+c.bottom))<4;
          }));
          assert.ok(await aligned(),'task buttons right aligned without coach');
          await page.locator('.ax-header-coach-toggle').first().click();
          await page.locator('.ax-coach-drawer').waitFor();
          assert.ok(await aligned(),'task buttons right aligned with coach');
          await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
          await page.locator('.ax-coach-drawer').waitFor({state:'detached'});
        }
      }
      for(const screen of ['login','signup','forgot','reset_sent']){
        await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
        const mark=await rect(page,'.ax-auth-brand .ax-studio-wordmark');
        assert.ok(Math.abs(mark.width-122)<1&&Math.abs(mark.height-22)<1,screen+' uses same logo size at '+width);
        assert.equal(await page.getByRole('button',{name:/로그아웃/}).count(),0);
      }
    }
    await page.setViewportSize({width:1700,height:850});
    // Starting from Home creates a fresh DB project and skips the retired sales choice.
    await page.goto(origin+'/tests/layout-fixture.qa.html?screen=home');
    await page.getByRole('button',{name:/첫 프로젝트 만들기/}).first().click();
    await page.locator('#ax-project-name').waitFor();
    assert.ok(page.url().endsWith('/setup'),'new project opens the preparation form directly');
    assert.equal(createdProjects.length,1,'exactly one project created');
    assert.equal(createdProjects[0].projectId,null,'must not update previously active project');
    assert.equal(createdProjects[0].salesChannel,'ONLINE_STORE','internal compatibility default');
    assert.equal(await page.locator('#ax-project-name').inputValue(),'','new project has empty inputs');
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('ax_active_project_1')),'987');
    await page.getByRole('button',{name:'← 홈으로'}).click();
    await page.locator('.ax-home-page').waitFor();
    const logout=page.getByRole('button',{name:/로그아웃/});
    await logout.waitFor();
    page.once('dialog',dialog=>dialog.dismiss());
    await logout.click();
    assert.ok(await page.evaluate(()=>!!sessionStorage.getItem('ax_access_token')),'cancel retains login');
    page.once('dialog',dialog=>dialog.accept());
    await logout.click();
    await page.waitForURL('**/login');
    assert.deepEqual(await page.evaluate(()=>['ax_access_token','ax_token_type','ax_user','ax_active_project_1'].map(k=>sessionStorage.getItem(k))),[null,null,null,null]);
    assert.equal(await page.getByRole('button',{name:/로그아웃/}).count(),0,'login page has no logout');
    await page.goto(origin+'/detail_page');
    await page.waitForURL('**/login');

    // Brand navigates to the public index without ending the authenticated session.
    for (const screen of ['home','detail_page','document']) {
      await page.goto(origin+'/tests/layout-fixture.qa.html?screen='+screen);
      await page.getByRole('button',{name:'AX Studio 서비스 소개로 이동'}).click();
      await page.waitForURL(origin+'/');
      await page.locator('.ax-landing-hero').waitFor();
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('ax_access_token')),'layout-test-only');
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('ax_active_project_1')),'1');
      await page.getByRole('button',{name:'내 작업 공간'}).click();
      await page.locator('.ax-home-page').waitFor();
      await page.waitForURL('**/home');
    }
    await page.getByRole('button',{name:'AX Studio 서비스 소개로 이동'}).click();
    await page.locator('.ax-landing-hero').waitFor();
    const indexLogout=page.getByRole('button',{name:'로그아웃',exact:true});
    await indexLogout.waitFor();
    page.once('dialog',dialog=>dialog.dismiss());
    await indexLogout.click();
    assert.ok(await page.evaluate(()=>!!sessionStorage.getItem('ax_access_token')),'index logout cancel retains login');
    page.once('dialog',dialog=>dialog.accept());
    await indexLogout.click();
    await page.waitForURL('**/login');
    assert.deepEqual(await page.evaluate(()=>['ax_access_token','ax_token_type','ax_user','ax_active_project_1'].map(k=>sessionStorage.getItem(k))),[null,null,null,null]);
    await page.goto(origin+'/');
    await page.locator('.ax-landing-hero').waitFor();
    assert.equal(await page.getByRole('button',{name:'로그아웃',exact:true}).count(),0,'public index has no logout');
    await page.getByRole('button',{name:'로그인',exact:true}).waitFor();
    assert.deepEqual(browserErrors,[],'no client runtime exceptions');
    console.log('Chromium layout, stage return and autosave checks passed.');
  } finally {
    await browser?.close();
    await stopServer?.();
    fs.rmSync(fixture,{force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
