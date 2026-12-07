import type { StudioValues } from './interaction';
import { normalizeValues, projectValues } from './fields';
import { applyStageConfirmation, applyWorkflowEdit, reviewRequiredSteps } from './workflowEdits';
import type { WorkflowStep } from './workflow';

/**
 * Official DB values are the baseline. A saved draft is the user's latest
 * editable copy (including intentional empty strings), not a source for
 * passwords, tokens, or Figma examples.
 */
export function restoreWorkspaceValues(
  persisted: Readonly<StudioValues>,
  branding: Readonly<StudioValues>,
  draft: Readonly<StudioValues> | null | undefined,
): StudioValues {
  return {
    ...normalizeValues(persisted),
    ...normalizeValues(branding),
    ...projectValues(draft || {}),
  };
}

type OfficialStage = {
  step: 'brand' | 'pricing' | 'shipping';
  confirmed: boolean;
  fields: StudioValues;
  dependencies?: StudioValues;
  canRestore?: boolean;
};
const flags: Record<OfficialStage['step'], string> = {brand:'p2',pricing:'p4',shipping:'p5'};
function equivalent(key:string,a:unknown,b:unknown):boolean {
  const x=String(a??'').trim(), y=String(b??'').trim();
  if (/^(unitCost|unitPrice|productionQuantity|expectedSales|shippingCost|shippingCharged|fixedCost|salesFeePercent|shippingDailyCapacity|shippingBufferDays|shippingPackingDays|shippingSampleCount|shippingDefectCount)$/.test(key)
      && x!=='' && y!=='' && Number.isFinite(Number(x.replaceAll(',',''))) && Number.isFinite(Number(y.replaceAll(',',''))))
    return Number(x.replaceAll(',',''))===Number(y.replaceAll(',',''));
  return x===y;
}
/**
 * Repair only approvals supported by a successful dedicated DB read and matching
 * inputs. Missing/failed requests are not evidence; intentional blank or edited
 * draft values always win. Never infer the SNS or product approval from text.
 */
export function reconcileOfficialStages(
  values:Readonly<StudioValues>, stages:ReadonlyArray<OfficialStage>,
):StudioValues {
  let next={...values};
  for(const record of stages){
    const flag=flags[record.step];
    const fields={...record.fields,...record.dependencies};
    const matches=Object.entries(fields).every(([key,value])=>next[key]===undefined || equivalent(key,next[key],value));
    if(!record.confirmed || !matches){
      if(next[flag]==='완료')next=applyWorkflowEdit(next,flag,'');
      continue;
    }
    // Older drafts may have lost flags because product edits were treated as
    // wholesale invalidations. Restore the exact matching official confirmation.
    if(record.canRestore!==false && (next[flag]!=='완료' || reviewRequiredSteps(next).includes(record.step) || (record.step==='brand' && next.brandingDirty==='YES'))){
      for(const [key,value] of Object.entries(record.fields))if(next[key]===undefined)next[key]=value;
      next=applyStageConfirmation(next,record.step as WorkflowStep);
    }
  }
  return next;
}
