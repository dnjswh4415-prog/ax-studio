import type { StudioValues } from './interaction';
import { workflowOrder, type WorkflowStep } from './workflow';

/** Confirmed steps that need re-approval after a related value changes. */
const flags: Record<WorkflowStep, string> = {
  product: 'p1', brand: 'p2', pricing: 'p4', shipping: 'p5', sns_channel: 'p3',
};
const productContent = new Set(['productName','creativeIntent','targetCustomer','useCase','differentiation','usageInstructions']);
const productPhysical = new Set(['material','productContents','dimensions']);
const brandingInputs = new Set(['brandName','slogan','tone','brandTone','brandingConcept']);
const pricingQuantity = new Set(['productionQuantity','expectedSales','shippingCost']);
const pricingFinance = new Set(['unitCost','unitPrice','shippingCharged','fixedCost','salesFeePercent']);
const shippingInputs = new Set(['shippingDailyCapacity','shippingBufferDays','shippingPackingDays',
  'shippingSampleCount','shippingDefectCount','shippingStartDate','productionMethod']);
const snsInputs = new Set(['youtubeTitle','youtubeDescription','youtubeTags','youtubePrivacy',
  'youtubeTopic','youtubeObjective','snsChannel','snsGoal','snsFormat','snsCount']);

/**
 * Only stages whose saved assumptions or published copy may change are affected.
 * A change never deletes the original field values; it revokes an outdated confirmation.
 * Sales quantity and shipping cost must be reviewed in shipping, whereas a brand slogan
 * cannot alter production quantity or freight cost.
 */
export function impactedStagesForEdit(field: string): WorkflowStep[] {
  if (productPhysical.has(field) || productContent.has(field)) return ['product'];
  if (brandingInputs.has(field)) return ['brand','sns_channel'];
  if (pricingQuantity.has(field)) return ['pricing','shipping','sns_channel'];
  if (pricingFinance.has(field)) return ['pricing','sns_channel'];
  if (shippingInputs.has(field)) return ['shipping','sns_channel'];
  if (snsInputs.has(field) || (field.startsWith('instagram') && !['instagramView','instagramPublishMemo'].includes(field))) return ['sns_channel'];
  return [];
}
// Product descriptions are not numeric sales/production inputs. Existing downstream
// work remains approved; surface a non-blocking reminder to check dependent content.
function advisoryStages(field: string): WorkflowStep[] {
  if (productPhysical.has(field)) return ['brand','pricing','shipping','sns_channel'];
  if (productContent.has(field)) return ['brand','sns_channel'];
  return [];
}
export function advisoryReviewSteps(values: Readonly<StudioValues>): WorkflowStep[] {
  return workflowOrder.filter(step => String(values.advisorySteps ?? '').split('|').includes(step));
}
type Origins = Partial<Record<WorkflowStep, Record<string, string>>>;
function readOrigins(values: Readonly<StudioValues>, advisory = false): Origins {
  try {
    const raw = JSON.parse(String(values[advisory?'advisoryOrigins':'reviewOrigins'] ?? '{}'));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const result: Origins = {};
    for (const step of workflowOrder) {
      const entries = raw[step];
      if (entries && typeof entries === 'object' && !Array.isArray(entries)) {
        result[step] = Object.fromEntries(Object.entries(entries)
          .filter(([key, value]) => typeof value === 'string' &&
            (advisory ? advisoryStages(key) : impactedStagesForEdit(key)).includes(step))) as Record<string,string>;
      }
    }
    return result;
  } catch { return {}; }
}
function normalized(field: string, value: unknown): string {
  const text = String(value ?? '').trim();
  const numeric = pricingQuantity.has(field) || pricingFinance.has(field) ||
    (shippingInputs.has(field) && !['shippingStartDate','productionMethod'].includes(field));
  if (numeric && text && /^\d+(?:\.\d*)?$/.test(text.replaceAll(',', ''))) return String(Number(text.replaceAll(',', '')));
  return text;
}
export function reviewRequiredSteps(values: Readonly<StudioValues>): WorkflowStep[] {
  const raw = String(values.reviewSteps ?? '');
  return workflowOrder.filter(step => raw.split('|').includes(step));
}
export function removeReviewStep(values: Readonly<StudioValues>, step: WorkflowStep): StudioValues {
  return { ...values, reviewSteps: reviewRequiredSteps(values).filter(item => item !== step).join('|') };
}
/** Used by page confirmations and before handing the user back to an advanced step. */
export function applyStageConfirmation(values: Readonly<StudioValues>, step: WorkflowStep): StudioValues {
  const restored = removeReviewStep(values, step);
  const origins = readOrigins(values);
  delete origins[step];
  const advice=readOrigins(values,true);delete advice[step];
  return { ...restored, [flags[step]]:'완료', reviewOrigins:JSON.stringify(origins), advisoryOrigins:JSON.stringify(advice),
    advisorySteps:advisoryReviewSteps(values).filter(item=>item!==step).join('|'),
    ...(step === 'brand' ? { brandingDirty:'NO' } : {}) };
}
export function invalidatedStagesForEdit(field: string): StudioValues {
  const affected = impactedStagesForEdit(field);
  const result: StudioValues = {};
  for (const step of affected) result[flags[step]] = '';
  if (affected.includes('brand')) result.brandingDirty = 'YES';
  return result;
}
/**
 * Reconfirm only stages that were actually confirmed. Re-review remains visible
 * after reload, and completing one stage does not silently complete another.
 */
