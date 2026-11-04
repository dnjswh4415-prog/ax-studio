import { fieldKey } from './fields';
export const pricingDefaults: Record<string, string> = {
  '개당 상품 원가 (원)': '12000',
  '전체 제작 수량 (개)': '100',
  '예상 판매 수량 (개)': '80',
  '개당 판매 가격 (원)': '24000',
  '건당 실제 배송비 (원)': '3000',
  '고객에게 받는 배송비 (원)': '3000',
  '초기 고정비 (원)': '200000',
  '판매 수수료 (%)': '5',
};
export function calculatePricing(values: Record<string, unknown>) {
  const n = (key: string) =>
    Math.max(
      0,
      Number(
        String(values[fieldKey(key)] ?? values[key] ?? pricingDefaults[key]).replaceAll(',', ''),
      ) || 0,
    );
  const unitCost = n('개당 상품 원가 (원)'),
    quantity = n('전체 제작 수량 (개)'),
    sold = n('예상 판매 수량 (개)');
  const price = n('개당 판매 가격 (원)'),
    shipping = n('건당 실제 배송비 (원)'),
    shippingPaid = n('고객에게 받는 배송비 (원)');
  const fixed = n('초기 고정비 (원)'),
    fee = Math.min(100, n('판매 수수료 (%)')) / 100;
  const revenue = Math.round(sold * (price + shippingPaid));
  const production = Math.round(unitCost * quantity),
    delivery = Math.round(shipping * sold),
    commission = Math.round(price * sold * fee);
  const expenses = production + delivery + commission + fixed;
  const contribution = price + shippingPaid - shipping - price * fee;
  const breakeven = contribution > 0 ? Math.ceil((production + fixed) / contribution) : null;
  return {
    revenue,
    expenses,
    profit: revenue - expenses,
    breakeven,
    production,
    delivery,
    commission,
    fixed,
    quantity,
    sold,
    salesRatio: quantity ? Math.min(1, sold / quantity) : 0,
    breakRatio: quantity && breakeven !== null ? Math.min(1, breakeven / quantity) : 0,
  };
}
