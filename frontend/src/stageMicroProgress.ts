import type { StudioValues } from './interaction';
import { workflowStepForScreen, type WorkflowStep } from './workflow';

export interface StageMicroProgress {
  stage: WorkflowStep;
  index: number;
  labels: readonly string[];
  current: string;
}

/**
 * One shared within-stage progress model, independent of the Figma canvas.
 * Index means the currently visible substep, not number of confirmed stages.
 */
export function stageMicroProgress(screen: string, values: Readonly<StudioValues>): StageMicroProgress | null {
  const stage = workflowStepForScreen(screen);
  if (!stage) return null;
  let labels: readonly string[];
  let index = 0;
  switch (stage) {
    case 'product':
      labels = ['상품 기본 정보', '타깃·사용 상황', '차별점'];
      index = screen.startsWith('target') ? (/(edit|revised|proposal|applied)/.test(screen) ? 2 : 1) : 0;
      break;
    case 'brand':
      labels = screen === 'naming_manual' ? ['브랜드 이름'] : ['2-1 브랜드 방향', '2-2 브랜드 이름'];
      index = screen.startsWith('naming') ? labels.length - 1 : 0;
      break;
    case 'pricing':
      labels = ['판매 정보 입력', '예상 손익 확인', '판매 계획 확정'];
      index = ['analysis', 'confirm', 'done'].includes(String(values.pricingSubstep ?? ''))
        ? (values.pricingSubstep === 'analysis' ? 1 : 2) : 0;
      break;
    case 'shipping':
      labels = ['제작·배송 정보 입력', '일정·비용 계산', '제작·배송 확정'];
      index = ['review', 'done'].includes(String(values.shippingSubstep ?? ''))
        ? (values.shippingSubstep === 'review' ? 1 : 2) : 0;
      break;
    case 'sns_channel': {
      if (screen === 'sns_instagram') {
        labels = ['홍보 채널 선택','계정 연결','홍보 형식','구성·분량','내용 입력','결과 확인'];
        const steps = ['connect','format','settings','content','review'];
        index = Math.max(0, steps.indexOf(String(values.instagramView || 'connect'))) + 1;
        break;
      }
      labels = ['홍보 채널 선택', '영상 구성안', 'AI 영상 제작', '영상·썸네일 준비', '제목·설명 및 게시'];
      if (screen === 'sns_channel' || screen === 'sns_channel_variant') index = 0;
      else {
        const view = String(values.youtubeView ?? 'choose');
        index = view === 'publish' || view === 'success' ? 4
          : view === 'complete' || view === 'video' ? 3
          : view === 'coach' || view === 'making' ? 2
          : 1;
      }
      break;
    }
  }
  return { stage, index, labels, current: labels[index] };
}
