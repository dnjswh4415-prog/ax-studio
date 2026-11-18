import type { StudioValues } from './interaction';

/**
 * All edits to persisted AX step inputs go through this policy.
 *
 * Changing an earlier confirmed input invalidates its step and all dependent
 * steps. Hydrating a saved DB record is NOT an edit and must use
 * StudioContext.hydratePageValues instead.
 *
 * Completion flags are deliberately not set here: only successful stage
 * confirmation APIs are allowed to set a stage to "완료".
 */
const productInputs = new Set([
  'productName', 'material', 'productContents', 'dimensions',
  'usageInstructions', 'creativeIntent', 'targetCustomer', 'useCase',
  'differentiation',
]);
const brandingInputs = new Set([
  'brandName', 'slogan', 'tone', 'brandTone', 'brandingConcept',
]);
const pricingInputs = new Set([
  'unitCost', 'productionQuantity', 'expectedSales', 'unitPrice',
  'shippingCost', 'shippingCharged', 'fixedCost', 'salesFeePercent',
]);
const shippingInputs = new Set([
  'shippingDailyCapacity', 'shippingBufferDays', 'shippingPackingDays',
  'shippingSampleCount', 'shippingDefectCount', 'shippingStartDate',
  'productionMethod',
]);
const youtubeInputs = new Set([
  'youtubeTitle', 'youtubeDescription', 'youtubeTags', 'youtubePrivacy',
  'youtubeTopic', 'youtubeObjective',
]);

/** A fresh object for each call, so React never shares a mutable patch. */
export function invalidatedStagesForEdit(field: string): StudioValues {
  if (productInputs.has(field)) {
    return { p1: '', p2: '', p4: '', p5: '', p3: '', brandingDirty: 'YES' };
  }
  if (brandingInputs.has(field)) {
    return { p2: '', p4: '', p5: '', p3: '', brandingDirty: 'YES' };
  }
  if (pricingInputs.has(field)) return { p4: '', p5: '', p3: '' };
  if (shippingInputs.has(field)) return { p5: '', p3: '' };
  if (youtubeInputs.has(field)) return { p3: '' };
  return {};
}

/**
 * Pure reducer used by the main editor. Never mixes Figma example defaults
 * with stored values and never invalidates results on an unchanged value.
 */
export function applyWorkflowEdit(
  previous: Readonly<StudioValues>,
  field: string,
  value: string | number | boolean,
): StudioValues {
  if (previous[field] === value) return previous as StudioValues;

  return {
    ...previous,
    ...invalidatedStagesForEdit(field),
    [field]: value,
    ...(field === 'projectName' ? { projectNameEdited: true } : {}),
    ...(field === 'snsCount' ? { snsSlide: 1 } : {}),
  };
}
