import type { ProductData } from './productApi';

/** Exactly these six persisted fields must be real user input before advancing. */
export const requiredProductFields = [
  { key: 'productName', label: '상품명', maxLength: 200 },
  { key: 'material', label: '소재', maxLength: 500 },
  { key: 'productContents', label: '상품 구성' },
  { key: 'dimensions', label: '크기', maxLength: 200 },
  { key: 'usageInstructions', label: '사용 방법' },
  { key: 'creativeIntent', label: '작품에 담은 의도' },
] as const;

export type ProductValidation =
  | { ok: true; data: ProductData }
  | { ok: false; message: string; firstKey: keyof ProductData };

/**
 * Reject empty or whitespace-only examples before any API request.
 * Both Save and AI proposal use this same validation.
 */
export function validateProductData(values: Readonly<Record<string, unknown>>): ProductValidation {
  const product = {} as ProductData;
  const missing: string[] = [];
  let firstKey: keyof ProductData = 'productName';
  for (const item of requiredProductFields) {
    const text = typeof values[item.key] === 'string' ? (values[item.key] as string).trim() : '';
    product[item.key] = text;
    if (!text) {
      if (!missing.length) firstKey = item.key;
      missing.push(item.label);
    } else if ('maxLength' in item && text.length > item.maxLength) {
      return { ok: false, message: `${item.label}은(는) ${item.maxLength}자 이내로 작성해주세요.`,
        firstKey: item.key };
    }
  }
  if (missing.length) {
    return { ok: false, message: `필수 항목을 작성해주세요: ${missing.join(', ')}`, firstKey };
  }
  return { ok: true, data: product };
}
