const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startBrowserFixture } = require('./browser-fixture-server.cjs');

const root = path.join(__dirname, '..');
const fixture = path.join(root, 'tests', 'project-results-ui-fixture.qa.html');
const port = 5192;

fs.writeFileSync(fixture, `<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><div id="root"></div><script type="module">
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import StudioFlow from '/src/StudioFlow.tsx';
sessionStorage.setItem('ax_access_token', 'archive-fixture-only');
sessionStorage.setItem('ax_user', JSON.stringify({id:99,name:'보관함 UI 테스트'}));
sessionStorage.setItem('ax_active_project_99', '1');
history.replaceState({}, '', '/document');
createRoot(document.getElementById('root')).render(createElement(StudioFlow, {
  initialScreen: 'document', initialCoachOpen: false, initialValues: { projectName: '프로젝트 A' },
}));
</script></body></html>`);

const computed = (target, properties) => target.evaluate((node, names) => {
  const styles = getComputedStyle(node);
  return names.map(name => styles.getPropertyValue(name));
}, properties);

(async () => {
  let browser, stop;
  try {
    stop = await startBrowserFixture(root, fixture, port);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1720, height: 1000 } });
    await page.route('**/api/**', route => {
      const p = new URL(route.request().url()).pathname;
      if (p === '/api/ax/coachmarks') return route.fulfill({ json: ['coach_intro'] });
      if (p === '/api/ax/projects') return route.fulfill({ json: [
        { id: 1, title: '프로젝트 A', status: 'DRAFT', lastScreen: 'plan', updatedAt: '2026-11-29T09:30:00' },
      ] });
      if (p.endsWith('/detail-page/versions') || p.endsWith('/instagram/publications')) return route.fulfill({ json: [] });
      if (p.endsWith('/ai-video/productions/latest')) return route.fulfill({ json: { found: false } });
      return route.fulfill({ status: 404, json: {} });
    });
    await page.goto(`http://127.0.0.1:${port}/tests/project-results-ui-fixture.qa.html`);
    const archive = page.getByRole('main', { name: '결과물 모음' });
    const workspace = page.locator('.ax-document-workspace');
    const primary = archive.getByRole('button', { name: '상세페이지 제작하기' });
    await primary.waitFor();
    assert.deepEqual(await computed(workspace, ['background-color', 'padding-left']), ['rgb(251, 248, 243)', '40px']);
    assert.deepEqual(await computed(archive.getByRole('heading', { level: 1 }), ['font-size', 'font-weight', 'color']), ['32px', '700', 'rgb(48, 39, 34)']);
    assert.equal((await computed(archive.locator('.ax-results-title'), ['grid-template-columns']))[0].split(' ').length, 12);
    assert.deepEqual(await computed(primary, ['min-height', 'border-radius', 'background-color', 'color']), ['48px', '10px', 'rgb(166, 83, 59)', 'rgb(255, 255, 255)']);
    await primary.hover();
    assert.deepEqual(await computed(primary, ['background-color']), ['rgb(148, 71, 47)']);
    const filter = archive.getByRole('button', { name: '전체', exact: true });
    assert.deepEqual(await computed(filter, ['border-radius', 'background-color', 'font-weight']), ['999px', 'rgb(248, 236, 229)', '800']);

    await page.setViewportSize({ width: 760, height: 900 });
    await archive.getByText('판매 준비서 및 공개 준비 도구', { exact: true }).click();
    await archive.getByRole('button', { name: '판매 준비서 예시 보기' }).click();
    await page.getByRole('heading', { name: '판매 준비서 미리보기' }).waitFor();
    const exportLink = page.getByRole('link', { name: '내보내기 안내' });
    assert.deepEqual(await computed(exportLink, ['min-height', 'border-radius']), ['48px', '10px']);
    const dimensions = await workspace.evaluate(node => [node.scrollWidth, node.clientWidth]);
    assert.ok(dimensions[0] <= dimensions[1] + 1, `preview overflow: ${dimensions}`);
    await exportLink.click();
    await page.getByRole('heading', { name: '문서 내보내기 안내' }).waitFor();
    const back = page.getByRole('link', { name: '결과물 목록으로' });
    await back.click();
    await archive.getByRole('heading', { name: '결과물 모음' }).waitFor();
    assert.equal(await archive.getByLabel('프로젝트', { exact: true }).inputValue(), '1');
    console.log('Results guide: desktop tokens, button states and narrow document navigation passed.');
  } finally {
    try { if (browser) await browser.close(); }
    finally { try { if (stop) await stop(); } finally { fs.rmSync(fixture, { force: true }); } }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
