const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/videoProduction.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const m={exports:{}}; vm.runInNewContext(compiled,{module:m,exports:m.exports});
const {buildClipPrompts,defaultTargetSeconds,clipPlan}=m.exports;
test('all source photos are used and total target duration is unchanged',()=>{
  for(const [length,seconds] of [['15초',15],['30초',30],['1분',60],['1~3분',120]]) assert.equal(defaultTargetSeconds(length),seconds);
  for(let seconds=15;seconds<=180;seconds+=15) for(let photos=1;photos<=5;photos++){
    const plan=clipPlan(seconds,photos);
    assert.equal(plan.reduce((s,c)=>s+c.seconds,0),seconds);
    assert.equal(new Set(plan.map(c=>c.photoIndex)).size,photos);
    assert.ok(plan.every(c=>c.seconds>=3&&c.seconds<=15));
    assert.equal(buildClipPrompts('상품',[],seconds,photos).length,plan.length);
  }
  assert.equal(clipPlan(30,5).map(c=>c.seconds).join(','),'6,6,6,6,6');
  assert.throws(()=>clipPlan(181,1));
});
test('scene sequence and original photo identity instructions are preserved',()=>{
  const scenes=Array.from({length:5},(_,i)=>({title:'장면'+i,time:'',direction:'내용'+i}));
  const clips=buildClipPrompts('공통',scenes,30);
  assert.match(clips[0],/장면0.*장면1/);
  assert.match(clips[1],/장면2.*장면3.*장면4/);
  assert.match(clips[1],/원본 상품 사진/);
  assert.match(buildClipPrompts('공통',scenes,30,2,'photo_preserve')[0],/최종 화면은 등록 사진/);
  assert.match(buildClipPrompts('공통',scenes,30,2,'ai_motion')[0],/한 번의 느리고 안정적인/);
  assert.ok(buildClipPrompts('x'.repeat(5000),scenes,180,5).every(p=>p.length<=3500));
});

test('storyboard review is opt-in, direct creation does not call coach',()=>{
  const page=fs.readFileSync(path.join(__dirname,'../src/pages/SnsYoutubePage.tsx'),'utf8');
  assert.match(page,/onClick=\{\(\)=>\{void reviewScenes\(\);\}\}/);
  assert.match(page,/onClick=\{\(\)=>\{void transition\('coach'\);\}\}[\s\S]{0,140}이 구성안으로 바로 제작/);
  assert.doesNotMatch(page,/void sendScenes\(\)/);
});

 test('video downloads share one guarded path and paid generation uses an immediate lock',()=>{
  const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/components/OmniVideoGenerator.tsx'),'utf8');
  assert.equal((source.match(/await \(jobKind==='production'\?downloadProduction\(/g)||[]).length,1);
  assert.match(source,/await bringSavedVideo\(jobId\)/);
  assert.match(source,/if\(downloadPending.current\|\|mutationPending.current\)return/);
  assert.match(source,/mutationPending.current=true;setWaiting\(true\)/);
  assert.match(source,/finally \{ mutationPending.current=false;setWaiting\(false\); \}/);
 });
