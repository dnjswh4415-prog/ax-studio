export const MAX_CAMPAIGN_RETRIES=2;
export type CampaignRetryBudget={remaining:number};
export function campaignRetryBudget():CampaignRetryBudget{return {remaining:MAX_CAMPAIGN_RETRIES};}
export async function withCampaignRetry<T>(create:(feedback:string)=>Promise<T>,budget:CampaignRetryBudget,
  reviewFeedback:(error:unknown)=>string|null,onRetry:()=>void):Promise<T>{
  try{return await create('');}
  catch(error){
    const feedback=reviewFeedback(error);
    if(feedback===null||budget.remaining<=0)throw error;
    budget.remaining--;onRetry();
    return create(feedback);
  }
}
