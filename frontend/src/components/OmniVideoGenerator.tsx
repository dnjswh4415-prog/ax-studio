import { useEffect, useRef, useState } from 'react';
import type { YouTubeScene } from '../youtubeStoryboard';
import { downloadOmniVideo, getOmniConfig, getOmniVideoJob,
  latestOmniVideo, saveOmniVideo, latestProduction, generateProduction, getProduction, retryProduction, remergeProduction, downloadProduction, type OmniVideoConfig, type OmniVideoJob, type VideoVisualMode } from '../omniVideoApi';
import { defaultTargetSeconds, buildClipPrompts, clipPlan } from '../videoProduction';

type Brief = {
  brand: string; product: string; topic: string;
  audience?: string; differentiation?: string; style?: string;
};
type Props = {
  brief: Brief;
  scenes: YouTubeScene[];
  plannedLength: string;
  video: File | null;
  referencePhoto?: File | null;
  onVideoReady: (file: File | null) => void;
  onJobState?: (status: 'processing' | 'completed' | 'failed', saved: boolean) => void;
};

function defaultPrompt(brief: Brief, scenes: YouTubeScene[]): string {
  return [
    '실제 제품 사진 기반 홍보 영상. 공통 연출 원칙을 각 클립에 적용할 것.',
    '제품: ' + brief.product,
    '브랜드: ' + brief.brand,
    '영상 주제: ' + brief.topic,
    brief.audience ? '고객: ' + brief.audience : '',
    brief.differentiation ? '강조할 차별점: ' + brief.differentiation : '',
    brief.style ? '브랜드 분위기: ' + brief.style : '',
    '구성안의 장면 순서는 클립별로 따로 전달합니다. 상품 외형을 먼저 보존할 것.',
    '실제 제품 사진을 기준으로 제품 모양과 색상·로고·라벨을 최대한 유지할 것.',
    '제품에 없는 특징·기능을 만들어 내지 말 것. 과도한 변형 없이 자연스러운 카메라 움직임.',
    '자막·가격 문구는 후속 편집기에서 추가하므로 영상에 임의 텍스트를 넣지 말 것.',
  ].filter(Boolean).join('\n').slice(0, 4000);
}

