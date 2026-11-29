import type {CampaignImage,CampaignRole,DetailReview} from '../../detailPageApi';
export const qualityReady=(review:DetailReview)=>review.verdict==='ready'&&review.issues.length===0;
export type AutoQualityResult={assets:CampaignImage[];replaced:CampaignRole[];unresolved:string[];attempts:number};
/** One explicit run. A failed candidate never overwrites the previous asset.
 * At most two regeneration calls across the entire page, even if many fail. */
export async function repairCampaignAssets(assets:CampaignImage[],allowed:CampaignRole[],
 review:(asset:CampaignImage)=>Promise<DetailReview>,
 regenerate:(asset:CampaignImage,review:DetailReview)=>Promise<CampaignImage>,
 onProgress:(message:string)=>void):Promise<AutoQualityResult>{
 const next=[...assets],replaced:CampaignRole[]=[],unresolved:string[]=[];
 let attempts=0;
 for(const [i,asset] of assets.entries()){
   if(!allowed.includes(asset.role))continue;
   onProgress('광고 이미지 '+(i+1)+' / '+assets.length+' 검수');
   let assessment=await review(asset);
   if(qualityReady(assessment))continue;
   while(attempts<2){
     attempts++;
     onProgress('문제 이미지 재생성 '+attempts+' / 2');
     const candidate=await regenerate(asset,assessment);
     if(candidate.role!==asset.role||!candidate.data)throw new Error('재생성 이미지 역할이 올바르지 않아요.');
     assessment=await review(candidate);
     if(qualityReady(assessment)){
       next[i]=candidate;replaced.push(asset.role);break;
     }
   }
   if(!qualityReady(assessment))unresolved.push(asset.role+': '+(assessment.issues.join(' / ')||assessment.summary));
 }
 return {assets:next,replaced,unresolved,attempts};
}
