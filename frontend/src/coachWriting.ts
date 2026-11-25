import type { StudioValues } from './interaction';

const fieldsByScreen: [RegExp, string[]][] = [
  [/^(goal|brand_goal|store_goal|channel)/, ['goal', 'salesChannel']],
  [/^setup/, ['projectName', 'projectDescription', 'salesExperience', 'preparedMaterials', 'otherMaterial', 'startMonth', 'setupConstraints']],
  [/^product/, ['productName', 'material', 'productContents', 'dimensions', 'usageInstructions', 'creativeIntent']],
  [/^target/, ['targetCustomer', 'useCase', 'differentiation']],
  [/^(brand|naming)/, ['brand', 'brandName', 'slogan', 'brandTone', 'tone']],
  [/^sns_instagram$/, ['snsChannel', 'snsFormat', 'snsCount', 'snsGoal', 'instagramView', 'instagramTitle', 'instagramDescription', 'instagramCaption', 'instagramCards', 'instagramImageCount']],
  [/^sns_youtube$/, ['snsChannel', 'snsFormat', 'snsCount', 'snsGoal', 'youtubeTopic', 'youtubeObjective', 'youtubeTitle', 'youtubeDescription', 'youtubeTags']],
  [/^sns_/, ['snsChannel', 'snsFormat', 'snsCount', 'snsGoal']],
  [/^pricing/, ['unitCost', 'productionQuantity', 'expectedSales', 'unitPrice', 'shippingCost', 'shippingCharged', 'fixedCost', 'salesFeePercent']],
  [/^shipping/, ['productionMethod', 'productionCapacity', 'productionSchedule', 'fulfillmentSchedule', 'initialInventory', 'shippingPolicy', 'shippingStartDate', 'shippingDailyCapacity', 'shippingBufferDays', 'shippingPackingDays', 'shippingSampleCount', 'shippingDefectCount']],
  [/^(story|preview|document)/, ['storyTitle', 'storyBody']],
  [/^faq/, ['faqDelivery', 'faqContents', 'faqShipping']],
];

export function currentCoachWriting(screen: string, values: StudioValues, samples: StudioValues): StudioValues {
  const fields = fieldsByScreen.find(([pattern]) => pattern.test(screen))?.[1] ?? [];
  const result: StudioValues = {};
  for (const key of fields) {
    const value = values[key];
    if (value === samples[key]) continue;
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = value;
    if (typeof value === 'string') result[key] = [...value].slice(0,
      key === 'youtubeDescription' ? 3500 : key === 'instagramCaption' ? 2200 : key === 'instagramCards' ? 7000 : 900).join('');
  }
  return result;
}
