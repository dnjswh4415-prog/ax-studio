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
