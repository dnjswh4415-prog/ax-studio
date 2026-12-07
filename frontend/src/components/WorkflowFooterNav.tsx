import { useContext } from 'react';
import { StudioContext } from '../interaction';

type ScreenLinks = { previous: string; next: string | null; nextLabel: string };
/**
 * Small shared footer for Figma task pages that do not own an internal
 * previous/next footer. Pricing, shipping and YouTube already have their
 * own validated server-backed flows, so this navigation never bypasses them.
 */
function routes(screen: string, brandName: unknown, concept: unknown): ScreenLinks | null {
  if (screen === 'product') return { previous: 'plan', next: 'target', nextLabel: '상품 정보 저장하고 다음 →' };
  if (screen.startsWith('target')) return { previous: 'product', next: 'brand', nextLabel: '상품기획 확정하고 다음 →' };
  if (screen === 'brand') return { previous: 'target_edit', next: null, nextLabel: '이름 정하기 →' };
  if (screen === 'brand_a' || screen === 'brand_b') return {
    previous: 'target_edit', next: screen === 'brand_a' ? 'naming' : 'naming_b', nextLabel: '이름 정하기 →',
  };
  if (screen.startsWith('naming')) return {
    previous: screen === 'naming_manual' ? 'target_edit' : concept === 'B' ? 'brand_b' : 'brand_a',
    next: String(brandName ?? '').trim() ? 'pricing' : null, nextLabel: '브랜딩 완료 · 판매 계획으로',
  };
  if (screen === 'sns_channel' || screen === 'sns_channel_variant') return null;
  return null;
}

export function WorkflowFooterNav() {
  const studio = useContext(StudioContext);
  if (!studio) return null;
  const route = routes(studio.screen, studio.values.brandName, studio.values.brandingConcept);
  if (!route) return null;
  return (
    <nav className="ax-workflow-bottom-nav" aria-label="이전·다음 작업 이동">
      <button type="button" onClick={() => studio.navigate(route.previous)}>← 이전 단계</button>
      <button type="button" className="ax-workflow-next" disabled={!route.next || studio.draftStatus === 'saving'}
        onClick={() => route.next && studio.navigate(route.next)}>
        {route.nextLabel}
      </button>
    </nav>
  );
}
