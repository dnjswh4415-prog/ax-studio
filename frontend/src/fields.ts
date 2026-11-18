import type { StudioValues } from './interaction';

/** Display labels remain in the design; state and API data use stable keys. */
export const fieldKeys = {
  이메일: 'email',
  비밀번호: 'password',
  '비밀번호 확인': 'passwordConfirmation',
  이름: 'name',
  전화번호: 'phone',
  '프로젝트 이름 · 필수': 'projectName',
  '작품 소개 · 필수': 'projectDescription',
  '판매 경험 / 준비한 자료': 'salesPreparation',
  '희망 일정 / 제약 조건 · 선택': 'scheduleConstraints',
  '상품명 · 필수': 'productName',
  '소재 · 필수': 'material',
  '상품 구성': 'productContents',
  크기: 'dimensions',
  '사용 방법': 'usageInstructions',
  '작품에 담은 의도': 'creativeIntent',
  '타깃 고객': 'targetCustomer',
  '사용 상황': 'useCase',
  '차별점 · 3/3': 'differentiation', // 이전 저장 데이터 호환
  '상품 차별점': 'differentiation',
  브랜드명: 'brandName',
  슬로건: 'slogan',
  말투: 'brandTone',
  '제작 방식': 'productionMethod',
  '제작 가능 수량': 'productionCapacity',
  '목표 수량 / 제작 기간': 'productionSchedule',
  '검수·포장·출고': 'fulfillmentSchedule',
  '초기 보유 수량': 'initialInventory',
  '배송비 / 배송 지역': 'shippingPolicy',
  제목: 'storyTitle',
  '상품 소개': 'storyBody',
  '검토용 공유 링크': 'reviewUrl',
  '펀딩 참여 URL': 'fundingUrl',
  '언제 배송되나요?': 'faqDelivery',
  '상품 구성은 무엇인가요?': 'faqContents',
  '배송비는 얼마인가요?': 'faqShipping',
  '개당 상품 원가 (원)': 'unitCost',
  '전체 제작 수량 (개)': 'productionQuantity',
  '예상 판매 수량 (개)': 'expectedSales',
  '개당 판매 가격 (원)': 'unitPrice',
  '건당 실제 배송비 (원)': 'shippingCost',
  '고객에게 받는 배송비 (원)': 'shippingCharged',
  '초기 고정비 (원)': 'fixedCost',
  '판매 수수료 (%)': 'salesFeePercent',
} as const;

export function fieldKey(labelOrKey: string): string {
  return fieldKeys[labelOrKey as keyof typeof fieldKeys] ?? labelOrKey;
}

/** Accept old initial values/drafts/results. A canonical key wins if both exist. */
export function normalizeValues(values: Readonly<StudioValues>): StudioValues {
  const result: StudioValues = {};
  for (const [key, value] of Object.entries(values)) result[fieldKey(key)] = value;
  for (const [key, value] of Object.entries(values)) if (fieldKey(key) === key) result[key] = value;
  return result;
}

/**
 * Merge DB-restored form data without overwriting values the user has already typed.
 * This is hydration, not a workflow edit; it must not invalidate confirmed steps.
 */
export function hydrateMissingFields(
  current: Readonly<StudioValues>,
  loaded: Readonly<StudioValues>,
): StudioValues {
  const missing = Object.entries(loaded).filter(([key]) => current[key] === undefined);
  return missing.length
    ? { ...current, ...Object.fromEntries(missing) }
    : current as StudioValues;
}

export function isSensitiveField(key: string): boolean {
  return key.includes('비밀번호') || /password|token|secret/i.test(key);
}

export function projectValues(values: Readonly<StudioValues>): StudioValues {
  return Object.fromEntries(
    Object.entries(normalizeValues(values)).filter(
      ([key]) =>
        !isSensitiveField(key) &&
        !['email', 'name', 'phone', 'rememberMe', 'termsAgreed', 'showPassword',
          'coachQuestion', 'coachAnswer', 'coachHelpful'].includes(key),
    ),
  );
}
