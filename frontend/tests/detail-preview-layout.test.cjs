const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('all PNG parts are stacked vertically with constrained width and preview controls',()=>{
 const page=fs.readFileSync(path.join(__dirname,'../src/features/detail-page/DetailPreview.tsx'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'../src/detail-page.css'),'utf8');
 assert.match(page,/ax-detail-preview-sheet/);
 assert.match(page,/너비 맞춤/);assert.match(page,/전체 보기/);assert.match(page,/크게 보기/);
 assert.match(css,/\.ax-detail-preview-sheet\{[^}]*flex-direction:column/);
 assert.match(css,/\.ax-detail-preview-sheet img\{[^}]*max-width:100%/);
});
