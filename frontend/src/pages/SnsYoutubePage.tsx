import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { getYouTubeStatus, startYouTubeOAuth, disconnectYouTube, uploadYouTubeVideo,
  type ActiveYouTubeUpload, type YouTubeUploaded, type YouTubeChannelStatus } from '../youtubeApi';
import { makeStoryScenes, extractFrames, showVideoTime, type VideoFrame, type YouTubeScene } from '../youtubeStoryboard';
import { klingScenePrompt, klingFullPrompt, type KlingAspect, type KlingClipSeconds } from '../klingPrompt';
import '../youtube-sns.css';

type View = 'connect'|'choose'|'video'|'story'|'scenes'|'coach'|'publish'|'success';
const viewList: View[] = ['connect','choose','video','story','scenes','coach','publish','success'];
const label: Record<View,string> = {
  connect:'채널 연결',choose:'영상 보유 여부',video:'영상·썸네일 준비',
  story:'구성안 만들기',scenes:'구성안 결과',coach:'AI 영상 제작 지원',
  publish:'결과 확인·게시',success:'게시 완료',
};
const stepIndex: Record<View,number> = {
  connect:0,choose:1,video:2,story:2,scenes:2,coach:2,publish:3,success:4,
};
const durations = ['1분 이내','1~3분','3~5분','5~10분','10~20분','직접 입력'];
const v = (o: Record<string,string|number|boolean>, key:string, fallback='') => String(o[key] ?? fallback);

