export const workflowSteps = {
  product: { label: '1. 상품기획', screen: 'product' },
  brand: { label: '2. 브랜딩', screen: 'brand' },
  sns_channel: { label: '3. 홍보 및 SNS', screen: 'sns_channel' },
  pricing: { label: '4. 판매 계획', screen: 'pricing' },
  shipping: { label: '5. 제작·배송', screen: 'shipping' },
  story: { label: '6. 소개 페이지', screen: 'story' },
  document: { label: '7. 문서 내보내기', screen: 'document' },
} as const;
export type WorkflowStep = keyof typeof workflowSteps;

export function workflowStepForScreen(screen: string): WorkflowStep | undefined {
  if (/^(product|target)(_|$)/.test(screen)) return 'product';
  if (/^(brand|naming)(_|$)/.test(screen) && screen !== 'brand_goal') return 'brand';
  if (screen.startsWith('sns_')) return 'sns_channel';
  if (screen === 'pricing' || screen === 'shipping') return screen;
  if (/^(story|preview)(_|$)/.test(screen)) return 'story';
  if (/^(document|check)(_|$)/.test(screen)) return 'document';
  return undefined;
}
