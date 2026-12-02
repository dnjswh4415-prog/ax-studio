export function BrandProgress({ name, step, total }: { name: string; step: number; total: number }) {
  return (
    <div className="ax-brand-progress" aria-label={`${name}, ${total}단계 중 ${step}단계`}>
      <span className="ax-brand-track" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? 'filled' : ''}/>)}
      </span>
      <strong>{name}</strong><span>{step} / {total}</span>
    </div>
  );
}

export function BrandGuidance() {
  return (
    <aside className="ax-brand-guidance">
      <strong>브랜드를 고를 때 확인할 세 가지</strong>
      <p>전하려는 의미, 읽기 쉬운 이름, 상품과 어울리는 말투를 함께 확인해보세요.</p>
    </aside>
  );
}