export default function SnsYoutubePage() {
  const studio = useContext(StudioContext);
  const values = studio?.values || {};
  const first = v(values,'youtubeView','connect') as View;
  const [view,setView] = useState<View>(viewList.includes(first) ? first : 'connect');
  const [channel,setChannel] = useState<YouTubeChannelStatus>({connected:false});
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [video,setVideo] = useState<File|null>(null);
  const [videoSrc,setVideoSrc] = useState('');
  const [videoSeconds,setVideoSeconds] = useState(0);
  const [frames,setFrames] = useState<VideoFrame[]>([]);
  const [chosenFrame,setChosenFrame] = useState<number|null>(null);
  const [customThumbnail,setCustomThumbnail] = useState<File|null>(null);
  const [customThumbnailSrc,setCustomThumbnailSrc] = useState('');
  const [uploading,setUploading] = useState(false);
  const [progress,setProgress] = useState(0);
  const [published,setPublished] = useState<YouTubeUploaded|null>(null);
  const [klingCopied,setKlingCopied] = useState('');
  const active = useRef<ActiveYouTubeUpload|null>(null);
  const videoPicker = useRef<HTMLInputElement>(null);
  const thumbnailPicker = useRef<HTMLInputElement>(null);
  const brand = v(values,'brandName') || v(values,'projectName','브랜드');
  const product = v(values,'productName','상품');
  const topic = v(values,'youtubeTopic',v(values,'slogan',product + '의 이야기'));
  const length = v(values,'youtubeLength','1~3분');
  const objective = v(values,'youtubeObjective','상품 보기');
  const title = v(values,'youtubeTitle',topic + ' | ' + brand);
  const description = v(values,'youtubeDescription',
    (v(values,'projectDescription') || product + '을 소개합니다.') + '\n\n' + brand + '의 이야기를 확인해주세요.');
  const tagText = v(values,'youtubeTags',brand + ', ' + product);
  const privacy = v(values,'youtubePrivacy','private') as 'private'|'unlisted'|'public';
  const madeForKids = values.youtubeMadeForKids === true || values.youtubeMadeForKids === 'true';
  const klingAspect: KlingAspect = values.youtubeKlingAspect === '9:16' ? '9:16' : '16:9';
  const klingSeconds: KlingClipSeconds = values.youtubeKlingSeconds === '10' ? 10 : 5;
  const klingBrief = {
    brand, product, topic,
    audience: v(values,'targetCustomer'),
    differentiation: v(values,'differentiation'),
    style: v(values,'brandConcept',v(values,'brandSlogan',v(values,'slogan'))),
  };
  let scenes: YouTubeScene[] = [];
  try { const saved = JSON.parse(v(values,'youtubeScenes','[]')) as unknown;
    if (Array.isArray(saved)) scenes = saved as YouTubeScene[]; } catch { /* 새 구성안 생성 */ }

  useEffect(() => {
    let alive = true;
    void getYouTubeStatus().then(status => { if (alive) setChannel(status); })
      .catch(e => { if (alive) setError(e instanceof Error ? e.message : '채널을 확인하지 못했어요.'); })
      .finally(() => { if (alive) setLoading(false); });
    const status = new URLSearchParams(window.location.search).get('youtube');
    if (status === 'connected') setView('connect');
    if (status === 'cancelled') setError('Google 채널 연결을 취소했어요.');
    if (status) window.history.replaceState({},'',window.location.pathname);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!video) { setVideoSrc(''); return; }
    let alive = true;
    const url = URL.createObjectURL(video);
    setVideoSrc(url); setFrames([]); setChosenFrame(null); setVideoSeconds(0);
    void extractFrames(video).then(data => {
      if (alive) setFrames(data);
      else data.forEach(frame => URL.revokeObjectURL(frame.url));
    }).catch(() => { /* 프레임 추출이 지원되지 않으면 직접 썸네일 등록 */ });
    return () => { alive = false; URL.revokeObjectURL(url); };
  }, [video]);
  useEffect(() => () => frames.forEach(frame => URL.revokeObjectURL(frame.url)), [frames]);
  useEffect(() => {
    if (!customThumbnail) { setCustomThumbnailSrc(''); return; }
    const url = URL.createObjectURL(customThumbnail);
    setCustomThumbnailSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [customThumbnail]);

  const set = (key:string, data:string|boolean) => studio?.setValue(key,data);
  const transition = async (next:View, changes:Record<string,string>={}) => {
    if (!studio || busy) return;
    setBusy(true); setError('');
    try {
      await saveAxDraft('sns_youtube',projectValues({
        ...studio.values,...changes,snsChannel:'유튜브',youtubeView:next,
      }));
      set('youtubeView',next);
      for (const [key,data] of Object.entries(changes)) set(key,data);
      setView(next);
    } catch (e) { setError(e instanceof Error ? e.message : '작업을 저장하지 못했어요.'); }
    finally { setBusy(false); }
  };
  const previous = () => {
    const back:Record<View,View> = {
      connect:'connect',choose:'connect',video:'choose',story:'choose',
      scenes:'story',coach:'scenes',
      publish:v(values,'youtubeHasVideo')==='true' ? 'video':'coach',
      success:'publish',
    };
    if (view === 'connect') studio?.navigate('sns_channel');
    else void transition(back[view]);
  };
  const nextButton = (text:string,go:()=>void,disabled=false) =>
    <footer className="ax-yt-actions">
      <button type="button" className="ax-yt-ghost" onClick={previous} disabled={busy}>← 이전 단계</button>
      <button type="button" className="ax-yt-primary" onClick={go} disabled={disabled||busy}>
        {busy ? '저장 중...' : text}
      </button>
    </footer>;
  const header = (titleText:string,intro:string) =>
    <header className="ax-yt-heading">
      <span>홍보 및 SNS · {label[view]}</span>
      <h1>{titleText}</h1><p>{intro}</p>
    </header>;

  const chooseVideo = (file?:File) => {
    if (!file) return;
    if (file.size > 2_000_000_000 || (!file.type.startsWith('video/') && !/\.(mp4|mov|webm)$/i.test(file.name))) {
      setError('2GB 이하의 영상 파일(MP4, MOV 등)을 선택해주세요.'); return;
    }
    setVideo(file);setError('');
  };
  const chooseThumbnail = (file?:File) => {
    if (!file) return;
    if (file.size > 2_000_000 || !['image/png','image/jpeg'].includes(file.type)) {
      setError('썸네일은 2MB 이하 JPG·PNG 파일이어야 해요.');return;
    }
    setCustomThumbnail(file);setChosenFrame(null);setError('');
  };
  const preview = <div className="ax-yt-video-frame">
    {videoSrc ? <video src={videoSrc} controls onLoadedMetadata={event =>
        setVideoSeconds(event.currentTarget.duration)} />
      : <div className="ax-yt-video-empty"><span>▷</span><p>영상 파일을 선택해주세요</p></div>}
  </div>;
  const videoChooseButton = (text='영상 파일 선택') =>
    <button type="button" className="ax-yt-secondary" onClick={()=>videoPicker.current?.click()}>{text}</button>;
  const thumbnail = customThumbnailSrc || (chosenFrame!==null ? frames[chosenFrame]?.url : undefined);

  const connect = async () => {
    if (busy) return;
    setBusy(true);setError('');
    try { const result = await startYouTubeOAuth();window.location.assign(result.authorizationUrl); }
    catch (e) { setError(e instanceof Error ? e.message : 'Google 로그인을 시작할 수 없습니다.');setBusy(false); }
  };
  const unlink = async () => {
    if (busy) return;
    setBusy(true);setError('');
    try { await disconnectYouTube();setChannel({connected:false}); }
    catch (e) { setError(e instanceof Error ? e.message : '연결 해제에 실패했어요.'); }
    finally { setBusy(false); }
  };
  const build = () => {
    if (!topic.trim()) { setError('영상 주제를 입력해주세요.');return; }
    const data = makeStoryScenes(product,brand,topic,objective,length);
    void transition('scenes',{youtubeScenes:JSON.stringify(data)});
  };
  const sendScenes = async () => {
    if (!studio?.chat?.ready || busy) { setError('AX 코치 연결을 확인해주세요.');return; }
    if (!scenes.length) {setError('구성안이 없습니다.');return;}
    setBusy(true);setError('');
    const prompt = '이 유튜브 구성안을 바탕으로 영상 제작에 사용할 장면별 촬영/편집 프롬프트, 자막, 내레이션을 제안해 주세요.\n' +
      scenes.map((scene,index) => (index+1)+'. '+scene.title+' ('+scene.time+'): '+scene.direction).join('\n');
    const sent = await studio.chat.send(prompt,'sns_youtube','유튜브 영상 구성안',{ ...values,youtubeScenes:JSON.stringify(scenes) });
    setBusy(false);
    if (sent) void transition('coach');
    else setError('코치 답변을 받지 못했어요. 대화 연결 상태를 확인해주세요.');
  };
  const copyKling = async (content: string, name: string) => {
    setError(''); setKlingCopied('');
    try {
      await navigator.clipboard.writeText(content);
      setKlingCopied(name);
    } catch {
      setError('클립보드 복사에 실패했어요. 브라우저의 복사 권한을 확인해주세요.');
    }
  };

  const upload = () => {
    if (!channel.connected) {setError('게시하려면 실제 유튜브 채널을 연결해야 해요.');return;}
    if (!video) {setError('업로드할 영상 파일을 선택해주세요.');return;}
    if (!title.trim()||title.length>100||!description.trim()||new TextEncoder().encode(description).length>5000) {
      setError('제목은 1~100자, 설명은 5,000바이트 이하로 입력해주세요.');return;
    }
    const tags=tagText.split(',').map(x=>x.trim()).filter(Boolean);
    if (tags.length>15) {setError('태그는 최대 15개까지 등록할 수 있어요.');return;}
    setUploading(true);setProgress(0);setError('');
    const current=uploadYouTubeVideo({ video,title,description,tags,privacy,madeForKids,
      thumbnail:customThumbnail || (chosenFrame!==null ? frames[chosenFrame]?.file : undefined) },
      pct=>setProgress(pct));
    active.current=current;
    void current.promise.then(async record=>{
      setPublished(record);
      setChannel(old=>({...old,lastVideoUrl:record.videoUrl}));
      try {
        await saveAxDraft('sns_youtube',projectValues({...studio?.values,youtubeView:'success',
          youtubeVideoUrl:record.videoUrl,youtubeTitle:title,youtubeDescription:description,
          youtubeTags:tagText,youtubePrivacy:privacy,p3:'완료'}));
        set('youtubeVideoUrl',record.videoUrl);set('youtubeView','success');set('p3','완료');
      } catch {
        setError('유튜브 게시에는 성공했지만 AX Studio 완료 기록 저장에 실패했어요. 영상 주소를 보관해주세요.');
      }
      setView('success');
    }).catch(e=>setError(e instanceof Error?e.message:'유튜브 게시에 실패했어요.'))
      .finally(()=>{setUploading(false);active.current=null;});
  };

  return <DesignNode className="ax-c617493620" data-name="5단계 유튜브 · 신규 Figma 흐름">
    <DesignNode className="ax-6540ca6d95" data-name="Workspace">
      <DesignNode className="ax-ae02c86c7b" data-name="Main workspace">
        <DesignNode className="ax-b8d0d3aabf" data-name="Task content">
          <section className="ax-yt-screen">
            <div className="ax-yt-substeps" aria-label="유튜브 영상 준비 진행">
              {['채널 연결','영상 보유 여부','영상 준비','결과 확인·게시'].map((name,i)=>
                <span key={name} className={i<stepIndex[view]?'done':i===stepIndex[view]?'active':''}>
                  {i<stepIndex[view]?'✓':i+1} {name}
                </span>)}
            </div>

            {view==='connect'&&<>
              {header(channel.connected?'채널이 연결됐어요':'유튜브 채널을 연결해 주세요',
                channel.connected?'이 채널을 통해 영상을 게시할 수 있어요.':'Google 계정을 연결하면 실제 게시할 채널을 확인할 수 있어요.')}
              <div className="ax-yt-card ax-yt-connect">
                <span className="ax-yt-youtube-logo">▶</span>
                <div><h2>유튜브 채널</h2>
                  {loading?<p>채널 연결 상태를 확인하고 있어요...</p>:
                    channel.connected?<><strong>{channel.channelTitle}</strong>
                      <p>{channel.channelHandle||channel.channelId} · ✓ 연결됨</p>
                      <button type="button" className="ax-yt-link" onClick={()=>{void unlink();}}>연결 해제</button>
                    </>:<><p>Google로 로그인한 후 유튜브 채널 접근을 승인해주세요.</p>
                      <button type="button" className="ax-yt-primary" disabled={busy} onClick={()=>{void connect();}}>
                        Google로 로그인
                      </button></>}
                </div>
              </div>
              <div className="ax-yt-note"><strong>{channel.connected?'연결한 채널로 할 수 있는 일':'유튜브 채널이 필요해요'}</strong>
                <p>{channel.connected?'영상·썸네일·제목을 준비해 채널에 직접 게시할 수 있어요.':
                  '아직 채널이 없어도 구성안까지 준비할 수 있어요. 단, 게시 전에는 채널 연결이 필요해요.'}</p>
              </div>
              {nextButton(channel.connected?'영상 준비 시작하기 →':'연결 없이 기획만 진행 →',
                ()=>{void transition('choose');},loading)}
            </>}

            {view==='choose'&&<>
              {header('올릴 영상이 이미 있나요?','있으면 영상 파일을 준비하고, 없으면 구성안부터 함께 만들어요.')}
              <div className="ax-yt-two-cols">
                <button type="button" className="ax-yt-choice" onClick={()=>{
                  void transition('video',{youtubeHasVideo:'true'});}}>
                  <span className="ax-yt-choice-icon">▣</span><strong>영상이 있어요</strong>
                  <p>영상 파일, 썸네일, 제목과 설명을 준비해요.</p>
                  <small>영상 파일 → 썸네일 → 업로드</small>
                </button>
                <button type="button" className="ax-yt-choice" onClick={()=>{
                  void transition('story',{youtubeHasVideo:'false'});}}>
                  <span className="ax-yt-choice-icon">✦</span><strong>영상이 아직 없어요</strong>
                  <p>구성안을 만들고 AX 코치와 영상 제작을 준비해요.</p>
                  <small>구성안 → AX 코치 → 완성 영상 파일</small>
                </button>
              </div>
              <div className="ax-yt-note"><strong>영상 제작 지원 안내</strong>
                <p>AX 코치는 장면 구성과 영상 제작 프롬프트를 제안합니다. 실제 MP4 자동 생성은 별도 영상 생성 API 연결 후 제공됩니다.</p>
              </div>
              {nextButton('먼저 영상 보유 여부를 선택해 주세요',()=>{},true)}
            </>}

            {view==='video'&&<>
              {header('영상과 썸네일을 준비해요','영상에서 장면 3개를 자동 추출하거나 썸네일 이미지를 직접 올려 주세요.')}
              <div className="ax-yt-two-cols">
                <div className="ax-yt-card"><h2>영상 파일</h2>{preview}
                  <p className="ax-yt-file">{video?.name||'선택한 영상이 없습니다.'}
                    <small>{video? (video.size/1024/1024).toFixed(1)+' MB'+
                      (videoSeconds?' · '+showVideoTime(videoSeconds):''):'MP4·MOV 등 최대 2GB'}</small></p>
                  {videoChooseButton(video?'영상 바꾸기':'영상 파일 선택')}
                </div>
                <div className="ax-yt-card"><h2>썸네일 미리보기</h2>
                  <div className="ax-yt-frames">{frames.map((frame,i)=>
                    <button type="button" key={frame.url} className={chosenFrame===i&&!customThumbnail?'selected':''}
                      onClick={()=>{setChosenFrame(i);setCustomThumbnail(null);}}>
                      <img src={frame.url} alt={'영상 '+showVideoTime(frame.seconds)+' 장면'}/>
                      <small>{showVideoTime(frame.seconds)}</small>
                    </button>)}</div>
                  {customThumbnailSrc&&<img className="ax-yt-custom-thumb" src={customThumbnailSrc} alt="직접 등록한 썸네일"/>}
                  {!frames.length&&!customThumbnail&&<p className="ax-yt-muted">영상을 선택하면 장면 후보가 표시돼요.</p>}
                  <button type="button" className="ax-yt-secondary" onClick={()=>thumbnailPicker.current?.click()}>
                    썸네일 직접 올리기
                  </button>
                  <p className="ax-yt-muted">프레임 후보는 AI 분석이 아닌 영상 장면 자동 추출입니다. JPG·PNG, 2MB 이하.</p>
                </div>
              </div>
              {nextButton('제목·설명 정하기 →',()=>{void transition('publish');},!video)}
            </>}

            {view==='story'&&<>
              {header('어떤 영상을 만들지 정해요','영상의 주제, 길이와 목표를 정하면 장면별 구성안 초안을 작성해요.')}
              <div className="ax-yt-two-cols">
                <div className="ax-yt-card ax-yt-form"><label>영상 주제 <small>{topic.length}/100</small>
                  <input maxLength={100} value={topic} onChange={e=>set('youtubeTopic',e.target.value)}/></label>
                  <label>영상 길이</label>
                  <div className="ax-yt-pills">{durations.map(option=>
                    <button type="button" key={option} className={length===option?'selected':''}
                      onClick={()=>set('youtubeLength',option)}>{option}</button>)}</div>
                  {length==='직접 입력'&&<label>영상 길이 (분)
                    <input type="number" min={1} max={60} value={v(values,'youtubeMinutes','2')}
                      onChange={e=>set('youtubeMinutes',e.target.value)}/></label>}
                  <label>마지막 장면의 목표</label>
                  <div className="ax-yt-pills">{['댓글 참여','상품 보기','구독 유도'].map(goal=>
                    <button type="button" key={goal} className={objective===goal?'selected':''}
                      onClick={()=>set('youtubeObjective',goal)}>{goal}</button>)}</div>
                </div>
                <div className="ax-yt-card ax-yt-empty">
                  <h2>구성안 미리보기</h2><span>☷</span>
                  <p>구성안 만들기를 누르면 장면별 순서와 내용을 확인할 수 있어요.</p>
                </div>
              </div>
              {nextButton('구성안 만들기 →',build,!topic.trim())}
            </>}

            {view==='scenes'&&<>
              {header('이 구성으로 영상을 만들어 볼까요?','총 5장면의 기본 구성안이에요. 장면 설명을 자유롭게 수정할 수 있어요.')}
              <div className="ax-yt-card ax-yt-scenes">{scenes.map((scene,i)=>
                <div className="ax-yt-scene" key={i}><b>{i+1}</b><div>
                  <header><strong>{scene.title}</strong><small>{scene.time}</small></header>
                  <textarea rows={2} aria-label={scene.title+' 연출 설명'} value={scene.direction}
                    onChange={e=>set('youtubeScenes',JSON.stringify(scenes.map((x,j)=>
                      j===i?{...x,direction:e.target.value}:x)))}/>
                </div></div>)}</div>
              <div className="ax-yt-note">구성안은 상품 정보를 이용해 만든 기본 초안입니다. 오른쪽 AX 코치에게 대화형 보완을 요청할 수 있어요.</div>
              <footer className="ax-yt-actions">
                <button type="button" className="ax-yt-ghost" onClick={previous} disabled={busy}>← 이전 단계</button>
                <div className="ax-yt-inline-buttons">
                  <button type="button" className="ax-yt-secondary" onClick={()=>{void transition('coach');}}
                    disabled={!scenes.length||busy}>Kling 4.0 프롬프트 준비 →</button>
                  <button type="button" className="ax-yt-primary" onClick={()=>{void sendScenes();}}
                    disabled={!scenes.length||busy}>AX 코치에게 구성안 전달 →</button>
                </div>
              </footer>
            </>}

            {view==='coach'&&<>
              {header('Kling 4.0으로 홍보 영상을 준비해요',
                '1~4단계에서 작성한 브랜드·제품 정보를 사용해 장면별 생성 프롬프트를 만들어요. 학교 멀티 AI에서 영상을 제작한 뒤 파일을 가져오세요.')}
              <div className="ax-yt-two-cols ax-yt-kling-cols">
                <div className="ax-yt-card">
                  <h2>프로젝트 영상 구성안</h2>
                  {scenes.map((scene,i)=>
                    <div className="ax-yt-scene-summary" key={i}><b>{i+1}</b>
                      <strong>{scene.title}</strong><small>{scene.time}</small></div>)}
                  <p className="ax-yt-muted">총 {scenes.length}개 장면입니다. 여러 클립을 하나로 합치는 기능은 아직 제공되지 않습니다.</p>
                  <div className="ax-yt-note">
                    <strong>학교 멀티 AI 사용 순서</strong>
                    ① 학교 서비스에서 Kling 4.0 선택 (표시 모델 ID: <code>kling/v4</code>)<br/>
                    ② 아래 장면별 프롬프트 복사 후 생성<br/>
                    ③ 결과 MP4 파일을 내려받아 이 화면에 등록
                  </div>
                </div>
                <div className="ax-yt-card ax-yt-kling-panel">
                  <h2>Kling 4.0 프롬프트</h2>
                  <p className="ax-yt-muted">현재는 학교 서비스에 직접 붙여넣는 방식이에요. API 자동 호출은 학교의 발급 키·API 문서 확인 후 연결할 수 있어요.</p>
                  <div className="ax-yt-form-row">
                    <label>영상 비율
                      <select value={klingAspect} onChange={e=>set('youtubeKlingAspect',e.target.value)}>
                        <option value="16:9">16:9 · 유튜브 가로형</option>
                        <option value="9:16">9:16 · 쇼츠 세로형</option>
                      </select>
                    </label>
                    <label>클립 길이
                      <select value={klingSeconds} onChange={e=>set('youtubeKlingSeconds',e.target.value)}>
                        <option value="5">5초</option><option value="10">10초</option>
                      </select>
                    </label>
                  </div>
                  <div className="ax-yt-kling-prompts">
                    {scenes.map((scene,i)=>
                      <div className="ax-yt-kling-prompt" key={i}>
                        <div><strong>{i+1}. {scene.title}</strong>
                          <small>{klingSeconds}초 · {klingAspect}</small></div>
                        <button type="button" className="ax-yt-secondary"
                          onClick={()=>{void copyKling(klingScenePrompt(scene,i,scenes.length,klingBrief,klingAspect,klingSeconds),'scene-'+i);}}>
                          {klingCopied==='scene-'+i?'✓ 복사됨':'프롬프트 복사'}
                        </button>
                      </div>)}
                  </div>
                  <button type="button" className="ax-yt-secondary" disabled={!scenes.length}
                    onClick={()=>{void copyKling(klingFullPrompt(scenes,klingBrief,klingAspect,klingSeconds),'all');}}>
                    {klingCopied==='all'?'✓ 전체 복사됨':'5개 장면 프롬프트 전체 복사'}
                  </button>
                  <div className="ax-yt-note">
                    <strong>완성된 영상 가져오기</strong>
                    {preview}
                    {videoChooseButton(video?'영상 파일 교체':'학교에서 생성한 영상 선택')}
                    <p className="ax-yt-muted">선택한 파일은 기존 YouTube 업로드 절차로 이동할 수 있어요.</p>
                  </div>
                </div>
              </div>
              {nextButton('이 영상으로 업로드하기 →',()=>{void transition('publish');},!video)}
            </>}

            {view==='publish'&&<>
              {header('제목과 설명을 확인해요','브랜드를 바탕으로 채운 초안을 수정하고 실제 YouTube 채널에 게시할 수 있어요.')}
              <div className="ax-yt-two-cols ax-yt-publish-cols">
                <div className="ax-yt-card ax-yt-form"><h2>영상 정보</h2>
                  <label>제목 <small>{title.length}/100</small><input value={title} maxLength={100}
                    onChange={e=>set('youtubeTitle',e.target.value)}/></label>
                  <label>설명 <small>{new TextEncoder().encode(description).length}/5,000바이트</small>
                    <textarea rows={4} value={description} onChange={e=>set('youtubeDescription',e.target.value)}/></label>
                  <button type="button" className="ax-yt-link" onClick={()=>{
                    set('youtubeTitle',topic+' | '+brand);
                    set('youtubeDescription',(v(values,'projectDescription')||product+' 소개 영상입니다.')+
                      '\n\n'+brand+'에서 준비한 새로운 소식입니다.');
                  }}>브랜드 정보로 초안 다시 작성</button>
                  <label>태그 <small>{tagText.split(',').filter(Boolean).length}/15</small><input
                    value={tagText} placeholder="브랜드명, 제품명, 상품 특징"
                    onChange={e=>set('youtubeTags',e.target.value)}/></label>
                  <h2>공개 설정</h2>
                  <div className="ax-yt-form-row">
                    <label>공개 범위<select value={privacy} onChange={e=>set('youtubePrivacy',e.target.value)}>
                      <option value="private">비공개</option><option value="unlisted">일부 공개</option>
                      <option value="public">공개</option>
                    </select></label>
                    <label>시청자층<select value={madeForKids?'true':'false'}
                      onChange={e=>set('youtubeMadeForKids',e.target.value==='true')}>
                      <option value="false">아동용 아님</option><option value="true">아동용</option>
                    </select></label>
                  </div>
                </div>
                <div className="ax-yt-card"><h2>영상 미리보기</h2>
                  {preview}<p className="ax-yt-muted">{video?.name||'영상 파일을 선택해야 게시할 수 있어요.'}</p>
                  <h2>썸네일</h2>
                  {thumbnail?<img className="ax-yt-final-thumb" src={thumbnail} alt="게시할 썸네일"/>:
                    <div className="ax-yt-muted">선택한 썸네일 없음 (기본 프레임 사용)</div>}
                  <div className="ax-yt-inline-buttons">
                    {videoChooseButton(video?'영상 바꾸기':'영상 선택')}
                    <button type="button" className="ax-yt-secondary" onClick={()=>thumbnailPicker.current?.click()}>
                      썸네일 선택</button>
                  </div>
                  <p className="ax-yt-muted">{channel.connected?'연결된 채널: '+channel.channelTitle:
                    '채널이 아직 연결되지 않았어요.'}</p>
                  <p className="ax-yt-muted">예약 게시와 재생목록 설정은 추후 제공됩니다.</p>
                </div>
              </div>
              <footer className="ax-yt-actions"><button type="button" className="ax-yt-ghost" onClick={previous}>
                ← 이전 단계</button><div className="ax-yt-inline-buttons">
                <button type="button" className="ax-yt-secondary" onClick={()=>{
                  void saveAxDraft('sns_youtube',projectValues({...studio?.values,youtubeView:'publish'}))
                    .then(()=>studio?.notice('입력 내용을 저장했어요.'))
                    .catch(e=>setError(e instanceof Error?e.message:'임시저장 실패'));
                }}>입력 내용 저장</button>
                <button type="button" className="ax-yt-primary" disabled={!video||uploading||busy}
                  onClick={channel.connected?upload:()=>{void transition('connect');}}>
                  {channel.connected?'지금 유튜브에 업로드 →':'채널 연결 후 업로드 →'}</button></div></footer>
            </>}

            {view==='success'&&<>
              {header('유튜브에 업로드했어요','실제 YouTube에서 영상 ID가 발급됐어요. 영상 처리가 완료되면 화질이 높아질 수 있어요.')}
              <div className="ax-yt-card ax-yt-success"><span>✓</span><h2>영상 업로드 완료</h2>
                <p>{published?.warning||'유튜브에서 영상 처리를 진행하고 있어요.'}</p>
                {(published?.videoUrl||channel.lastVideoUrl)&&<a className="ax-yt-primary"
                  href={published?.videoUrl||channel.lastVideoUrl} target="_blank" rel="noreferrer">
                  유튜브에서 영상 보기 ↗</a>}
              </div>
              {nextButton('프로젝트 홈으로 →',()=>studio?.navigate('home'))}
            </>}

            {error&&<p className="ax-yt-error" role="alert">{error}</p>}
            <input type="file" hidden ref={videoPicker} accept="video/mp4,video/quicktime,video/*"
              onChange={e=>{chooseVideo(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
            <input type="file" hidden ref={thumbnailPicker} accept="image/jpeg,image/png"
              onChange={e=>{chooseThumbnail(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
          </section>
        </DesignNode>
      </DesignNode>
      <DesignNode className="ax-d4f1713e3e" data-name="AI panel outer spacing">
        <AXCoachPanel variant="sns_preview" />
      </DesignNode>
    </DesignNode>
    <WorkspaceSidebar />
    <ProjectHeader variant="sns_preview" />
    {uploading&&createPortal(<div className="ax-yt-modal-backdrop">
      <section className="ax-yt-modal" role="alertdialog" aria-modal="true" aria-label="유튜브 업로드 중">
        <h2>유튜브에 업로드하는 중이에요</h2>
        <p>{progress<100?'AX Studio 서버에 영상 파일을 전송하고 있어요.':
          '서버에 파일 전송을 마쳤어요. YouTube API 업로드 결과를 기다리고 있어요.'}</p>
        <div className="ax-yt-upload-track"><span style={{width:progress+'%'}}/></div>
        <small>{progress<100?'서버 전송 '+progress+'%':'YouTube 처리 중…'}</small>
        <p>완료 확인 전까지 이 화면을 닫지 마세요.</p>
        <button type="button" className="ax-yt-ghost" onClick={()=>active.current?.abort()}>
          전송 중단</button>
      </section>
    </div>,document.body)}
  </DesignNode>;
}
