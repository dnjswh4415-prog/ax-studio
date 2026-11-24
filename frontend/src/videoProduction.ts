import type { YouTubeScene } from './youtubeStoryboard';

export function defaultTargetSeconds(length: string): number {
  return length === '30초' ? 30 : length === '1분' || length === '1분 이내' ? 60 : length === '1~3분' ? 120 : 15;
}
export function clipPlan(seconds:number,photoCount=1):{seconds:number;photoIndex:number}[] {
  if(!Number.isInteger(seconds)||seconds<15||seconds>180||seconds%15||!Number.isInteger(photoCount)||photoCount<1||photoCount>5)
    throw new Error('영상 길이 또는 사진 수를 확인해주세요.');
  const count=Math.max(seconds/15,photoCount);
  return Array.from({length:count},(_,i)=>({seconds:Math.floor(seconds/count)+(i<seconds%count?1:0),photoIndex:i%photoCount}));
}
export function buildClipPrompts(common: string, scenes: YouTubeScene[], seconds: number, photoCount=1, visualMode:'photo_preserve'|'ai_motion'='ai_motion'): string[] {
  const plan=clipPlan(seconds,photoCount);
  return plan.map((clip,i)=>{
    const begin=Math.floor(i*scenes.length/plan.length);
    const end=Math.max(begin+1,Math.floor((i+1)*scenes.length/plan.length));
    const segment=scenes.slice(begin,end).map(s=>s.title+' - '+s.direction).join('; ').slice(0,800);
    return [
      '실제 원본 상품 사진이 외형의 최우선 기준입니다. 형태·비율·색상·재질·로고를 변경하지 말고 다른 상품을 추가하지 마세요.',
      '전체 '+seconds+'초 중 '+(i+1)+'/'+plan.length+'번째 '+clip.seconds+'초 클립. 원본 사진 '+(clip.photoIndex+1)+'을 참조합니다.',
      segment?'이번 클립의 장면만 연출: '+segment:'이번 클립은 실제 상품 중심의 장면으로 연출.',
      '클립 간에는 같은 색감과 브랜드 분위기를 사용하되, 사진 구도가 다르면 자연스러운 컷 전환을 허용합니다.',
      visualMode==='photo_preserve'?'최종 화면은 등록 사진으로 편집됩니다. 원본 음성은 자연스럽고 짧게, 정확한 제품명만 사용하고 이름이 확실하지 않으면 대사를 생략하세요.':'한 클립은 한 번의 느리고 안정적인 카메라 이동만 사용. 한 장면 안에서 장소·제품·글자·조명·형태 변경 금지. 손이나 새로운 물체 추가 금지. 시작부터 끝까지 동일 제품을 유지.',
      common.slice(0,2000),
      '복잡한 변형보다 작은 카메라 이동과 디테일을 강조. 임의 글자나 새로운 제품 생성 금지.'
    ].join('\n').slice(0,3500);
  });
}
