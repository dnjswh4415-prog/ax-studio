import type { YouTubeScene } from './youtubeStoryboard';

/**
 * Builds copyable prompts for the school's Kling 4.0 workspace.
 * This is NOT an API client: school API base URL, auth and request schema have not
 * been provided. Never send project information to an unverified endpoint.
 */
export type KlingAspect = '16:9' | '9:16';
export type KlingClipSeconds = 5 | 10;

export type KlingBrief = {
  brand: string;
  product: string;
  topic: string;
  audience?: string;
  differentiation?: string;
  style?: string;
};

const bounded = (input: string | undefined, max: number) =>
  (input ?? '').trim().slice(0, max);

export function klingScenePrompt(
  scene: YouTubeScene,
  sceneIndex: number,
  sceneCount: number,
  brief: KlingBrief,
  aspect: KlingAspect,
  seconds: KlingClipSeconds,
): string {
  const description = [
    '영상 생성 모델: Kling 4.0 (학교 멀티 AI 표시 ID: kling/v4)',
    '목적: 실제 제품을 소개하는 자연스럽고 설득력 있는 SNS 홍보 영상',
    '클립: ' + (sceneIndex + 1) + '/' + sceneCount + ', ' + seconds + '초, 화면비 ' + aspect,
    '브랜드: ' + bounded(brief.brand, 120),
    '제품: ' + bounded(brief.product, 120),
    '영상 주제: ' + bounded(brief.topic, 200),
    bounded(brief.audience, 300) ? '목표 고객: ' + bounded(brief.audience, 300) : '',
    bounded(brief.differentiation, 500) ? '제품 차별점: ' + bounded(brief.differentiation, 500) : '',
    bounded(brief.style, 240) ? '브랜드 분위기: ' + bounded(brief.style, 240) : '',
    '장면 제목: ' + bounded(scene.title, 120),
    '촬영·연출: ' + bounded(scene.direction, 1200),
    '연출 지침: 자연스러운 카메라 움직임, 제품 중심 구성, 일관된 색감과 조명. 과장된 제품 기능이나 허위 정보는 추가하지 않기.',
    '후반 편집: 자막·가격·브랜드 로고는 편집기에서 별도로 추가할 수 있도록 화면에 여백을 남기기.',
    '참조 이미지가 있다면 학교 서비스의 이미지 참조 기능을 이용해 실제 제품 사진을 사용하기.',
  ];
  return description.filter(Boolean).join('\n');
}

export function klingFullPrompt(
  scenes: YouTubeScene[],
  brief: KlingBrief,
  aspect: KlingAspect,
  seconds: KlingClipSeconds,
): string {
  return scenes.map((scene, index) =>
    klingScenePrompt(scene, index, scenes.length, brief, aspect, seconds)
  ).join('\n\n' + '-'.repeat(34) + '\n\n');
}
