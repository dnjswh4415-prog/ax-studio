import { activeProjectId } from './workspaceApi';
import { checkedAxFetch } from './api/axHttp';

export interface StoryboardBrief {
  topic: string;
  duration: string;
  objective: string;
  outline: string;
  strengths: string;
  promotion: string;
}
export type SuggestedStoryboard = {
  scenes: Array<{ title: string; direction: string }>;
  usedReferencePhoto: boolean;
};

export const MAX_STORYBOARD_PHOTOS = 3;
export const MAX_STORYBOARD_PHOTO_BYTES = 8_000_000;

export function validateStoryboardPhotos(photos: readonly File[]): void {
  if (photos.length > MAX_STORYBOARD_PHOTOS) throw new Error('참고 사진은 최대 3장까지 선택할 수 있어요.');
  if (photos.some(photo => !['image/jpeg', 'image/png'].includes(photo.type) ||
      photo.size === 0 || photo.size > MAX_STORYBOARD_PHOTO_BYTES)) {
    throw new Error('참고 사진은 장당 8MB 이하 JPG/PNG만 사용할 수 있어요.');
  }
}

/** Separate from the paid video Gateway request; this only recommends text scenes. */
export async function suggestYouTubeStoryboard(
  brief: StoryboardBrief, referencePhotos: readonly File[] = [],
): Promise<SuggestedStoryboard> {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = activeProjectId();
  if (!token || !projectId) throw new Error('로그인하고 프로젝트를 선택해주세요.');
  const form = new FormData();
  form.append('brief', JSON.stringify(brief));
  validateStoryboardPhotos(referencePhotos);
  for (const photo of referencePhotos) form.append('referencePhoto', photo);
  const response = await checkedAxFetch(`/api/ax/projects/${projectId}/youtube/storyboard/suggest`, {
    method: 'POST',body: form,
  },'AI 구성안 추천 실패',token);
  const result = await response.json() as SuggestedStoryboard;
  if (!Array.isArray(result.scenes) || result.scenes.length < 2 || result.scenes.length > 6 ||
      result.scenes.some(s => !s.title?.trim() || !s.direction?.trim())) {
    throw new Error('AI가 전달한 구성안 형식이 올바르지 않아요. 다시 추천받아 주세요.');
  }
  return result;
}
