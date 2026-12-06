const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { webcrypto } = require('node:crypto');

test('layout moves and resizes stay visible, preserve photo aspect, and roundtrip independently',()=>{
  const api=studio();
  for(const size of api.instagramSizes){
    const first={id:'one',role:'표지',title:'제목',body:'CTA 문구',imageId:'image',size:size.key,generatedImageId:'image'};
    const other={...first,id:'two'};
    let layout=api.instagramLayout(first,{width:1200,height:800},size.key);
    const resized=api.instagramResizeBox(layout.image,-.3,0,true);
    const taller=api.instagramResizeBox(layout.image,0,.1,true);assert.ok(taller.width>layout.image.width);assert.ok(Math.abs(taller.width/taller.height-layout.image.width/layout.image.height)<1e-8);
    assert.ok(Math.abs(resized.width*size.width/(resized.height*size.height)-1.5)<1e-8);
    layout={...layout,image:api.instagramMoveBox(resized,100,-100,true),title:{...api.instagramMoveBox(layout.title,100,100),fontSize:72}};
    assert.ok(layout.image.x<1&&layout.image.x+layout.image.width>0);
    assert.ok(layout.image.y<1&&layout.image.y+layout.image.height>0);
    assert.ok(layout.title.x>=0&&layout.title.x+layout.title.width<=1);
    const cards=api.readCards(JSON.stringify([{...first,layout},other]));
    assert.equal(cards[0].layout.title.fontSize,72);assert.equal(cards[1].layout,undefined);
    const reset=api.instagramResetImageLayout(cards[0]);assert.equal(reset.layout.image,undefined);assert.equal(JSON.stringify(reset.layout.title),JSON.stringify(layout.title));
    assert.equal(cards[0].layout.image.x,layout.image.x);
    const bad=api.instagramLayout({...first,layout:{version:1,image:{x:Infinity,width:-8},title:{x:90,y:-3,width:50,height:-3,fontSize:999}}},{width:1200,height:800},size.key);
    assert.ok(Number.isFinite(bad.image.x));assert.ok(bad.title.x>=0&&bad.title.x+bad.title.width<=1);assert.equal(bad.title.fontSize,160);
  }
});

test('edited layouts drive the exact same final canvas coordinates in preview and publication at all four sizes',async()=>{
  const draws=[],words=[],outputs=[];let canvas;
  const ctx={fillRect(){},drawImage(...args){draws.push(args)},save(){},restore(){},beginPath(){},rect(){},clip(){},createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*20}},fillText(...args){words.push(args)}};
  const api=studio({createImageBitmap:async()=>({width:900,height:1200,close(){}}),document:{fonts:{ready:Promise.resolve()},createElement(){canvas={getContext:()=>ctx,toBlob(cb){outputs.push([this.width,this.height]);cb(new Blob(['png']))}};return canvas;}}});
  for(const size of api.instagramSizes){
    const image={id:'image',width:900,height:1200,blob:new Blob()},card={id:'one',role:'마무리',title:'제목',body:'CTA',imageId:'image',generatedImageId:'image',size:size.key};
    card.layout=api.instagramLayout(card,image,size.key);card.layout.image={...card.layout.image,x:.13,y:.15,width:.6};card.layout.title={...card.layout.title,x:.1,y:.2,fontSize:68};card.layout.body={...card.layout.body,x:.2,y:.7};
    for(const mode of ['preview','export']){await api.renderInstagramCard(card,image,'브랜드','#ffffff',size.key,mode);assert.deepEqual(outputs.at(-1),[size.width,size.height]);assert.equal(draws.at(-1)[1],.13*size.width);assert.equal(draws.at(-1)[2],.15*size.height);assert.equal(draws.at(-1)[3],.6*size.width);assert.ok(words.some(args=>args[0]==='제목'&&args[1]===.1*size.width&&args[2]===.2*size.height));}
    assert.ok(Math.abs(draws.at(-1)[3]/draws.at(-1)[4]-.75)<1e-8);
    await assert.rejects(api.renderInstagramCard(card,undefined,'브랜드','#ffffff',size.key),/다시 불러와/);
  }
});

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

