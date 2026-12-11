export type UserRole = 'super_admin' | 'customer_admin' | 'viewer';

export interface AuthUser {
  id: string;
  tenant_id: string | null;
  email: string;
  name: string;
  role: UserRole;
  telegram_id: string | null;
  telegram_username: string | null;
  coin_balance: number;
  daily_earned_coins: number;
  daily_ad_tasks_done: number;
  last_daily_login_date: string | null;
  last_reset_date: string | null;
  status: string;
}

export interface CoinConfig {
  dailyLoginReward: number;
  adTaskReward: number;
  dailyEarnLimit: number;
  dailyAdTaskLimit: number;
  rewardExpiryDays: number;
  defaultUnlockCoins: number;
  defaultRequiredAds: number;
  cooldownSeconds: number;
}

export interface HomepageConfig {
  heroTitle: string;
  heroSubtitle: string;
  showTrending: boolean;
  showFeatured: boolean;
  showRecommended: boolean;
  showTelegramBanner: boolean;
  layoutDensity: string;
}

export interface SeoConfig {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  schemaEnabled: boolean;
  robotsIndex: boolean;
}

export interface TenantFeatures {
  multiNetworkAds: boolean;
  telegramMiniApp: boolean;
  automationEngine: boolean;
  postEmbeds: boolean;
  customDomain: boolean;
}

export interface TenantSummary {
  id: string;
  slug: string;
  name: string;
  logo_url: string;
  blogger_url: string;
  blogger_feed_url?: string;
  theme_mode: 'dark' | 'light';
  accent_color: string;
  telegram_channel: string;
  telegram_group: string;
  telegram_miniapp_url: string;
  has_telegram_bot_token?: boolean;
  plan: 'starter' | 'pro' | 'enterprise';
  license_key?: string;
  license_status: 'active' | 'trial' | 'expired' | 'revoked';
  trial_ends_at?: string | null;
  expires_at?: string | null;
  coin_config: CoinConfig;
  homepage_config: HomepageConfig;
  seo_config: SeoConfig;
  features: TenantFeatures;
  created_at?: string;
}

export interface VideoSource {
  label: string;
  type: 'mp4' | 'iframe' | 'embed';
  url: string;
  embedHtml: string;
}

export interface VideoItem {
  id: string;
  tenant_id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  labels: string[];
  thumbnail_url: string;
  poster_url: string;
  duration: string;
  sources?: VideoSource[];
  coin_price: number;
  required_ads: number;
  ad_network_profile_id: string | null;
  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;
  enabled?: boolean;
  publish_at?: string | null;
  health_status: 'healthy' | 'broken' | 'unchecked';
  views_count: number;
  unlocks_count: number;
  unlocked?: boolean;
  created_at: string;
}

export interface AdProfile {
  id: string;
  tenant_id?: string;
  name: string;
  network: 'monetag' | 'adsterra' | 'custom';
  format: 'rewarded' | 'banner' | 'native' | 'direct_link' | 'popunder' | 'social_bar' | 'telegram_miniapp';
  zone_id: string;
  script_code?: string;
  direct_link_url: string;
  postback_secret?: string;
  device_target: 'all' | 'mobile' | 'desktop' | 'telegram';
  frequency_cap_per_hour?: number;
  weight: number;
  fallback_profile_id?: string | null;
  schedule?: { startHour: number; endHour: number };
  placement: string;
  enabled?: boolean;
  impressions?: number;
  verified_completions?: number;
}

export interface PostEmbed {
  id: string;
  title: string;
  blogger_post_id: string;
  target_url_pattern: string;
  video_id: string | null;
  custom_html: string;
  iframe_url: string;
  cta_text: string;
  cta_url: string;
  ad_profile_id?: string | null;
  display_rules: {
    device?: string;
    preventDuplicatePlayer?: boolean;
    autoInjectAfterParagraph?: number;
  };
  enabled?: boolean;
}

export interface CoinTransaction {
  id: string;
  type: 'daily_login' | 'ad_reward' | 'video_unlock' | 'admin_adjust' | 'expired';
  amount: number;
  balance_after: number;
  reference_id: string;
  description: string;
  expires_at: string | null;
  created_at: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger_type: string;
  schedule_cron: string;
  config: Record<string, unknown>;
  enabled: boolean;
  last_run_at: string | null;
  last_status: string;
  last_summary: string;
}
