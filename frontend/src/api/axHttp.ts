import {handleProtectedUnauthorized} from '../sessionGuard';

export function requireAxToken(message='로그인 후 이용해주세요.'):string{
  const token=sessionStorage.getItem('ax_access_token');
  if(!token)throw new Error(message);
  return token;
}
export function projectApiPath(projectId:number,resource:string,message='프로젝트를 먼저 선택해주세요.'):string{
  if(!Number.isSafeInteger(projectId)||projectId<=0)throw new Error(message);
  return '/api/ax/projects/'+projectId+'/'+resource;
}
/** Same-origin protected requests only; don't add JSON headers to FormData or binary downloads. */
export async function axFetch(path:string,options:RequestInit={},token=requireAxToken()):Promise<Response>{
  if(!path.startsWith('/api/ax/'))throw new Error('Invalid AX API path');
  const headers=new Headers(options.headers);
  headers.set('Authorization','Bearer '+token);
  const response=await fetch(path,{...options,headers});
  handleProtectedUnauthorized(response.status,token);
  return response;
}
export async function axError(response:Response,fallback:string):Promise<string>{
  const value=await response.json().catch(()=>null) as {detail?:string;message?:string}|null;
  return value?.detail||value?.message||fallback;
}
export async function checkedAxFetch(path:string,options:RequestInit={},fallback='요청 실패',token?:string):Promise<Response>{
  const response=await axFetch(path,options,token);
  if(!response.ok)throw new Error(await axError(response,fallback+' (HTTP '+response.status+')'));
  return response;
}
