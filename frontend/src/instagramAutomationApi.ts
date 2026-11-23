import { handleProtectedUnauthorized } from './sessionGuard';
export type PublicationStatus = 'QUEUED'|'UPLOADING'|'PROCESSING'|'PUBLISHING'|'PUBLISHED'|'FAILED'|'CANCELLED'|'UNKNOWN';
export interface InstagramPublication {
  id:string;accountId:number;status:PublicationStatus;stage:string;completedItems:number;totalItems:number;
  scheduledAt:string|null;createdAt:string;permalink:string|null;mediaId:string|null;errorCode:string|null;errorMessage:string|null;
  mediaType:'IMAGE'|'REELS';
}
export interface InstagramCapabilities {
  accountId:number;username:string;permissions:string[];serverEnabled:boolean;publish:boolean;comments:boolean;
  messages:boolean;insights:boolean;userTags:boolean;collaborators:boolean;
}
export interface PublicationRequest {accountId:number;assetIds:string[];caption:string;snapshot:unknown;idempotencyKey:string;approved:true;scheduledAt:string|null;mediaType:'IMAGE'|'REELS'}
export interface AutomationRules {comment_enabled:boolean|number;dm_enabled:boolean|number;keyword:string;reply_text:string}
export interface CachedMedia {items:{media:{id:string;caption?:string;permalink?:string;media_url?:string;media_type?:string;like_count?:number;comments_count?:number};insights:unknown;insightsError:string|null}[];sync:{synced_at:string;error_message:string|null;insights:string|null}[]}
export interface AutomationEvent {id:string;event_type:string;event_text:string;status:string;response_text:string|null;error_message:string|null;occurred_at:string}
export interface InstagramGenerationJob {id:string;status:'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED';errorMessage:string|null;
 configuration:{count:number;format:string;goal:string};
 result:{cards:{role:string;title:string;body:string;imagePrompt:string}[];caption:string;coaching:string;needsConfirmation:string[]}|null;inputTokens:number|null;outputTokens:number|null;model:string|null}
export async function instagramAutomationRequest<T>(project:number,path:string,method='GET',body?:unknown):Promise<T> {
  const token=sessionStorage.getItem('ax_access_token');
  if(!token || !Number.isSafeInteger(project) || project<=0)throw new Error('로그인 후 프로젝트를 열어 주세요.');
  const multipart=body instanceof FormData;
  try {
    const response=await fetch(`/api/ax/projects/${project}/instagram/${path}`,{method,cache:'no-store',
      headers:{Authorization:`Bearer ${token}`,...(body&&!multipart?{'Content-Type':'application/json'}:{})},
      body:body===undefined?undefined:multipart?body:JSON.stringify(body),signal:AbortSignal.timeout(multipart?180000:45000)});
    handleProtectedUnauthorized(response.status,token);
    const result=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(result?.message || `Instagram 요청 실패 (HTTP ${response.status})`);
    return result as T;
  }catch(error){
    if(error instanceof DOMException && error.name==='TimeoutError')throw new Error('응답 대기 시간이 지났습니다. 게시 이력에서 접수 여부를 확인한 뒤 같은 요청을 다시 확인해 주세요.');
    throw error;
  }
}
export const listInstagramPublications=(p:number)=>instagramAutomationRequest<InstagramPublication[]>(p,'publications');
export const createInstagramPublication=(p:number,body:PublicationRequest)=>instagramAutomationRequest<InstagramPublication>(p,'publications','POST',body);
export async function uploadInstagramAsset(project:number,blob:Blob,index:number):Promise<string>{
  const form=new FormData();form.append('file',blob,blob.type==='video/mp4'?'reel.mp4':`card-${index+1}.png`);
  const result=await instagramAutomationRequest<{id:string}>(project,'assets','POST',form);return result.id;
}
