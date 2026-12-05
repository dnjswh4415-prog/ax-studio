import { handleProtectedUnauthorized } from './sessionGuard';
export type PublicationStatus = 'QUEUED'|'UPLOADING'|'PROCESSING'|'PUBLISHING'|'PUBLISHED'|'FAILED'|'CANCELLED'|'UNKNOWN';
export interface InstagramPublication {
  id:string;accountId:number;status:PublicationStatus;stage:string;completedItems:number;totalItems:number;
  scheduledAt:string|null;createdAt:string;permalink:string|null;mediaId:string|null;errorCode:string|null;errorMessage:string|null;
  mediaType:'IMAGE'|'REELS';
}
export interface InstagramCapabilities {
  accountId:number;username:string;permissions:string[];serverEnabled:boolean;publish:boolean;
  userTags:boolean;collaborators:boolean;
}
export interface PublicationRequest {accountId:number;assetIds:string[];caption:string;snapshot:unknown;idempotencyKey:string;approved:true;scheduledAt:string|null;mediaType:'IMAGE'}
export interface InstagramGenerationJob {id:string;status:'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED'|'CANCELLED';errorMessage:string|null;
 baseJobId?:string;
 configuration:{count:number;format:string;goal:string;size?:string;width?:number;height?:number;aspectRatio?:string};
 result:{cards:{role:string;title:string;body:string;imagePrompt:string;visualDirection?:string;cta?:string;usesOriginal?:boolean;generatedImageId?:string;sourceImageIds?:string[];imageStatus?:string;clientCardId?:string;cardId?:string;replacementImageId?:string;initialGeneratedImageId?:string;initialGenerationJobId?:string;initialCardIndex?:number}[];caption:string;coaching:string;needsConfirmation:string[];contentTitle?:string;concept?:string;keyMessage?:string;targetAudience?:string;hashtags?:string[];stage?:string;imageModel?:string;designDirection?:string;revisionPlanned?:boolean;revisionKind?:'IMAGE'|'COPY'|'MIXED'|'NONE';revisionSummary?:string;changeCaption?:boolean;changedCards?:number[]}|null;inputTokens:number|null;outputTokens:number|null;model:string|null}
export class InstagramApiError extends Error { constructor(message:string,public code:string,public status:number){super(message);} }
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
    if(!response.ok)throw new InstagramApiError(result?.message || `Instagram 요청 실패 (HTTP ${response.status})`,result?.code||'INSTAGRAM_REQUEST_FAILED',response.status);
    return result as T;
  }catch(error){
    if(error instanceof DOMException && error.name==='TimeoutError')throw new Error('응답 대기 시간이 지났습니다. 게시 이력에서 접수 여부를 확인한 뒤 같은 요청을 다시 확인해 주세요.');
    throw error;
  }
}
export const listInstagramPublications=(p:number)=>instagramAutomationRequest<InstagramPublication[]>(p,'publications');
export const createInstagramPublication=(p:number,body:PublicationRequest)=>instagramAutomationRequest<InstagramPublication>(p,'publications','POST',body);
export async function uploadInstagramAsset(project:number,blob:Blob,index:number):Promise<string>{
  const form=new FormData();form.append('file',blob,`card-${index+1}.png`);
  const result=await instagramAutomationRequest<{id:string}>(project,'assets','POST',form);return result.id;
}
export async function loadInstagramSourceBlob(project:number,id:string,generated=false):Promise<Blob>{
  const token=sessionStorage.getItem('ax_access_token');
  const response=await fetch(`/api/ax/projects/${project}/instagram/assets/${encodeURIComponent(id)}/${generated?'generated-file':'file'}`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store',signal:AbortSignal.timeout(45000)});
  handleProtectedUnauthorized(response.status,token);
  if(!response.ok)throw new Error('저장된 프로젝트 이미지를 불러오지 못했어요. 다시 시도해 주세요.');
  return response.blob();
}
