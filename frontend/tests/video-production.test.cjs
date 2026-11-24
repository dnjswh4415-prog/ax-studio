const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/videoProduction.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const m={exports:{}}; vm.runInNewContext(compiled,{module:m,exports:m.exports});
const {buildClipPrompts,defaultTargetSeconds}=m.exports;
test('duration choices map to clip count',()=>{
  for(const [length,seconds] of [['15초',15],['30초',30],['1분',60],['1~3분',120]]) assert.equal(defaultTargetSeconds(length),seconds);
  for(const duration of [15,30,60,90,120,150,180]) assert.equal(buildClipPrompts('상품',[],duration).length,duration/15);
  assert.throws(()=>buildClipPrompts('',[],181));
});
test('scene sequence is preserved and subsequent clips reference last frame',()=>{
  const scenes=Array.from({length:5},(_,i)=>({title:'장면'+i,time:'',direction:'내용'+i}));
  const clips=buildClipPrompts('공통',scenes,30);
  assert.match(clips[0],/장면0.*장면1/);
  assert.match(clips[1],/장면2.*장면3.*장면4/);
  assert.match(clips[1],/끝 프레임/);
  assert.ok(buildClipPrompts('x'.repeat(5000),scenes,180).every(p=>p.length<=4000));
});
