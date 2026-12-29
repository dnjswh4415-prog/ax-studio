import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DesignNode, StudioContext } from '../interaction';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { ProjectHeader } from '../components/ProjectHeader';
import { AXCoachPanel } from '../components/AXCoachPanel';
import { saveAxDraft } from '../draftApi';
import { projectValues } from '../fields';
import { applyStageConfirmation } from '../workflowEdits';
import { getYouTubeStatus, startYouTubeOAuth, disconnectYouTube, uploadYouTubeVideo, suggestYouTubeMetadata,
  type ActiveYouTubeUpload, type YouTubeUploaded, type YouTubeChannelStatus } from '../youtubeApi';
import { manualStoryScenes, timeStoryboard, extractFrames, showVideoTime, normalizePlannedLength, plannedLengths, type VideoFrame, type YouTubeScene } from '../youtubeStoryboard';
import { suggestYouTubeStoryboard, validateStoryboardPhotos, MAX_STORYBOARD_PHOTOS } from '../youtubeStoryboardApi';
import OmniVideoGenerator from '../components/OmniVideoGenerator';
import '../youtube-sns.css';

type View = 'connect'|'choose'|'video'|'story'|'scenes'|'coach'|'making'|'complete'|'publish'|'success';
const viewList: View[] = ['connect','choose','video','story','scenes','coach','making','complete','publish','success'];
const stepIndex: Record<View,number> = {
  connect:0,choose:1,video:2,story:2,scenes:2,coach:2,making:2,complete:2,publish:3,success:4,
};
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
  const [scheduled,setScheduled] = useState(false);
  const [scheduleAt,setScheduleAt] = useState('');
  const [youtubeJobStatus,setYoutubeJobStatus] = useState<'processing'|'completed'|'failed'|null>(null);
  const [youtubeVideoSaved,setYoutubeVideoSaved] = useState(false);
  const [frames,setFrames] = useState<VideoFrame[]>([]);
  const [chosenFrame,setChosenFrame] = useState<number|null>(null);
  const [customThumbnail,setCustomThumbnail] = useState<File|null>(null);
  const [customThumbnailSrc,setCustomThumbnailSrc] = useState('');
  const [uploading,setUploading] = useState(false);
  const [rewriting,setRewriting] = useState(false);
  const [suggestingScenes,setSuggestingScenes] = useState(false);
  const [reviewingScenes,setReviewingScenes]=useState(false);
  const [reviewNotice,setReviewNotice]=useState('');
  const [storyboardPhotos,setStoryboardPhotos] = useState<File[]>([]);
  const [progress,setProgress] = useState(0);
  const [published,setPublished] = useState<YouTubeUploaded|null>(null);
  const active = useRef<ActiveYouTubeUpload|null>(null);
  const videoPicker = useRef<HTMLInputElement>(null);
  const thumbnailPicker = useRef<HTMLInputElement>(null);
  const brand = v(values,'brandName') || v(values,'projectName','브랜드');
  const product = v(values,'productName','상품');
  const topic = v(values,'youtubeTopic',v(values,'slogan',product + '의 이야기'));
  const length = normalizePlannedLength(v(values,'youtubePlannedLength','15초'));
  const objective = v(values,'youtubeObjective','상품 보기');
  const outline = v(values,'youtubeOutline');
  const strengths = v(values,'youtubeStrengths',v(values,'differentiation'));
  const promotion = v(values,'youtubePromotion');
  const title = v(values,'youtubeTitle',topic + ' | ' + brand);
  const description = v(values,'youtubeDescription',
    (v(values,'projectDescription') || product + '을 소개합니다.') + '\n\n' + brand + '의 이야기를 확인해주세요.');
  const tagText = v(values,'youtubeTags',brand + ', ' + product);
  const privacy = v(values,'youtubePrivacy','private') as 'private'|'unlisted'|'public';
  const madeForKids = values.youtubeMadeForKids === true || values.youtubeMadeForKids === 'true';
  let scenes: YouTubeScene[] = [];
  try { const saved = JSON.parse(v(values,'youtubeScenes','[]')) as unknown;
    if (Array.isArray(saved)) scenes = saved as YouTubeScene[]; } catch { /* 새 구성안 생성 */ }

  const oauthResult = useRef(new URLSearchParams(window.location.search).get('youtube'));
  useEffect(() => {
    let alive = true;
    const result = oauthResult.current;
    void getYouTubeStatus().then(async status => {
      if (!alive) return;
      setChannel(status);
      if (result === 'connected') {
        if (!status.connected) {
          setView('connect');
          setError('채널 연결을 확인하지 못했어요. 다시 연결해주세요.');
          return;
        }
        // Do not advance based solely on the URL; confirm the project's connection.
        await saveAxDraft('sns_youtube',projectValues({...values,snsChannel:'유튜브',youtubeView:'choose'}));
        if (!alive) return;
        studio?.setValue('youtubeView','choose');
        setView('choose');
      } else if (result === 'cancelled') {
        setView('connect');
        setError('Google 채널 연결을 취소했어요.');
      }
    }).catch(e => { if (alive) { if (result) setView('connect'); setError(e instanceof Error ? e.message : '채널을 확인하지 못했어요.'); } })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        if (result) window.history.replaceState({},'',window.location.pathname);
      });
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
      scenes:'story',coach:'scenes',making:'coach',complete:'coach',
      publish:v(values,'youtubeHasVideo')==='true' ? 'video':'complete',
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
    try {
      await saveAxDraft('sns_youtube',projectValues({...values,snsChannel:'유튜브',youtubeView:'connect'}));
      const result = await startYouTubeOAuth();
      window.location.assign(result.authorizationUrl);
    }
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
    const titles = outline.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
    if (titles.length===1 || titles.length>6) {
      setError('장면 순서는 2~6개를 입력하거나 비워주세요.'); return;
    }
    const data = manualStoryScenes(outline,product,topic,objective,length,strengths,promotion);
    void transition('scenes',{youtubeScenes:JSON.stringify(data)});
  };
  const recommendScenes = async () => {
    if (!topic.trim() || suggestingScenes || busy) return;
    setSuggestingScenes(true); setError('');
    try {
      const suggestion = await suggestYouTubeStoryboard({
        topic,duration:length,objective,outline,strengths,promotion,
      },storyboardPhotos);
      const timed = timeStoryboard(suggestion.scenes,length);
      await transition('scenes',{
        youtubeScenes:JSON.stringify(timed),
        youtubeOutline:timed.map(scene=>scene.title).join('\n'),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'AI 구성안을 추천하지 못했어요. 직접 작성할 수 있어요.');
    } finally { setSuggestingScenes(false); }
  };
  const editScenes = (updated: YouTubeScene[]) => {
    const timed = timeStoryboard(updated,length);
    set('youtubeScenes',JSON.stringify(timed));
    set('youtubeOutline',timed.map(scene=>scene.title).join('\n'));
  };
  const reviewScenes = async () => {
    if (reviewingScenes || !scenes.length) return;
    if (!studio?.chat?.ready) {setReviewNotice('AX 코치 연결을 확인해주세요. 현재 구성안으로 바로 제작할 수도 있어요.');return;}
    setReviewingScenes(true);setReviewNotice('');
    studio.chat.setOpen(true);
    try {
      const prompt = '아래 유튜브 영상 구성안을 검토해주세요. 실제 상품의 이름·로고·색상·형태를 유지하고, 장면 간 연결과 시간 배분을 중심으로 수정할 점을 간단히 제안해주세요. 기존 구성안을 자동으로 변경하지 마세요.\n' +
        scenes.map((scene,index)=>(index+1)+'. '+scene.title+' ('+scene.time+'): '+scene.direction).join('\n');
      const ok=await studio.chat.send(prompt,'sns_youtube','유튜브 영상 구성안',
        {...values,youtubeScenes:JSON.stringify(scenes)});
      setReviewNotice(ok?'AX 코치의 검토 의견을 확인한 뒤 원하는 부분만 직접 수정하거나 그대로 제작하세요.':'검토 응답을 받지 못했어요. 현재 구성안으로 바로 제작할 수 있어요.');
    }catch{setReviewNotice('검토에 실패했어요. 현재 구성안으로 바로 제작할 수 있어요.');}
    finally{setReviewingScenes(false);}
  };
  const rewriteMetadata = async () => {
    if (rewriting || !topic.trim()) return;
    setRewriting(true);setError('');
    try {
      const suggestion = await suggestYouTubeMetadata(topic,JSON.stringify(scenes));
      set('youtubeTitle',suggestion.title);
      set('youtubeDescription',suggestion.description);
      set('youtubeTags',suggestion.tags.join(', '));
      studio?.notice('저장된 프로젝트 정보와 구성안을 바탕으로 제목·설명·태그를 추천했어요. 게시 전에 검토해주세요.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'AI 제목·설명 추천에 실패했어요.');
    } finally {setRewriting(false);}
  };

  const upload = () => {
    if (scheduled && (!scheduleAt || !Number.isFinite(new Date(scheduleAt).getTime()) ||
        new Date(scheduleAt).getTime() <= Date.now() + 120_000)) {
      setError('예약 시간은 현재 시각보다 최소 2분 이후여야 합니다.'); return;
    }
    if (!channel.connected) {setError('게시하려면 실제 유튜브 채널을 연결해야 해요.');return;}
    if (!video) {setError('업로드할 영상 파일을 선택해주세요.');return;}
    if (!title.trim()||title.length>100||!description.trim()||new TextEncoder().encode(description).length>5000) {
      setError('제목은 1~100자, 설명은 5,000바이트 이하로 입력해주세요.');return;
    }
    const tags=tagText.split(',').map(x=>x.trim()).filter(Boolean);
    if (tags.length>15) {setError('태그는 최대 15개까지 등록할 수 있어요.');return;}
    setUploading(true);setProgress(0);setError('');
    const current=uploadYouTubeVideo({ video,title,description,tags,
      privacy:scheduled?'private':privacy,madeForKids,
      publishAt:scheduled?new Date(scheduleAt).toISOString():undefined,
      thumbnail:customThumbnail || (chosenFrame!==null ? frames[chosenFrame]?.file : undefined) },
      pct=>setProgress(pct));
    active.current=current;
    void current.promise.then(async record=>{
      setPublished(record);
      setChannel(old=>({...old,lastVideoUrl:record.videoUrl}));
      try {
        await saveAxDraft('sns_youtube',projectValues(applyStageConfirmation({...studio?.values,youtubeView:'success',
          youtubeVideoUrl:record.videoUrl,youtubeTitle:title,youtubeDescription:description,
          youtubeTags:tagText,youtubePrivacy:scheduled?'private':privacy,
          youtubePublishAt:scheduled?new Date(scheduleAt).toISOString():''
        }, 'sns_channel')));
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
                  <p>구성안을 만든 뒤 바로 제작하거나 AX 코치의 검토를 선택할 수 있어요.</p>
                  <small>구성안 → 선택 검토 → 완성 영상 파일</small>
                </button>
              </div>
              <div className="ax-yt-note"><strong>영상 제작 지원 안내</strong>
                <p>AX 코치 검토는 선택 사항입니다. 확정한 구성안으로 바로 영상 제작을 시작할 수 있어요.</p>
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
                  {thumbnail && <div className="ax-yt-selected-thumbnail">
                    <strong>썸네일 미리보기</strong>
                    <img className="ax-yt-custom-thumb" src={thumbnail} alt="선택한 영상 썸네일" />
                  </div>}
                  {!frames.length&&!customThumbnail&&<p className="ax-yt-muted">영상을 선택하면 장면 후보가 표시돼요.</p>}
                  <button type="button" className="ax-yt-secondary" onClick={()=>thumbnailPicker.current?.click()}>
                    썸네일 직접 올리기
                  </button>
                  <p className="ax-yt-muted">프레임 후보는 AI 분석이 아닌 영상 장면 자동 추출입니다. JPG·PNG, 2MB 이하. 권장 비율 16:9 (1280×720).</p>
                </div>
              </div>
              {nextButton('제목·설명 정하기 →',()=>{void transition('publish');},!video)}
            </>}

            {view==='story'&&<>
              {header('내 영상의 흐름을 정해요','상품 정보와 작성한 글·사진을 참고해 AI가 장면 순서를 추천해요. 직접 구성해도 됩니다.')}
              <div className="ax-yt-two-cols">
                <div className="ax-yt-card ax-yt-form" data-coachmark="video-brief"><label>영상 주제 <small>{topic.length}/100</small>
                  <input maxLength={100} value={topic} onChange={e=>set('youtubeTopic',e.target.value)}/></label>
                  <button type="button" className="ax-yt-brand-fill"
                    onClick={()=>set('youtubeTopic',v(values,'slogan')||v(values,'projectDescription').slice(0,100)||product)}>
                    ✦ 브랜드 문구로 채우기</button>
                  <label>영상 길이</label>
                  <div className="ax-yt-length-options" data-coachmark="video-length">
                    {plannedLengths.map(option=>
                      <button type="button" key={option} className={length===option?'selected':''}
                        onClick={()=>set('youtubePlannedLength',option)}>{option}</button>)}
                  </div>
                  <div className="ax-yt-length-note">AI 영상은 15초부터 최대 3분까지 만들 수 있어요. 등록한 사진을 3~15초 클립으로 나누어 순차 생성한 뒤 자동 병합해요. 1~3분을 선택하면 제작 화면에서 최종 길이를 설정할 수 있어요.</div>
                  <label>영상에서 이루고 싶은 목표</label>
                  <div className="ax-yt-pills">{['댓글 참여','상품 보기','구독 유도','할인 안내'].map(goal=>
                    <button type="button" key={goal} className={objective===goal?'selected':''}
                      onClick={()=>set('youtubeObjective',goal)}>{goal}</button>)}</div>
                  <label>특히 보여주고 싶은 강점
                    <textarea rows={3} maxLength={900} value={strengths}
                      placeholder="예: 두 번 뿌리고도 오래가는 향, 직접 만든 패키지"
                      onChange={e=>set('youtubeStrengths',e.target.value)}/></label>
                  <label>행사·혜택 또는 강조할 정보
                    <textarea rows={3} maxLength={900} value={promotion}
                      placeholder="예: 12월 1~7일 첫 구매 10% 할인 (실제 조건만 입력)"
                      onChange={e=>set('youtubePromotion',e.target.value)}/></label>
                </div>
                <div className="ax-yt-card ax-yt-form ax-yt-storyboard-brief">
                  <h2>장면 흐름은 원하는 대로</h2>
                  <p className="ax-yt-muted">각 줄에 원하는 장면 제목 하나씩 입력해 주세요. 비우면 AI가 3~5개 장면을 추천해요.</p>
                  <label>내가 원하는 장면 순서 <small>최대 6개</small>
                    <textarea rows={6} maxLength={800}
                      value={outline} onChange={e=>set('youtubeOutline',e.target.value)}
                      placeholder={'오프닝\n이 제품의 강점\n할인 기간'}/></label>
                  <h2>참고 사진 <small>(선택)</small></h2>
                  <p className="ax-yt-muted">실제 제품 사진을 첨부하면 AI 구성 추천에 참고해요. 사진 분석이 가능한 모델 설정이 필요하며, 첨부 사진은 추천 요청 시에만 사용해요.</p>
                  <label className="ax-yt-storyboard-photo-picker">
                    <span>제품 사진 선택 · JPG/PNG 장당 8MB 이하 · 최대 3장 ({storyboardPhotos.length}/3장)</span>
                    <input type="file" accept="image/jpeg,image/png" multiple
                      disabled={suggestingScenes || storyboardPhotos.length>=MAX_STORYBOARD_PHOTOS}
                      onChange={e=>{
                        const incoming=Array.from(e.currentTarget.files||[]);
                        e.currentTarget.value='';
                        if(!incoming.length)return;
                        try {
                          const next=[...storyboardPhotos,...incoming];
                          validateStoryboardPhotos(next);
                          setStoryboardPhotos(next);setError('');
                        } catch(reason) {
                          setError(reason instanceof Error?reason.message:'참고 사진을 확인해주세요.');
                        }
                      }}/>
                  </label>
                  {storyboardPhotos.length>0&&<div className="ax-yt-storyboard-photo-list">
                    {storyboardPhotos.map((photo,index)=><div key={index} className="ax-yt-storyboard-photo-row">
                      <span>{index+1}. {photo.name}</span>
                      <button type="button" className="ax-yt-link" disabled={suggestingScenes}
                        aria-label={photo.name+' 삭제'}
                        onClick={()=>{setStoryboardPhotos(photos=>photos.filter((_,i)=>i!==index));setError('');}}>삭제</button>
                    </div>)}
                    <button type="button" className="ax-yt-link" disabled={suggestingScenes}
                      onClick={()=>{setStoryboardPhotos([]);setError('');}}>전체 선택 취소</button>
                  </div>}
                  <div className="ax-yt-note"><strong>추천과 실제 생성은 달라요</strong>
                    <p>AI 구성 추천은 장면별 글 초안을 만드는 기능이고, 별도 영상 생성 버튼을 누를 때만 학교 영상 Gateway가 실행돼요. 자동 이미지 검색/이미지 생성은 아직 연결돼 있지 않아요.</p>
                  </div>
                </div>
              </div>
              <footer className="ax-yt-actions">
                <button type="button" className="ax-yt-ghost" onClick={previous} disabled={busy||suggestingScenes}>← 이전 단계</button>
                <div className="ax-yt-inline-buttons">
                  <button type="button" className="ax-yt-secondary" onClick={build} disabled={busy||suggestingScenes||!topic.trim()}>
                    작성한 순서로 직접 만들기
                  </button>
                  <button type="button" className="ax-yt-primary" onClick={()=>{void recommendScenes();}}
                    disabled={busy||suggestingScenes||!topic.trim()}>
                    {suggestingScenes?'AI가 장면 기획 중...':'✦ AI 구성 추천받기 →'}
                  </button>
                </div>
              </footer>
            </>}

            {view==='scenes'&&<>
              {header('이 구성으로 영상을 만들어 볼까요?',`총 ${scenes.length}장면 · ${length} 분량이에요. 장면을 눌러 고칠 수 있어요.`)}
              <div className="ax-yt-card ax-yt-scenes">{scenes.map((scene,i)=>
                <div className="ax-yt-scene" key={i}><b>{i+1}</b><div>
                  <header>
                    <input aria-label={`장면 ${i+1} 제목`} maxLength={60} value={scene.title}
                      onChange={e=>editScenes(scenes.map((x,j)=>j===i?{...x,title:e.target.value}:x))}/>
                    <small>{scene.time}</small>
                  </header>
                  <textarea rows={2} aria-label={scene.title+' 연출 설명'} maxLength={400} value={scene.direction}
                    onChange={e=>editScenes(scenes.map((x,j)=>j===i?{...x,direction:e.target.value}:x))}/>
                  <div className="ax-yt-scene-controls">
                    <button type="button" disabled={i===0} aria-label={`장면 ${i+1} 위로 이동`}
                      onClick={()=>{const next=[...scenes];[next[i-1],next[i]]=[next[i],next[i-1]];editScenes(next);}}>↑ 위로</button>
                    <button type="button" disabled={i===scenes.length-1} aria-label={`장면 ${i+1} 아래로 이동`}
                      onClick={()=>{const next=[...scenes];[next[i+1],next[i]]=[next[i],next[i+1]];editScenes(next);}}>↓ 아래로</button>
                    <button type="button" disabled={scenes.length<=2}
                      onClick={()=>editScenes(scenes.filter((_,j)=>j!==i))}>삭제</button>
                  </div>
                </div></div>)}
                {scenes.length<6&&<button type="button" className="ax-yt-secondary ax-yt-scene-add"
                  onClick={()=>editScenes([...scenes,{title:'새 장면',time:'',direction:'촬영하고 싶은 장면을 직접 작성해 주세요.'}])}>
                  + 장면 추가</button>}
              </div>
              <div className="ax-yt-note">장면 제목·설명·순서를 확인한 뒤 그대로 제작하거나 AI 검토를 선택하세요. 검토는 필수가 아니며 구성안이 자동 변경되지 않습니다.</div>
              <footer className="ax-yt-actions">
                <button type="button" className="ax-yt-ghost" onClick={previous} disabled={busy}>← 이전 단계</button>
                <div className="ax-yt-inline-buttons">
                  <button type="button" className="ax-yt-secondary" onClick={()=>{void transition('story');}}
                    disabled={busy}>구성안 다시 만들기</button>
                  <button type="button" className="ax-yt-secondary" onClick={()=>{void reviewScenes();}}
                    disabled={!scenes.length||busy||reviewingScenes}>{reviewingScenes?'AI 검토 중...':'AI에게 구성안 검토받기'}</button>
                  <button type="button" className="ax-yt-primary" onClick={()=>{void transition('coach');}}
                    disabled={!scenes.length||busy}>이 구성안으로 바로 제작 →</button>
                </div>
              </footer>
            </>}

            {view==='scenes'&&reviewNotice&&<p className="ax-yt-note" role="status">{reviewNotice}</p>}
            {(['coach','making','complete'] as View[]).includes(view)&&<>
              {header(view==='making'?'영상을 만들고 있어요':
                view==='complete'?'영상이 완성됐어요':'영상 제작 설정',
                view==='making'?'생성 작업은 서버에서 계속 진행되며 다시 방문해도 작업 ID로 확인할 수 있어요.':
                view==='complete'?'완성 영상을 확인한 뒤 제목과 설명을 작성해 게시할 수 있어요.':
                '확정한 구성안을 바탕으로 사진과 영상 연출 방식을 선택하고 제작을 시작해요. AX 코치 검토는 선택 사항이에요.')}
              <div className="ax-yt-coach-layout">
                <div className="ax-yt-coach-main">
                  <div className="ax-yt-card ax-yt-transferred-scenes">
                    <h2>확정한 구성안</h2>
                    <div className="ax-yt-format-pills"><span>가로 16:9 · 세로 9:16</span><span>AI 자동 제작 최대 3분</span></div>
                    {scenes.map((scene,i)=><div className="ax-yt-scene-summary" key={i}>
                      <b>{i+1}</b><div><strong>{scene.title}</strong><p>{scene.direction}</p></div><small>{scene.time}</small>
                    </div>)}
                    <p className="ax-yt-muted">총 {scenes.length}장면 · 구성안 {length}</p>
                  </div>
                  {view==='complete' && video && <div className="ax-yt-card"><h2>완성된 영상</h2>
                    {preview}<p className="ax-yt-muted">서버에서 가져온 실제 MP4를 확인해 주세요.</p></div>}
                  <div className="ax-yt-card ax-yt-progress-card">
                    <h2>진행 상황</h2>
                    {[
                      ['구성안 전달',scenes.length+'장면 전달됨',true],
                      ['영상 무드 정하기','제작 설정에서 선택',Boolean(youtubeJobStatus)],
                      ['영상 만들기',youtubeJobStatus==='processing'?'Gateway 생성 중':
                        youtubeJobStatus==='completed'?'생성 완료':'생성 준비',Boolean(youtubeJobStatus)],
                      ['영상 확인',youtubeVideoSaved?'MP4 서버 저장됨':'완료 후 재생 확인',youtubeVideoSaved],
                    ].map(([name,detail,done],i)=><div key={String(name)} className="ax-yt-progress-step">
                      <span className={done?'done':''}>{done?'✓':i+1}</span>
                      <div><strong>{name}</strong><small>{detail}</small></div>
                    </div>)}
                    <p className="ax-yt-muted">실제 Gateway 상태만 표시하며, 추정 완료율이나 남은 시간은 표시하지 않습니다.</p>
                  </div>
                </div>
                <div className={'ax-yt-coach-side ax-yt-video-'+view}>
                  <OmniVideoGenerator
                    referencePhotos={storyboardPhotos}
                    brief={{brand,product,topic,audience:v(values,'targetCustomer'),
                      differentiation:v(values,'differentiation'),
                      style:v(values,'brandConcept',v(values,'brandSlogan',v(values,'slogan')))}}
                    scenes={scenes} plannedLength={length} video={video} onVideoReady={setVideo}
                    onJobState={(status,saved)=>{
                      setYoutubeJobStatus(status);setYoutubeVideoSaved(saved);
                      const next=status==='processing'?'making':status==='completed'&&saved?'complete':null;
                      if(next && view!==next){setView(next);set('youtubeView',next);}
                    }}
                  />
                </div>
              </div>
              <div className="ax-yt-note"><strong>직접 만든 영상도 사용할 수 있어요</strong>
                학교 AI 생성 없이 MP4 파일을 등록해도 유튜브 게시로 이어갈 수 있어요.
                {videoChooseButton(video?'영상 교체':'직접 만든 MP4 선택')}
              </div>
              {view==='complete' && <div className="ax-yt-inline-buttons">
                <button type="button" className="ax-yt-secondary" onClick={()=>{void transition('coach');}}>
                  다시 만들기 (새 생성 요청 전 확인)
                </button>
              </div>}
              {nextButton(view==='complete'?'이 영상으로 업로드하기 →':'영상 완성 후 업로드하기',
                ()=>{void transition('publish');},!video)}
            </>}

            {view==='publish'&&<>
              {header('제목과 설명을 확인해요','영상과 구성안을 바탕으로 제목·설명 초안을 작성했어요. 수정 후 유튜브에 게시할 수 있어요.')}
              <div className="ax-yt-two-cols ax-yt-publish-cols">
                <div className="ax-yt-card ax-yt-form"><h2>영상 정보</h2>
                  <label>제목 <small>{title.length}/100</small><input value={title} maxLength={100}
                    onChange={e=>set('youtubeTitle',e.target.value)}/></label>
                  <label>설명 <small>{new TextEncoder().encode(description).length}/5,000바이트</small>
                    <textarea rows={4} value={description} onChange={e=>set('youtubeDescription',e.target.value)}/></label>
                  <button type="button" className="ax-yt-link" disabled={rewriting}
                    onClick={()=>{void rewriteMetadata();}}>
                    {rewriting?'AI가 초안 작성 중...':'AI로 다시 쓰기'}</button>
                  <label>태그 <small>{tagText.split(',').filter(Boolean).length}/15</small><input
                    value={tagText} placeholder="브랜드명, 제품명, 상품 특징"
                    onChange={e=>set('youtubeTags',e.target.value)}/></label>
                  <div className="ax-yt-tag-chips" aria-label="선택한 유튜브 태그">
                    {tagText.split(',').map(x=>x.trim()).filter(Boolean).slice(0,15).map((tag,i)=>
                      <button type="button" key={tag+'-'+i} title={tag+' 태그 제거'}
                        onClick={() => set('youtubeTags',tagText.split(',').map(x=>x.trim())
                          .filter(Boolean).filter((_,j)=>j!==i).join(', '))}>
                        #{tag.replace(/^#/,'')} <span aria-hidden="true">×</span>
                      </button>)}
                  </div>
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
                  <label>재생목록<select disabled value=""><option value="">선택 안 함 · 재생목록 연동 준비 중</option></select></label>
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
                  <p className="ax-yt-muted">예약 게시를 선택하면 비공개로 업로드한 뒤 지정한 시간에 공개됩니다. 재생목록 연결은 준비 중입니다.</p>
                </div>
              </div>
              <footer className="ax-yt-actions"><button type="button" className="ax-yt-ghost" onClick={previous}>
                ← 이전 단계</button><div className="ax-yt-inline-buttons">
                <button type="button" className="ax-yt-secondary" onClick={()=>{
                  void saveAxDraft('sns_youtube',projectValues({...studio?.values,youtubeView:'publish'}))
                    .then(()=>studio?.notice('입력 내용을 저장했어요.'))
                    .catch(e=>setError(e instanceof Error?e.message:'임시저장 실패'));
                }}>입력 내용 저장</button>
                <div className="ax-yt-schedule">
                  <button type="button" className="ax-yt-secondary" onClick={()=>{
                    if (!scheduled) set('youtubePrivacy','private');
                    setScheduled(x=>!x);
                  }}>
                    {scheduled?'예약 취소':'예약하기'}</button>
                  {scheduled&&<label>예약 시간
                    <input type="datetime-local" value={scheduleAt}
                      onChange={e=>setScheduleAt(e.target.value)}/></label>}
                </div>
                <button type="button" className="ax-yt-primary" disabled={!video||uploading||busy}
                  onClick={channel.connected?upload:()=>{void transition('connect');}}>
                  {channel.connected?(scheduled?'예약 게시하기 →':'지금 업로드 →'):'채널 연결 후 업로드 →'}</button></div></footer>
            </>}

            {view==='success'&&<>
              {header('유튜브에 업로드했어요','실제 YouTube에서 영상 ID가 발급됐어요. 영상 처리가 완료되면 화질이 높아질 수 있어요.')}
              <div className="ax-yt-card ax-yt-success"><span>✓</span><h2>영상 업로드 완료</h2>
                <p>{published?.publishAt
                    ? '예약 게시 완료 · '+new Date(published.publishAt).toLocaleString('ko-KR')+' 공개 예정'
                    : published?.warning||'유튜브에서 영상 처리를 진행하고 있어요.'}</p>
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
