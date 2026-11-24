import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface PageProps {
  variant?: string;
}

export const pageComponents = {
  LandingPage: lazy(() => import('./pages/LandingPage')),
  LoginPage: lazy(() => import('./pages/LoginPage')),
  HomePage: lazy(() => import('./pages/HomePage')),
  SignupPage: lazy(() => import('./pages/SignupPage')),
  PasswordPage: lazy(() => import('./pages/PasswordPage')),
  GoalPage: lazy(() => import('./pages/GoalPage')),
  SalesChannelPage: lazy(() => import('./pages/SalesChannelPage')),
  SetupPage: lazy(() => import('./pages/SetupPage')),
  TaskListPage: lazy(() => import('./pages/TaskListPage')),
  ProductPage: lazy(() => import('./pages/ProductPage')),
  TargetPage: lazy(() => import('./pages/TargetPage')),
  BrandConceptPage: lazy(() => import('./pages/BrandConceptPage')),
  BrandNamingPage: lazy(() => import('./pages/BrandNamingPage')),
  SnsChannelPage: lazy(() => import('./pages/SnsChannelPage')),
  SnsInstagramPage: lazy(() => import('./pages/SnsInstagramPage')),
  SnsYoutubePage: lazy(() => import('./pages/SnsYoutubePage')),
  SnsFormatPage: lazy(() => import('./pages/SnsFormatPage')),
  SnsSettingsPage: lazy(() => import('./pages/SnsSettingsPage')),
  SnsPreviewPage: lazy(() => import('./pages/SnsPreviewPage')),
  PricingPage: lazy(() => import('./pages/PricingPage')),
  ShippingPage: lazy(() => import('./pages/ShippingPage')),
  StoryEditorPage: lazy(() => import('./pages/StoryEditorPage')),
  StoryComparePage: lazy(() => import('./pages/StoryComparePage')),
  StoryPhotosPage: lazy(() => import('./pages/StoryPhotosPage')),
  ProductPreviewPage: lazy(() => import('./pages/ProductPreviewPage')),
  DocumentPage: lazy(() => import('./pages/DocumentPage')),
  DocumentPreviewPage: lazy(() => import('./pages/DocumentPreviewPage')),
  DocumentExportPage: lazy(() => import('./pages/DocumentExportPage')),
  ChecklistPage: lazy(() => import('./pages/ChecklistPage')),
  SharePage: lazy(() => import('./pages/SharePage')),
  ExternalLinkPage: lazy(() => import('./pages/ExternalLinkPage')),
  MarketingSchedulePage: lazy(() => import('./pages/MarketingSchedulePage')),
  FaqPage: lazy(() => import('./pages/FaqPage')),
  AnalyticsPage: lazy(() => import('./pages/AnalyticsPage')),
  ConfirmationDialog: lazy(() => import('./components/ConfirmationDialog')),
  NumberKeypad: lazy(() => import('./components/NumberKeypad')),
} satisfies Record<string, LazyExoticComponent<ComponentType<PageProps>>>;

export type StudioPage = keyof typeof pageComponents;

