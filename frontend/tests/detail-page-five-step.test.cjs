const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const java = file => fs.readFileSync(path.join(__dirname,
  '../../src/main/java/com/localfunding/ax', file), 'utf8');

function loadTsSource(moduleName) {
  const compiled = ts.transpileModule(read('src/' + moduleName + '.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports });
  return module.exports;
}

test('a real project selection leads into all five independent detail-page screens', () => {
  const ui = read('src/pages/DetailPageWizard.tsx');
  const routing = read('src/routing.ts');
  const home = read('src/pages/HomePage.tsx');
  const host = read('src/StudioFlow.tsx');
  for (const label of ['프로젝트 선택', '상품 정보 확인', '상품 사진 등록',
    '구성·스타일 선택', '결과 확인']) assert.ok(ui.includes(label));
  assert.match(ui, /listAxProjects\(\)/);
  assert.match(ui, /studio\?\.openProject\?\.\(selected, 'detail_page'\)/);
  assert.match(ui, /renderDetailPagePng\(draft/);
  assert.match(ui, /generateDetailCopy\(projectId/);
  assert.match(ui, /saveDetailVersion\(projectId/);
  assert.match(ui, /createBasicPreview/);
  assert.match(home, /studio\?\.navigate\('detail_page'\)/);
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
  assert.match(result.sections.map(s => s.body).join(' '), /직접 빚은 도자기 컵/);
  assert.match(result.facts.map(f => f.value).join(' '), /22,000원/);
  assert.match(result.facts.map(f => f.label).join(' '), /소재|사용·관리 방법/);
  assert.doesNotMatch(result.sections.map(s => s.body).join(' '), /할인|인증|한정판/);
  assert.ok(result.sections.length >= 2);
});

test('photos and drafts require authenticated owned-project endpoints and are versioned', () => {
  const client = read('src/detailPageApi.ts');
  const service = java('service/AxDetailPageService.java');
  const controller = java('controller/AxDetailPageController.java');
  assert.match(client, /ax_access_token/);
  assert.match(client, /Bearer /);
  assert.match(client, /compressDetailPhoto/);
  assert.match(client, /toDataURL\('image\/jpeg'/);
  assert.match(client, /pendingDetailDrafts/);
  assert.match(service, /owner\.requireOwner\(projectId, userId\)/);
  assert.match(service, /DETAIL_PAGE_DRAFT/);
  assert.match(service, /DETAIL_PAGE_VERSION/);
  assert.match(service, /MAX_CONTENT_CHARS|3_500_000/);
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
  assert.match(single,/ppa-solo/);
  assert.doesNotMatch(single,/<script>/);
  assert.match(single,/&lt;script&gt;/);
  assert.match(single,/PRODUCT INFORMATION/);
  assert.equal((single.match(/<img /g)||[]).length,1);
  const duo=buildDetailPageHtml({...draft,photos:[photo,photo]},'머그컵');
  assert.match(duo,/ppa-duo/);
  assert.equal((duo.match(/<img /g)||[]).length,2);
  assert.doesNotMatch(buildDetailPageHtml({...draft,result:{...draft.result,facts:[]}},'상품'),/ppa-spec/);
  assert.throws(()=>buildDetailPageHtml({...draft,photos:[{data:'https://example.com/img'}]},'상품'));
});

test('PNG rasterizes measured self-contained HTML/CSS at 2x without Python', () => {
  const capture = read('src/detailPageCanvas.ts');
  assert.match(capture,/buildDetailPageHtml/);
  assert.match(capture,/XMLSerializer/);
  assert.match(capture,/foreignObject/);
  assert.match(capture,/canvas\.width = width \* 2/);
  assert.match(capture,/canvas\.toDataURL\('image\/png'\)/);
  assert.match(capture,/getBoundingClientRect/);
  assert.match(read('src/detailPageTemplate.css'),/ppa-summary-card/);
});

test('product page AI uses strict Responses JSON schema instead of prose coach formatting', () => {
  const writer = java('service/AxDetailPageAiWriter.java');
  const service = java('service/AxDetailPageService.java');
  assert.match(writer, /json_schema/);
  assert.match(writer, /additionalProperties/);
  assert.match(writer, /store", false/);
  assert.match(service, /ai\.write\(context, instruction\)/);
});

test('five left menu items have normal-flow layout even on work screens', () => {
  const sidebar=read('src/components/WorkspaceSidebar.tsx');
  const styles=read('src/ax-workspace-fixes.css');
  for (const label of ['홈','작업 목록','상세페이지 제작','결과물 모음','성과 확인']) {
    assert.ok(sidebar.includes("label:'"+label+"'"));
  }
  assert.match(styles, /\.ax-sidebar-navigation > \.ax-sidebar-nav-item/);
  assert.match(styles, /position:relative!important/);
  assert.match(styles, /flex-direction:column!important/);
  assert.match(sidebar, /ax-sidebar-nav-item/);
});
