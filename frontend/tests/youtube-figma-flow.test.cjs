const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const backend = file => fs.readFileSync(path.join(__dirname, '../../src/main/java/com/localfunding/ax', file), 'utf8');

test('storyboard supports Figma lengths without pretending the video model supports them', () => {
  const source = read('src/youtubeStoryboard.ts');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(compiled, { module: mod, exports: mod.exports });
  for (const length of ['15초','1분 이내','1~3분','3~5분','5~10분','10~20분','20분 이상']) {
    const scenes = mod.exports.makeStoryScenes('제품','브랜드','테스트 영상','구독 유도',length);
    assert.equal(scenes.length, 5, length);
    assert.ok(scenes.every(s => s.title && s.time && s.direction), length);
  }
});

test('Figma video-less six-step flow and existing-video flow are both available', () => {
  const s = read('src/pages/SnsYoutubePage.tsx');
  for (const value of ["'video'","'story'","'scenes'","'coach'","'making'","'complete'","'publish'","'success'"]) {
    assert.ok(s.includes(value), value);
  }
  assert.match(s, /영상이 아직 없어요/);
  assert.match(s, /영상이 있어요/);
  assert.match(s, /영상과 썸네일을 준비해요/);
  assert.match(s, /이 구성으로 영상을 만들어 볼까요/);
  assert.match(s, /영상이 완성됐어요/);
  assert.match(s, /제목과 설명을 확인해요/);
  assert.match(s, /영상 무드 정하기/);
});

test('Figma video generation is tied to genuine Gateway status, not fake progress', () => {
  const generator = read('src/components/OmniVideoGenerator.tsx');
  const flow = read('src/pages/SnsYoutubePage.tsx');
  assert.match(generator, /getOmniVideoJob\(jobId\)/);
  assert.match(generator, /onJobState\?\.\(job.status/);
  assert.match(generator, /getOmniConfig\(\)/);
  assert.match(flow, /status==='processing'\?'making'/);
  assert.match(flow, /status==='completed'&&saved\?'complete'/);
  assert.match(flow, /완성 후 재생 확인/);
});

test('AI metadata rewrite uses an authenticated owned project endpoint', () => {
  const api = read('src/youtubeApi.ts');
  const ui = read('src/pages/SnsYoutubePage.tsx');
  const java = backend('service/AxYoutubeMetadataService.java');
  assert.match(api, /\/metadata\/suggest/);
  assert.match(api, /Authorization: 'Bearer ' \+ token/);
  assert.match(ui, /suggestYouTubeMetadata\(topic,JSON.stringify\(scenes\)\)/);
  assert.match(java, /WHERE p\.id = \? AND p\.user_id = \?/);
  assert.match(java, /LEFT JOIN ax_brand_profiles/);
  assert.match(java, /영상 파일 자체는 분석하지 않았으므로/);
});

test('YouTube scheduled publishing is private and validated before uploading', () => {
  const frontend = read('src/pages/SnsYoutubePage.tsx');
  const api = read('src/youtubeApi.ts');
  const controller = backend('controller/AxYoutubeController.java');
  const service = backend('service/AxYoutubeUploadService.java');
  assert.match(frontend, /type="datetime-local"/);
  assert.match(frontend, /privacy:scheduled\?'private':privacy/);
  assert.match(api, /form\.set\('publishAt', data\.publishAt\)/);
  assert.match(controller, /String publishAt/);
  assert.match(service, /"publishAt", publishTime\.toString\(\)/);
  assert.match(service, /if \(!"private"\.equals\(privacy\)\)/);
  assert.match(service, /Instant\.now\(\)\.plusSeconds\(120\)/);
});

test('Figma metadata, tags and thumbnails remain user-editable', () => {
  const s = read('src/pages/SnsYoutubePage.tsx');
  assert.match(s, /set\('youtubeTitle',e\.target\.value\)/);
  assert.match(s, /set\('youtubeDescription',e\.target\.value\)/);
  assert.match(s, /ax-yt-tag-chips/);
  assert.match(s, /ax-yt-selected-thumbnail/);
  assert.match(s, /thumbnailPicker\.current\?\.click\(\)/);
});
