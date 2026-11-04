import type { StudioAction, StudioContextValue, StudioValues } from './interaction';

/** Behavior is independent of the displayed label and Figma layer name. */
export type StudioInteraction =
  | { type: 'navigate'; screen: string; values?: StudioValues }
  | { type: 'action'; name: StudioAction; values?: StudioValues }
  | { type: 'set'; key: string; value: string | number | boolean }
  | { type: 'toggle'; key: string }
  | { type: 'save' | 'next' | 'previous' | 'applyRecommendation' };

const next: Record<string, string> = {
  goal: 'goal_selected',
  goal_selected: 'channel',
  channel: 'channel_selected',
  channel_selected: 'setup',
  setup: 'plan',
  plan: 'product',
  product: 'target',
  target: 'target_applied',
  target_applied: 'brand',
  target_edit: 'target_revised',
  target_revised: 'brand',
  brand: 'brand_a',
  brand_a: 'naming',
  brand_b: 'naming_b',
  naming: 'naming_selected',
  naming_b: 'naming_selected',
  naming_manual: 'naming_selected',
  naming_selected: 'sns_channel',
  naming_mermun: 'sns_channel',
  naming_ongeol: 'sns_channel',
  sns_channel: 'sns_format',
  sns_channel_variant: 'sns_format',
  sns_format: 'sns_settings',
  sns_format_variant_a: 'sns_settings',
  sns_format_variant_b: 'sns_settings',
  sns_settings: 'sns_preview',
  sns_preview: 'pricing',
  pricing: 'shipping',
  shipping: 'story',
  story: 'story_applied',
  story_applied: 'preview',
  story_edit: 'preview',
  story_manual: 'story_edit',
  preview: 'document',
  preview_mobile: 'document',
  document: 'document_preview',
  document_preview: 'document_export',
  document_export: 'check',
  check: 'check_1',
  check_1: 'check_2',
  check_2: 'check_ready',
  check_ready: 'external',
  external: 'external_saved',
};
const previous: Record<string, string> = {
  sns_channel: 'naming_selected',
  sns_channel_variant: 'naming_selected',
  sns_format: 'sns_channel',
  sns_format_variant_a: 'sns_channel',
  sns_format_variant_b: 'sns_channel',
  sns_settings: 'sns_format',
  sns_preview: 'sns_settings',
};

export function runInteraction(interaction: StudioInteraction, c: StudioContextValue): void {
  switch (interaction.type) {
    case 'navigate':
      c.navigate(interaction.screen, interaction.values);
      return;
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
    case 'next':
      c.navigate(next[c.screen] || 'plan');
      return;
    case 'previous':
      c.navigate(previous[c.screen] || 'plan');
      return;
    case 'applyRecommendation':
      if (c.screen === 'sns_channel') c.setValue('snsChannel', '인스타그램');
      else if (c.screen === 'sns_format') c.setValue('snsFormat', '카드뉴스');
      else if (c.screen === 'sns_settings') {
        c.setValue('snsCount', '5장');
        c.setValue('snsGoal', '저장 유도');
      } else if (c.screen === 'goal') c.navigate('goal_selected');
      else if (c.screen === 'channel') c.navigate('channel_selected');
      else c.notice('입력한 내용을 확인하고 다음 단계로 진행해주세요.');
  }
}
