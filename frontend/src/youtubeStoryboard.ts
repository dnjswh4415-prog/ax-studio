export type YouTubeScene = { title: string; time: string; direction: string };
export type VideoFrame = { url: string; file: File; seconds: number };

export const plannedLengths = ['15초','30초','1분','1~3분'] as const;
export function normalizePlannedLength(value: string): typeof plannedLengths[number] {
  if (value === '1분 이내') return '1분';
  if (['3~5분','5~10분','10~20분','20분 이상'].includes(value)) return '1~3분';
  return plannedLengths.find(option => option === value) || '15초';
}

export function makeStoryScenes(product: string, brand: string, topic: string, goal: string,
                               duration: string): YouTubeScene[] {
  const times: Record<string, string[]> = {
    '15초': ['0:00–0:03','0:03–0:06','0:06–0:09','0:09–0:12','0:12–0:15'],
    '30초': ['0:00–0:06','0:06–0:12','0:12–0:18','0:18–0:24','0:24–0:30'],
    '1분': ['0:00–0:12','0:12–0:24','0:24–0:36','0:36–0:48','0:48–1:00'],
    '1분 이내': ['0:00–0:06','0:06–0:15','0:15–0:29','0:29–0:40','0:40–0:45'],
    '1~3분': ['0:00–0:15','0:15–0:45','0:45–1:20','1:20–1:45','1:45–2:00'],
    '3~5분': ['0:00–0:30','0:30–1:30','1:30–2:40','2:40–3:30','3:30–4:00'],
    '5~10분': ['0:00–0:45','0:45–2:30','2:30–5:00','5:00–7:00','7:00–8:00'],
    '10~20분': ['0:00–1:00','1:00–5:00','5:00–10:00','10:00–14:00','14:00–15:00'],
    '20분 이상': ['도입','브랜드 이야기','제품 상세','실사용·비교','마무리'],
  };
  const t = times[duration] || ['시작','초반','중반','후반','마무리'];
  return [
    { title:'오프닝',time:t[0],direction: topic + '을 보여주는 첫 장면. 한 문장 자막으로 관심 끌기' },
    { title:'브랜드 이야기',time:t[1],direction: brand + ' 브랜드를 시작한 이유와 제작자의 이야기' },
    { title:'제품 소개',time:t[2],direction: product + '의 특징, 소재, 실제 모습을 가까이 보여주기' },
    { title:'사용 장면',time:t[3],direction: '고객이 ' + product + '을 사용하는 모습과 차별점 보여주기' },
    { title:'마무리',time:t[4],direction: goal + '을 자연스럽게 안내하고 브랜드 이름 남기기' },
  ];
}

export function showVideoTime(seconds: number): string {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
}

/** 영상 로컬 파일의 3개 시점에서 JPEG 프레임 추출. AI 이미지 분석이라고 표시하지 않습니다. */
export async function extractFrames(file: File): Promise<VideoFrame[]> {
  const local = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = local;
  video.preload = 'auto';
  video.muted = true;
  const output: VideoFrame[] = [];
  try {
    await new Promise<void>((resolve,reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('지원하지 않는 동영상 코덱입니다.'));
    });
    if (!Number.isFinite(video.duration) || video.duration <= 0) return [];
    for (const fraction of [.15,.45,.75]) {
      const seconds = Math.min(video.duration * fraction,video.duration - .01);
      await new Promise<void>((resolve,reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(new Error('영상 장면을 읽을 수 없습니다.'));
        video.currentTime = seconds;
      });
      const canvas = document.createElement('canvas');
      const scale = Math.min(1,640 / Math.max(1,video.videoWidth));
      canvas.width = Math.max(1,Math.floor(video.videoWidth * scale));
      canvas.height = Math.max(1,Math.floor(video.videoHeight * scale));
      canvas.getContext('2d')?.drawImage(video,0,0,canvas.width,canvas.height);
      const blob = await new Promise<Blob|null>(resolve => canvas.toBlob(resolve,'image/jpeg',.85));
      if (blob) output.push({
        seconds, url: URL.createObjectURL(blob),
        file: new File([blob],'youtube-scene-' + (output.length+1) + '.jpg',{type:'image/jpeg'}),
      });
    }
    return output;
  } catch (e) {
    output.forEach(x => URL.revokeObjectURL(x.url));
    throw e;
  } finally {
    video.pause(); video.src = ''; URL.revokeObjectURL(local);
  }
}

/** Turns any creator-approved list (2-6 scenes) into a continuous timeline. */
export function timeStoryboard(scenes: Array<Pick<YouTubeScene, 'title' | 'direction'>>,
  duration: string): YouTubeScene[] {
  const totals: Record<string, number> = {
    '15초': 15, '30초': 30, '1분': 60, '1분 이내': 45, '1~3분': 120,
    '3~5분': 240, '5~10분': 480, '10~20분': 900, '20분 이상': 1200,
  };
  const total = totals[duration] || 15;
  const clock = (seconds: number) =>
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  return scenes.map((scene, i) => {
    const start = Math.round((total * i) / scenes.length);
    const end = Math.round((total * (i + 1)) / scenes.length);
    return { title: scene.title, direction: scene.direction,
      time: clock(start) + '–' + clock(end) };
  });
}

/** Manually entered scene structure, without claiming an AI call occurred. */
export function manualStoryScenes(outline: string, product: string, topic: string,
  objective: string, duration: string, strengths = '', promotion = ''): YouTubeScene[] {
  let titles = outline.split(/\r?\n/).map(s => s.trim().replace(/^\d+[.)]\s*/, '').trim())
    .filter(Boolean).slice(0, 6);
  if (!titles.length) {
    titles = promotion.trim()
      ? ['첫 장면', '제품의 실제 강점', '행사·혜택 안내', '상품 사용 장면', '행동 유도']
      : ['시선 끄는 장면', '제품의 실제 강점', '사용 모습', '행동 유도'];
  }
  return timeStoryboard(titles.map(title => {
    const detail = /할인|혜택|기간|행사/.test(title) ? promotion
      : /강점|장점|특징/.test(title) ? strengths : '';
    return {
      title,
      direction: [topic + '에 맞춰 ' + product + '을 보여주는 장면을 구성해 주세요.',
        detail ? '입력한 실제 정보: ' + detail : '실제 제품·브랜드 정보를 토대로 연출을 직접 수정해 주세요.',
        title === titles[titles.length - 1] ? '목표: ' + objective : '',
      ].filter(Boolean).join(' '),
    };
  }), duration);
}