export function applyWorkflowEdit(
  previous: Readonly<StudioValues>,
  field: string,
  value: string | number | boolean,
): StudioValues {
  const explicitStep = (Object.keys(flags) as WorkflowStep[]).find(step => flags[step] === field);
  if (explicitStep && value === '완료') return applyStageConfirmation(previous, explicitStep);
  const origins = readOrigins(previous);
  const needsReview = new Set(reviewRequiredSteps(previous));
  const advisory = new Set(advisoryReviewSteps(previous));
  if (explicitStep && value === '') {
    // A server record is missing or no longer confirmed. Never restore this
    // approval from a local undo baseline; explicit confirmation is required.
    if (previous[field] === '완료') needsReview.add(explicitStep);
    delete origins[explicitStep];
    if (previous[field] === '' && !previous.reviewOrigins) return previous as StudioValues;
    return { ...previous, [field]: '', reviewOrigins:JSON.stringify(origins),
      reviewSteps:workflowOrder.filter(step=>needsReview.has(step)).join('|'),
      ...(explicitStep==='brand'?{brandingDirty:'YES'}:{}) };
  }
  if (previous[field] === value) return previous as StudioValues;
  const next: StudioValues = { ...previous, [field]:value,
    ...(field==='projectName'?{projectNameEdited:true}:{}),
    ...(field==='snsCount'?{snsSlide:1}:{}) };
  if (normalized(field, previous[field]) === normalized(field, value)) return next;
  const hard = impactedStagesForEdit(field);
  const soft = advisoryStages(field).filter(step=>!(step==='brand' && previous.brandingExists==='YES'));
  for (const step of hard) {
    const confirmed = previous[flags[step]] === '완료';
    const tracked = origins[step];
    if (!confirmed && !tracked) {
      // A legacy existing-brand draft may have a name but no explicit p2 flag.
      // Editing that brand must not silently retain the inferred completion.
      if(step==='brand' && previous.brandingDirty!=='YES' && (previous.brandingExists==='YES' || (String(previous.brandName??'').trim() && (previous.brandingConcept==='MANUAL' || String(previous.slogan??'').trim())))){
        needsReview.add(step);next[flags[step]]='';next.brandingDirty='YES';
      }
      continue;
    }
    const changes = tracked ?? {};
    if (!Object.hasOwn(changes,field)) changes[field]=normalized(field,previous[field]);
    if (changes[field]===normalized(field,value)) delete changes[field];
    if (Object.keys(changes).length) {
      origins[step]=changes;needsReview.add(step);next[flags[step]]='';
      if(step==='brand')next.brandingDirty='YES';
    } else {
      delete origins[step];
      if(needsReview.delete(step)) {
        next[flags[step]]='완료';
        if(step==='brand')next.brandingDirty='NO';
      }
    }
  }
  const advice=readOrigins(previous,true);
  for(const step of soft) {
    const tracked=advice[step];
    if(!tracked && (advisory.has(step) || (previous[flags[step]]!=='완료' && !needsReview.has(step))))continue;
    const changes=tracked??{};
    if(!Object.hasOwn(changes,field))changes[field]=normalized(field,previous[field]);
    if(changes[field]===normalized(field,value))delete changes[field];
    if(Object.keys(changes).length){advice[step]=changes;advisory.add(step);}
    else {delete advice[step];advisory.delete(step);}
  }
  return { ...next, reviewOrigins:JSON.stringify(origins),advisoryOrigins:JSON.stringify(advice),
    reviewSteps:workflowOrder.filter(step=>needsReview.has(step)).join('|'),
    advisorySteps:workflowOrder.filter(step=>advisory.has(step)).join('|') };
}

// The server clears name metadata when a genuinely different direction is
// selected. Mirror that in the draft; otherwise a reload resurrects the old name.
export function applyBrandConceptSelection(
  previous: Readonly<StudioValues>,
  record: Readonly<{conceptCode: string; conceptName: string; status: string;
    brandName?: string | null; slogan?: string | null; tone?: string | null}>,
): StudioValues {
  const changed = previous.brandingConcept !== record.conceptCode ||
    (Boolean(previous.brandingConceptName) && previous.brandingConceptName !== record.conceptName);
  // Merely reopening or selecting the same direction must not revoke completion
  // or overwrite an intentionally edited name in the draft.
  if (!changed) return { ...previous, brandingConceptName: record.conceptName };
  let next = applyWorkflowEdit(previous, 'brandingConcept', record.conceptCode);
  if (previous.brandingConcept === record.conceptCode) {
    // An AI regeneration can replace the contents of A/B without changing its letter.
    const review = new Set(reviewRequiredSteps(previous));
    for (const step of ['brand','sns_channel'] as const) {
      if (previous[flags[step]] === '완료') review.add(step);
    }
    next = { ...next, ...invalidatedStagesForEdit('brandingConcept'),
      reviewSteps: workflowOrder.filter(step => review.has(step)).join('|') };
  }
  const origins = readOrigins(next);
  delete origins.brand;
  delete origins.sns_channel;
  return { ...next, reviewOrigins:JSON.stringify(origins), brandingConceptName: record.conceptName,
    brandName: record.brandName ?? '', slogan: record.slogan ?? '',
    tone: record.tone ?? '', brandTone: record.tone ?? '' };
}