export const screenRoutes = {
  landing: { page: 'LandingPage', variant: 'landing' },
  home: { page: 'HomePage', variant: 'home' },
  login: {
    page: 'LoginPage',
    variant: 'login',
  },
  login_error: {
    page: 'LoginPage',
    variant: 'login_error',
  },
  login_visible: {
    page: 'LoginPage',
    variant: 'login_visible',
  },
  signup: {
    page: 'SignupPage',
    variant: 'signup',
  },
  signup_agreed: {
    page: 'SignupPage',
    variant: 'signup_agreed',
  },
  signup_error: {
    page: 'SignupPage',
    variant: 'signup_error',
  },
  forgot: {
    page: 'PasswordPage',
    variant: 'forgot',
  },
  reset_sent: {
    page: 'PasswordPage',
    variant: 'reset_sent',
  },
  goal: {
    page: 'GoalPage',
    variant: 'goal',
  },
  goal_selected: {
    page: 'GoalPage',
    variant: 'goal_selected',
  },
  brand_goal: {
    page: 'GoalPage',
    variant: 'brand_goal',
  },
  channel: {
    page: 'SalesChannelPage',
    variant: 'channel',
  },
  channel_selected: {
    page: 'SalesChannelPage',
    variant: 'channel_selected',
  },
  store_goal: {
    page: 'SalesChannelPage',
    variant: 'store_goal',
  },
  setup: {
    page: 'SetupPage',
    variant: 'setup',
  },
  plan: {
    page: 'TaskListPage',
    variant: 'plan',
  },
  product: {
    page: 'ProductPage',
    variant: 'product',
  },
  target: {
    page: 'TargetPage',
    variant: 'target',
  },
  target_applied: {
    page: 'TargetPage',
    variant: 'target_applied',
  },
  target_proposal: {
    page: 'TargetPage',
    variant: 'target_proposal',
  },
  target_edit: {
    page: 'TargetPage',
    variant: 'target_edit',
  },
  target_revised: {
    page: 'TargetPage',
    variant: 'target_revised',
  },
  brand: {
    page: 'BrandConceptPage',
    variant: 'brand',
  },
  brand_a: {
    page: 'BrandConceptPage',
    variant: 'brand_a',
  },
  brand_b: {
    page: 'BrandConceptPage',
    variant: 'brand_b',
  },
  naming: {
    page: 'BrandNamingPage',
    variant: 'naming',
  },
  naming_b: {
    page: 'BrandNamingPage',
    variant: 'naming_b',
  },
  naming_more: {
    page: 'BrandNamingPage',
    variant: 'naming_more',
  },
  naming_manual: {
    page: 'BrandNamingPage',
    variant: 'naming_manual',
  },
  naming_selected: {
    page: 'BrandNamingPage',
    variant: 'naming_selected',
  },
  naming_mermun: {
    page: 'BrandNamingPage',
    variant: 'naming_mermun',
  },
  naming_ongeol: {
    page: 'BrandNamingPage',
    variant: 'naming_ongeol',
  },
  naming_b_2402_4988: {
    page: 'BrandNamingPage',
    variant: 'naming_b_2402_4988',
  },
  sns_channel: {
    page: 'SnsChannelPage',
    variant: 'sns_channel',
  },
  sns_youtube: { page: 'SnsYoutubePage', variant: 'sns_youtube' },
  sns_instagram: { page: 'SnsInstagramPage', variant: 'sns_instagram' },
  sns_channel_variant: {
    page: 'SnsChannelPage',
    variant: 'sns_channel_variant',
  },
  sns_format: {
    page: 'SnsFormatPage',
    variant: 'sns_format',
  },
  sns_format_variant_a: {
    page: 'SnsFormatPage',
    variant: 'sns_format_variant_a',
  },
  sns_format_variant_b: {
    page: 'SnsFormatPage',
    variant: 'sns_format_variant_b',
  },
  sns_settings: {
    page: 'SnsSettingsPage',
    variant: 'sns_settings',
  },
  sns_preview: {
    page: 'SnsPreviewPage',
    variant: 'sns_preview',
  },
  pricing: {
    page: 'PricingPage',
    variant: 'pricing',
  },
  shipping: {
    page: 'ShippingPage',
    variant: 'shipping',
  },
  story: {
    page: 'StoryEditorPage',
    variant: 'story',
  },
  story_applied: {
    page: 'StoryEditorPage',
    variant: 'story_applied',
  },
  story_manual: {
    page: 'StoryEditorPage',
    variant: 'story_manual',
  },
  story_edit: {
    page: 'StoryEditorPage',
    variant: 'story_edit',
  },
  story_proposal: {
    page: 'StoryComparePage',
    variant: 'story_proposal',
  },
  story_photo: {
    page: 'StoryPhotosPage',
    variant: 'story_photo',
  },
  preview: {
    page: 'ProductPreviewPage',
    variant: 'preview',
  },
  preview_mobile: {
    page: 'ProductPreviewPage',
    variant: 'preview_mobile',
  },
  document: {
    page: 'DocumentPage',
    variant: 'document',
  },
  document_preview: {
    page: 'DocumentPreviewPage',
    variant: 'document_preview',
  },
  document_export: {
    page: 'DocumentExportPage',
    variant: 'document_export',
  },
  check: {
    page: 'ChecklistPage',
    variant: 'check',
  },
  check_1: {
    page: 'ChecklistPage',
    variant: 'check_1',
  },
  check_2: {
    page: 'ChecklistPage',
    variant: 'check_2',
  },
  check_ready: {
    page: 'ChecklistPage',
    variant: 'check_ready',
  },
  share: {
    page: 'SharePage',
    variant: 'share',
  },
  external: {
    page: 'ExternalLinkPage',
    variant: 'external',
  },
  external_saved: {
    page: 'ExternalLinkPage',
    variant: 'external_saved',
  },
  marketing_schedule: {
    page: 'MarketingSchedulePage',
    variant: 'marketing_schedule',
  },
  faq: {
    page: 'FaqPage',
    variant: 'faq',
  },
  analytics: {
    page: 'AnalyticsPage',
    variant: 'analytics',
  },
  save_dialog: {
    page: 'ConfirmationDialog',
    variant: 'save_dialog',
  },
  feature_dialog: {
    page: 'ConfirmationDialog',
    variant: 'feature_dialog',
  },
  copied_dialog: {
    page: 'ConfirmationDialog',
    variant: 'copied_dialog',
  },
  number_keypad: {
    page: 'NumberKeypad',
    variant: 'number_keypad',
  },
} as const;
export type StudioScreen = keyof typeof screenRoutes;

/** Pages that share the sidebar, project header, task scrollport and coach. */
export function usesWorkspaceLayout(screen:string):boolean {
  const route=screenRoutes[screen as StudioScreen];
  return Boolean(route&&!['LandingPage','HomePage','LoginPage','SignupPage','PasswordPage','ConfirmationDialog','NumberKeypad'].includes(route.page));
}
