const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,globals={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(`${__dirname}/../src/${file}.ts`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,Date,Intl,Blob,Uint8Array,DataView,TextEncoder,TextDecoder,...globals});return module.exports;}
test('Instagram schedule uses KST across browser time zones and rejects invalid calendar dates',()=>{
  const api=load('instagramScheduling');
  assert.equal(api.instagramScheduleInstant('2026-11-25','09:00'),'2026-11-25T00:00:00.000Z');
  assert.throws(()=>api.instagramScheduleInstant('2026-02-30','09:00'));
  assert.throws(()=>api.instagramScheduleInstant('2026-11-25','25:00'));
  const result=api.instagramQuickTime('tomorrow',new Date('2026-11-24T16:00:00Z'));
  assert.equal(result.date,'2026-11-26');assert.equal(result.time,'09:00');
});
test('portrait and wide source photos remain entirely inside the exported card image area',async()=>{
  for(const [width,height] of [[100,300],[300,100]]){
    let draw;const context={fillRect(){},save(){},beginPath(){},rect(){},clip(){},restore(){},fillText(){},measureText(value){return {width:value.length*10};},drawImage(...args){draw=args;}};
    const api=load('instagramStudio',{document:{fonts:{ready:Promise.resolve()},createElement:()=>({getContext:()=>context,toBlob:callback=>callback(new Blob(['png']))})},createImageBitmap:async()=>({width,height,close(){}})});
    await api.renderInstagramCard({title:'제목',body:'본문'},{blob:new Blob(['image'])},'브랜드','#f3e7df');
    const [,x,y,w,h]=draw;
    assert.ok(x>=72&&y>=310);assert.ok(x+w<=1008.001&&y+h<=795.001);
    assert.ok(Math.abs(w/h-width/height)<1e-8);
  }
});