test('AI cards require the generated asset and render editable Korean copy on a 4:5 campaign image',async()=>{
  const draws=[],words=[],dimensions=[];const ctx={fillRect(){},drawImage(...args){draws.push(args)},createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*10}},fillText(s){words.push(s)}};
  const api=studio({createImageBitmap:async blob=>({blob,width:1080,height:1350,close(){}}),document:{fonts:{ready:Promise.resolve()},createElement(){return {getContext:()=>ctx,toBlob(cb){dimensions.push([this.width,this.height]);cb(new Blob(['png'],{type:'image/png'}));}}}}});
  const card={id:'card',title:'제품 제목',body:'검증된 문구',imageId:'original',generatedImageId:'generated'};
  assert.match(api.instagramExportIssues([card],[{id:'original'}]).join(' '),/이미지/);
  assert.equal(api.instagramExportIssues([card],[{id:'generated'}]).length,0);
  await assert.rejects(api.renderInstagramCard(card,{id:'original',blob:new Blob()},'브랜드','#ffffff'),/AI 홍보 이미지/);
  await api.renderInstagramCard(card,{id:'generated',blob:new Blob()},'브랜드','#ffffff','feed-square');
  assert.deepEqual(dimensions.at(-1),[1080,1350]);assert.equal(draws.length,1);assert.equal(draws[0][3],1080);assert.equal(draws[0][4],1350);
  assert.ok(words.includes('제품 제목'));assert.ok(words.includes('검증된 문구'));
});
test('card editing keeps original AI provenance and renders the approved replacement at every selected size',async()=>{
  const draws=[],dimensions=[];const ctx={fillRect(){},drawImage(...args){draws.push(args)},createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*10}},fillText(){}};
  const api=studio({createImageBitmap:async()=>({width:1600,height:600,close(){}}),document:{fonts:{ready:Promise.resolve()},createElement(){return {getContext:()=>ctx,toBlob(cb){dimensions.push([this.width,this.height]);cb(new Blob(['png'],{type:'image/png'}));}}}}});
  for(const size of api.instagramSizes){
    const card={id:'card-3',role:'소개',title:'현재 제목',body:'현재 본문',imageId:'uploaded-source',generatedImageId:'current-ai',generationJobId:'current-job',replacementImageId:'approved-replacement',initialGeneratedImageId:'initial-ai',initialGenerationJobId:'initial-job',initialCardIndex:2,usesOriginal:true,size:size.key};
    const snapshot=JSON.stringify(card),saved=api.readCards(JSON.stringify([card]));assert.equal(saved[0].initialGeneratedImageId,'initial-ai');assert.equal(api.instagramCardImageId(saved[0]),'approved-replacement');
    assert.ok(api.instagramExportIssues(saved,[{id:'current-ai'},{id:'uploaded-source'}]).length);assert.equal(api.instagramExportIssues(saved,[{id:'approved-replacement'}]).length,0);
    await api.renderInstagramCard(card,{id:'approved-replacement',blob:new Blob()},'브랜드','#ffffff',size.key);assert.deepEqual(dimensions.at(-1),[size.width,size.height]);assert.equal(JSON.stringify(card),snapshot);
    assert.ok(draws.at(-1)[3]>0&&draws.at(-1)[4]>0);
  }
});

test('generated card size survives persistence and determines preview/download pixels for all four formats',async()=>{
  const dimensions=[];const ctx={fillRect(){},drawImage(){},createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*10}},fillText(){}};
  const api=studio({createImageBitmap:async()=>({width:1024,height:1536,close(){}}),document:{fonts:{ready:Promise.resolve()},createElement(){return {getContext:()=>ctx,toBlob(cb){dimensions.push([this.width,this.height]);cb(new Blob(['png'],{type:'image/png'}));}}}}});
  for(const size of api.instagramSizes){
    const card={id:'card',role:'소개',title:'제품 제목',body:'확인된 설명',imageId:'source',generatedImageId:'generated',size:size.key};
    assert.equal(api.readCards(JSON.stringify([card]))[0].size,size.key);
    assert.equal(api.instagramCardSize(card,'feed-portrait').key,size.key);
    for(const mode of ['preview','export']){await api.renderInstagramCard(card,{id:'generated',blob:new Blob()},'브랜드','#ffffff',size.key,mode);assert.deepEqual(dimensions.at(-1),[size.width,size.height]);}
  }
  assert.equal(api.instagramCardSize({generatedImageId:'legacy'},'feed-square').key,'feed-portrait');
});

