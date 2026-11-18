import { activeProjectId } from './workspaceApi';
import { handleProtectedUnauthorized } from './sessionGuard';

export interface YouTubeChannelStatus {
  connected: boolean;
  channelId?: string;
  channelTitle?: string;
  channelHandle?: string;
  lastVideoUrl?: string;
}
export interface YouTubeUploaded {
  videoId: string;
  videoUrl: string;
  privacy: string;
  warning: string;
  publishAt?: string;
}

const apiRoot = () => {
  const token = sessionStorage.getItem('ax_access_token');
  const id = activeProjectId();
  if (!token || !id) throw new Error('프로젝트에 로그인한 다음 유튜브를 연결해주세요.');
  return { path: '/api/ax/projects/' + id + '/youtube', token };
};

const errorText = (response: Response, message: string) =>
  response.text().then(text => {
    try {
      const json = JSON.parse(text) as { detail?: string; message?: string; error?: string };
      return json.detail || json.message || message;
    } catch { return message + ' (HTTP ' + response.status + ')'; }
  });

async function call<T>(method: string, resource: string): Promise<T> {
  const { path, token } = apiRoot();
  const response = await fetch(path + resource, {
    method,
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!response.ok) throw new Error(await errorText(response, 'YouTube 연결 요청이 실패했어요.'));
  return response.json() as Promise<T>;
}

export interface YouTubeMetadataSuggestion {
  title: string;
  description: string;
  tags: string[];
}

/** Actual AI rewrite: never claim to analyze the MP4; it uses owned project DB data and storyboard. */
export async function suggestYouTubeMetadata(topic: string, scenes: string): Promise<YouTubeMetadataSuggestion> {
  const { path, token } = apiRoot();
  const response = await fetch(path + '/metadata/suggest', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, scenes }),
  });
  handleProtectedUnauthorized(response.status, token);
  if (!response.ok) throw new Error(await errorText(response, 'AI 제목·설명 추천 실패'));
  return response.json() as Promise<YouTubeMetadataSuggestion>;
}

export const getYouTubeStatus = () => call<YouTubeChannelStatus>('GET', '/status');
export const startYouTubeOAuth = () => call<{authorizationUrl: string}>('POST', '/authorize');
export const disconnectYouTube = () => call<{disconnected: boolean}>('DELETE', '/connection');

export interface YouTubeUploadOptions {
  video: File;
  thumbnail?: File;
  title: string;
  description: string;
  tags: string[];
  privacy: 'private' | 'unlisted' | 'public';
  madeForKids: boolean;
  publishAt?: string;
}
export interface ActiveYouTubeUpload {
  promise: Promise<YouTubeUploaded>;
  abort: () => void;
}

export function uploadYouTubeVideo(
  data: YouTubeUploadOptions,
  onProgress: (percent: number) => void,
): ActiveYouTubeUpload {
  const { path, token } = apiRoot();
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  form.set('video', data.video);
  if (data.thumbnail) form.set('thumbnail', data.thumbnail);
  form.set('title', data.title);
  form.set('description', data.description);
  form.set('tags', data.tags.join(','));
  form.set('privacy', data.privacy);
  form.set('madeForKids', String(data.madeForKids));
  if (data.publishAt) form.set('publishAt', data.publishAt);

  const promise = new Promise<YouTubeUploaded>((resolve, reject) => {
    xhr.open('POST', path + '/upload');
    xhr.setRequestHeader('Authorization', 'Bearer ' + token);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total > 0)
        onProgress(Math.min(100, Math.round(event.loaded / event.total * 100)));
    };
    xhr.onerror = () => reject(new Error('영상 전송 중 네트워크 오류가 발생했습니다.'));
    xhr.onabort = () => reject(new Error('업로드가 중단되었습니다. 서버에서 처리 중인 업로드는 완료될 수 있어요.'));
    xhr.onload = () => {
      // Upload uses XMLHttpRequest for progress; fetch's shared 401 guard cannot see it.
      handleProtectedUnauthorized(xhr.status, token);
      if (xhr.status < 200 || xhr.status >= 300) {
        let message = 'YouTube 업로드에 실패했어요. (HTTP ' + xhr.status + ')';
        try {
          const body = JSON.parse(xhr.responseText) as { detail?: string; message?: string };
          message = body.detail || body.message || message;
        } catch { /* 기본 메시지 사용 */ }
        reject(new Error(message));
        return;
      }
      try { resolve(JSON.parse(xhr.responseText) as YouTubeUploaded); }
      catch { reject(new Error('YouTube 업로드 응답을 확인할 수 없어요.')); }
    };
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}
