import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { generateId } from './security.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'platform.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      logo_url TEXT NOT NULL DEFAULT '',
      blogger_url TEXT NOT NULL DEFAULT '',
      blogger_feed_url TEXT NOT NULL DEFAULT '',
      theme_mode TEXT NOT NULL DEFAULT 'dark',
      accent_color TEXT NOT NULL DEFAULT '#F59E0B',
      telegram_channel TEXT NOT NULL DEFAULT '',
      telegram_group TEXT NOT NULL DEFAULT '',
      telegram_bot_token TEXT NOT NULL DEFAULT '',
      telegram_miniapp_url TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL DEFAULT 'pro',
      license_key TEXT NOT NULL,
      license_status TEXT NOT NULL DEFAULT 'active',
      trial_ends_at TEXT,
      expires_at TEXT,
      coin_config_json TEXT NOT NULL,
      homepage_config_json TEXT NOT NULL,
      seo_config_json TEXT NOT NULL,
      features_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'customer_admin', 'viewer')),
      telegram_id TEXT,
      telegram_username TEXT,
      coin_balance INTEGER NOT NULL DEFAULT 0,
      daily_earned_coins INTEGER NOT NULL DEFAULT 0,
      daily_ad_tasks_done INTEGER NOT NULL DEFAULT 0,
      last_daily_login_date TEXT,
      last_reset_date TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
      created_at TEXT NOT NULL,
      UNIQUE(tenant_id, email)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'General',
      labels_json TEXT NOT NULL DEFAULT '[]',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      poster_url TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '08:40',
      sources_json TEXT NOT NULL DEFAULT '[]',
      coin_price INTEGER NOT NULL DEFAULT 40,
      required_ads INTEGER NOT NULL DEFAULT 2,
      ad_network_profile_id TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_recommended INTEGER NOT NULL DEFAULT 0,
      enabled INTEGER NOT NULL DEFAULT 1,
      publish_at TEXT,
      health_status TEXT NOT NULL DEFAULT 'healthy',
      views_count INTEGER NOT NULL DEFAULT 0,
      unlocks_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS post_embeds (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      blogger_post_id TEXT NOT NULL DEFAULT '',
      target_url_pattern TEXT NOT NULL DEFAULT '*',
      video_id TEXT REFERENCES videos(id) ON DELETE SET NULL,
      custom_html TEXT NOT NULL DEFAULT '',
      iframe_url TEXT NOT NULL DEFAULT '',
      cta_text TEXT NOT NULL DEFAULT 'Join Telegram Channel',
      cta_url TEXT NOT NULL DEFAULT '',
      ad_profile_id TEXT,
      display_rules_json TEXT NOT NULL DEFAULT '{}',
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ad_profiles (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      network TEXT NOT NULL CHECK(network IN ('monetag', 'adsterra', 'custom')),
      format TEXT NOT NULL CHECK(format IN ('rewarded', 'banner', 'native', 'direct_link', 'popunder', 'social_bar', 'telegram_miniapp')),
      zone_id TEXT NOT NULL DEFAULT '',
      script_code TEXT NOT NULL DEFAULT '',
      direct_link_url TEXT NOT NULL DEFAULT '',
      postback_secret TEXT NOT NULL,
      device_target TEXT NOT NULL DEFAULT 'all' CHECK(device_target IN ('all', 'mobile', 'desktop', 'telegram')),
      frequency_cap_per_hour INTEGER NOT NULL DEFAULT 6,
      weight INTEGER NOT NULL DEFAULT 100,
      fallback_profile_id TEXT,
      schedule_json TEXT NOT NULL DEFAULT '{"startHour":0,"endHour":23}',
      placement TEXT NOT NULL DEFAULT 'player_lock',
      enabled INTEGER NOT NULL DEFAULT 1,
      impressions INTEGER NOT NULL DEFAULT 0,
      verified_completions INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS video_unlocks (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      method TEXT NOT NULL CHECK(method IN ('coins', 'ads')),
      coins_spent INTEGER NOT NULL DEFAULT 0,
      ads_completed INTEGER NOT NULL DEFAULT 0,
      unlocked_at TEXT NOT NULL,
      UNIQUE(tenant_id, user_id, video_id)
    );

    CREATE TABLE IF NOT EXISTS ad_watch_sessions (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      video_id TEXT REFERENCES videos(id) ON DELETE CASCADE,
      ad_profile_id TEXT NOT NULL REFERENCES ad_profiles(id) ON DELETE CASCADE,
      purpose TEXT NOT NULL CHECK(purpose IN ('video_unlock', 'daily_task')),
      nonce TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'verified', 'consumed', 'expired')),
      network_tx_id TEXT UNIQUE,
      ip_hash TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS coin_transactions (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('daily_login', 'ad_reward', 'video_unlock', 'admin_adjust', 'expired')),
      amount INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automation_rules (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      trigger_type TEXT NOT NULL CHECK(trigger_type IN ('blogger_import', 'daily_reset', 'source_fallback', 'ad_rotation', 'link_health', 'scheduled_publish')),
      schedule_cron TEXT NOT NULL DEFAULT '0 */6 * * *',
      config_json TEXT NOT NULL DEFAULT '{}',
      enabled INTEGER NOT NULL DEFAULT 1,
      last_run_at TEXT,
      last_status TEXT DEFAULT 'idle',
      last_summary TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      tenant_id TEXT,
      actor_user_id TEXT,
      actor_email TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL,
      target_type TEXT NOT NULL DEFAULT '',
      target_id TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '{}',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );
  `);

  seedInitialDataIfEmpty();
}

function seedInitialDataIfEmpty(): void {
  const existingTenants = db.prepare('SELECT COUNT(*) as cnt FROM tenants').get() as { cnt: number };
  if (existingTenants.cnt > 0) return;

  const now = new Date().toISOString();
  const nextYear = new Date(Date.now() + 365 * 86400000).toISOString();
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString();

  const t1Id = 'ten_atelier';
  const t2Id = 'ten_nordic';

  db.prepare(`
    INSERT INTO tenants (
      id, slug, name, logo_url, blogger_url, blogger_feed_url, theme_mode, accent_color,
      telegram_channel, telegram_group, telegram_bot_token, telegram_miniapp_url,
      plan, license_key, license_status, trial_ends_at, expires_at,
      coin_config_json, homepage_config_json, seo_config_json, features_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    t1Id,
    'atelier-cinema',
    'Atelier Cinema',
    '',
    'https://atelier-cinema-demo.blogspot.com',
    'https://atelier-cinema-demo.blogspot.com/feeds/posts/default?alt=json',
    'dark',
    '#F59E0B',
    'https://t.me/atelier_cinema_updates',
    'https://t.me/atelier_cinema_community',
    '',
    'https://t.me/AtelierCinemaBot/stream',
    'enterprise',
    'SV-ENT-9482-ATELIER',
    'active',
    null,
    nextYear,
    JSON.stringify({
      dailyLoginReward: 25,
      adTaskReward: 15,
      dailyEarnLimit: 180,
      dailyAdTaskLimit: 6,
      rewardExpiryDays: 45,
      defaultUnlockCoins: 40,
      defaultRequiredAds: 2,
      cooldownSeconds: 10,
    }),
    JSON.stringify({
      heroTitle: 'Independent Film & Craft Streaming',
      heroSubtitle: 'Unlock director cuts, industrial design documentaries, and studio sessions with earned coins or verified partner ads.',
      showTrending: true,
      showFeatured: true,
      showRecommended: true,
      showTelegramBanner: true,
      layoutDensity: 'cinema',
    }),
    JSON.stringify({
      metaTitle: 'Atelier Cinema — Curated Documentary & Craft Streaming',
      metaDescription: 'Watch independent documentaries and craft essays. Earn daily coins or watch verified partner spots to unlock full-length streams.',
      canonicalUrl: 'https://atelier-cinema-demo.blogspot.com',
      schemaEnabled: true,
      robotsIndex: true,
    }),
    JSON.stringify({
      multiNetworkAds: true,
      telegramMiniApp: true,
      automationEngine: true,
      postEmbeds: true,
      customDomain: true,
    }),
    now
  );

  db.prepare(`
    INSERT INTO tenants (
      id, slug, name, logo_url, blogger_url, blogger_feed_url, theme_mode, accent_color,
      telegram_channel, telegram_group, telegram_bot_token, telegram_miniapp_url,
      plan, license_key, license_status, trial_ends_at, expires_at,
      coin_config_json, homepage_config_json, seo_config_json, features_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    t2Id,
    'nordic-docs',
    'Nordic Field Docs',
    '',
    'https://nordic-field-docs.blogspot.com',
    'https://nordic-field-docs.blogspot.com/feeds/posts/default?alt=json',
    'light',
    '#D97706',
    'https://t.me/nordic_field_channel',
    'https://t.me/nordic_field_chat',
    '',
    'https://t.me/NordicFieldBot/app',
    'pro',
    'SV-PRO-3109-NORDIC',
    'trial',
    nextMonth,
    nextYear,
    JSON.stringify({
      dailyLoginReward: 20,
      adTaskReward: 12,
      dailyEarnLimit: 120,
      dailyAdTaskLimit: 5,
      rewardExpiryDays: 30,
      defaultUnlockCoins: 35,
      defaultRequiredAds: 2,
      cooldownSeconds: 12,
    }),
    JSON.stringify({
      heroTitle: 'Expedition & Architecture Reels',
      heroSubtitle: 'Field recordings from alpine traverses, acoustic labs, and contemporary civic architecture.',
      showTrending: true,
      showFeatured: true,
      showRecommended: true,
      showTelegramBanner: true,
      layoutDensity: 'editorial',
    }),
    JSON.stringify({
      metaTitle: 'Nordic Field Docs — Expedition & Architecture Video Library',
      metaDescription: 'Stream Nordic expeditions and architectural monographs via Blogger and Telegram Mini App.',
      canonicalUrl: 'https://nordic-field-docs.blogspot.com',
      schemaEnabled: true,
      robotsIndex: true,
    }),
    JSON.stringify({
      multiNetworkAds: true,
      telegramMiniApp: true,
      automationEngine: true,
      postEmbeds: true,
      customDomain: false,
    }),
    now
  );

  // Ad Profiles for Atelier Cinema
  const adMonetagRewarded = 'adp_monetag_rew';
  const adAdsterraDirect = 'adp_adsterra_dir';
  const adMonetagMiniApp = 'adp_monetag_tma';
  const adBannerFeed = 'adp_adsterra_ban';

  db.prepare(`
    INSERT INTO ad_profiles (
      id, tenant_id, name, network, format, zone_id, script_code, direct_link_url,
      postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id,
      schedule_json, placement, enabled, impressions, verified_completions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    adMonetagRewarded,
    t1Id,
    'Monetag Rewarded Vignette',
    'monetag',
    'rewarded',
    '8492011',
    '<!-- Monetag Rewarded Tag Placeholder: Configure live zone script in production -->',
    'https://otieu.com/4/8492011',
    'sv_sec_monetag_8492011',
    'all',
    8,
    70,
    adAdsterraDirect,
    JSON.stringify({ startHour: 0, endHour: 23 }),
    'player_lock',
    1,
    1420,
    384,
    now
  );

  db.prepare(`
    INSERT INTO ad_profiles (
      id, tenant_id, name, network, format, zone_id, script_code, direct_link_url,
      postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id,
      schedule_json, placement, enabled, impressions, verified_completions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    adAdsterraDirect,
    t1Id,
    'Adsterra Direct Campaign',
    'adsterra',
    'direct_link',
    '2409812',
    '',
    'https://www.profitablecpmrate.com/direct-demo-2409812',
    'sv_sec_adsterra_2409812',
    'all',
    6,
    30,
    null,
    JSON.stringify({ startHour: 0, endHour: 23 }),
    'player_lock',
    1,
    980,
    219,
    now
  );

  db.prepare(`
    INSERT INTO ad_profiles (
      id, tenant_id, name, network, format, zone_id, script_code, direct_link_url,
      postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id,
      schedule_json, placement, enabled, impressions, verified_completions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    adMonetagMiniApp,
    t1Id,
    'Monetag Telegram Mini App SDK',
    'monetag',
    'telegram_miniapp',
    '9011442',
    '<!-- Monetag TMA SDK: show_9011442() -->',
    'https://otieu.com/4/9011442',
    'sv_sec_tma_9011442',
    'telegram',
    10,
    100,
    adMonetagRewarded,
    JSON.stringify({ startHour: 0, endHour: 23 }),
    'miniapp_task',
    1,
    640,
    295,
    now
  );

  db.prepare(`
    INSERT INTO ad_profiles (
      id, tenant_id, name, network, format, zone_id, script_code, direct_link_url,
      postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id,
      schedule_json, placement, enabled, impressions, verified_completions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    adBannerFeed,
    t1Id,
    'Adsterra Native In-Feed Banner',
    'adsterra',
    'native',
    '7731205',
    '<!-- Adsterra Native Container -->',
    '',
    'sv_sec_native_7731205',
    'all',
    20,
    100,
    null,
    JSON.stringify({ startHour: 0, endHour: 23 }),
    'in_feed',
    1,
    3180,
    0,
    now
  );

  // Ad profile for Tenant 2
  db.prepare(`
    INSERT INTO ad_profiles (
      id, tenant_id, name, network, format, zone_id, script_code, direct_link_url,
      postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id,
      schedule_json, placement, enabled, impressions, verified_completions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'adp_nordic_monetag',
    t2Id,
    'Nordic Monetag Rewarded',
    'monetag',
    'rewarded',
    '6620183',
    '',
    'https://otieu.com/4/6620183',
    'sv_sec_nordic_6620183',
    'all',
    6,
    100,
    null,
    JSON.stringify({ startHour: 0, endHour: 23 }),
    'player_lock',
    1,
    510,
    120,
    now
  );

  const sampleMp4Primary = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';
  const sampleMp4Backup = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
  const sampleMp4Third = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4';

  const videosSeed = [
    {
      id: 'vid_atelier_screening',
      tenant_id: t1Id,
      title: 'The Private Screening Room: Spatial Acoustics & 35mm Projection',
      slug: 'private-screening-room-acoustics',
      description: 'An inside study of timber slat acoustic diffusion, calibrated projection luminance, and cinema room ergonomics.',
      category: 'Cinema & Craft',
      labels: ['Acoustics', '35mm', 'Architecture'],
      thumbnail_url: '/src/assets/images/hero_cinema_atelier_1797015440503.jpg',
      poster_url: '/src/assets/images/hero_cinema_atelier_1797015440503.jpg',
      duration: '14:22',
      sources: [
        { label: 'Server 1 · 1080p MP4', type: 'mp4', url: sampleMp4Primary, embedHtml: '' },
        { label: 'Server 2 · Fallback Mirror', type: 'mp4', url: sampleMp4Backup, embedHtml: '' },
      ],
      coin_price: 45,
      required_ads: 2,
      ad_network_profile_id: adMonetagRewarded,
      is_featured: 1,
      is_trending: 1,
      is_recommended: 1,
      views_count: 4280,
      unlocks_count: 612,
    },
    {
      id: 'vid_industrial_cnc',
      tenant_id: t1Id,
      title: 'Anodized Prototypes: Five-Axis Milling for Field Instruments',
      slug: 'anodized-prototypes-field-instruments',
      description: 'Inside a boutique industrial design lab building tactile field controllers from billet aluminum and matte glass.',
      category: 'Industrial Design',
      labels: ['Hardware', 'CNC', 'Prototyping'],
      thumbnail_url: '/src/assets/images/video_tech_keynote_1797015440182.jpg',
      poster_url: '/src/assets/images/video_tech_keynote_1797015440182.jpg',
      duration: '11:08',
      sources: [
        { label: 'Server 1 · Direct Stream', type: 'mp4', url: sampleMp4Backup, embedHtml: '' },
        { label: 'Server 2 · Mirror Stream', type: 'mp4', url: sampleMp4Third, embedHtml: '' },
      ],
      coin_price: 35,
      required_ads: 2,
      ad_network_profile_id: adAdsterraDirect,
      is_featured: 1,
      is_trending: 1,
      is_recommended: 0,
      views_count: 3190,
      unlocks_count: 488,
    },
    {
      id: 'vid_alpine_traverse',
      tenant_id: t1Id,
      title: 'Blue Hour Ridge: Aerial Cinematography Above Glacial Valleys',
      slug: 'blue-hour-ridge-aerial-cinematography',
      description: 'High-altitude camera stabilization, battery thermal strategy, and natural light grading at 3,400 meters.',
      category: 'Expedition',
      labels: ['Aerial', 'Documentary', '4K'],
      thumbnail_url: '/src/assets/images/video_alpine_expedition_1797015440659.jpg',
      poster_url: '/src/assets/images/video_alpine_expedition_1797015440659.jpg',
      duration: '18:45',
      sources: [
        { label: 'Server 1 · HD MP4', type: 'mp4', url: sampleMp4Third, embedHtml: '' },
        { label: 'Server 2 · Backup MP4', type: 'mp4', url: sampleMp4Primary, embedHtml: '' },
      ],
      coin_price: 60,
      required_ads: 3,
      ad_network_profile_id: adMonetagRewarded,
      is_featured: 1,
      is_trending: 0,
      is_recommended: 1,
      views_count: 5840,
      unlocks_count: 910,
    },
    {
      id: 'vid_analog_tape',
      tenant_id: t1Id,
      title: 'Reel-to-Reel & Modular Synthesis: Warmth in Scoring',
      slug: 'reel-to-reel-modular-synthesis',
      description: 'How contemporary film composers pair patchable analog oscillators with quarter-inch tape saturation.',
      category: 'Sound Design',
      labels: ['Synthesizers', 'Audio', 'Studio'],
      thumbnail_url: '/src/assets/images/video_sound_design_1797015441138.jpg',
      poster_url: '/src/assets/images/video_sound_design_1797015441138.jpg',
      duration: '09:54',
      sources: [
        { label: 'Server 1 · Direct MP4', type: 'mp4', url: sampleMp4Primary, embedHtml: '' },
      ],
      coin_price: 30,
      required_ads: 2,
      ad_network_profile_id: adMonetagRewarded,
      is_featured: 0,
      is_trending: 1,
      is_recommended: 1,
      views_count: 2740,
      unlocks_count: 342,
    },
    {
      id: 'vid_museum_atrium',
      tenant_id: t1Id,
      title: 'Concrete & Daylight: Sequencing Civic Museum Galleries',
      slug: 'concrete-daylight-civic-museums',
      description: 'Architectural walkthrough examining poured-concrete cantilevers, dusk skylights, and acoustic stillness.',
      category: 'Architecture',
      labels: ['Brutalism', 'Museums', 'Design'],
      thumbnail_url: '/src/assets/images/video_urban_architecture_1797015441545.jpg',
      poster_url: '/src/assets/images/video_urban_architecture_1797015441545.jpg',
      duration: '12:15',
      sources: [
        { label: 'Server 1 · Direct MP4', type: 'mp4', url: sampleMp4Backup, embedHtml: '' },
      ],
      coin_price: 40,
      required_ads: 2,
      ad_network_profile_id: adAdsterraDirect,
      is_featured: 0,
      is_trending: 1,
      is_recommended: 1,
      views_count: 2150,
      unlocks_count: 279,
    },
    {
      id: 'vid_espresso_stoneware',
      tenant_id: t1Id,
      title: 'Single Origin & Stoneware: Rituals of Specialty Extraction',
      slug: 'single-origin-stoneware-extraction',
      description: 'A tactile portrait of wheel-thrown ceramic vessels, water chemistry, and precision pour-over calibration.',
      category: 'Culinary Craft',
      labels: ['Ceramics', 'Roasting', 'Short Film'],
      thumbnail_url: '/src/assets/images/video_culinary_craft_1797015442126.jpg',
      poster_url: '/src/assets/images/video_culinary_craft_1797015442126.jpg',
      duration: '07:40',
      sources: [
        { label: 'Server 1 · Direct MP4', type: 'mp4', url: sampleMp4Third, embedHtml: '' },
      ],
      coin_price: 25,
      required_ads: 2,
      ad_network_profile_id: adMonetagRewarded,
      is_featured: 0,
      is_trending: 0,
      is_recommended: 1,
      views_count: 1930,
      unlocks_count: 245,
    },
    {
      id: 'vid_nordic_ridge',
      tenant_id: t2Id,
      title: 'Nordic Ridge Monograph: Winter Light & Timber Shelters',
      slug: 'nordic-ridge-monograph',
      description: 'Exploring prefabricated alpine refuges engineered for sub-zero winds across northern Scandinavia.',
      category: 'Expedition',
      labels: ['Nordic', 'Architecture', 'Winter'],
      thumbnail_url: '/src/assets/images/video_alpine_expedition_1797015440659.jpg',
      poster_url: '/src/assets/images/video_alpine_expedition_1797015440659.jpg',
      duration: '15:10',
      sources: [
        { label: 'Server 1 · Direct MP4', type: 'mp4', url: sampleMp4Primary, embedHtml: '' },
      ],
      coin_price: 35,
      required_ads: 2,
      ad_network_profile_id: 'adp_nordic_monetag',
      is_featured: 1,
      is_trending: 1,
      is_recommended: 1,
      views_count: 1620,
      unlocks_count: 210,
    },
    {
      id: 'vid_nordic_museum',
      tenant_id: t2Id,
      title: 'Civic Concrete: Northern Art Foundations at Dusk',
      slug: 'civic-concrete-northern-foundations',
      description: 'How coastal galleries balance natural twilight reflections with gallery conservation lighting.',
      category: 'Architecture',
      labels: ['Civic', 'Galleries'],
      thumbnail_url: '/src/assets/images/video_urban_architecture_1797015441545.jpg',
      poster_url: '/src/assets/images/video_urban_architecture_1797015441545.jpg',
      duration: '10:30',
      sources: [
        { label: 'Server 1 · Direct MP4', type: 'mp4', url: sampleMp4Backup, embedHtml: '' },
      ],
      coin_price: 30,
      required_ads: 2,
      ad_network_profile_id: 'adp_nordic_monetag',
      is_featured: 1,
      is_trending: 0,
      is_recommended: 1,
      views_count: 1180,
      unlocks_count: 154,
    },
  ];

  const insertVideo = db.prepare(`
    INSERT INTO videos (
      id, tenant_id, title, slug, description, category, labels_json, thumbnail_url, poster_url,
      duration, sources_json, coin_price, required_ads, ad_network_profile_id,
      is_featured, is_trending, is_recommended, enabled, publish_at, health_status,
      views_count, unlocks_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'healthy', ?, ?, ?)
  `);

  for (const v of videosSeed) {
    insertVideo.run(
      v.id,
      v.tenant_id,
      v.title,
      v.slug,
      v.description,
      v.category,
      JSON.stringify(v.labels),
      v.thumbnail_url,
      v.poster_url,
      v.duration,
      JSON.stringify(v.sources),
      v.coin_price,
      v.required_ads,
      v.ad_network_profile_id,
      v.is_featured,
      v.is_trending,
      v.is_recommended,
      now,
      v.views_count,
      v.unlocks_count,
      now
    );
  }

  // Post Embeds
  db.prepare(`
    INSERT INTO post_embeds (
      id, tenant_id, title, blogger_post_id, target_url_pattern, video_id, custom_html,
      iframe_url, cta_text, cta_url, ad_profile_id, display_rules_json, enabled, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    'pe_atelier_screening',
    t1Id,
    'Screening Room Essay Embed',
    'post-screening-room-01',
    '/2026/*/screening-room*',
    'vid_atelier_screening',
    '<div class="sv-callout">Includes downloadable acoustic measurement notes inside our Telegram group.</div>',
    '',
    'Join Screening Community',
    'https://t.me/atelier_cinema_community',
    adBannerFeed,
    JSON.stringify({ device: 'all', preventDuplicatePlayer: true, autoInjectAfterParagraph: 2 }),
    now
  );

  db.prepare(`
    INSERT INTO post_embeds (
      id, tenant_id, title, blogger_post_id, target_url_pattern, video_id, custom_html,
      iframe_url, cta_text, cta_url, ad_profile_id, display_rules_json, enabled, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    'pe_cnc_hardware',
    t1Id,
    'Hardware Machining Companion Player',
    'post-cnc-hardware-02',
    '/2026/*/anodized-prototypes*',
    'vid_industrial_cnc',
    '',
    '',
    'Download CAD Spec via Telegram',
    'https://t.me/atelier_cinema_updates',
    adAdsterraDirect,
    JSON.stringify({ device: 'all', preventDuplicatePlayer: true, autoInjectAfterParagraph: 1 }),
    now
  );

  // Automation Rules
  const automations = [
    {
      id: 'auto_blogger_sync',
      tenant_id: t1Id,
      name: 'Blogger Post & Thumbnail Auto-Importer',
      trigger_type: 'blogger_import',
      schedule_cron: '0 */4 * * *',
      config: { autoAssignCategory: true, extractThumbnails: true, defaultCoinPrice: 35, defaultRequiredAds: 2 },
      summary: 'Ready to fetch posts from configured Blogger JSON feed',
    },
    {
      id: 'auto_daily_reset',
      tenant_id: t1Id,
      name: 'Midnight UTC Coin & Ad-Task Limit Reset',
      trigger_type: 'daily_reset',
      schedule_cron: '0 0 * * *',
      config: { resetDailyEarnedCoins: true, expireStaleRewards: true },
      summary: 'Active — resets daily caps and processes reward expirations',
    },
    {
      id: 'auto_source_fallback',
      tenant_id: t1Id,
      name: 'Video Source Fallback & Health Probe',
      trigger_type: 'link_health',
      schedule_cron: '*/30 * * * *',
      config: { promoteHealthyMirror: true, flagBrokenAfterFailures: 2 },
      summary: '6/6 video sources verified healthy',
    },
    {
      id: 'auto_ad_rotation',
      tenant_id: t1Id,
      name: 'Weighted Ad Network Rotation & Fallback',
      trigger_type: 'ad_rotation',
      schedule_cron: '*/15 * * * *',
      config: { mode: 'weighted', fallbackOnCapReached: true },
      summary: 'Monetag 70% / Adsterra 30% active rotation',
    },
    {
      id: 'auto_scheduled_pub',
      tenant_id: t1Id,
      name: 'Scheduled Content Publishing Queue',
      trigger_type: 'scheduled_publish',
      schedule_cron: '*/10 * * * *',
      config: { autoFeatureNewReleases: false },
      summary: '0 queued videos pending future release',
    },
  ];

  const insertAuto = db.prepare(`
    INSERT INTO automation_rules (
      id, tenant_id, name, trigger_type, schedule_cron, config_json, enabled, last_run_at, last_status, last_summary
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 'ok', ?)
  `);
  for (const a of automations) {
    insertAuto.run(a.id, a.tenant_id, a.name, a.trigger_type, a.schedule_cron, JSON.stringify(a.config), now, a.summary);
  }

  db.prepare(`INSERT INTO platform_settings (key, value_json) VALUES (?, ?)`).run(
    'global',
    JSON.stringify({
      platformName: 'StreamVault Commercial Platform',
      defaultTrialDays: 14,
      allowPublicRegistration: true,
      maxTenantsPerLicense: 25,
      maintenanceMode: false,
      plans: {
        starter: { label: 'Starter', monthlyPriceUsd: 29, maxVideos: 50, multiNetworkAds: false, telegramMiniApp: false },
        pro: { label: 'Pro', monthlyPriceUsd: 79, maxVideos: 500, multiNetworkAds: true, telegramMiniApp: true },
        enterprise: { label: 'Enterprise', monthlyPriceUsd: 199, maxVideos: 10000, multiNetworkAds: true, telegramMiniApp: true },
      },
    })
  );

  // Initial audit entry
  db.prepare(`
    INSERT INTO audit_logs (id, tenant_id, actor_user_id, actor_email, action, target_type, target_id, details_json, ip_address, created_at)
    VALUES (?, NULL, NULL, 'system', 'platform.seeded', 'database', 'platform.db', ?, '127.0.0.1', ?)
  `).run(generateId('aud'), JSON.stringify({ tenantsSeeded: 2, videosSeeded: videosSeed.length }), now);
}
