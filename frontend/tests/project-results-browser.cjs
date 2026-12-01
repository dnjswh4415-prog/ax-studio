const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startBrowserFixture } = require('./browser-fixture-server.cjs');
const root = path.join(__dirname, '..');
const fixture = path.join(root, 'tests', 'project-results-fixture.qa.html');
const port = 5191;
fs.writeFileSync(fixture, `<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><div id="root"></div><script type="module">
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from '/src/StudioFlow.tsx';
const empty = new URLSearchParams(location.search).has('empty');
sessionStorage.setItem('ax_access_token','archive-fixture-only');
sessionStorage.setItem('ax_user',JSON.stringify({id:99,name:'보관함 테스트'}));
if (empty) sessionStorage.removeItem('ax_active_project_99');
else sessionStorage.setItem('ax_active_project_99','1');
history.replaceState({},'','/document');
createRoot(document.getElementById('root')).render(createElement(StudioFlow,{
  initialScreen:'document', initialCoachOpen:false, initialValues: empty ? {} : { projectName:'프로젝트 A' }
}));
</script></body></html>`);

(async () => {
  let browser, stop;
  let finishA;
  const deferredA = new Promise(resolve => { finishA = resolve; });
  try {
    stop = await startBrowserFixture(root, fixture, port);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1200, height: 840 } });
    const errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    const names = ['프로젝트 A', '프로젝트 B'];
    const projects = names.map((title, index) => ({ id: index + 1, title, status: 'DRAFT', lastScreen: 'plan', goalType: 'ONLINE_FUNDING', updatedAt: '2026-11-29T09:30:00' }));
    let publishCalls = 0, versionGets = 0, empty = false;
    let photo;
    await page.route('**/api/**', async route => {
      const url = new URL(route.request().url());
      const p = url.pathname, method = route.request().method();
      if (p.includes('/detail-page/') && method !== 'GET') writes.push({ p, method });
      if (p === '/api/ax/coachmarks') return route.fulfill({ json: ['coach_intro'] });
      if (p === '/api/ax/projects') return route.fulfill({ json: empty ? [] : projects });
      if (p === '/api/ax/projects/2/workspace') return route.fulfill({ json: { projectId: 2, values: { projectName: names[1], productName: '도자기' } } });
      if (p === '/api/ax/projects/1/detail-page/versions') {
        await deferredA;
        return route.fulfill({ json: [{ id: 11, title: 'A의 저장본', createdAt: '2026-11-28T10:30:00' }] });
      }
      if (p === '/api/ax/projects/2/detail-page/versions') return route.fulfill({ json: [
        { id: 21, title: 'B의 이전 저장본', createdAt: '2026-11-28T10:30:00' },
        { id: 22, title: 'B의 최신 저장본', createdAt: '2026-11-29T10:30:00' },
      ] });
      if (p === '/api/ax/projects/2/detail-page/versions/21') {
        versionGets++;
        return route.fulfill({ json: { content: { style:'warm', focus:[], notes:'', photos:[{name:'상품 사진', data:photo, requiredOriginal:true}],
          result: { headline:'이전 버전 제목', subheading:'저장본의 내용 그대로', aiGenerated:true, engineVersion:13,
            design:{heroSlot:0, heroMode:'wide', accent:'#a6533b', paper:'#fbf8f5', ink:'#382e28', rationale:''},
            sections:[{title:'작품 소개',body:'직접 만든 도자기입니다.',imageSlot:0}]} } } });
      }
      if (p === '/api/ax/projects/2/instagram/publications') {
        publishCalls++;
        if (publishCalls === 1) return route.fulfill({ status: 503, json: {} });
        return route.fulfill({ json: [
          { id:'pub-1', status:'PUBLISHED', mediaType:'IMAGE', createdAt:'2026-11-29T10:30:00', permalink:'https://www.instagram.com/p/demo123/' },
          { id:'pub-2', status:'QUEUED', mediaType:'REELS', createdAt:'2026-11-29T09:30:00', permalink:null },
        ] });
      }
      if (/\/ai-video\/productions\/latest$/.test(p)) return route.fulfill({ json: { found: false } });
      if (p === '/api/ax/projects/1/instagram/publications') return route.fulfill({ json: [] });
      if (p.endsWith('/detail-page/draft')) return route.fulfill({ json: { exists:true, content:{ notes:'기존 작업 초안' } } });
      return route.fulfill({ status: 404, json: {} });
    });
    await page.goto(`http://127.0.0.1:${port}/tests/project-results-fixture.qa.html`);
    const archive = page.getByRole('main', { name:'결과물 모음' });
    await archive.getByText(/저장된 상세페이지.*불러오는 중/).waitFor();
    await archive.getByLabel('프로젝트', { exact:true }).selectOption('2');
    const versions = archive.getByRole('region', {name:'저장된 상품 상세페이지'});
    const old = versions.getByRole('button', {name:/B의 이전 저장본/});
    await old.waitFor();
    finishA();
    assert.equal(await versions.locator('.ax-detail-results-list button').first().textContent().then(text => text.includes('B의 최신 저장본')), true);
    const posts = archive.getByRole('region', {name:'인스타그램 게시 기록'});
    await posts.getByRole('alert').waitFor();
    assert.equal(await archive.getByText('A의 저장본').count(), 0);
    await posts.getByRole('button', {name:'다시 시도'}).click();
    await posts.getByRole('link', {name:/게시물 보기/}).waitFor();
    assert.equal(await posts.getByText('인스타그램 릴스').count(), 0);
    photo = await page.evaluate(() => {
      const canvas=document.createElement('canvas'); canvas.width=320; canvas.height=320;
      const ctx=canvas.getContext('2d'); ctx.fillStyle='#447ac0'; ctx.fillRect(0,0,320,320);
      return canvas.toDataURL('image/png');
    });
    await old.click();
    await archive.locator('.ax-detail-preview img').first().waitFor({ timeout: 30000 });
    assert.equal(versionGets, 1);
    const [file] = await Promise.all([page.waitForEvent('download'), archive.getByRole('button', {name:/^PNG/}).first().click()]);
    assert.match(file.suggestedFilename(), /-v21(?:-\d+)?\.png$/);
    const png = fs.readFileSync(await file.path());
    assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
    const noWrites = writes.slice();
    await page.goBack();
    await old.waitFor();
    assert.equal(await archive.getByLabel('프로젝트', {exact:true}).inputValue(), '2');
    assert.equal(await archive.getByText('A의 저장본').count(), 0);
    assert.deepEqual(noWrites, [], 'viewing and downloading do not mutate detail records');
    assert.deepEqual(writes, [], 'returning to the results list does not mutate detail records');
    empty = true;
    await page.goto(`http://127.0.0.1:${port}/tests/project-results-fixture.qa.html?empty=1`);
    await archive.getByRole('button', {name:'프로젝트 만들기'}).waitFor();
    assert.deepEqual(errors, []);
    console.log('Project results Chromium: isolated project switch, partial retry, read-only PNG, browser back, empty workspace PASS');
  } finally {
    finishA?.();
    await browser?.close();
    await stop?.();
    fs.rmSync(fixture, { force:true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
