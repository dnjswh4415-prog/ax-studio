import { activeProjectId } from './workspaceApi';

export type VideoVisualMode = 'photo_preserve'|'ai_motion';
export type OmniVideoStatus = 'processing' | 'completed' | 'failed';
export interface OmniVideoConfig {
  enabled: boolean;
  message: string;
  durationSeconds: number;
  resolution: string;
  maxPhotos: number;
  gatewayReferenceImages: number;
}
export interface OmniVideoJob {
  id: number;
  status: OmniVideoStatus;
  durationSeconds: number;
  resolution: string;
  model?: string;
  operationId?: string;
  saved?: boolean;
  fileBytes?: number;
  providerStatus?: string;
  errorMessage?: string;
  lastCheckedAt?: string;
  phase?: 'generating'|'merging'|'completed'|'failed';
  clips?: {sequence:number;status:string;durationSeconds?:number;photoNumber?:number}[];
  completedClips?: number;
  totalClips?: number;
  visualMode?: VideoVisualMode;
}
const root = () => {
  const token = sessionStorage.getItem('ax_access_token');
  const projectId = activeProjectId();
  if (!token || !projectId) throw new Error('로그인하고 프로젝트를 선택해주세요.');
  return { path: '/api/ax/projects/' + projectId + '/ai-video', token };
};
async function parseError(response: Response): Promise<string> {
  try {
    const text = await response.text();
    const data = JSON.parse(text) as { message?: string; detail?: string };
    return data.detail || data.message || 'AI 영상 요청 실패 (HTTP ' + response.status + ')';
  } catch {
    return 'AI 영상 요청 실패 (HTTP ' + response.status + ')';
  }
}
async function api<T>(resource: string, options: RequestInit = {}): Promise<T> {
  const { path, token } = root();
  const response = await fetch(path + resource, {
    ...options, headers: { Authorization: 'Bearer ' + token, ...options.headers },
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<T>;
}
export const getOmniConfig = () => api<OmniVideoConfig>('/config');
export const latestOmniVideo = () => api<{found:boolean;jobId?:number}>('/latest');
export const getOmniVideoJob = (id: number, refresh = false) =>
  api<OmniVideoJob>('/jobs/' + id + (refresh ? '?refresh=true' : ''));
export const saveOmniVideo = (id: number) =>
  api<OmniVideoJob>('/jobs/' + id + '/save', { method: 'POST' });

export function generateOmniVideo(photo: File, prompt: string, aspectRatio: '16:9'|'9:16') {
  const form = new FormData();
  form.set('photo', photo);
  form.set('prompt', prompt);
  form.set('aspectRatio', aspectRatio);
  return api<OmniVideoJob>('/generate', { method: 'POST', body: form });
}
export async function downloadOmniVideo(id: number): Promise<File> {
  const { path, token } = root();
  const response = await fetch(path + '/jobs/' + id + '/download', {
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!response.ok) throw new Error(await parseError(response));
  const body = await response.blob();
  if (!body.size || !response.headers.get('Content-Type')?.includes('video/mp4'))
    throw new Error('MP4 영상을 받아오지 못했어요. 작업 결과를 확인해주세요.');
  return new File([body], 'ax-studio-omni-15s.mp4', { type: 'video/mp4' });
}

export const latestProduction = () => api<{found:boolean;jobId?:number}>('/productions/latest');
export const getProduction = (id:number) => api<OmniVideoJob>('/productions/'+id);
export const retryProduction = (id:number) => api<OmniVideoJob>('/productions/'+id+'/retry',{method:'POST'});
export const remergeProduction = (id:number) => api<OmniVideoJob>('/productions/'+id+'/remerge',{method:'POST'});
export function generateProduction(photos:File[],durationSeconds:number,aspectRatio:'16:9'|'9:16',prompts:string[],visualMode:VideoVisualMode='photo_preserve') {
  const form=new FormData();
  photos.forEach(photo=>form.append('photos',photo));form.set('durationSeconds',String(durationSeconds));
  form.set('aspectRatio',aspectRatio);form.set('prompts',JSON.stringify(prompts));form.set('visualMode',visualMode);
  return api<OmniVideoJob>('/productions',{method:'POST',body:form});
}
export async function downloadProduction(id:number,seconds:number):Promise<File> {
  const {path,token}=root();
  const response=await fetch(path+'/productions/'+id+'/download',{cache:'no-store',headers:{Authorization:'Bearer '+token}});
  if(!response.ok)throw new Error(await parseError(response));
  const blob=await response.blob();
  if(!blob.size||!response.headers.get('Content-Type')?.includes('video/mp4'))throw new Error('최종 MP4를 받아오지 못했어요.');
  return new File([blob],'ax-studio-'+seconds+'s.mp4',{type:'video/mp4'});
}
