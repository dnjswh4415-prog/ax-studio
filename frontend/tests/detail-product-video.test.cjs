const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
test('detail product GIF is inline after first PNG, video fallback loops muted',()=>{
  const source=read('features/detail-page/DetailPreview.tsx');
  const video=source.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video);
  for(const attr of ['autoPlay','loop','muted','playsInline','controls'])assert.match(video,new RegExp('\\b'+attr+'\\b'));
  assert.match(source,/i===0&&inlineMedia&&pngParts.length>1/);
  assert.match(source,/inlineMedia.kind==='gif'/);
  assert.match(read('components/DetailProductVideo.tsx'),/GIF 다운로드/);
  assert.match(read('detailPageCanvas.ts'),/splitCover&&child===article.firstElementChild/);
});
test('detail image creation uses shared progress UI with real role counts',()=>{
  const source=read('pages/DetailPageWizard.tsx');
  assert.match(source,/AiAnalysisOverlay open=\{Boolean\(aiProgress\)\|\|previewRendering\}/);
  assert.match(source,/이미지를 생성 중입니다/);
  assert.match(source,/succeeded\+' \/ '\+total\+'장 생성/);
  assert.match(source,/completed\+'장 처리 완료 · 실패 '\+failed.length/);
  assert.doesNotMatch(source,/생성 및 저장/);
  assert.match(source,/setAiProgress\(null\)/);
});
