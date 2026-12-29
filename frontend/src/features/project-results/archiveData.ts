import { checkedAxFetch, projectApiPath } from '../../api/axHttp';
import { listInstagramPublications } from '../../instagramAutomationApi';
import type { OmniVideoJob } from '../../omniVideoApi';

export function archiveDate(value: string): string {
  const civil = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  return civil ? civil.replace(/-/g, '.') : '날짜 기록 없음';
}

export function instagramPostUrl(value: string | null): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        ['www.instagram.com', 'instagram.com'].includes(url.hostname) &&
        /^\/(?:p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
      return url.origin + url.pathname;
    }
  } catch { /* a missing or invalid permalink isn't an available action */ }
}

export async function listPostedInstagram(projectId: number) {
  const items = await listInstagramPublications(projectId);
  if (!Array.isArray(items)) throw new Error('게시 기록 응답 형식이 올바르지 않아요.');
  return items.filter(item => item.status === 'PUBLISHED');
}

export async function loadLatestSavedVideo(projectId: number): Promise<OmniVideoJob | null> {
  const path = projectApiPath(projectId, 'ai-video/productions');
  const latest = await checkedAxFetch(path + '/latest', { cache: 'no-store' }, '영상 조회 실패');
  const data = await latest.json() as { found: boolean; jobId?: number };
  if (data.found === false) return null;
  if (data.found !== true || typeof data.jobId !== 'number' || !Number.isSafeInteger(data.jobId) || data.jobId <= 0)
    throw new Error('영상 조회 응답 형식이 올바르지 않아요.');
  const response = await checkedAxFetch(path + '/' + data.jobId, { cache: 'no-store' }, '영상 조회 실패');
  const job = await response.json() as OmniVideoJob;
  if (job.id !== data.jobId) throw new Error('요청한 영상과 일치하지 않아요.');
  return job.status === 'completed' && job.saved === true ? job : null;
}

export async function downloadArchivedVideo(projectId: number, job: OmniVideoJob): Promise<Blob> {
  const path = projectApiPath(projectId, 'ai-video/productions/' + job.id + '/download');
  const response = await checkedAxFetch(path, { cache: 'no-store' }, '제작 영상 다운로드 실패');
  const blob = await response.blob();
  if (!blob.size || !response.headers.get('Content-Type')?.includes('video/mp4'))
    throw new Error('최종 MP4를 받아오지 못했어요.');
  return blob;
}

export function downloadArchiveFile(url: string, name: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}
