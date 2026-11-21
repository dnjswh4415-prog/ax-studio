import type { ReactNode } from 'react';
type PricingIconKind = 'product' | 'sale' | 'delivery' | 'cost' | 'summary' | 'factory' | 'calendar' | 'inventory' | 'lock';
const paths: Record<PricingIconKind, ReactNode> = {
  factory: <><path d="M3 21V4h4v10l6-4v4l6-4v11H3Z"/><path d="M7 21v-3m5 3v-3m5 3v-3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></>,
  inventory: <><rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v13h14V8m-9 4h4"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
  product: <>
    <path d="m3 7 9-4 9 4-9 4-9-4Z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>
  </>,
  sale: <>
    <path d="M4 4h8l9 9-8 8-9-9V4Z"/><circle cx="8.5" cy="8.5" r="1.4"/>
  </>,
  delivery: <>
    <path d="M2 6h12v11H2V6ZM14 10h4l4 4v3h-8v-7Z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>
  </>,
  cost: <>
    <path d="M4 6h16v14H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13"/>
    <path d="M20 11h-7a3 3 0 0 0 0 6h7v-6Z"/><circle cx="15" cy="14" r="1"/>
  </>,
  summary: <>
    <rect x="4" y="2" width="16" height="20" rx="2"/>
    <path d="M8 6h8M8 10h8M8 14h2m3 0h3M8 18h2m3 0h3"/>
  </>,
};
export function PricingIcon({ kind }: { kind: PricingIconKind }) {
  return <span className="ax-p4-card-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor">
      {paths[kind] as ReactNode}
    </svg>
  </span>;
}