export default function OmniVideoGenerator({ brief, scenes, plannedLength, video, referencePhoto, onVideoReady, onJobState }: Props) {
  const [photos, setPhotos] = useState<File[]>(() => referencePhoto ? [referencePhoto] : []);
  const [previews, setPreviews] = useState<string[]>([]);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [lead, setLead] = useState(0);
  const [targetSeconds,setTargetSeconds]=useState(()=>defaultTargetSeconds(plannedLength));
  useEffect(()=>setTargetSeconds(defaultTargetSeconds(plannedLength)),[plannedLength]);
  const plan=clipPlan(targetSeconds,Math.max(1,photos.length));
  const [jobKind,setJobKind]=useState<'single'|'production'>('single');
  const [pollVersion,setPollVersion]=useState(0);
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [mood, setMood] = useState('잔잔한 감성');
  const [visualMode,setVisualMode]=useState<VideoVisualMode>('photo_preserve');
  const [prompt, setPrompt] = useState(() => defaultPrompt(brief, scenes));
  const [promptEdited, setPromptEdited] = useState(false);
  const sceneFingerprint = JSON.stringify(scenes);
  // Refresh the suggested prompt when the creator changes a storyboard, unless
  // they are actively writing a custom generation prompt.
  useEffect(() => {
    if (!promptEdited) setPrompt(defaultPrompt(brief, scenes));
    // sceneFingerprint is the actual content dependency, not the array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneFingerprint, brief.brand, brief.product, brief.topic,
      brief.audience, brief.differentiation, brief.style, promptEdited]);
  const [config, setConfig] = useState<OmniVideoConfig | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<OmniVideoJob | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);
  const [error, setError] = useState('');
  // State alone cannot prevent two clicks before React commits the next render.
  const mutationPending=useRef(false);
  const downloadPending=useRef(false);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);

  useEffect(() => {
    const urls = photos.map(photo => URL.createObjectURL(photo));
    setPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [photos]);

  useEffect(() => {
    if (!video) { setVideoPreviewUrl(''); return; }
    const url = URL.createObjectURL(video);
    setVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [video]);

  useEffect(() => {
    let alive = true;
    void Promise.all([getOmniConfig(), latestProduction()]).then(async ([settings, production]) => {
      const latest=production.found?production:await latestOmniVideo();
      if (!alive) return;
      setConfig(settings);
      if (latest.found && latest.jobId) {setJobKind(production.found?'production':'single');setJobId(latest.jobId);}
    }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'AI 영상 API 상태를 확인할 수 없어요.'); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!job) return;
    onJobState?.(job.status, Boolean(job.saved));
    // Updates parent when Gateway job state changes, not when callbacks are recreated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.status, job?.saved]);

  useEffect(() => {
    if (!job || !jobId || job.status !== 'completed' || !job.saved || video || loadingVideo) return;
    void bringSavedVideo(jobId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.status, job?.saved, jobId,jobKind]);

  const bringSavedVideo = async (id: number) => {
    if(downloadPending.current||mutationPending.current)return;
    downloadPending.current=true;
    setLoadingVideo(true); setError('');
    try {
      const file=await (jobKind==='production'?downloadProduction(id,job?.durationSeconds??targetSeconds):downloadOmniVideo(id));
      if(mounted.current)onVideoReady(file);
    }
    catch (e) { if(mounted.current)setError(e instanceof Error ? e.message : '완성된 MP4를 불러오지 못했어요.'); }
    finally { downloadPending.current=false;if(mounted.current)setLoadingVideo(false); }
  };

  useEffect(() => {
    if (!jobId) return;
    let alive = true;
    let done = false;
    let inFlight=false;
    const poll = async () => {
      if(inFlight || !alive || done)return;
      inFlight=true;
      try {
        const next = await (jobKind==='production'?getProduction(jobId):getOmniVideoJob(jobId));
        if (!alive) return;
        setJob(next);
        if (next.status !== 'processing') done = true;
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : '영상 생성 상태 조회 실패');
      } finally {inFlight=false;}
    };
    void poll();
    const interval = window.setInterval(() => {
      if (!alive || done) { window.clearInterval(interval); return; }
      void poll();
    }, 10_000);
    return () => { alive = false; window.clearInterval(interval); };
  }, [jobId,jobKind,pollVersion]);

  const addPhotos = (items: FileList | null) => {
    if (!items) return;
    const files = Array.from(items);
    if (photos.length + files.length > 5) {
      setError('제품·촬영 사진은 최대 5장까지 등록할 수 있어요.'); return;
    }
    if (files.some(file => !['image/jpeg', 'image/png'].includes(file.type) || file.size > 8_000_000)) {
      setError('사진은 8MB 이하 JPG 또는 PNG만 지원해요.'); return;
    }
    setPhotos(previous => [...previous, ...files]);
    setError('');
  };

  const start = async () => {
    if (!config?.enabled || !photos[lead] || job?.status === 'processing' || waiting || mutationPending.current || downloadPending.current) return;
    if (!prompt.trim() || prompt.length > 4000) {
      setError('연출 설명은 1~4,000자로 입력해주세요.'); return;
    }
    if (!window.confirm(targetSeconds+'초 영상 · '+plan.length+'개 클립을 순서대로 생성할까요? 학교 AI 크레딧이 차감될 수 있어요.')) return;
    mutationPending.current=true;setWaiting(true); setError('');
    try {
      const orderedPhotos=[photos[lead],...photos.filter((_,i)=>i!==lead)];
      const result = await generateProduction(orderedPhotos,targetSeconds,aspect,
        buildClipPrompts(('영상 무드: '+mood+'\n'+prompt.trim()),scenes.slice(0, 6),targetSeconds,orderedPhotos.length,visualMode),visualMode);
      onVideoReady(null);
      setJobKind('production');setJob(result);setJobId(result.id);setPollVersion(v=>v+1);
    } catch (e) {
      setError(e instanceof Error ? e.message : '영상 생성 요청 실패');
    } finally { mutationPending.current=false;setWaiting(false); }
  };
  const bringVideo = async () => {
    if (!jobId || job?.status !== 'completed' || !job.saved || loadingVideo) return;
    await bringSavedVideo(jobId);
  };

  // Re-read a failed operation from the provider without starting another paid generation.
  const refreshFailure = async () => {
    if (!jobId || refreshing) return;
    setRefreshing(true); setError('');
    try { setJob(await (jobKind==='production'?getProduction(jobId):getOmniVideoJob(jobId,true))); }
    catch (e) { setError(e instanceof Error ? e.message : '기존 작업 상태를 다시 조회할 수 없습니다.'); }
    finally { setRefreshing(false); }
  };

  const resumeProduction = async () => {
    if(!jobId||jobKind!=='production'||waiting||mutationPending.current||downloadPending.current||!window.confirm('완료된 클립은 유지하고 실패 지점부터 다시 시도할까요? 실패한 생성 요청은 새 AI 호출이 발생할 수 있어요.'))return;
    mutationPending.current=true;setWaiting(true);setError('');
    try {setJob(await retryProduction(jobId));setPollVersion(v=>v+1);}
    catch(e){setError(e instanceof Error?e.message:'재시도 실패');}
    finally{mutationPending.current=false;setWaiting(false);}
  };
  const restoreAudio = async () => {
    if(!jobId || jobKind!=='production' || job?.status!=='completed' || waiting || loadingVideo || mutationPending.current || downloadPending.current ||
      !window.confirm('저장된 원본 클립으로 소리를 유지해 다시 병합할까요? 새 AI 생성 요청은 없어요.'))return;
    mutationPending.current=true;setWaiting(true);setError('');
    try{
      const updated=await remergeProduction(jobId);
      onVideoReady(null);
      setJob(updated);setPollVersion(v=>v+1);
    }catch(e){setError(e instanceof Error?e.message:'영상 다시 병합 실패');}
    finally{mutationPending.current=false;setWaiting(false);}
  };
  const storeVideo = async () => {
    if (!jobId || job?.status !== 'completed' || savingVideo) return;
    setSavingVideo(true); setError('');
    try {
      const updated = await saveOmniVideo(jobId);
      setJob(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'MP4 서버 저장에 실패했습니다.');
    } finally { setSavingVideo(false); }
  };

  return <div className="ax-omni-wrap">
    <div className="ax-yt-card">
      <h2>1. 실제 제품 사진 등록 <small>({photos.length}/5장)</small></h2>
      <p className="ax-yt-muted">정면, 측면, 상세 컷, 실제 촬영 사진을 최대 5장 등록할 수 있어요. 등록한 사진을 모두 서버에 전달합니다. 대표 사진부터 시작해 각 클립에서 실제 상품 사진을 순서대로 참조합니다.</p>
      <div className="ax-omni-photos">
        {photos.map((photo, index) =>
          <div key={previews[index] || index} className={'ax-omni-photo' + (lead === index ? ' selected' : '')}>
            <button type="button" className="ax-omni-photo-select" onClick={() => setLead(index)}
              aria-label={'대표 사진 선택: ' + photo.name} title={photo.name}>
              {previews[index] && <img src={previews[index]} alt={'제품 사진 ' + (index + 1)} />}
              <span>{lead === index ? '✓ 대표 사진' : '대표로 선택'}</span>
            </button>
            <button type="button" className="ax-omni-remove" title="사진 삭제"
              onClick={() => {
                setPhotos(p => p.filter((_, i) => i !== index));
                setLead(current => Math.max(0, current >= index ? current - 1 : current));
              }}>×</button>
          </div>
        )}
        {photos.length < 5 && <label className="ax-omni-photo ax-omni-add">
          <span>＋</span><small>사진 추가</small>
          <input type="file" accept="image/jpeg,image/png" multiple hidden
            onChange={event => { addPhotos(event.currentTarget.files); event.currentTarget.value = ''; }} />
        </label>}
      </div>
      <p className="ax-yt-muted">* 같은 상품의 여러 각도 사진을 등록해주세요. 한 번의 AI 요청에는 원본 사진 1장을 사용하지만, 전체 제작에는 등록한 모든 사진이 배정됩니다.</p>
    </div>

    <div className="ax-yt-card ax-yt-form">
      <h2>2. 영상 설정</h2>
      <div className="ax-omni-specs"><strong>학교 AI 영상 모델</strong><span>{config?.resolution || '설정 확인 중'}</span><span>3~15초 클립 · 최대 3분</span></div>
      <label>최종 영상 길이
        <select value={targetSeconds} disabled={waiting||job?.status==='processing'} onChange={e=>setTargetSeconds(Number(e.target.value))}>
          {(plannedLength==='1~3분'?[60,90,120,150,180]:[defaultTargetSeconds(plannedLength)]).map(s=><option key={s} value={s}>{s<60?s+'초':Math.floor(s/60)+'분'+(s%60?' '+s%60+'초':'')}</option>)}
        </select>
      </label>
      <p className="ax-yt-muted">{plan.length}개 클립을 자동 생성·병합합니다. Gemini 원본 클립의 목소리와 효과음을 유지해 병합합니다.</p>
      {photos.length>0 && <div className="ax-yt-note"><strong>사진별 클립 배정</strong><ol>{plan.map((c,i)=><li key={i}>클립 {i+1} · {c.seconds}초 · {([photos[lead],...photos.filter((_,j)=>j!==lead)])[c.photoIndex]?.name}</li>)}</ol></div>}
      <label>영상 비율
        <select value={aspect} onChange={event => setAspect(event.target.value === '9:16' ? '9:16' : '16:9')}>
          <option value="16:9">16:9 · 일반 유튜브</option>
          <option value="9:16">9:16 · 쇼츠</option>
        </select>
      </label>
      <label>영상 제작 방식</label>
      <div className="ax-yt-pills">
        <button type="button" className={visualMode==='photo_preserve'?'selected':''} aria-pressed={visualMode==='photo_preserve'} disabled={waiting||job?.status==='processing'} onClick={()=>setVisualMode('photo_preserve')}>상품 원본 보존 (추천)</button>
        <button type="button" className={visualMode==='ai_motion'?'selected':''} aria-pressed={visualMode==='ai_motion'} disabled={waiting||job?.status==='processing'} onClick={()=>setVisualMode('ai_motion')}>AI 움직임 영상</button>
      </div>
      <p className="ax-yt-muted">{visualMode==='photo_preserve'?'실제 사진을 최종 화면으로 사용해 부드럽게 확대·축소하고 Gemini 원본 음성을 합칩니다. 사진 속 제품명과 디자인을 AI가 다시 그리지 않습니다. 실제 촬영처럼 제품이 움직이는 영상은 아닙니다.':'Gemini가 원본 사진을 참고해 실제 움직임을 생성합니다. 상품 외형이나 라벨이 달라질 수 있습니다.'}</p>
      <label>영상 무드</label>
      <div className="ax-yt-pills">
        {['잔잔한 감성','밝고 경쾌한','미니멀','차분한 프리미엄'].map(option=>
          <button type="button" key={option} className={mood===option?'selected':''}
            onClick={()=>setMood(option)}>{option}</button>)}
      </div>
      <label>원하는 영상 연출 <small>{prompt.length}/4,000자</small>
        <textarea rows={6} value={prompt} maxLength={4000}
          onChange={event => {setPromptEdited(true);setPrompt(event.target.value);}} />
      </label>
      <button type="button" className="ax-yt-secondary"
        onClick={() => {setPromptEdited(false);setPrompt(defaultPrompt(brief, scenes));}}>최신 구성안·프로젝트 정보로 연출 다시 작성</button>
      <div className="ax-yt-note">{config?.message || '학교 AI API 설정을 확인하는 중이에요.'}
        <p>입력한 장면 설명과 1~4단계 정보를 프롬프트에 포함합니다. 모든 클립이 AI가 만든 프레임 대신 실제 등록한 원본 사진을 참조합니다. 상품 외형 변형을 줄이기 위한 방식이며, 완벽한 일치는 보장되지 않아요.</p>
      </div>
      <button type="button" className="ax-yt-primary"
        disabled={!config?.enabled || !photos.length || waiting || job?.status === 'processing' || !prompt.trim()}
        onClick={() => { void start(); }}>
        {waiting ? '생성 요청 중...' : `AI 영상 생성 · ${targetSeconds}초 / ${config?.resolution || '설정 확인 중'}`}
      </button>
    </div>

    {(job || video) && <div className="ax-yt-card ax-omni-result">
      <h2>3. AI 생성 결과 확인 및 파일 받기</h2>
      {job && <div className="ax-omni-job-status">
        <p><strong>내 작업 번호 #{job.id}</strong> · {job.resolution} / {job.durationSeconds}초</p>
        {job.clips && <div><p>클립 {job.completedClips??0}/{job.totalClips??job.clips.length} 완료 · {job.phase==='merging'?'최종 병합 중':'순차 제작'}</p><ol>{job.clips.map(c=><li key={c.sequence}>장면 {c.sequence}{c.durationSeconds?' · '+c.durationSeconds+'초':''}{c.photoNumber?' · 원본 사진 '+c.photoNumber:''} · {c.status==='completed'?'완료':c.status==='failed'?'실패':c.status==='queued'?'대기':'생성 중'}</li>)}</ol></div>}
        {job.visualMode && <p>제작 방식: {job.visualMode==='photo_preserve'?'상품 원본 보존':'AI 움직임 영상'}</p>}
        {job.model && <p>학교 모델: <code>{job.model}</code></p>}
        {job.operationId && <p>Gateway 작업 ID: <code>{job.operationId}</code></p>}
        {job.providerStatus && <p>Gateway 응답 상태: <strong>{job.providerStatus}</strong></p>}
        {job.lastCheckedAt && <p>마지막 상태 확인: {job.lastCheckedAt}</p>}
        <p>작업 결과: <strong>{job.status === 'processing' ? '영상 생성 중'
          : job.status === 'failed' ? '생성 실패'
            : job.saved ? '생성 완료 · 서버 MP4 저장 완료' : '생성 완료 · 서버 MP4 저장 필요'}</strong></p>
        {job.errorMessage && <p role="alert" className="ax-yt-error">
          <strong>Gateway/저장 오류:</strong> {job.errorMessage}</p>}
      </div>}
      {job?.status === 'processing' && <p className="ax-omni-working" role="status">
        영상을 만들고 있어요. 서버는 순차 생성과 병합을 진행하며, 화면은 10초마다 실제 상태를 확인합니다.
      </p>}
      {jobKind==='production' && job?.status==='failed' && <button type="button" className="ax-yt-primary" disabled={waiting} onClick={()=>{void resumeProduction();}}>실패 지점부터 다시 제작</button>}
      {job?.status === 'failed' && <>
        <p className="ax-yt-muted">새 영상을 생성하지 않고 기존 작업의 실패 원인을 다시 확인할 수 있어요.</p>
        <button type="button" className="ax-yt-secondary" disabled={refreshing}
          onClick={() => { void refreshFailure(); }}>
          {refreshing ? '기존 작업 조회 중...' : '실패 원인 다시 조회 (새 생성 아님)'}
        </button>
      </>}
      {job?.status === 'completed' && !job.saved && <>
        <p className="ax-yt-muted">학교에서는 영상을 완성했지만 로컬 서버에 아직 저장되지 않았습니다.</p>
        <button type="button" className="ax-yt-secondary" disabled={savingVideo}
          onClick={() => { void storeVideo(); }}>
          {savingVideo ? '서버에 MP4 저장 중...' : '완성 영상 서버에 저장 다시 시도'}
        </button>
      </>}
      {job?.status === 'completed' && job.saved && <>
        <p className="ax-yt-muted">AX Studio 서버의 비공개 폴더에 MP4가 저장됐어요.
          {typeof job.fileBytes === 'number' ? ' · ' + (job.fileBytes / 1024 / 1024).toFixed(1) + 'MB' : ''}
        </p>
        <button type="button" className="ax-yt-primary" disabled={loadingVideo}
          onClick={() => { void bringVideo(); }}>
          {loadingVideo ? '저장된 MP4 불러오는 중...' : '서버에 저장된 MP4 재생하기'}
        </button>
        {jobKind==='production' && <button type="button" className="ax-yt-secondary" disabled={waiting||loadingVideo} onClick={()=>{void restoreAudio();}}>원본 소리 포함해 다시 병합 (AI 재생성 없음)</button>}
      </>}
      {video && <div>
        <video className="ax-omni-video" src={videoPreviewUrl} controls preload="metadata" />
        <div className="ax-yt-inline-buttons">
          {videoPreviewUrl && <a className="ax-yt-secondary" href={videoPreviewUrl}
            download={`AX-Studio-${job?.durationSeconds ?? 15}s-${job?.resolution ?? "video"}.mp4`}>내 컴퓨터에 MP4 다운로드</a>}
          <span className="ax-yt-muted">확인 후 원한다면 아래에서 유튜브 게시 단계로 이동할 수 있어요.</span>
        </div>
      </div>}
    </div>}
    {error && <p className="ax-yt-error" role="alert">{error}</p>}
  </div>;
}
