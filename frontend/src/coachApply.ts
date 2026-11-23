import type { StudioValues } from './interaction';
import { applyWorkflowEdit } from './workflowEdits';

const allowed: Record<string, readonly string[]> = {
  product: ['productName','material','productContents','dimensions','usageInstructions','creativeIntent',
    'targetCustomer','useCase','differentiation'],
  brand: ['brandName','slogan','tone','brandTone'],
  pricing: ['unitCost','productionQuantity','expectedSales','unitPrice',
    'shippingCost','shippingCharged','fixedCost','salesFeePercent'],
  shipping: ['productionMethod','shippingStartDate','shippingDailyCapacity','shippingBufferDays',
    'shippingPackingDays','shippingSampleCount','shippingDefectCount'],
  sns: ['youtubeTopic','youtubeObjective','youtubeTitle','youtubeDescription','youtubeTags','snsChannel','snsGoal'],
  instagram: ['instagramTitle','instagramDescription','instagramCaption'],
};
function group(screen: string) {
  if (/^(product|target)(_|$)/.test(screen)) return 'product';
  if (/^(brand|naming)(_|$)/.test(screen)) return 'brand';
  if (screen === 'pricing' || screen === 'shipping') return screen;
  if (screen === 'sns_instagram') return 'instagram';
  if (screen.startsWith('sns_')) return 'sns';
  return '';
}
export function allowedCoachFields(screen: string): readonly string[] {
  return allowed[group(screen)] || [];
}
export function applyCoachPatch(
  screen: string,
  values: Readonly<StudioValues>,
  proposals: Readonly<Record<string, string>>,
): { next: StudioValues; applied: string[] } {
  const permitted = new Set(allowedCoachFields(screen));
  let next = values as StudioValues;
  const applied: string[] = [];
  for (const [key, proposed] of Object.entries(proposals)) {
    if (!permitted.has(key) || typeof proposed !== 'string') continue;
    const value = proposed.trim();
    const maxLength = key === 'youtubeDescription' ? 3500 : key === 'instagramCaption' ? 2200
      : key === 'instagramTitle' ? 30 : key === 'instagramDescription' ? 50 : 900;
    if (!value || value.length > maxLength
      || /[<>]/.test(value)) continue;
    if (group(screen) === 'pricing'
      || group(screen) === 'shipping' && key !== 'productionMethod' && key !== 'shippingStartDate') {
      const numeric = Number(value.replaceAll(',', ''));
      if (!Number.isFinite(numeric) || numeric < 0 ||
          numeric > (key === 'salesFeePercent' ? 100 : 1e9)) continue;
    }
    if (key === 'snsChannel' && value !== '유튜브') continue;
    if (key === 'shippingStartDate' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) continue;
    if (next[key] === value) continue;
    next = applyWorkflowEdit(next, key, value);
    applied.push(key);
  }
  return { next, applied };
}
