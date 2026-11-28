const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { webcrypto } = require('node:crypto');

function studio(extra = {}) {
  const mod = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, '../src/instagramStudio.ts'), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module:mod, exports:mod.exports, crypto:webcrypto, TextEncoder, Blob, Uint8Array, DataView, ...extra });
  return mod.exports;
}

test('download readiness reports the exact unfinished cards and accepts manually edited cards', () => {
  const api = studio();
  const images = [{id:'img'}];
  const cards = [{id:'a',title:'제목',body:'본문',imageId:'img'},
    {id:'b',title:'',body:'',imageId:'missing'}];
  assert.equal(api.instagramExportIssues(cards, images).join(' '),
    '2번 카드의 제목과 본문을 채워 주세요. 2번 카드의 이미지를 다시 선택해 주세요.');
  assert.equal(api.instagramExportIssues([cards[0]], images).length, 0);
  assert.equal(api.instagramExportIssues([], images).length, 1);
});

test('Instagram builds exactly 3, 5 or 7 editable cards from supplied facts without inventing product claims', () => {
  const api = studio();
  for (const count of [3,5,7]) for (const format of api.instagramFormats) for (const goal of api.instagramGoals) {
    const cards = api.buildInstagramCards({ title:'입력한 제목', description:'확인한 상품 설명', brand:'저장한 브랜드', format, goal, count, imageIds:['image-a','image-b'] });
    assert.equal(cards.length,count);
    assert.equal(cards[0].title,'입력한 제목');
    assert.equal(cards[0].body,'확인한 상품 설명');
    assert.ok(cards.slice(1,-1).every(c => c.body === ''));
    assert.equal(new Set(cards.map(c => c.id)).size,count);
    assert.ok(cards.every(c => ['image-a','image-b'].includes(c.imageId)));
    assert.ok(cards.at(-1).body.includes(goal === '저장 유도' ? '저장' : goal === '댓글 참여' ? '댓글' : '상품'));
  }
  assert.throws(() => api.buildInstagramCards({title:'',count:5,imageIds:['x']}),/제목/);
  assert.throws(() => api.buildInstagramCards({title:'제목',count:4,imageIds:['x']}),/장수/);
});

test('Instagram restores valid cards and safely rejects broken or incompatible saved data', () => {
  const api=studio();
  for (const value of ['', '{broken}', '{}', '[null,null,null]', JSON.stringify(Array(3).fill({ id:1 }))]) assert.equal(api.readCards(value).length,0);
  const cards=api.buildInstagramCards({title:'제목',description:'설명',brand:'브랜드',format:'제품 소개 글',goal:'저장 유도',count:3,imageIds:['image']});
  assert.equal(api.readCards(JSON.stringify(cards)).length,3);
});

test('Instagram validates actual image signatures, MIME type, size and decode dimensions', async () => {
  let decodes=0;
  const api=studio({createImageBitmap:async () => { decodes++;return {width:400,height:400,close(){}}; }});
  const fake=(bytes,type='image/png',size=bytes.length) => ({type,size,name:'image.png',slice:()=>new Blob([new Uint8Array(bytes)])});
  await assert.rejects(api.validateInstagramImage(fake([1,2,3])),/실제 이미지/);
  await assert.rejects(api.validateInstagramImage(fake([1],'image/svg+xml')),/JPG/);
  await assert.rejects(api.validateInstagramImage(fake([1],'image/png',15*1024*1024+1)),/15MB/);
  assert.equal(decodes,0);
  const image=await api.validateInstagramImage(fake([137,80,78,71,13,10,26,10]));
  assert.equal(image.width,400);assert.equal(decodes,1);
  await api.validateInstagramImage(fake([137,80,78,71,13,10,26,10],'image/png',15*1024*1024));assert.equal(decodes,2);
  assert.deepEqual(Array.from(api.instagramViews),['connect','format','settings','content','review']);
});

test('Instagram export ZIP contains correct CRC and UTF-8 filenames for external ZIP readers', async () => {
  const blob=await studio().instagramZip([{name:'카드.txt',blob:new Blob(['123456789'])}]);
  const bytes=new Uint8Array(await blob.arrayBuffer()), data=new DataView(bytes.buffer);
  assert.equal(data.getUint32(0,true),0x04034b50);
  assert.equal(data.getUint32(14,true),0xcbf43926);
  assert.equal(data.getUint32(18,true),9);
  assert.equal(data.getUint16(6,true),0x800);
  const length=data.getUint16(26,true);
  assert.equal(new TextDecoder().decode(bytes.slice(30,30+length)),'카드.txt');
  assert.equal(new TextDecoder().decode(bytes.slice(30+length,39+length)),'123456789');
  assert.equal(data.getUint32(bytes.length-22,true),0x06054b50);
  assert.equal(data.getUint16(bytes.length-12,true),1);
});

test('Instagram route has layout metadata and its own fifth-stage progress', () => {
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../src/screen-manifest.json'),'utf8'));
  assert.equal(manifest.filter(item=>item.key==='sns_instagram').length,1);
  const source=fs.readFileSync(path.join(__dirname,'../src/stageMicroProgress.ts'),'utf8');
  const workflow=fs.readFileSync(path.join(__dirname,'../src/workflow.ts'),'utf8');
  const mod={exports:{}};
  const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(transpile(workflow),{module:mod,exports:mod.exports});
  const progress={exports:{}};
  vm.runInNewContext(transpile(source),{module:progress,exports:progress.exports,require:()=>mod.exports});
  for(const view of ['connect','format','content','settings','review']) {
    const result=progress.exports.stageMicroProgress('sns_instagram',{instagramView:view});
    assert.equal(result.stage,'sns_channel');assert.ok(!result.current.includes('영상'));
  }
});

test('source image capacity follows the chosen carousel length',()=>{const api=studio();for(const count of [3,5,7])assert.equal(api.instagramImageLimit(count),count);for(const value of [null,0,4,'bad'])assert.equal(api.instagramImageLimit(value),5);});

test('feed export formats use backend-compatible dimensions and old drafts default square',()=>{const api=studio();assert.equal(api.instagramSize(undefined).key,'feed-square');assert.equal(api.instagramSize('feed-portrait').height,1350);for(const item of api.instagramSizes){assert.equal(item.width,1080);if(api.instagramAutoPublishSupported(item.key))assert.ok(item.width/item.height>=.8&&item.width/item.height<=1.91);else assert.equal(item.height,1920);}});

test('renderer exports the exact selected dimensions including manual story',async()=>{const dimensions=[];const ctx={fillRect(){},translate(){},scale(){},measureText(s){return {width:s.length*10}},fillText(){}};const api=studio({document:{fonts:{ready:Promise.resolve()},createElement(){return {getContext(){return ctx},toBlob(cb){dimensions.push([this.width,this.height]);cb(new Blob(['png'],{type:'image/png'}));}}}}});for(const item of api.instagramSizes){await api.renderInstagramCard({title:'제목',body:'본문'},undefined,'브랜드','#ffffff',item.key);assert.deepEqual(dimensions.at(-1),[item.width,item.height]);}assert.equal(api.instagramAutoPublishSupported('story'),false);});
