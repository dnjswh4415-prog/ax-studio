import { activeProjectId } from './workspaceApi';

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

/** Separate from the paid video Gateway request; this only recommends text scenes. */
export async function suggestYouTubeStoryboard(
  brief: StoryboardBrief, referencePhoto?: File | null,
): Promise<SuggestedStoryboard> {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = activeProjectId();
  if (!token || !projectId) throw new Error('로그인하고 프로젝트를 선택해주세요.');
  const form = new FormData();
  form.append('brief', JSON.stringify(brief));
  if (referencePhoto) {
    if (!['image/jpeg', 'image/png'].includes(referencePhoto.type) || referencePhoto.size > 4_000_000) {
      throw new Error('참고 사진은 4MB 이하 JPG/PNG만 사용할 수 있어요.');
    }
    form.append('referencePhoto', referencePhoto);
  }
  const response = await fetch(`/api/ax/projects/${projectId}/youtube/storyboard/suggest`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token },
    body: form,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as
      { message?: string; detail?: string } | null;
    throw new Error(error?.detail || error?.message ||
      `AI 구성안 추천 실패 (HTTP ${response.status})`);
  }
  const result = await response.json() as SuggestedStoryboard;
  if (!Array.isArray(result.scenes) || result.scenes.length < 2 || result.scenes.length > 6 ||
      result.scenes.some(s => !s.title?.trim() || !s.direction?.trim())) {
    throw new Error('AI가 전달한 구성안 형식이 올바르지 않아요. 다시 추천받아 주세요.');
  }
  return result;
}
