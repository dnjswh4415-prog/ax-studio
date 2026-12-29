// Smoke-test real 5-screen detail-page flow in Chromium without external APIs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startBrowserFixture } = require('./browser-fixture-server.cjs');

const root = path.join(__dirname, '..');
const fixture = path.join(root, 'tests', 'detail-fixture.qa.html');
const port = 5188;
const origin = 'http://127.0.0.1:' + port;
fs.writeFileSync(fixture, `<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0"><div id="root"></div><script type="module">
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from '/src/StudioFlow.tsx';
import { renderDetailPageParts } from '/src/detailPageCanvas.ts';
window.__detailConsistencyQA=renderDetailPageParts;
sessionStorage.setItem('ax_access_token','local-detail-ui-test-token');
sessionStorage.setItem('ax_user',JSON.stringify({id:1,name:'창작자'}));
createRoot(document.getElementById('root')).render(createElement(StudioFlow,{initialScreen:'detail_page',initialCoachOpen:false}));
</script></body></html>`);

(async()=>{
  let browser, stopServer;
  try {
    stopServer=await startBrowserFixture(root,fixture,port);
    browser = await chromium.launch({headless:true});
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const pageErrors = [];
    page.on('pageerror',e=>pageErrors.push(e.message));
    let draft = null;
    const versions = [];
    let aiCalls = 0, imageCalls = 0;
    const seenRoles=[];
    let inFlightImages=0,maxInFlightImages=0;
    const imageCheckpoints=[];
    const coachRequests=[];
    const coachMessages=[];
    await page.route('**/api/**',async route=>{
      const url = new URL(route.request().url());
      const p = url.pathname;
      const method = route.request().method();
      if(p==='/api/ax/projects') return route.fulfill({json:[{
        id:1,title:'핸드메이드 머그컵',status:'DRAFT',
        completedSteps:4,fullyCompleted:false,goalType:'ONLINE_STORE',
        lastScreen:'shipping',updatedAt:'2026-11-23T10:00:00',
      }]});
      if(p==='/api/ax/projects/1/workspace') return route.fulfill({json:{
        projectId:1,values:{
          projectName:'핸드메이드 머그컵',productName:'핸드메이드 머그컵',
          projectDescription:'직접 빚은 도자기 컵',material:'도자기',
          brandName:'나의 도자기',differentiation:'넓은 손잡이',
          unitPrice:'22000',usageInstructions:'부드러운 스펀지로 세척',
          p1:'완료',p2:'완료',p4:'완료',p5:'완료',
        }
      }});
      if(p.endsWith('/branding')) return route.fulfill({status:404,body:'{}'});
      if(p.endsWith('/preparation')) return route.fulfill({status:204,body:''});
      if(p==='/api/ax/coachmarks') return route.fulfill({json:['coach_intro','product','brand','pricing','shipping','sns_channel','sns_youtube']});
      if(p.endsWith('/detail-page/draft')) {
        if(method==='PUT') {
          draft = JSON.parse(route.request().postData()||'{}');
          if(draft.result?.campaignImages?.length)imageCheckpoints.push(draft.result.campaignImages.length);
          return route.fulfill({json:{saved:true}});
        }
        return route.fulfill({json:draft?{exists:true,content:draft}:{exists:false}});
      }
      if(p.endsWith('/detail-page/generate') && method==='POST') {
        aiCalls++;
        const payload=JSON.parse(route.request().postData());
        assert.equal(payload.photoCount,5);
        assert.equal(payload.photos.length,5);
        assert.ok(payload.photos.every(p=>p.startsWith('data:image/jpeg;base64,')));
        return route.fulfill({json:{
        headline:'손으로 빚은 핸드메이드 머그컵',
        subheading:'따뜻한 일상을 위한 나만의 도자기 컵',
        sections:[
          {title:'도자기 컵의 매력',body:'직접 빚은 도자기 컵입니다.',imageSlot:0,purpose:'brand',imageRole:'mood',presentation:'full',visual:{composition:'overlay',tone:'ink',anchor:'bottom',align:'center'}},
          {title:'넓은 손잡이',body:'넓은 손잡이가 특징입니다.',imageSlot:0,purpose:'detail',imageRole:'detail',presentation:'split',visual:{composition:'split',tone:'soft',anchor:'top',align:'left'}},
          {title:'사용 방법',body:'부드러운 스펀지로 세척하세요.',imageSlot:0,purpose:'use',imageRole:'story',presentation:'full',visual:{composition:'inset',tone:'paper',anchor:'top',align:'left'}},
          {title:'재료의 특징',body:'도자기로 제작했어요.',imageRole:'benefit',module:'benefits',evidence:[{key:'material',label:'소재',value:'도자기'}]},
          {title:'실제 상품 크기',body:'제품을 확인해 주세요.',imageRole:'scale',module:'zoom',evidence:[{key:'material',label:'소재',value:'도자기'}]},
          {title:'관리 안내',body:'세척 방법을 확인하세요.',imageRole:'none',module:'steps',evidence:[{key:'usage_instructions',label:'사용 방법',value:'부드러운 스펀지로 세척'}]},
          {title:'궁금한 점',body:'제품의 실제 소재를 확인하세요.',imageRole:'none',module:'faq',evidence:[{key:'material',label:'소재',value:'도자기'}]},
        ],facts:[{label:'소재',value:'도자기'},{label:'판매 가격',value:'22,000원'}],brandName:'머그 스튜디오',layout:'photo',design:{qualityTrack:'V17',heroSlot:2,heroMode:'wide',accent:'#795747',paper:'#FAF7F2',ink:'#27231F',rationale:'상품 색상을 강조',cover:{composition:'overlay',tone:'ink',anchor:'bottom',align:'left'},productPhotoSlots:[0,1,2,3],galleryPhotoSlots:[0,2],typography:'editorial',motif:'line',closing:''},aiGenerated:true,engineVersion:5,imageRoles:['hero','story','detail','mood','benefit','scale']
      }});
      }
      if(p.endsWith('/detail-page/approve') && method==='POST') {
        const payload=JSON.parse(route.request().postData());
        assert.deepEqual(payload.plan.result,draft.result);
        draft={...draft,planApproved:true,approvalId:'mock-approved-plan',approvedRoles:payload.roles};
        return route.fulfill({json:{approvalId:draft.approvalId}});
      }
      if(p.endsWith('/detail-page/images') && method==='POST') {
        imageCalls++;
        const payload=JSON.parse(route.request().postData());
        assert.ok(payload.photos.length>=1&&payload.photos.length<=4);
        assert.ok(['hero','story','detail','mood','benefit','scale'].includes(payload.role));
        assert.equal(payload.approvalId,'mock-approved-plan');
        assert.ok(draft.approvedRoles.includes(payload.role));
        seenRoles.push(payload.role);
        inFlightImages++;maxInFlightImages=Math.max(maxInFlightImages,inFlightImages);
        await new Promise(resolve=>setTimeout(resolve,150));
        const image=await page.evaluate(role=>{
          const dimensions={hero:[600,400],story:[400,600],detail:[400,400],mood:[640,360],benefit:[400,400],scale:[400,400]};
          const canvas=document.createElement('canvas');
          [canvas.width,canvas.height]=dimensions[role];
          const ctx=canvas.getContext('2d');ctx.fillStyle='#ef0080';ctx.fillRect(0,0,canvas.width,canvas.height);
          return canvas.toDataURL('image/jpeg',.9);
        },payload.role);
        inFlightImages--;
        return route.fulfill({json:{role:payload.role,data:image}});
      }
      if(p.endsWith('/detail-page/versions')) {
        if(method==='POST') {
          const content=JSON.parse(route.request().postData()||'{}');
          versions.unshift({id:1,title:content.result.headline,createdAt:'2026-11-23T10:30:00',content});
          return route.fulfill({json:{id:1,saved:true}});
        }
        return route.fulfill({json:versions.map(({content,...item})=>item)});
      }
      if(p.endsWith('/detail-page/versions/1')) return route.fulfill({json:{content:versions[0].content}});
      if(p.endsWith('/draft')) return route.fulfill({status:404,body:'{}'});
      if(p.endsWith('/coach')){
        if(method==='POST'){
          const payload=JSON.parse(route.request().postData()||'{}');coachRequests.push(payload);
          const messages=[{id:coachMessages.length+1,role:'user',content:payload.message},{id:coachMessages.length+2,role:'assistant',content:'현재 상품 정보를 확인했어요.'}];
          coachMessages.push(...messages);
          return route.fulfill({status:200,contentType:'application/x-ndjson',body:JSON.stringify({type:'done',messages})+'\n'});
        }
        return route.fulfill({json:{messages:coachMessages,before:null}});
      }
      return route.fulfill({json:[]});
    });
    await page.goto(origin+'/tests/detail-fixture.qa.html');
    try{await page.getByRole('heading',{name:'어떤 상품의 상세페이지를 만들까요?'}).waitFor();}
    catch(error){console.error('Detail startup failed',{url:page.url(),body:(await page.locator('body').innerText()).slice(0,1200),errors:pageErrors});throw error;}
    // Mixed portrait, square and landscape inputs must all export with
    // consistent frames while preserving actual source pixels.
    const consistency=await page.evaluate(async()=>{
      const original=(w,h,color)=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
        return c.toDataURL('image/jpeg',.96);
      };
      const photos=[
        {name:'portrait',data:original(300,600,'#ef0080'),role:'hero'},
        {name:'landscape',data:original(800,400,'#00a050'),role:'detail'},
        {name:'square',data:original(500,500,'#0050ef'),role:'usage'},
      ];
      const draft={style:'minimal',layout:'photo',photos,result:{
        engineVersion:13,aiGenerated:true,headline:'테스트 상품',subheading:'테스트 상세페이지',
        design:{heroSlot:0,photoRoles:['hero','detail','usage'],productPhotoSlots:[0,1,2],galleryPhotoSlots:[1,2],
          paper:'#faf9f5',ink:'#202820',accent:'#51654e',consistencyVersion:'1.0',editorialVersion:'1.0',editorialProfile:'journal',
          cover:{composition:'inset',tone:'paper',anchor:'bottom',align:'left'}},
        sections:[
          {title:'디테일',body:'실제 상품',purpose:'detail',imageSlot:1,module:'zoom',editorialVariant:'detail-study'},
          {title:'사용',body:'실제 사용',purpose:'use',imageSlot:2,module:'story',editorialVariant:'standard'},
        ]
      }};
      const parts=await window.__detailConsistencyQA(draft,'테스트');
      const colors=[0,0,0];let width=0;
      for(const src of parts){
        const image=new Image();image.src=src;await image.decode();width=image.naturalWidth;
        const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
        const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
        const pixels=ctx.getImageData(0,0,c.width,c.height).data;
        for(let i=0;i<pixels.length;i+=32){
          const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
          if(r>190&&g<55&&b>65&&b<180)colors[0]++;
          if(r<55&&g>120&&b<120)colors[1]++;
          if(r<55&&g>35&&g<120&&b>180)colors[2]++;
        }
      }
      const v17={...draft,result:{...draft.result,design:{...draft.result.design,qualityTrack:'V17',qualityRevision:'2',patternId:'craft'}}};
      const v17Parts=await window.__detailConsistencyQA(v17,'테스트');
      const v17Colors=[0,0,0];let v17Width=0;
      for(const src of v17Parts){
        const image=new Image();image.src=src;await image.decode();v17Width=image.naturalWidth;
        const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
        const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
        const pixels=ctx.getImageData(0,0,c.width,c.height).data;
        for(let i=0;i<pixels.length;i+=32){
          const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
          if(r>190&&g<55&&b>65&&b<180)v17Colors[0]++;
          if(r<55&&g>120&&b<120)v17Colors[1]++;
          if(r<55&&g>35&&g<120&&b>180)v17Colors[2]++;
        }
      }
      return {width,colors,v17Width,v17Colors};
    });
    assert.equal(consistency.v17Width,1340);
    assert.ok(consistency.v17Colors.every(n=>n>1000),'V17 natural-ratio export retains all source photos');
    assert.equal(consistency.width,1340);
    assert.ok(consistency.colors.every(n=>n>1000),'all three differently shaped original photos remain visible');
    await page.getByRole('button',{name:'AX 코치 열기',exact:true}).click();
    await page.locator('.ax-coach-drawer').waitFor();
    await page.locator('.ax-coach-drawer .ax-coach-project-picker').waitFor();
    assert.equal(await page.locator('.ax-coach-drawer .ax-coach-form').count(),0,'project picker replaces unusable composer before selection');
    await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
    await page.locator('.ax-detail-project-card').first().click();
    await page.getByRole('button',{name:/선택한 프로젝트로 시작하기/}).click();
    await page.getByRole('heading',{name:'상품 정보를 확인해 주세요'}).waitFor();
    await page.getByText('직접 빚은 도자기 컵').first().waitFor({timeout:15000});
    assert.ok(await page.getByText('직접 빚은 도자기 컵').count());
    await page.getByRole('button',{name:/정보 확인하고 다음/}).click();
    await page.getByRole('heading',{name:'실제 상품 사진을 등록해 주세요'}).waitFor();
    // A distinctive colored product-photo fixture lets us test actual pixels,
    // not only whether the SVG-to-PNG encoder returned a non-empty URL.
    const png=Buffer.from(await page.evaluate(()=>{
      const canvas=document.createElement('canvas'); canvas.width=400;canvas.height=400;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#ef0080';ctx.fillRect(0,0,400,400);
      return canvas.toDataURL('image/png').split(',')[1];
    }),'base64');
    for(let i=0;i<5;i++){
      await page.locator('.ax-detail-photo-card input[type=file]').nth(i).setInputFiles({
        name:'mug-'+i+'.png',mimeType:'image/png',buffer:png,
      });
      await page.locator('.ax-detail-photo-card img').nth(i).waitFor();
    }
    assert.equal(await page.locator('.ax-detail-photo-card img').count(),5);
    await page.getByRole('button',{name:/사진 등록 완료/}).click();
    await page.getByRole('heading',{name:'어떤 분위기로 제작할까요?'}).waitFor();
    await page.getByRole('button',{name:/AI 상세페이지 기획하기/}).click();
    const approval=page.getByRole('button',{name:/기획안 승인/});
    await approval.waitFor();
    const production=page.getByRole('button',{name:/AI 상세페이지 제작하기/});
    assert.ok(await production.isDisabled(),'production locked before approval');
    assert.ok(await page.getByRole('button',{name:/기본 구성으로 미리보기/}).isDisabled());
    assert.equal(imageCalls,0,'no image charge before approval');
    await approval.click();
    await page.getByRole('button',{name:/기획안 승인 완료/}).waitFor();
    assert.equal(imageCalls,0,'approval alone must not call image API');
    await production.click();
    await page.getByRole('heading',{name:'상세페이지를 확인해 주세요'}).waitFor();
    await page.locator('.ax-detail-preview img').first().waitFor({timeout:30000});
    assert.ok((await page.locator('.ax-detail-preview img').first().getAttribute('src')).startsWith('data:image/png;base64,'));
    const rendered=await page.locator('.ax-detail-preview img').first().evaluate(async img=>{
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,canvas.width,Math.min(canvas.height,1600)).data;
      let productPixels=0,darkPixels=0;
      for(let i=0;i<pixels.length;i+=16){
        if(pixels[i]>190 && pixels[i+1]<55 && pixels[i+2]>65 && pixels[i+2]<180) productPixels++;
        if(pixels[i]<110 && pixels[i+1]<110 && pixels[i+2]<110) darkPixels++;
      }
      return {width:canvas.width,height:canvas.height,productPixels,darkPixels};
    });
    assert.equal(rendered.width,1340,'2x 670px output');
    const edgeCheck=await page.locator('.ax-detail-preview img').first().evaluate(async img=>{
      await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      return [10,Math.floor(c.width/2),c.width-11].map(x=>[...ctx.getImageData(x,260,1,1).data]);
    });
    assert.ok(edgeCheck.every(p=>p[0]>190&&p[1]<55&&p[2]>65),'hero covers left, center, right with no matte side bars');
    assert.ok(rendered.height>2000,'long-form detail image');
    assert.ok(rendered.productPixels>10000,'actual product photo appears in output');
    assert.ok(rendered.darkPixels>1000,'actual text appears in output');
    const svgDownload=page.waitForEvent('download');
    await page.getByRole('button',{name:/SVG.*다운로드/}).first().click();
    const svgFile=await svgDownload;
    assert.match(svgFile.suggestedFilename(),/\.svg$/);
    const svgText=fs.readFileSync(await svgFile.path(),'utf8');
    assert.ok(svgText.includes('<svg')&&svgText.includes('<foreignObject'),'SVG contains the validated original layout');
    await page.setViewportSize({width:1700,height:900});
    await page.getByRole('button',{name:'AX 코치 열기',exact:true}).click();
    await page.locator('.ax-coach-drawer').waitFor();
    await page.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('현재 상세페이지 카피를 검토해 주세요.');
    await page.locator('.ax-coach-drawer .ax-coach-form button[type=submit]').click();
    await page.getByText('현재 상품 정보를 확인했어요.',{exact:true}).waitFor();
    const answerHeading=page.locator('.ax-coach-drawer .ax-coach-assistant .ax-coach-answer-heading').last();
    await answerHeading.waitFor();
    const answerMark=answerHeading.locator('.ax-coach-mark-icon');
    const toolbarMark=page.locator('.ax-header-coach-toggle .ax-coach-mark-icon').first();
    const appearance=el=>{
      const img=el.querySelector('img'), style=getComputedStyle(el), iconStyle=getComputedStyle(img);
      return {src:img.getAttribute('src'),background:style.backgroundImage,radius:style.borderRadius,width:style.width,height:style.height,iconWidth:iconStyle.width,iconHeight:iconStyle.height};
    };
    await answerMark.locator('img').evaluate(img=>img.decode());
    assert.deepEqual(await answerMark.evaluate(appearance),await toolbarMark.evaluate(appearance),'chat uses the same icon asset, gradient and size as the AX coach button');
    await page.locator('.ax-coach-drawer .ax-coach-assistant').last().getByRole('button',{name:'답변이 도움이 돼요'}).click();
    assert.equal(await page.locator('.ax-coach-drawer .ax-coach-assistant').last().getByRole('button',{name:'답변이 도움이 돼요'}).getAttribute('aria-pressed'),'true');
    assert.equal(coachRequests.at(-1).screen,'detail_page');
    assert.equal(coachRequests.at(-1).writing.detailHeadline,'손으로 빚은 핸드메이드 머그컵');
    assert.equal(coachRequests.at(-1).writing.detailPhotoCount,5);
    assert.ok(!JSON.stringify(coachRequests.at(-1).writing).includes('base64,'));
    assert.equal(await page.locator('.ax-coach-apply').count(),0,'detail advice must not call unsupported field apply');
    await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
    await page.getByRole('heading',{name:'상세페이지를 확인해 주세요'}).waitFor();
    assert.equal(aiCalls,1);
    assert.equal(imageCalls,6,'six individual image requests');
    assert.deepEqual([...seenRoles].sort(),['hero','story','detail','mood','benefit','scale'].sort());
    assert.equal(maxInFlightImages,3,'V17 sends three simultaneous image requests, never more');
    assert.deepEqual(imageCheckpoints,[3,6],'one complete checkpoint per batch of three, no duplicate final write');
    assert.deepEqual(draft.result.campaignImages.map(a=>a.role),['hero','story','detail','mood','benefit','scale'],'results retain approved order');
    const firstImage=await page.locator('.ax-detail-preview img').first().getAttribute('src');
    await page.getByRole('button',{name:'갤러리',exact:true}).click();
    await page.locator('.ax-detail-preview img').first().waitFor({timeout:30000});
    assert.notEqual(await page.locator('.ax-detail-preview img').first().getAttribute('src'),firstImage,'layout produces different PNG');
    assert.equal(aiCalls,1,'layout switches do not request AI');
    assert.equal(imageCalls,6,'layout switches do not request image AI');
    await page.getByRole('button',{name:'결과물 모음에 저장하기'}).click();
    await page.getByText(/결과물 #1 저장 완료/).waitFor();
    assert.equal(versions.length,1);
    assert.equal(versions[0].content.photos.length,5);
    assert.equal(versions[0].content.result.campaignImages.length,6);
    assert.equal(versions[0].content.layout,'gallery');
    await page.locator('.ax-shared-workspace-menu nav button').filter({hasText:'결과물 모음'}).click();
    await page.locator('.ax-detail-results-panel').waitFor();
    await page.locator('.ax-detail-results-list button').first().waitFor();
    await page.getByRole('button',{name:'AX 코치 열기',exact:true}).click();
    await page.locator('.ax-coach-drawer').waitFor();
    await page.getByRole('textbox',{name:'AX 코치에게 질문'}).fill('저장된 결과물은 무엇인가요?');
    await page.locator('.ax-coach-drawer .ax-coach-form button[type=submit]').click();
    await page.waitForFunction(()=>document.querySelectorAll('.ax-coach-assistant').length>=2);
    assert.equal(coachRequests.at(-1).screen,'document');
    assert.equal(coachRequests.at(-1).writing.detailSavedCount,1);
    assert.match(coachRequests.at(-1).writing.detailSavedTitles,/핸드메이드 머그컵/);
    await page.locator('.ax-coach-drawer button').filter({hasText:'닫기'}).first().click();
    await page.locator('.ax-detail-results-list button').first().click();
    await page.getByRole('heading',{name:'상세페이지를 확인해 주세요'}).waitFor({timeout:15000});
    await page.locator('.ax-detail-preview img').first().waitFor({timeout:30000});
    assert.deepEqual(pageErrors,[],'no client runtime exceptions');
    console.log('Detail-page Chromium project selection, photo upload, AI, PNG, saved version: PASS');
  } finally {
    await browser?.close();
    await stopServer?.();
    fs.rmSync(fixture,{force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
