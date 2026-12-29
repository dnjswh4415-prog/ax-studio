/** Limit paid calls to a small batch, checkpoint before starting the next batch.
 *  No automatic retries: failed roles can be explicitly retried by the user. */
export type CampaignOutcome<R,A> =
  | {role:R;ok:true;asset:A}
  | {role:R;ok:false;error:unknown};

export async function runCampaignBatches<R,A>(
  roles:readonly R[],
  generate:(role:R)=>Promise<A>,
  checkpoint:(outcomes:CampaignOutcome<R,A>[])=>Promise<boolean|void>,
  onSettled:(outcome:CampaignOutcome<R,A>,completed:number,total:number)=>void,
  isCurrent:()=>boolean,
  concurrency:1|2|3=2,
):Promise<void>{
  const queue=[...new Set(roles)];
  let completed=0;
  for(let offset=0;offset<queue.length;offset+=concurrency){
    if(!isCurrent())return;
    const batch=queue.slice(offset,offset+concurrency);
    const outcomes=await Promise.all(batch.map(async(role):Promise<CampaignOutcome<R,A>>=>{
      let outcome:CampaignOutcome<R,A>;
      try{outcome={role,ok:true,asset:await generate(role)};}
      catch(error){outcome={role,ok:false,error};}
      completed++;
      if(isCurrent())onSettled(outcome,completed,queue.length);
      return outcome;
    }));
    if(!isCurrent())return;
    if(await checkpoint(outcomes)===false)return;
  }
}
