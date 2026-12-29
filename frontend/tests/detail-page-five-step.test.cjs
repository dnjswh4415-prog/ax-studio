const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const java = file => fs.readFileSync(path.join(__dirname,
  '../../src/main/java/com/localfunding/ax', file), 'utf8');
const detailSources=()=>['src/pages/DetailPageWizard.tsx','src/features/detail-page/detailOptions.ts','src/features/detail-page/DetailPhotoUpload.tsx','src/features/detail-page/DetailStyleForm.tsx','src/features/detail-page/DetailPlanApproval.tsx','src/features/detail-page/DetailPreview.tsx','src/features/detail-page/useDetailPreview.ts','src/features/detail-page/useDetailAutosave.ts'].map(read).join('\n');
const serviceSources=()=>['AxDetailPageService','AxDetailPagePlanner','AxDetailPageContentValidator'].map(n=>java('service/'+n+'.java')).join('\n');

function loadTsSource(moduleName) {
  const compiled = ts.transpileModule(read('src/' + moduleName + '.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports, require: id => loadTsSource(path.posix.normalize(path.posix.join(path.posix.dirname(moduleName),id))) });
  return module.exports;
}

test('a real project selection leads into all five independent detail-page screens', () => {
  const ui = detailSources();
  const routing = read('src/routing.ts');
  const home = read('src/pages/HomePage.tsx');
  const host = read('src/StudioFlow.tsx');
  for (const label of ['프로젝트 선택', '상품 정보 확인', '상품 사진 등록',
    '구성·스타일 선택', '결과 확인']) assert.ok(ui.includes(label));
  assert.match(ui, /listAxProjects\(\)/);
  assert.match(ui, /studio\?\.openProject\?\.\(selected, 'detail_page'\)/);
  assert.match(ui, /renderDetailPageParts\(draft/);
  assert.match(ui, /generateDetailCopy\(projectId/);
  assert.match(ui, /saveDetailVersion\(projectId/);
  assert.match(ui, /createBasicPreview/);
  assert.match(home, /<WorkspaceMenu/);
  assert.match(ui, /<WorkspaceMenu/);
  assert.match(read('src/components/WorkspaceMenu.tsx'), /key:'detail_page'/);
  assert.match(routing, /detail_page: \{ page: 'DetailPageWizard'/);
  assert.match(host, /const detailScreen = screen === 'detail_page'/);
  assert.match(host, /screen !== 'home' && !detailScreen/);
});

test('manual fallback copies existing handmade-mug project fields only', () => {
  const { basicDetailCopy } = loadTsSource('detailPageApi');
  const result = basicDetailCopy({
    productName: '핸드메이드 머그컵',
    projectDescription: '직접 빚은 도자기 컵',
    material: '도자기',
    differentiation: '손잡이가 넓음',
    unitPrice: '22000',
    usageInstructions: '부드러운 스펀지로 세척',
  });
  assert.equal(result.aiGenerated, false);
  assert.equal(result.headline, '핸드메이드 머그컵');
  assert.match(result.subheading, /직접 빚은 도자기 컵/);
  assert.match(result.facts.map(f => f.value).join(' '), /22,000원/);
  assert.match(result.facts.map(f => f.label).join(' '), /소재|사용·관리 방법/);
  assert.doesNotMatch(result.sections.map(s => s.body).join(' '), /할인|인증|한정판/);
  assert.ok(result.sections.length >= 1);
  assert.ok(result.sections.every(s=>s.body.length<=81));
  assert.ok(!result.facts.some(f=>f.label.includes('배송')));
});

test('photos and drafts require authenticated owned-project endpoints and are versioned', () => {
  const client = read('src/detailPageApi.ts')+'\n'+read('src/api/axHttp.ts');
  const service = serviceSources();
  const controller = java('controller/AxDetailPageController.java');
  assert.match(client, /ax_access_token/);
  assert.match(client, /Bearer /);
  assert.match(client, /compressDetailPhoto/);
  assert.match(client, /toDataURL\('image\/jpeg'/);
  assert.match(client, /pendingDetailDrafts/);
  assert.match(service, /owner\.requireOwner\(projectId, userId\)/);
  assert.match(service, /DETAIL_PAGE_DRAFT/);
  assert.match(service, /DETAIL_PAGE_VERSION/);
  assert.match(service, /MAX_CONTENT_CHARS|10_500_000/);
  assert.match(service, /FROM ax_projects p/);
  assert.match(controller, /@GetMapping\("\/versions\/\{versionId\}"\)/);
  assert.match(controller, /@PutMapping\("\/draft"\)/);
  assert.match(controller, /@PostMapping\("\/generate"\)/);
});

test('HTML/CSS template adapts photo count and escapes user data', () => {
  const {buildDetailPageHtml,DETAIL_PAGE_WIDTH}=loadTsSource('detailPageTemplate');
  const photo={name:'test',data:'data:image/jpeg;base64,AAAA'};
  const draft={style:'warm',photos:[photo],result:{
    headline:'<script>상품</script>',subheading:'제품 소개',
    sections:[{title:'특징',body:'실제 설명',imageSlot:0}],
    facts:[{label:'소재',value:'도자기'},{label:'판매 가격',value:'22,000원'}],
  }};
  const single=buildDetailPageHtml(draft,'머그컵');
  assert.equal(DETAIL_PAGE_WIDTH,670);
  assert.match(single,/v3-original-hero/);
  assert.doesNotMatch(single,/<script>/);
  assert.match(single,/&lt;script&gt;/);
  assert.match(single,/PRODUCT INFORMATION/);
  assert.equal((single.match(/<img /g)||[]).length,1);
  const duo=buildDetailPageHtml({...draft,layout:'editorial',photos:[photo,photo]},'머그컵');
  assert.match(duo,/v3-page/);
  assert.equal((duo.match(/<img /g)||[]).length,2);
  assert.doesNotMatch(buildDetailPageHtml({...draft,result:{...draft.result,facts:[]}},'상품'),/v3-spec/);
  assert.throws(()=>buildDetailPageHtml({...draft,photos:[{data:'https://example.com/img'}]},'상품'));
});

test('PNG rasterizes measured self-contained HTML/CSS at 2x without Python', () => {
  const capture = read('src/detailPageCanvas.ts');
  assert.match(capture,/buildDetailPageHtml/);
  assert.match(capture,/XMLSerializer/);
  assert.match(capture,/foreignObject/);
  assert.match(capture,/canvas\.width = width \* pixelRatio/);
  assert.match(capture,/canvas\.toDataURL\('image\/png'\)/);
  assert.match(capture,/getBoundingClientRect/);
  assert.match(read('src/detailPageTemplate.css'),/v3-essentials/);
});

test('product page AI uses strict Responses JSON schema instead of prose coach formatting', () => {
  const writer = java('service/AxDetailPageAiWriter.java');
  const service = serviceSources();
  assert.match(writer, /json_schema/);
  assert.match(writer, /additionalProperties/);
  assert.match(writer, /store", false/);
  assert.match(service, /ai\.write\(context, instruction \+ AxDetailPageSkill\.planningRules\(context\) \+ AxDetailPageStrategy\.brief\(context\) \+ AxDetailPageReferenceRag\.prompt\(references\) \+ AxDetailPageEditorial\.prompt\(editorialProfile\) \+ AxDetailPageArtDirection\.planning\(AxDetailPageStrategy\.category\(context\)\) \+ "[^"\n]*"\s*, photos\)/);
  assert.match(writer, /input_image/);
  assert.match(writer, /heroSlot/);
  assert.match(writer, /gpt-6\.2-sol/);
});

test('five left menu items have normal-flow layout even on work screens', () => {
  const sidebar=read('src/components/WorkspaceSidebar.tsx');
  const menu=read('src/components/WorkspaceMenu.tsx');
  const styles=read('src/pages/home-page.css');
  for (const label of ['홈','작업 목록','상세페이지 제작','결과물 모음','성과 확인']) {
    assert.ok(menu.includes("label:'"+label+"'"));
  }
  assert.match(sidebar, /createPortal\(<WorkspaceMenu fixed/);
  assert.match(menu, /ax-sidebar-nav-item/);
  assert.match(styles, /\.ax-shared-workspace-menu \.ax-home-nav\{[^}]*display:flex[^}]*flex-direction:column/);
  assert.match(styles, /\.ax-shared-workspace-menu \.ax-home-nav>button\{[^}]*flex:0 0 46px/);
});

test('five photos appear exactly once in all four compositions; delivery fee stays out', () => {
  const {buildDetailPageHtml,resolveDetailLayout}=loadTsSource('detailPageTemplate');
  const photos=Array.from({length:5},(_,i)=>({name:'p'+i,data:'data:image/jpeg;base64,'+'A'.repeat(4*(i+1))}));
  const draft={style:'minimal',layout:'auto',photos,result:{
    headline:'머그컵',subheading:'하루의 한 잔',
    layout:'gallery',
    sections:[{title:'손잡이',body:'넓은 손잡이',imageSlot:2},{title:'배송비',body:'배송비 3,000원',imageSlot:4}],
    facts:[{label:'소재',value:'도자기'},{label:'구매자 배송비',value:'3,000원'}]
  }};
  assert.equal(resolveDetailLayout(draft),'gallery');
  const outputs=['photo','editorial','feature','gallery'].map(layout=>{
    const html=buildDetailPageHtml({...draft,layout},'머그컵');
    assert.ok(html.includes('ppa-layout-'+layout));
    assert.equal((html.match(/<img /g)||[]).length,5);
    photos.forEach(p=>assert.equal(html.split('src="'+p.data+'"').length-1,1));
    assert.doesNotMatch(html,/배송비|3,000원/);
    return html;
  });
  assert.equal(new Set(outputs).size,4);
  assert.match(serviceSources(),/photos\.size\(\) > 5/);
  assert.match(read('nginx.conf'),/client_max_body_size 12m/);
});

test('AI visual plan changes hero and block composition while validating colors',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const photos=Array.from({length:5},(_,i)=>({name:'p'+i,data:'data:image/jpeg;base64,'+'A'.repeat(4*(i+1))}));
  const draft={style:'minimal',layout:'auto',photos,result:{
    headline:'머그컵',subheading:'하루의 한 잔',layout:'photo',
    design:{heroSlot:3,heroMode:'split',accent:'#795747',paper:'#FAF7F2',ink:'#27231F',rationale:'구도와 색상'},
    sections:[{title:'손잡이',body:'넓은 손잡이',imageSlot:2,presentation:'split'},
      {title:'제작 이야기',body:'수제 도자기',imageSlot:-1,presentation:'quote'}],
  }};
  const html=buildDetailPageHtml(draft,'머그컵');
  assert.match(html,/v3-page/);
  assert.match(html,/v3-split/);
  assert.match(html,/v3-statement/);
  assert.match(html,/--paper:#FAF7F2/);
  assert.equal(html.match(/src="([^"]+)"/)[1],photos[3].data);
  assert.equal((html.match(/<img /g)||[]).length,5);
  const bad=buildDetailPageHtml({...draft,result:{...draft.result,design:{...draft.result.design,paper:'url(bad)'}}},'머그컵');
  assert.doesNotMatch(bad,/url\(bad\)/);
});

test('campaign output uses generated and original photos, with honest labeling',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const original={name:'original',data:'data:image/jpeg;base64,AAAA'};
  const draft={style:'minimal',layout:'auto',photos:[original],result:{
    headline:'핸드메이드 머그컵',subheading:'하루의 한 잔',sections:[],aiGenerated:true,
    campaignImages:[{role:'hero',data:'data:image/jpeg;base64,BBBB'},{role:'story',data:'data:image/jpeg;base64,CCCC'}],
    facts:[{label:'소재',value:'도자기'}]
  }};
  const html=buildDetailPageHtml(draft,'머그컵');
  assert.match(html,/v3-campaign-hero/);
  assert.match(html,/v3-extra-story/);
  assert.match(html,/AI 연출 이미지/);
  for(const data of ['AAAA','BBBB','CCCC'])assert.ok(html.includes('base64,'+data));
  assert.doesNotMatch(buildDetailPageHtml({...draft,result:{...draft.result,campaignImages:[{role:'hero',data:'https://example.com/image'}]}},'머그컵'),/example\.com/);
});
test('school gateway credentials and Google image edit contract',()=>{
  const service=java('service/AxDetailPageImageService.java');
  const config=fs.readFileSync(path.join(__dirname,'../../src/main/resources/application.yml'),'utf8');
  assert.match(config,/api-key: \$\{SCHOOL_AI_API_KEY:/);
  assert.match(java('service/AxDetailPageAiWriter.java'),/school-ai\.api-key:/);
  assert.match(java('service/AxDetailPageAiWriter.java'),/school-ai\.text-responses-url:/);
  assert.match(config,/SCHOOL_AI_TEXT_MODEL:gpt-6\.2-sol/);
  assert.match(config,/SCHOOL_AI_IMAGE_MODEL:gpt-image-2\.5-sunburst/);
  assert.match(service,/"input_images",refs/);
  assert.match(service,/path\("data"\)\.path\(0\)\.path\("url"\)/);
  assert.match(java('controller/AxDetailPageController.java'),/@PostMapping\("\/images"\)/);
});

test('V3 links four individual campaign assets to their intended stories and keeps originals',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const photos=Array.from({length:5},(_,i)=>({name:'p'+i,data:'data:image/jpeg;base64,'+'A'.repeat(4*(i+1))}));
  const campaignImages=['hero','story','detail','mood'].map((role,i)=>({role,data:'data:image/jpeg;base64,'+'B'.repeat(4*(i+1))}));
  const result={headline:'오늘의 향',subheading:'하루를 여는 향',engineVersion:3,aiGenerated:true,layout:'photo',campaignImages,
    sections:[{title:'사용 장면',body:'책상 위의 향수',purpose:'use',imageSlot:0,imageRole:'story',presentation:'full'},
      {title:'용기 디테일',body:'유리병',purpose:'detail',imageSlot:1,imageRole:'detail',presentation:'split'},
      {title:'브랜드 이야기',body:'가벼운 일상의 향',purpose:'brand',imageSlot:2,imageRole:'mood',presentation:'full'}],
    facts:[{label:'판매 가격',value:'25,000원'}]};
  const html=buildDetailPageHtml({style:'warm',layout:'auto',photos,result},'향수');
  assert.equal((html.match(/<img /g)||[]).length,9);
  for(const asset of [...photos,...campaignImages])assert.equal(html.split('src="'+asset.data+'"').length-1,1);
  assert.match(html,/v3-purpose-use/);
  assert.match(html,/v3-purpose-detail/);
  assert.match(html,/v3-purpose-brand/);
  assert.match(html,/v3-original-grid/);
  assert.equal((html.match(/AI 연출 이미지/g)||[]).length,4);
  assert.match(read('src/detailPageTemplate.css'),/height:auto;max-width:100%;object-fit:cover/);
  // V3 retains its original full-width intrinsic image behavior. Contain is
  // allowed only in the explicitly versioned V13 consistency frames.
  const css=read('src/detailPageTemplate.css');
  assert.doesNotMatch(css.split('/* V13 consistency 1.0.')[0],/object-fit:\s*contain/);
  assert.match(css,/\.v13-page\.v13-consistent[^{}]*>img\s*\{[^}]*object-fit:contain/);
  assert.match(read('src/detailPageCanvas.ts'),/Math.abs\(frame.height-rect.height\)>2/);
});

test('V3 excludes reference documents without deleting them from the draft',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const draft={style:'minimal',photos:[{name:'product',data:'data:image/jpeg;base64,AAAA'},
    {name:'document',data:'data:image/jpeg;base64,BBBB',excluded:true}],
    result:{headline:'상품',subheading:'소개',sections:[],aiGenerated:false}};
  const html=buildDetailPageHtml(draft,'상품');
  assert.match(html,/base64,AAAA/);
  assert.doesNotMatch(html,/base64,BBBB/);
  assert.equal(draft.photos.length,2);
  assert.match(detailSources(),/productPhotos\.map\(photo=>photo\.data\)/);
});

test('V4 builds distinct artboards, excludes documents and keeps verified facts',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const photos=Array.from({length:5},(_,i)=>({name:'p'+i,data:'data:image/jpeg;base64,'+'A'.repeat(4*(i+1))}));
  const campaignImages=['hero','story','detail','mood'].map((role,i)=>({role,data:'data:image/jpeg;base64,'+'B'.repeat(4*(i+1))}));
  const visual=(composition,tone,anchor='bottom')=>({composition,tone,anchor,align:'left'});
  const result={headline:'나만의 상큼한 시작',subheading:'책상 위 작은 향수',engineVersion:4,aiGenerated:true,layout:'photo',campaignImages,
    design:{heroSlot:0,paper:'#fff8ee',ink:'#392820',accent:'#a34e24',typography:'editorial',motif:'curve',
      cover:visual('overlay','ink'),productPhotoSlots:[0,1,2,3],galleryPhotoSlots:[0,2,4],closing:'나의 하루를 여는 향'},
    sections:[{title:'책을 펴기 전',body:'가볍게 한 번 분사해 보세요.',purpose:'use',imageRole:'story',visual:visual('inset','paper','top')},
      {title:'손 안의 작은 용기',body:'15mL 유리 용기.',purpose:'detail',imageRole:'detail',visual:visual('split','soft')}],
    facts:[{label:'판매 가격',value:'25,000원'},{label:'배송비',value:'3,000원'}]};
  const html=buildDetailPageHtml({style:'warm',layout:'auto',photos,result},'향수');
  assert.match(html,/v4-cover v4-overlay/);
  assert.match(html,/v4-story v4-inset/);
  assert.match(html,/v4-story v4-split/);
  assert.match(html,/v4-type-editorial/);
  assert.match(html,/v4-ending v4-stack/);
  assert.equal((html.match(/AI 연출 이미지/g)||[]).length,4);
  assert.equal((html.match(/v4-original"/g)||[]).length,2);
  assert.doesNotMatch(html,new RegExp('base64,'+photos[4].data.split(',')[1]+'"'));
  assert.match(html,/25,000원/);
  assert.doesNotMatch(html,/배송비|3,000원/);
  assert.doesNotMatch(html,/PRODUCT EDITION|IN YOUR DAY|ORIGINAL PHOTOGRAPHS/);
  assert.match(read('src/detailPageCanvas.ts'),/v4-overflow/);
  assert.match(read('src/detailPageCanvas.ts'),/naturalWidth\/img.naturalHeight/);
  assert.match(detailSources(),/campaignReferences\(result,productPhotos\)/);
});


test('V5 preserves more than five sections and renders distinct fact-backed modules',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const evidence=[{key:'dimensions',label:'크기·규격',value:'15mL'},{key:'material',label:'소재',value:'유리 용기'}];
  const modules=['story','benefits','sensory','zoom','steps','faq','specs','recommend','quote','comparison'];
  const sections=modules.map((module,i)=>({module,title:'구성 '+i,body:'확인된 설명 '+i,imageSlot:-1,
    evidence:module==='steps'?[{key:'usage_instructions',label:'사용 방법',value:'1. 뚜껑을 엽니다.\n2. 안내에 따라 사용합니다.'}]:
      module==='recommend'?[{key:'target_customer',label:'추천 대상',value:'시트러스 향을 좋아하는 분'}]:evidence}));
  const draft={style:'warm',length:'standard',layout:'auto',photos:[{name:'product',data:'data:image/jpeg;base64,AAAA'}],
    result:{engineVersion:5,aiGenerated:true,headline:'향수',subheading:'시트러스',sections,
      facts:[{label:'판매 가격',value:'25,000원'},{label:'배송비',value:'3,000원'}]}};
  const html=buildDetailPageHtml(draft,'향수');
  assert.equal((html.match(/v4-story v5-module/g)||[]).length,10);
  for(const module of modules)assert.ok(html.includes('v5-'+module),module);
  assert.match(html,/v5-step-list/);
  assert.match(html,/v5-faq-list/);
  assert.match(html,/v5-feature-grid/);
  assert.match(html,/15mL/);
  assert.match(html,/25,000원/);
  assert.doesNotMatch(html,/배송비|3,000원/);
  assert.match(serviceSources(),/evidence\.containsKey\(id\)/);
  assert.match(serviceSources(),/campaign.size\(\) > 8/);
  assert.match(read('src/detailPageCanvas.ts'),/measured\+size>4800/);
  assert.match(detailSources(),/기획안 승인/);
});

test('V6 adds real retail purchase summary and source-only editorial detail',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const evidence=[{key:'dimensions',label:'크기·규격',value:'15mL'},{key:'material',label:'소재',value:'유리 용기'}];
  const sections=[{title:'크기와 구성 한눈에',body:'15mL',imageSlot:-1,module:'measure',sourceOnly:true,evidence},
    {title:'제작 이야기',body:'자체 제작',imageSlot:-1,module:'factstory',sourceOnly:true,evidence:[{key:'extra_1',label:'제작',value:'자체 제작'}]},
    {title:'사용 안내',body:'한 번 분사',imageSlot:-1,module:'guide',sourceOnly:true,evidence:[{key:'usage_instructions',label:'사용 안내',value:'한 번 분사'}]}];
  const draft={style:'warm',photos:[{name:'product',data:'data:image/jpeg;base64,AAAA'}],result:{
    engineVersion:6,aiGenerated:true,headline:'시그니처 향수',subheading:'달콤한 시트러스',sections,
    facts:[{label:'제품명',value:'시그니처 향수'},{label:'판매 가격',value:'25,000원'},{label:'크기·규격',value:'15mL'},{label:'배송비',value:'3,000원'}]}};
  const html=buildDetailPageHtml(draft,'향수');
  assert.match(html,/v6-page/);
  assert.match(html,/v6-purchase/);
  assert.match(html,/v6-metric-large/);
  assert.match(html,/v6-source-list/);
  assert.ok(html.indexOf('25,000원')<html.indexOf('크기와 구성 한눈에'));
  assert.doesNotMatch(html,/배송비|3,000원/);
  assert.doesNotMatch(serviceSources(),/AxDetailPageCoverage\.complete\(/);
  assert.match(serviceSources(),/AxDetailPageLengthPlan\.complete\(/);
  assert.match(detailSources(),/coverage\.shortfall/);
});

test('V8 displays each of eight selected campaign assets once, including unassigned detail shots',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const campaignImages=['hero','story','detail','mood','benefit','scale','routine','finish'].map((role,i)=>({role,data:'data:image/jpeg;base64,'+'B'.repeat(4*(i+1))}));
  const draft={style:'warm',photos:[{name:'original',data:'data:image/jpeg;base64,AAAA'}],result:{engineVersion:8,aiGenerated:true,headline:'실제 상품',subheading:'소개',campaignImages,sections:[{title:'사용 장면',body:'확인된 설명',imageSlot:-1,imageRole:'story'}],design:{closing:'마무리'}}};
  const html=buildDetailPageHtml(draft,'상품');
  assert.match(html,/v8-page/);assert.match(html,/v8-detail-board/);
  for(const asset of campaignImages)assert.equal(html.split('src="'+asset.data+'"').length-1,1,asset.role);
  assert.match(html,/실제 상품 확인/);
  const wizard=detailSources();
  assert.match(wizard,/disabled=\{busy\|\|!approved\}/);
  assert.match(wizard,/planApproved:false,approvalId:undefined,approvedRoles:undefined/);
});


test('V9 uses original hero pixels and retains every AI support image separately',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const actual='data:image/jpeg;base64,AAAA';
  const generated='data:image/jpeg;base64,BBBB';
  const draft={style:'warm',photos:[{name:'actual',data:actual}],result:{engineVersion:9,aiGenerated:true,headline:'실제 상품',subheading:'설명',sections:[{id:'section-1',title:'상품',body:'확인된 사실',purpose:'detail',imageSlot:0}],campaignImages:[{role:'hero',data:generated}],design:{heroSlot:0,productPhotoSlots:[0],galleryPhotoSlots:[0]}}};
  const html=buildDetailPageHtml(draft,'상품');
  assert.match(html,/v9-page/);
  assert.ok(html.indexOf(actual)<html.indexOf(generated));
  assert.equal(html.split('src="'+generated+'"').length-1,1);
  assert.match(serviceSources(),/AxDetailPageSkill\.planningRules\(context\)/);
  assert.match(serviceSources(),/AxDetailPageApproval\.requireImage/);
});

 test('V10 groups supplemental pictures without exposing internal asset role headings',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const campaignImages=['hero','story','detail','mood','scale'].map((role,i)=>({role,data:'data:image/jpeg;base64,'+'B'.repeat(4*(i+1))}));
  const draft={style:'warm',photos:[{name:'actual',data:'data:image/jpeg;base64,AAAA'}],result:{engineVersion:10,aiGenerated:true,headline:'실제 상품',subheading:'소개',campaignImages,sections:[{title:'사용 장면',body:'확인된 설명',purpose:'use',imageSlot:-1,imageRole:'story'}],design:{heroSlot:0,closing:'마무리'}}};
  const html=buildDetailPageHtml(draft,'상품');
  assert.match(html,/v10-page/);assert.match(html,/v10-photo-grid/);
  assert.doesNotMatch(html,/<h2>(대표 광고|상품의 전체 모습|상품 디테일|브랜드 무드|특징 강조)<\/h2>/);
  for(const asset of campaignImages)assert.equal(html.split('src="'+asset.data+'"').length-1,1,asset.role);
  assert.equal(html.split('src="data:image/jpeg;base64,AAAA"').length-1,1);
 });

test('V11 uses planned art direction and omits unassigned generated pictures',()=>{
 const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
 const original='data:image/jpeg;base64,AAAA',used='data:image/jpeg;base64,BBBB',unused='data:image/jpeg;base64,CCCC';
 const draft={style:'warm',photos:[{name:'real',data:original}],result:{engineVersion:11,aiGenerated:true,headline:'상품',subheading:'소개',sections:[{title:'사용 상황',body:'확인된 설명',purpose:'use',imageSlot:-1,imageRole:'story',module:'story',visual:{composition:'inset',tone:'paper',anchor:'top',align:'left'}}],campaignImages:[{role:'story',data:used},{role:'mood',data:unused}],design:{heroSlot:0,cover:{composition:'inset',tone:'paper',anchor:'top',align:'left'}}}};
 const html=buildDetailPageHtml(draft,'상품');
 assert.match(html,/v11-page/);assert.match(html,/v4-cover v4-inset/);assert.ok(html.includes(used));assert.ok(!html.includes(unused));
});

 test('V12 preserves approved distinct body and real product name, without duplicate facts',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const draft={style:'minimal',photos:[{name:'original',data:'data:image/jpeg;base64,AAAA'}],result:{engineVersion:12,aiGenerated:true,brandName:'브랜드',headline:'나만의 시작',subheading:'일상의 작은 습관',facts:[{label:'제품명',value:'확정 제품명'}],sections:[{title:'사용 상황',body:'사용 맥락을 구체적으로 설명합니다.',purpose:'benefit',module:'benefits',imageSlot:-1,evidence:[{key:'material',label:'소재',value:'유리'}]},{title:'용량',body:'15mL',purpose:'detail',module:'specs',imageSlot:-1,evidence:[{key:'dimensions',label:'용량',value:'15mL'}]}],design:{heroSlot:0,skillVersion:'4.0'}}};
  const html=buildDetailPageHtml(draft,'프로젝트');
  assert.match(html,/v12-page/);assert.match(html,/v12-product-name">확정 제품명/);
  assert.match(html,/사용 맥락을 구체적으로 설명합니다\./);
  assert.equal(html.split('15mL').length-1,1);
 });

 test('role-aware rendering keeps selected original photos and separates required mood images',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const photos=[{name:'fruit',role:'mood',requiredOriginal:true,data:'data:image/jpeg;base64,AAAA'},{name:'bottle',role:'hero',data:'data:image/jpeg;base64,BBBB'},{name:'label',role:'detail',requiredOriginal:true,data:'data:image/jpeg;base64,CCCC'},{name:'ignored',role:'exclude',excluded:true,data:'data:image/jpeg;base64,DDDD'}];
  const draft={style:'warm',photos,result:{engineVersion:12,aiGenerated:true,headline:'상품',subheading:'소개',sections:[{title:'디테일',body:'실제 정보',purpose:'detail',imageSlot:2}],design:{heroSlot:1,photoRoles:['mood','hero','detail'],productPhotoSlots:[1,2],moodPhotoSlots:[0]}}};
  const html=buildDetailPageHtml(draft,'상품');
  assert.equal(html.match(/src="([^"]+)"/)[1],photos[1].data);
  assert.match(html,/분위기 연출 참고 · 실제 구성품이 아닙니다/);
  for(const photo of photos.slice(0,3))assert.equal(html.split('src="'+photo.data+'"').length-1,1);
  assert.ok(!html.includes(photos[3].data));
 });

test('V13 review compares selected product photos without mood references, and aggregates all parts',()=>{
  const {reviewReferences,combineReviews}=loadTsSource('features/detail-page/detailQuality');
  const photos=[{data:'fruit',role:'mood'},{data:'hero',role:'hero'},{data:'label',role:'detail'}];
  const result={design:{heroSlot:1,productPhotoSlots:[1,2]}};
  assert.deepEqual(Array.from(reviewReferences(result,photos)),['hero','label']);
  const assessment=combineReviews([{verdict:'ready',summary:'ok',issues:[]},{verdict:'revise',summary:'fix',issues:['label']}]);
  assert.equal(assessment.verdict,'revise');assert.equal(assessment.checkedParts,2);
  assert.match(assessment.issues[0],/구간 2/);
});
test('V13 renders all verified original product photos without treating mood as product',()=>{
  const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
  const photos=['AAAA','BBBB','CCCC','DDDD','EEEE'].map((suffix,i)=>({name:String(i),data:'data:image/jpeg;base64,'+suffix,role:i===0?'hero':'detail'}));
  const result={engineVersion:13,headline:'도자기',subheading:'일상',aiGenerated:true,sections:[],design:{heroSlot:0,photoRoles:['hero','detail','detail','detail','detail'],productPhotoSlots:[0,1,2,3,4],galleryPhotoSlots:[1,2],cover:{composition:'overlay',tone:'paper',anchor:'bottom',align:'left'}}};
  const html=buildDetailPageHtml({style:'warm',photos,result},'도자기');
  for(const p of photos)assert.equal(html.split(p.data).length-1,1);
  assert.match(html,/v13-page/);assert.match(html,/v4-cover v4-stack/);
});

test('high-resolution export uses a 2x intrinsic SVG, not a low-resolution bitmap',()=>{
 const source=read('src/detailPageCanvas.ts');
 assert.match(source,/pixelRatio=format==='png'\?2:1/);
 assert.match(source,/width\*pixelRatio/);assert.match(source,/height\*pixelRatio/);
 assert.match(source,/viewBox="0 0 /);
 assert.match(read('src/detailPageApi.ts'),/\[2400,2000,1700,1440,1200,960\]/);
});
test('V13 category profile is whitelisted and never injected as raw HTML',()=>{
 const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
 const draft={style:'warm',photos:[{data:'data:image/jpeg;base64,AAAA',name:'real'}],result:{engineVersion:13,aiGenerated:true,headline:'컵',subheading:'소개',sections:[],design:{heroSlot:0,patternId:'craft'}}};
 assert.match(buildDetailPageHtml(draft,'컵'),/v13-pattern-craft/);
 draft.result.design.patternId='evil" onclick="alert(1)';
 assert.doesNotMatch(buildDetailPageHtml(draft,'컵'),/onclick=/);
});

test('editorial profiles create distinct covers and evidence-backed grids without changing originals',()=>{
 const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
 const data='data:image/jpeg;base64,AAAA';
 const section={title:'컵의 특징',body:'일상의 차 한 잔',imageSlot:-1,module:'benefits',editorialVariant:'feature-grid',evidence:[{key:'material',label:'소재',value:'도자기'},{key:'dimensions',label:'크기',value:'8cm'}]};
 const draft={style:'warm',layout:'photo',photos:[{name:'cup',data}],result:{engineVersion:13,aiGenerated:true,headline:'머그컵',subheading:'한 잔의 여유',sections:[section],design:{heroSlot:0,editorialVersion:'1.0',editorialProfile:'journal'}}};
 const journal=buildDetailPageHtml(draft,'컵');
 draft.result.design.editorialProfile='campaign';
 const campaign=buildDetailPageHtml(draft,'컵');
 assert.match(journal,/v13-profile-journal/);assert.match(journal,/v4-cover v4-inset/);
 assert.match(campaign,/v13-profile-campaign/);assert.match(campaign,/v4-cover v4-stack/);
 assert.match(campaign,/v13-feature-grid/);assert.match(campaign,/도자기/);assert.match(campaign,/8cm/);
 assert.equal(campaign.split('src="'+data+'"').length-1,1);
 section.evidence[0].value='긴 설명 '.repeat(30);
 assert.match(buildDetailPageHtml(draft,'컵'),/class="v13-feature-list"/);
 delete draft.result.design.editorialVersion;
 assert.doesNotMatch(buildDetailPageHtml(draft,'컵'),/v13-profile-/);
});
test('unknown editorial IDs do not inject markup and explicit gallery stays image-first',()=>{
 const {editorialProfile,editorialVariant,editorialCover}=loadTsSource('features/detail-page/detailEditorial');
 assert.equal(editorialProfile('bad" onclick="x'),'');
 assert.equal(editorialVariant('bad" onclick="x'),'standard');
 const cover=editorialCover({composition:'overlay',tone:'paper',anchor:'top',align:'left'},'journal','gallery');
 assert.equal(cover.composition,'stack');assert.equal(cover.anchor,'bottom');
});

test('consistency mode uses common photo boards and leaves legacy layouts unchanged',()=>{
 const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
 const draft={style:'warm',layout:'photo',photos:[{name:'a',data:'data:image/jpeg;base64,AAAA'},{name:'b',data:'data:image/jpeg;base64,BBBB'}],result:{engineVersion:13,aiGenerated:true,headline:'머그',subheading:'소개',sections:[{title:'디테일',body:'설명',purpose:'detail',imageSlot:1,visual:{composition:'split',tone:'paper',anchor:'top',align:'left'}}],design:{heroSlot:0,consistencyVersion:'1.0',cover:{composition:'overlay',tone:'paper',anchor:'top',align:'left'}}}};
 const html=buildDetailPageHtml(draft,'컵');
 assert.match(html,/v13-consistent/);assert.doesNotMatch(html,/v4-board[^"]* v4-(split|overlay) /);
 for(const p of draft.photos)assert.equal(html.split('src="'+p.data+'"').length-1,1);
 delete draft.result.design.consistencyVersion;
 assert.doesNotMatch(buildDetailPageHtml(draft,'컵'),/v13-consistent/);
 const css=read('src/detailPageTemplate.css');assert.match(css,/aspect-ratio:4\/3/);assert.match(css,/object-fit:contain/);
});
test('automatic improvement has two total attempts and never replaces rejected assets',async()=>{
 const {repairCampaignAssets}=loadTsSource('features/detail-page/detailAutoQuality');
 const assets=[{role:'story',data:'old1'},{role:'detail',data:'old2'},{role:'mood',data:'old3'}];
 let calls=0;
 const review=async a=>a.data==='good'?{verdict:'ready',summary:'ok',issues:[]}:{verdict:'revise',summary:'fix',issues:['label']};
 const report=await repairCampaignAssets(assets,['story','detail','mood'],review,async a=>({...a,data:++calls===2?'good':'bad'}),()=>{});
 assert.equal(calls,2);assert.equal(report.attempts,2);assert.equal(report.assets[0].data,'good');
 assert.equal(report.assets[1].data,'old2');assert.equal(report.assets[2].data,'old3');assert.equal(report.unresolved.length,2);
});

test('V17 revision 2 keeps legacy pages separate and identifies preserved assets',()=>{
 const {buildDetailPageHtml}=loadTsSource('detailPageTemplate');
 const photos=[{name:'hero',data:'data:image/jpeg;base64,AAAA',role:'hero'}];
 const result={engineVersion:13,aiGenerated:true,headline:'향수',subheading:'소개',sections:[{title:'크기',body:'확인된 상품 정보',imageSlot:-1,purpose:'detail',imageRole:'scale'}],design:{heroSlot:0,consistencyVersion:'1.0',patternId:'fragrance',qualityTrack:'V17',qualityRevision:'2'},campaignImages:[{role:'scale',data:'data:image/jpeg;base64,BBBB',preservation:'masked-studio'}]};
 const html=buildDetailPageHtml({style:'premium',photos,result},'향수');
 assert.match(html,/v17-editorial/);assert.match(html,/원본 보존 상품 사진/);
 assert.doesNotMatch(html,/AI 연출 이미지/);
 delete result.design.qualityRevision;
 assert.doesNotMatch(buildDetailPageHtml({style:'premium',photos,result},'향수'),/v17-editorial/);
});


test('campaign batches bound concurrency, keep successful assets and skip automatic retries', async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  let active=0,peak=0;const attempts=[],checkpoints=[],events=[];
  await runCampaignBatches(['hero','detail','story','mood','hero'],async role=>{
    attempts.push(role);active++;peak=Math.max(peak,active);
    await new Promise(resolve=>setTimeout(resolve,role==='hero'?10:2));
    active--;
    if(role==='detail')throw new Error('HTTP 429');
    return {role,data:role};
  },async outcomes=>{
    assert.equal(active,0,'no next pair starts during a checkpoint');
    checkpoints.push(Array.from(outcomes,o=>o.ok?o.asset.role:'failed:'+o.role));
  },(outcome,done,total)=>events.push([outcome.role,done,total]),()=>true,2);
  assert.equal(peak,2);
  assert.deepEqual(attempts,['hero','detail','story','mood']);
  assert.deepEqual(checkpoints,[['hero','failed:detail'],['story','mood']]);
  assert.equal(events.length,4);
  assert.equal(events.at(-1)[1],4);
  assert.equal(events.at(-1)[2],4);
});

test('campaign batches do not checkpoint after project switch or start new paid calls after save failure',async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  let current=true,saved=0,attempted=[];
  await runCampaignBatches(['a','b','c'],async role=>{
    attempted.push(role);current=false;return role;
  },async()=>{saved++},()=>{},()=>current,2);
  assert.equal(saved,0);assert.deepEqual(attempted,['a','b']);
  attempted=[];
  await assert.rejects(runCampaignBatches(['a','b','c'],async role=>{
    attempted.push(role);return role;
  },async()=>{throw new Error('save failed')},()=>{},()=>true,2),/save failed/);
  assert.deepEqual(attempted,['a','b']);
});

test('legacy campaign generation can remain sequential and stop after failure',async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  const attempts=[];
  await runCampaignBatches(['a','b','c'],async role=>{
    attempts.push(role);throw new Error('failed');
  },async outcomes=>outcomes.every(o=>o.ok),()=>{},()=>true,1);
  assert.deepEqual(attempts,['a']);
});


test('V17 three-image batches preserve approved order and checkpoint 3 or 6 shots',async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  for(const count of [3,6]){
    let active=0,peak=0,stored=0;
    const checkpoints=[],roles=Array.from({length:count},(_,i)=>i);
    await runCampaignBatches(roles,async role=>{
      active++;peak=Math.max(peak,active);
      await new Promise(resolve=>setTimeout(resolve,12-role));
      active--;return role;
    },async outcomes=>{
      assert.equal(active,0);
      assert.deepEqual(Array.from(outcomes,o=>o.asset),roles.slice(stored,stored+3));
      stored+=outcomes.length;checkpoints.push(stored);
    },()=>{},()=>true,3);
    assert.equal(peak,3);
    assert.deepEqual(checkpoints,count===3?[3]:[3,6]);
  }
});

test('V17 three-image batches keep successful shots without retrying a failed role',async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  const attempts=[],saved=[];
  await runCampaignBatches(['a','b','c','d','a'],async role=>{
    attempts.push(role);if(role==='b')throw new Error('HTTP 429');return role;
  },async outcomes=>{saved.push(Array.from(outcomes).filter(o=>o.ok).map(o=>o.asset));},()=>{},()=>true,3);
  assert.deepEqual(attempts,['a','b','c','d']);
  assert.deepEqual(saved,[['a','c'],['d']]);
});

test('V17 three-image batches stop on save failure or project switch',async()=>{
  const {runCampaignBatches}=loadTsSource('features/detail-page/campaignBatch');
  let attempts=[],current=true,saved=0;
  await assert.rejects(runCampaignBatches([1,2,3,4],async role=>{
    attempts.push(role);return role;
  },async()=>{throw new Error('save failed');},()=>{},()=>true,3),/save failed/);
  assert.deepEqual(attempts,[1,2,3]);
  attempts=[];
  await runCampaignBatches([1,2,3,4],async role=>{
    attempts.push(role);current=false;return role;
  },async()=>{saved++;},()=>{},()=>current,3);
  assert.equal(saved,0);assert.deepEqual(attempts,[1,2,3]);
});
