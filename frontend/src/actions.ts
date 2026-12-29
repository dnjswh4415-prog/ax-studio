import type { StudioAction, StudioContextValue, StudioValues } from './interaction';
import { saveAxDraft } from './draftApi';
import { projectValues } from './fields';
import { applyStageConfirmation } from './workflowEdits';

/** Behavior is independent of the displayed label and Figma layer name. */
export type StudioInteraction =
  | { type: 'navigate'; screen: string; values?: StudioValues }
  | { type: 'action'; name: StudioAction; values?: StudioValues }
  | { type: 'set'; key: string; value: string | number | boolean }
  | { type: 'toggle'; key: string }
  | { type: 'save' | 'next' | 'previous' | 'applyRecommendation' };

const next: Record<string, string> = {
  goal: 'goal_selected', goal_selected: 'channel', channel: 'channel_selected',
  channel_selected: 'setup', setup: 'plan', plan: 'product', product: 'target',
  target: 'target_applied', target_applied: 'brand', target_edit: 'target_revised',
  target_revised: 'brand', brand: 'brand_a', brand_a: 'naming', brand_b: 'naming_b',
  naming: 'naming_selected', naming_b: 'naming_selected', naming_manual: 'naming_selected',
  naming_selected: 'pricing', naming_mermun: 'pricing', naming_ongeol: 'pricing',
  sns_channel: 'sns_youtube', sns_channel_variant: 'sns_youtube', sns_youtube: 'home', sns_format: 'sns_settings',
  sns_format_variant_a: 'sns_settings', sns_format_variant_b: 'sns_settings',
  sns_settings: 'sns_preview', sns_preview: 'story', pricing: 'shipping',
  shipping: 'sns_channel', story: 'story_applied', story_applied: 'preview',
  story_edit: 'preview', story_manual: 'story_edit', preview: 'document',
  preview_mobile: 'document', document: 'document_preview',
  document_preview: 'document_export', document_export: 'check', check: 'check_1',
  check_1: 'check_2', check_2: 'check_ready', check_ready: 'external',
  external: 'external_saved',
};
const previous: Record<string, string> = {
  sns_channel: 'shipping', sns_channel_variant: 'shipping', sns_youtube: 'sns_channel',
  sns_format: 'sns_channel', sns_format_variant_a: 'sns_channel',
  sns_format_variant_b: 'sns_channel', sns_settings: 'sns_format',
  sns_preview: 'sns_settings',
};

/**
 * 완료 여부와 화면을 DB 임시저장에 함께 기록한다.
 * 성공했을 때만 다음 화면으로 이동하며, 실패 시 체크 표시를 부여하지 않는다.
 * 프로젝트마다 활성 프로젝트 ID에 연결된 기존 DRAFT_SNAPSHOT API를 사용한다.
 */
function completeStage(
  c: StudioContextValue, nextScreen: string, step: number, extra: StudioValues = {},
) {
  const stage = step===3?'sns_channel':step===4?'pricing':step===5?'shipping':undefined;
  const completedValues: StudioValues = stage
    ? applyStageConfirmation({...c.values,...extra},stage)
    : {...c.values,...extra,[`p${step}`]:'완료'};
  void saveAxDraft(nextScreen, projectValues(completedValues))
    .then(() => {
      c.setValue(`p${step}`,'완료');
      c.navigate(nextScreen, { ...extra, [`p${step}`]: '완료' });
    })
    .catch((error: unknown) => {
      c.notice(error instanceof Error ? error.message : '완료 상태 저장에 실패했어요.');
    });
}

export function runInteraction(interaction: StudioInteraction, c: StudioContextValue): void {
  switch (interaction.type) {
    case 'navigate': {
      // 기존 데이터 호환성: p4=판매계획(현재 3단계), p5=제작·배송(현재 4단계).
      const confirmed = c.screen === 'pricing' && interaction.values?.p4 === '완료' ? 4 :
        c.screen === 'shipping' && interaction.values?.p5 === '완료' ? 5 : null;
      if (confirmed) completeStage(c, interaction.screen, confirmed, interaction.values);
      else c.navigate(interaction.screen, interaction.values);
      return;
    }
    case 'action':
      c.action(interaction.name, interaction.values);
      return;
    case 'set':
      c.setValue(interaction.key, interaction.value);
      return;
    case 'toggle':
      c.setValue(interaction.key, !c.values[interaction.key]);
      return;
    case 'save':
      c.save();
      return;
    case 'next': {
      const destination = next[c.screen] || 'plan';
      if (c.screen === 'sns_preview') {
        // 홍보 채널·형식·분량·목표가 모두 선택되어야 5단계 SNS를 완료한다.
        if (!c.values.snsChannel || !c.values.snsFormat || !c.values.snsCount || !c.values.snsGoal) {
          c.notice('SNS 채널, 홍보 형식, 장수, 마지막 장 목표를 확인해주세요.');
          return;
        }
        completeStage(c, destination, 3);
      } else if (c.screen === 'preview' || c.screen === 'preview_mobile') {
        completeStage(c, destination, 6);
      } else {
        c.navigate(destination);
      }
      return;
    }
    case 'previous':
      c.navigate(previous[c.screen] || 'plan');
      return;
    case 'applyRecommendation':
      if (c.screen === 'sns_channel') c.setValue('snsChannel', '유튜브');
      else if (c.screen === 'sns_format') c.setValue('snsFormat', '카드뉴스');
      else if (c.screen === 'sns_settings') {
        c.setValue('snsCount', '5장');
        c.setValue('snsGoal', '저장 유도');
      } else if (c.screen === 'goal') c.navigate('goal_selected');
      else if (c.screen === 'channel') c.navigate('channel_selected');
      else c.notice('입력한 내용을 확인하고 다음 단계로 진행해주세요.');
      return;
  }
}
