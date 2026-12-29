const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const read = p => fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source = read('src/youtubeStoryboard.ts');
const compiled = ts.transpileModule(source,{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
}}).outputText;
const moduleRef = {exports:{}};
vm.runInNewContext(compiled,{module:moduleRef,exports:moduleRef.exports});
const {timeStoryboard,manualStoryScenes,plannedLengths,normalizePlannedLength} = moduleRef.exports;

test('four selectable target lengths map to continuous timelines and legacy values are normalized',()=>{
  assert.equal(plannedLengths.join(','),'15초,30초,1분,1~3분');
  const scenes=[{title:'도입',direction:'제품'},{title:'마무리',direction:'안내'}];
  for(const [length,end] of [['15초','0:15'],['30초','0:30'],['1분','1:00'],['1~3분','2:00']]) {
    assert.ok(timeStoryboard(scenes,length).at(-1).time.endsWith(end));
  }
  assert.equal(normalizePlannedLength('1분 이내'),'1분');
  assert.equal(normalizePlannedLength('20분 이상'),'1~3분');
});

test('custom scene structure is not restricted to five Figma titles',()=>{
  const scenes=manualStoryScenes('1. 오프닝\n2. 이 제품의 강점\n3. 할인 기간',
    '향수','겨울 한정 향수','상품 보기','15초','잔향이 오래감','12월 1~7일 행사');
  assert.equal(scenes.length,3);
  assert.equal(scenes[0].title,'오프닝');
  assert.equal(scenes[1].title,'이 제품의 강점');
  assert.equal(scenes[2].title,'할인 기간');
  assert.match(scenes[2].direction,/12월 1~7일/);
  assert.equal(scenes[0].time,'0:00–0:05');
  assert.equal(scenes[2].time,'0:10–0:15');
});

test('AI-proposed scene sequence receives continuous timeline for selected length',()=>{
  const scenes=timeStoryboard([{title:'강점',direction:'특징'},{title:'혜택',direction:'기간 확인'}],'1분 이내');
  assert.equal(scenes.length,2);
  assert.equal(scenes[0].time,'0:00–0:23');
  assert.equal(scenes[1].time,'0:23–0:45');
});

test('no promotion data is invented in the manual fallback',()=>{
  const scenes=manualStoryScenes('','제품','주제','구독 유도','15초');
  assert.ok(scenes.every(scene=>!scene.title.includes('할인')));
  assert.ok(scenes.every(scene=>!scene.direction.includes('12월')));
});

test('storyboard AI endpoint is authenticated, accepts up to three photos, and differs from paid video generation',()=>{
  const api=read('src/youtubeStoryboardApi.ts');
  const controller=fs.readFileSync(path.join(__dirname,'../../src/main/java/com/localfunding/ax/controller/AxYoutubeController.java'),'utf8');
  const backend=fs.readFileSync(path.join(__dirname,'../../src/main/java/com/localfunding/ax/service/AxYoutubeMetadataService.java'),'utf8');
  const ui=read('src/pages/SnsYoutubePage.tsx');
  const generator=read('src/components/OmniVideoGenerator.tsx');
  assert.match(api,/checkedAxFetch\(/);
  assert.match(read('src/api/axHttp.ts'),/headers\.set\('Authorization','Bearer '\+token\)/);
  assert.match(api,/storyboard\/suggest/);
  assert.match(api,/referencePhoto/);
  assert.match(controller,/storyboardSuggestion/);
  assert.match(backend,/WHERE p\.id = \? AND p\.user_id = \?/);
  assert.match(backend,/input_image/);
  assert.match(ui,/suggestYouTubeStoryboard/);
  assert.match(ui,/editScenes/);
  assert.match(generator,/scenes\.slice\(0, 6\)/);
  assert.match(generator,/referencePhoto/);
});

test('storyboard request uses real shared authorization and multipart without charging video generation',async()=>{
  const calls=[],unauthorized=[];
  const load=name=>{
    const m={exports:{}};
    const code=ts.transpileModule(read('src/'+name+'.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(code,{module:m,exports:m.exports,Headers,FormData,sessionStorage:{getItem:()=> 'test-token'},
      require:id=>{
        if(id==='./workspaceApi')return {activeProjectId:()=>42};
        if(id==='./api/axHttp')return load('api/axHttp');
        if(id==='../sessionGuard')return {handleProtectedUnauthorized:(...args)=>unauthorized.push(args)};
        throw Error('Unexpected dependency '+id);
      },fetch:async(url,options)=>{
        calls.push({url,options});
        return new Response(JSON.stringify({scenes:[{title:'도입',direction:'제품'},{title:'마무리',direction:'안내'}],usedReferencePhoto:true}));
      }});
    return m.exports;
  };
  const brief={topic:'제품',duration:'15초',objective:'소개',outline:'',strengths:'',promotion:''};
  const photo=new Blob(['test'],{type:'image/png'});
  const api=load('youtubeStoryboardApi');
  const large=new Blob([new Uint8Array(8_000_000)],{type:'image/jpeg'});
  const result=await api.suggestYouTubeStoryboard(brief,[photo,large,photo]);
  assert.equal(result.scenes.length,2);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'/api/ax/projects/42/youtube/storyboard/suggest');
  assert.equal(calls[0].options.method,'POST');
  assert.equal(calls[0].options.headers.get('Authorization'),'Bearer test-token');
  assert.equal(calls[0].options.headers.get('Content-Type'),null);
  assert.equal(calls[0].options.body.get('brief'),JSON.stringify(brief));
  const uploaded=calls[0].options.body.getAll('referencePhoto');
  assert.equal(uploaded.length,3);
  assert.equal(uploaded[0].type,'image/png');
  assert.equal(uploaded[1].size,8_000_000);
  assert.equal(uploaded[2].type,'image/png');
  assert.deepEqual(unauthorized,[[200,'test-token']]);
  await assert.rejects(api.suggestYouTubeStoryboard(brief,[photo,photo,photo,photo]),/최대 3장/);
  await assert.rejects(api.suggestYouTubeStoryboard(brief,[new Blob([new Uint8Array(8_000_001)],{type:'image/png'})]),/8MB/);
  await assert.rejects(api.suggestYouTubeStoryboard(brief,[new Blob(['x'],{type:'image/webp'})]),/JPG\/PNG/);
  assert.equal(calls.length,1,'invalid photos must not trigger AI calls');
  await api.suggestYouTubeStoryboard(brief);
  assert.equal(calls[1].options.body.getAll('referencePhoto').length,0);
});
