export const workflowSteps = {
  product: { label: '1. 상품기획', screen: 'product' },
  brand: { label: '2. 브랜딩', screen: 'brand' },
  pricing: { label: '3. 판매 계획', screen: 'pricing' },
  shipping: { label: '4. 제작·배송', screen: 'shipping' },
  sns_channel: { label: '5. 홍보 및 SNS', screen: 'sns_channel' },
} as const;
export type WorkflowStep = keyof typeof workflowSteps;

/** The single canonical sequence for navigation, progress and dependency checks. */
export const workflowOrder: readonly WorkflowStep[] = [
  'product', 'brand', 'pricing', 'shipping', 'sns_channel',
];

export function workflowStepForScreen(screen: string): WorkflowStep | undefined {
  if (/^(product|target)(_|$)/.test(screen)) return 'product';
  if (/^(brand|naming)(_|$)/.test(screen) && screen !== 'brand_goal') return 'brand';
  if (screen.startsWith('sns_')) return 'sns_channel';
  if (screen === 'pricing' || screen === 'shipping') return screen;
  return undefined;
}


/** Shared project toolbar scope. Preparation is before stage 1; it must
 * still use the same header without pretending a workflow step is complete. */
export function isProjectWorkspaceScreen(screen: string): boolean {
  return !!workflowStepForScreen(screen) ||
    /^(setup|plan|story(?:_.*)?|preview(?:_.*)?|document(?:_.*)?|check(?:_.*)?|share|external(?:_.*)?|marketing_schedule|faq|analytics)$/.test(screen);
}

// A/B are persisted choices, not independent page-local state.
export function brandNamingScreen(values: Readonly<Record<string, unknown>>):
  'brand' | 'naming' | 'naming_b' | 'naming_manual' {
  if (values.brandingExists === 'YES' || values.brandingConcept === 'MANUAL') return 'naming_manual';
  if (values.brandingConcept === 'B') return 'naming_b';
  if (values.brandingConcept === 'A') return 'naming';
  return 'brand';
}
