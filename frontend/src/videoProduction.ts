import type { YouTubeScene } from './youtubeStoryboard';

export function defaultTargetSeconds(length: string): number {
  return length === '30초' ? 30 : length === '1분' || length === '1분 이내' ? 60 : length === '1~3분' ? 120 : 15;
}
export function buildClipPrompts(common: string, scenes: YouTubeScene[], seconds: number): string[] {
  if (!Number.isInteger(seconds) || seconds < 15 || seconds > 180 || seconds % 15)
    throw new Error('15초 단위로 최대 3분까지 선택해주세요.');
  const count = seconds / 15;
  return Array.from({length:count}, (_,i) => {
    const begin = Math.floor(i * scenes.length / count);
    const end = Math.max(begin + 1, Math.floor((i+1)*scenes.length/count));
    const segment = scenes.slice(begin,end).map(s=>s.title+' - '+s.direction).join('; ').slice(0,950);
    return [
      common.slice(0,2500),
      '전체 '+seconds+'초 영상의 '+(i+1)+'/'+count+'번째 15초 클립만 생성.',
      segment ? '이번 클립의 장면: '+segment : '이번 클립의 제품 중심 장면을 연출.',
      i===0?'실제 제품 참조 이미지의 외형과 브랜드 요소 유지.':'이전 클립의 끝 프레임이 참조 이미지입니다. 동일한 제품·색상·구도·조명을 유지하며 자연스럽게 이어서 새로운 장면을 연출.',
      '이 클립에 자막이나 임의 글자를 생성하지 말 것. 동일한 상품 디자인을 유지.'
    ].join('\n').slice(0,4000);
  });
}
