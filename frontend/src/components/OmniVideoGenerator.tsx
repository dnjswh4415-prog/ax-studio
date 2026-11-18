import { useEffect, useState } from 'react';
import type { YouTubeScene } from '../youtubeStoryboard';
import { downloadOmniVideo, generateOmniVideo, getOmniConfig, getOmniVideoJob,
  latestOmniVideo, type OmniVideoConfig, type OmniVideoJob } from '../omniVideoApi';

type Brief = {
  brand: string; product: string; topic: string;
  audience?: string; differentiation?: string; style?: string;
};
type Props = {
  brief: Brief;
  scenes: YouTubeScene[];
  video: File | null;
  onVideoReady: (file: File) => void;
};

function defaultPrompt(brief: Brief, scenes: YouTubeScene[]): string {
  return [
    '15초짜리 실제 제품 사진 기반 홍보 영상. 720p.',
    '제품: ' + brief.product,
    '브랜드: ' + brief.brand,
    '영상 주제: ' + brief.topic,
    brief.audience ? '고객: ' + brief.audience : '',
    brief.differentiation ? '강조할 차별점: ' + brief.differentiation : '',
    brief.style ? '브랜드 분위기: ' + brief.style : '',
    '영상 구성: ' + scenes.slice(0, 5).map((scene, i) =>
      (i + 1) + '. ' + scene.title + ' - ' + scene.direction).join('; '),
    '실제 제품 사진을 기준으로 제품 모양과 색상·로고·라벨을 최대한 유지할 것.',
    '제품에 없는 특징·기능을 만들어 내지 말 것. 과도한 변형 없이 자연스러운 카메라 움직임.',
    '자막·가격 문구는 후속 편집기에서 추가하므로 영상에 임의 텍스트를 넣지 말 것.',
  ].filter(Boolean).join('\n').slice(0, 4000);
}

export default function OmniVideoGenerator({ brief, scenes, video, onVideoReady }: Props) {
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [lead, setLead] = useState(0);
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');
  const [prompt, setPrompt] = useState(() => defaultPrompt(brief, scenes));
  const [config, setConfig] = useState<OmniVideoConfig | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [job, setJob] = useState<OmniVideoJob | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [error, setError] = useState('');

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
    void Promise.all([getOmniConfig(), latestOmniVideo()]).then(([settings, latest]) => {
      if (!alive) return;
      setConfig(settings);
      if (latest.found && latest.jobId) setJobId(latest.jobId);
    }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'AI 영상 API 상태를 확인할 수 없어요.'); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!jobId) return;
    let alive = true;
    const poll = async () => {
      try {
        const next = await getOmniVideoJob(jobId);
        if (alive) setJob(next);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : '영상 생성 상태 조회 실패');
      }
    };
    void poll();
    const interval = window.setInterval(() => {
      if (!alive) return;
      void poll();
    }, 10_000);
    return () => { alive = false; window.clearInterval(interval); };
  }, [jobId]);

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
    if (!config?.enabled || !photos[lead] || job?.status === 'processing' || waiting) return;
    if (!prompt.trim() || prompt.length > 4000) {
      setError('연출 설명은 1~4,000자로 입력해주세요.'); return;
    }
    if (!window.confirm('720p · 15초 영상을 생성할까요? 학교 계정의 AI 크레딧이 차감될 수 있어요.')) return;
    setWaiting(true); setError('');
    try {
      const result = await generateOmniVideo(photos[lead], prompt, aspect);
      setJob(result); setJobId(result.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : '영상 생성 요청 실패');
    } finally { setWaiting(false); }
  };
  const bringVideo = async () => {
    if (!jobId || job?.status !== 'completed' || loadingVideo) return;
    setLoadingVideo(true); setError('');
    try { onVideoReady(await downloadOmniVideo(jobId)); }
    catch (e) { setError(e instanceof Error ? e.message : '완성된 영상을 가져오지 못했어요.'); }
    finally { setLoadingVideo(false); }
  };

  return <div className="ax-omni-wrap">
    <div className="ax-yt-card">
      <h2>1. 실제 제품 사진 등록 <small>({photos.length}/5장)</small></h2>
      <p className="ax-yt-muted">정면, 측면, 상세 컷, 실제 촬영 사진을 최대 5장 등록할 수 있어요. 생성에는 선택한 대표 사진 1장만 전달합니다.</p>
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
      <p className="ax-yt-muted">* 학교 Gateway에서 다중 이미지 전달이 지원되는지는 미확인이라, 다른 사진은 대표 컷 후보로만 보관합니다. 사진은 화면을 벗어나면 다시 선택해야 할 수 있어요.</p>
    </div>

    <div className="ax-yt-card ax-yt-form">
      <h2>2. 영상 설정</h2>
      <div className="ax-omni-specs"><strong>Gemini Omni 1.2 Flash</strong><span>720p</span><span>15초 고정</span></div>
      <label>영상 비율
        <select value={aspect} onChange={event => setAspect(event.target.value === '9:16' ? '9:16' : '16:9')}>
          <option value="16:9">16:9 · 일반 유튜브</option>
          <option value="9:16">9:16 · 쇼츠</option>
        </select>
      </label>
      <label>원하는 영상 연출 <small>{prompt.length}/4,000자</small>
        <textarea rows={6} value={prompt} maxLength={4000}
          onChange={event => setPrompt(event.target.value)} />
      </label>
      <button type="button" className="ax-yt-secondary"
        onClick={() => setPrompt(defaultPrompt(brief, scenes))}>1~4단계 정보로 연출 다시 작성</button>
      <div className="ax-yt-note">{config?.message || '학교 AI API 설정을 확인하는 중이에요.'}
        <p>실제 생성 버튼을 누른 경우에만 학교 Gateway로 요청합니다. 영상 생성은 보통 시간이 걸리며, 크레딧이 차감될 수 있어요.</p>
      </div>
      <button type="button" className="ax-yt-primary"
        disabled={!config?.enabled || !photos.length || waiting || job?.status === 'processing' || !prompt.trim()}
        onClick={() => { void start(); }}>
        {waiting ? '생성 요청 중...' : 'AI 영상 생성 · 15초 / 720p'}
      </button>
    </div>

    {(job || video) && <div className="ax-yt-card ax-omni-result">
      <h2>3. 생성 결과</h2>
      {job && <p className="ax-yt-muted">작업 #{job.id} · {job.status === 'processing'
        ? 'AI가 영상을 생성하고 있어요. 10초마다 상태를 확인해요.'
        : job.status === 'failed' ? '영상 생성에 실패했어요. 설정을 확인하고 다시 시도할 수 있어요.'
          : '영상 생성이 완료됐어요. 파일을 가져와 확인해주세요.'}</p>}
      {job?.status === 'processing' && <p className="ax-omni-working" role="status">영상 생성 중 · 실제 완료율은 제공되지 않습니다.</p>}
      {job?.status === 'completed' && <button type="button" className="ax-yt-primary"
        disabled={loadingVideo} onClick={() => { void bringVideo(); }}>
        {loadingVideo ? 'MP4를 받는 중...' : '완성된 MP4 가져오기'}
      </button>}
      {video && <div><video className="ax-omni-video" src={videoPreviewUrl} controls />
        <p className="ax-yt-muted">영상 파일을 준비했어요. 아래의 ‘이 영상으로 업로드하기’를 누르면 유튜브 게시 화면으로 이동해요.</p>
      </div>}
    </div>}
    {error && <p className="ax-yt-error" role="alert">{error}</p>}
  </div>;
}