test('Instagram server and frontend define identical format keys and final pixel dimensions',()=>{
  const api=studio(),source=fs.readFileSync(path.join(__dirname,'../../src/main/java/com/localfunding/instagram/InstagramImageSize.java'),'utf8');
  const server=[...source.matchAll(/\w+\("([\w-]+)",(\d+),(\d+),"[^"]+","[^"]+"\)/g)].map(([,key,width,height])=>({key,width:Number(width),height:Number(height)}));
  assert.equal(server.length,4);for(const size of api.instagramSizes)assert.deepEqual(server.find(item=>item.key===size.key),{key:size.key,width:size.width,height:size.height});
});

test('preview fills every supported frame with centered portrait, landscape, square and small photos while export keeps its layout',async()=>{
  for(const [width,height] of [[400,1200],[1600,600],[800,800],[80,60]]){
    const draws=[],words=[];let canvas;
    const ctx={fillRect(){},drawImage(...args){draws.push(args)},save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},scale(){},createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*10}},fillText(...args){words.push(args)}};
    const api=studio({createImageBitmap:async()=>({width,height,close(){}}),document:{fonts:{ready:Promise.resolve()},createElement(){canvas={getContext:()=>ctx,toBlob(cb){cb(new Blob(['png'],{type:'image/png'}))}};return canvas;}}});
    const card={id:'card',title:'제품 제목',body:'확인된 설명',imageId:'source'},image={id:'source',blob:new Blob()};
    for(const size of api.instagramSizes){
      words.length=0;await api.renderInstagramCard(card,image,'브랜드','#ffffff',size.key,'preview');
      assert.deepEqual([canvas.width,canvas.height],[size.width,size.height]);
      const [,x,y,w,h]=draws.at(-1);assert.ok(x<=0&&y<=0);assert.ok(w>=canvas.width&&h>=canvas.height);
      assert.ok(Math.abs(x+w/2-canvas.width/2)<.00001);assert.ok(Math.abs(y+h/2-canvas.height/2)<.00001);
      assert.ok(Math.abs(w/h-width/height)<.00001,'source proportions must not stretch');
      assert.ok(words.every(([,x,y])=>x>=0&&x<canvas.width&&y>=0&&y<canvas.height));
    }
    await api.renderInstagramCard(card,image,'브랜드','#ffffff');
    const [,x,y,w,h]=draws.at(-1);assert.ok(x>=72-.00001&&y>=310-.00001&&w<=936+.00001&&h<=485+.00001,'publication layout must remain unchanged');
  }
});

test('Instagram coach forwards edit candidates and exact card number hints to the GPT planner',()=>{
  const mod={exports:{}};const source=fs.readFileSync(path.join(__dirname,'../src/components/InstagramImageRevision.tsx'),'utf8');
  vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{module:mod,exports:mod.exports,require:()=>({})});
  const target=mod.exports.instagramImageRequest;
  assert.deepEqual(Array.from(target('3번째 카드 이미지만 다시 만들어 줘',5)),[2]);
  assert.deepEqual(Array.from(target('세 번째 카드 이미지만 다시 만들어 줘',5)),[2]);
  assert.deepEqual(Array.from(target('마지막 카드 배경을 밝게 변경해 줘',5)),[4]);
  assert.deepEqual(Array.from(target('첫 번째 카드가 너무 심심해. 더 눈에 띄게 해 줘.',5)),[0]);
  assert.deepEqual(Array.from(target('전체적으로 고급스러운 느낌을 강화해 줘.',3)),[0,1,2]);
  assert.deepEqual(Array.from(target('전체 카드뉴스의 색감을 통일해 줘',3)),[0,1,2]);
  assert.deepEqual(Array.from(target('배경을 밝은 아이보리 색으로 변경해 줘',3)),[0,1,2]);
  assert.deepEqual(Array.from(target('캡션을 더 감성적으로 수정해 줘',3)),[0,1,2]);
  assert.throws(()=>target('8번째 카드 이미지를 다시 만들어 줘',3),/카드 범위/);
});
test('a deliberate original-photo fallback keeps its AI version and uses the original for export',()=>{
  const api=studio();const card={id:'card',role:'소개',title:'제목',body:'본문',imageId:'source',generatedImageId:'ai',generationJobId:'job',usesOriginal:true};
  assert.equal(api.readCards(JSON.stringify([card])).length,1);assert.equal(api.instagramExportIssues([card],[{id:'source'}]).length,0);assert.match(api.instagramExportIssues([card],[{id:'ai'}]).join(' '),/이미지/);
  assert.equal(api.readCards(JSON.stringify([{...card,usesOriginal:'false'}])).length,0);
});
