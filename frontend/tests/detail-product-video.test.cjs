const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('detail product video previews autoplay, loop, stay muted and inline',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/components/DetailProductVideo.tsx'),'utf8');
  const video=source.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video);
  for(const attr of ['autoPlay','loop','muted','playsInline','controls']){
    assert.match(video,new RegExp('\\b'+attr+'\\b'));
  }
});
