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
  if (productPhysical.has(field)) return ['product','brand','pricing','shipping','sns_channel'];
  if (productContent.has(field)) return ['product','brand','sns_channel'];
  if (brandingInputs.has(field)) return ['brand','sns_channel'];
  if (pricingQuantity.has(field)) return ['pricing','shipping','sns_channel'];
  if (pricingFinance.has(field)) return ['pricing','sns_channel'];
  if (shippingInputs.has(field)) return ['shipping','sns_channel'];
  if (snsInputs.has(field) || (field.startsWith('instagram') && !['instagramView','instagramPublishMemo'].includes(field))) return ['sns_channel'];
  return [];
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
  return { ...restored, [flags[step]]:'완료', ...(step === 'brand' ? { brandingDirty:'NO' } : {}) };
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
  if (previous[field] === value) return previous as StudioValues;
  const completedStep = (Object.keys(flags) as WorkflowStep[])
    .find(step => flags[step] === field && value === '완료');
  if (completedStep) return { ...applyStageConfirmation(previous, completedStep), [field]: value };
  const affected = impactedStagesForEdit(field).filter(step =>
    !(step === 'brand' && previous.brandingExists === 'YES' && !brandingInputs.has(field)));
  const needsReview = new Set(reviewRequiredSteps(previous));
  for (const step of affected) {
    if (previous[flags[step]] === '완료') needsReview.add(step);
  }
  return {
    ...previous,
    ...Object.fromEntries(affected.map(step => [flags[step], ''])),
    ...(affected.includes('brand') ? {brandingDirty:'YES'} : {}),
    [field]: value,
    reviewSteps: workflowOrder.filter(step => needsReview.has(step)).join('|'),
    ...(field === 'projectName' ? { projectNameEdited: true } : {}),
    ...(field === 'snsCount' ? { snsSlide: 1 } : {}),
  };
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
  return { ...next, brandingConceptName: record.conceptName,
    brandName: record.brandName ?? '', slogan: record.slogan ?? '',
    tone: record.tone ?? '', brandTone: record.tone ?? '' };
}
