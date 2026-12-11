import type { BloggerThemeSettings, VideoSource } from '../types';

export const DEFAULT_THEME_SETTINGS: BloggerThemeSettings = {
  siteName: 'Noir Velvet',
  siteTagline: 'Curated private screenings, after-hours cinema, and VIP premieres powered natively by Blogger.',
  defaultTheme: 'dark',
  accentColor: '#BE123C',
  goldAccentColor: '#D4AF37',
  heroLabel: 'Featured',
  trendingLabel: 'Trending',
  popularLabel: 'Popular',
  postsPerPage: 16,
  telegramChannelUrl: 'https://t.me/your_channel',
  telegramGroupUrl: 'https://t.me/your_group',
  ageGateEnabled: true,
  ageGateTitle: 'Adults Only · 18+ Verification',
  ageGateMessage:
    'This platform presents curated adult entertainment intended exclusively for viewers aged 18 years or older (or the age of majority in your jurisdiction).',
  ageGateExitUrl: 'https://www.google.com',
  sponsorGateEnabled: false,
  sponsorDirectUrl: 'https://www.profitablecpmrate.com/your-direct-link',
  sponsorButtonLabel: 'Open Sponsor Link to Unlock',
  sponsorWaitSeconds: 5,
  topBannerHtml: '',
  inFeedAdHtml: '',
  belowPlayerAdHtml: '',
  socialBarScriptNote: '',
  customFooterText: '18+ Private Cinema · Powered by Blogger',
};

function escapeXmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeJsString(str: string): string {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ')
    .replace(/<\/script>/gi, '<\\/script>');
}

export function generateBloggerPostSnippet(opts: {
  posterUrl: string;
  duration: string;
  summary: string;
  sponsorGate: boolean;
  sources: VideoSource[];
}): string {
  const cleanSources = opts.sources
    .filter((s) => (s.type === 'embed' ? s.embedHtml.trim() : s.url.trim()))
    .map((s) => ({
      label: s.label.trim() || 'Server 1',
      type: s.type,
      url: s.type === 'embed' ? '' : s.url.trim(),
      embedHtml: s.type === 'embed' ? s.embedHtml.trim() : '',
    }));

  const jsonAttr = JSON.stringify(cleanSources)
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const safePoster = escapeXmlAttr(opts.posterUrl);
  const safeDuration = escapeXmlAttr(opts.duration || '18:00');
  const safeSummary = opts.summary.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<div class="sv-post-video" data-sv-duration="${safeDuration}" data-sv-poster="${safePoster}" data-sv-sponsor-gate="${opts.sponsorGate ? 'true' : 'false'}" data-sv-sources='${jsonAttr}'>
  <noscript><p>Enable JavaScript to stream this video.</p></noscript>
</div>
<p>${safeSummary}</p>`;
}

export function generateStandaloneBloggerXml(settings: BloggerThemeSettings): string {
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(settings.accentColor) ? settings.accentColor : '#BE123C';
  const safeGold = /^#[0-9a-fA-F]{6}$/.test(settings.goldAccentColor) ? settings.goldAccentColor : '#D4AF37';
  const safeName = escapeXmlAttr(settings.siteName || 'Noir Velvet');
  const safeTagline = escapeXmlAttr(settings.siteTagline || '');
  const safeTgChannel = escapeXmlAttr(settings.telegramChannelUrl || '');
  const safeTgGroup = escapeXmlAttr(settings.telegramGroupUrl || '');
  const safeFooter = escapeXmlAttr(settings.customFooterText || '18+ Private Cinema');
  const safeAgeTitle = escapeXmlAttr(settings.ageGateTitle || 'Adults Only · 18+ Verification');
  const safeAgeMsg = escapeXmlAttr(
    settings.ageGateMessage ||
      'This site features mature adult entertainment intended solely for adults 18 years of age or older.'
  );
  const safeAgeExit = escapeXmlAttr(settings.ageGateExitUrl || 'https://www.google.com');
  const initialTheme = settings.defaultTheme === 'light' ? 'light' : 'dark';

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' b:templateVersion='3.0.0' data-theme='${initialTheme}' expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0, viewport-fit=cover' name='viewport'/>
  <meta content='adult' name='rating'/>
  <b:include data='blog' name='all-head-content'/>
  <title><data:blog.pageTitle/></title>
  <meta expr:content='data:blog.metaDescription' name='description'/>
  <meta expr:content='data:blog.pageTitle' property='og:title'/>
  <meta expr:content='data:blog.metaDescription' property='og:description'/>
  <meta content='website' property='og:type'/>
  <meta content='summary_large_image' name='twitter:card'/>
  <link href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&amp;family=JetBrains+Mono:wght@400;500&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>
  <script src='https://telegram.org/js/telegram-web-app.js'></script>

  <b:skin><![CDATA[
    /*
    <Group description="Luxury Noir Palette" selector="body">
      <Variable name="accent.color" description="Crimson Accent" type="color" default="${safeAccent}" value="${safeAccent}"/>
      <Variable name="gold.color" description="Champagne Gold" type="color" default="${safeGold}" value="${safeGold}"/>
      <Variable name="burgundy.glow" description="Deep Burgundy" type="color" default="#3B0A16" value="#3B0A16"/>
      <Variable name="dark.bg" description="Matte Black Background" type="color" default="#070709" value="#070709"/>
      <Variable name="dark.surface" description="Charcoal Card Surface" type="color" default="#101015" value="#101015"/>
      <Variable name="light.bg" description="Light Background" type="color" default="#FAF7F5" value="#FAF7F5"/>
      <Variable name="light.surface" description="Light Surface" type="color" default="#FFFFFF" value="#FFFFFF"/>
    </Group>
    */
    :root {
      --nv-bg: $(light.bg);
      --nv-surface: $(light.surface);
      --nv-surface-2: #F3ECEE;
      --nv-border: rgba(45, 16, 26, 0.14);
      --nv-text: #181216;
      --nv-muted: #6E5D65;
      --nv-accent: $(accent.color);
      --nv-gold: $(gold.color);
      --nv-burgundy: $(burgundy.glow);
      --nv-ink-on-accent: #FFF9FA;
    }
    html[data-theme="dark"] {
      --nv-bg: $(dark.bg);
      --nv-surface: $(dark.surface);
      --nv-surface-2: #171720;
      --nv-border: rgba(212, 175, 55, 0.14);
      --nv-text: #F6F2EE;
      --nv-muted: #A69EA4;
      --nv-accent: $(accent.color);
      --nv-gold: $(gold.color);
      --nv-burgundy: $(burgundy.glow);
      --nv-ink-on-accent: #FFF9FA;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      background:
        radial-gradient(ellipse 85% 45% at 50% -10%, rgba(59, 10, 22, 0.45), transparent 70%),
        var(--nv-bg);
      color: var(--nv-text);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      padding-bottom: 72px;
      overflow-x: hidden;
    }
    html[data-theme="light"] body {
      background: var(--nv-bg);
    }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; height: auto; }
    .nv-wrap { max-width: 1320px; margin: 0 auto; padding: 0 20px; }

    /* Sticky 3-Zone Luxury Header */
    .nv-header {
      position: sticky; top: 0; z-index: 40;
      background: rgba(7, 7, 9, 0.88);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--nv-border);
    }
    html[data-theme="light"] .nv-header {
      background: rgba(250, 247, 245, 0.92);
    }
    .nv-header-row {
      display: flex; align-items: center; justify-content: space-between;
      gap: 24px; height: 68px;
    }
    .nv-brand {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.55rem; font-weight: 700; letter-spacing: 0.02em;
      white-space: nowrap; flex-shrink: 0;
      display: flex; align-items: center; gap: 10px;
    }
    .nv-brand-mark {
      width: 8px; height: 8px; border-radius: 999px;
      background: linear-gradient(135deg, var(--nv-accent), var(--nv-gold));
      box-shadow: 0 0 12px var(--nv-accent);
      flex-shrink: 0;
    }
    .nv-brand img { max-height: 36px; width: auto; display: block; }
    .nv-nav { display: flex; align-items: center; gap: 24px; font-size: 0.86rem; font-weight: 500; color: var(--nv-muted); }
    .nv-nav a { white-space: nowrap; transition: color 180ms ease; }
    .nv-nav a:hover { color: var(--nv-gold); }
    .nv-header-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }

    .nv-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 40px; padding: 8px 16px; border-radius: 10px;
      font-size: 0.82rem; font-weight: 600; letter-spacing: 0.01em;
      border: 1px solid var(--nv-border); background: var(--nv-surface); color: var(--nv-text);
      cursor: pointer; white-space: nowrap;
      transition: transform 160ms ease, border-color 180ms ease, box-shadow 180ms ease, background 180ms ease;
    }
    .nv-btn:hover { border-color: var(--nv-gold); }
    .nv-btn:active { transform: scale(0.98); }
    .nv-btn-crimson {
      background: linear-gradient(135deg, var(--nv-accent), #881337);
      color: var(--nv-ink-on-accent);
      border: 1px solid rgba(212, 175, 55, 0.35);
      box-shadow: 0 10px 26px -8px rgba(190, 18, 60, 0.55);
    }
    .nv-btn-crimson:hover {
      border-color: var(--nv-gold);
      box-shadow: 0 14px 32px -6px rgba(190, 18, 60, 0.72);
    }

    /* Full-Bleed Cinematic Featured Hero */
    .nv-hero {
      position: relative; margin: 22px 0 32px; border-radius: 20px; overflow: hidden;
      min-height: 460px; border: 1px solid var(--nv-border);
      background: #0A080C;
      box-shadow: 0 28px 60px -24px rgba(0, 0, 0, 0.85), 0 0 60px -20px rgba(190, 18, 60, 0.22);
      display: flex; align-items: flex-end;
    }
    .nv-hero-bg {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: cover; transition: transform 600ms ease, opacity 350ms ease;
    }
    .nv-hero:hover .nv-hero-bg { transform: scale(1.02); }
    .nv-hero-scrim {
      position: absolute; inset: 0;
      background:
        linear-gradient(95deg, rgba(7, 7, 9, 0.94) 18%, rgba(28, 6, 14, 0.74) 52%, rgba(7, 7, 9, 0.25) 100%),
        linear-gradient(0deg, rgba(7, 7, 9, 0.96) 5%, transparent 55%);
    }
    .nv-hero-content {
      position: relative; z-index: 2; width: 100%;
      padding: 40px 42px; display: flex; flex-wrap: wrap;
      align-items: flex-end; justify-content: space-between; gap: 24px;
    }
    .nv-hero-copy { max-width: 640px; }
    .nv-hero-kicker {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase;
      color: var(--nv-gold); margin-bottom: 10px;
    }
    .nv-hero-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(2rem, 4.2vw, 3.35rem); font-weight: 700; line-height: 1.06;
      color: #FBF7F4; margin-bottom: 12px;
    }
    .nv-hero-desc {
      font-size: 0.96rem; color: #D7CED2; max-width: 54ch; line-height: 1.65;
      margin-bottom: 22px;
    }
    .nv-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .nv-hero-pager {
      display: flex; align-items: center; gap: 8px;
      background: rgba(16, 16, 21, 0.72); backdrop-filter: blur(10px);
      padding: 6px; border-radius: 12px; border: 1px solid rgba(212, 175, 55, 0.22);
      color: #F6F2EE;
    }
    .nv-hero-pager .nv-btn { min-height: 36px; padding: 6px 12px; background: transparent; color: #F6F2EE; border-color: transparent; }
    .nv-hero-pager .nv-btn:hover { background: rgba(255,255,255,0.08); border-color: rgba(212,175,55,0.35); }
    .nv-hero-count { font-family: 'JetBrains Mono', monospace; font-size: 0.76rem; padding: 0 6px; color: var(--nv-gold); }

    /* Search & Category Navigation */
    .nv-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 14px; margin: 12px 0 28px;
      padding: 14px 18px; border-radius: 14px;
      background: var(--nv-surface); border: 1px solid var(--nv-border);
    }
    .nv-tabs { display: flex; gap: 8px; overflow-x: auto; max-width: 100%; padding-bottom: 2px; scrollbar-width: none; }
    .nv-tabs::-webkit-scrollbar { display: none; }
    .nv-tab {
      min-height: 38px; padding: 7px 15px; border-radius: 999px;
      border: 1px solid var(--nv-border); background: transparent; color: var(--nv-muted);
      font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap;
      transition: all 160ms ease;
    }
    .nv-tab:hover { color: var(--nv-text); border-color: rgba(212, 175, 55, 0.45); }
    .nv-tab.active {
      background: linear-gradient(135deg, var(--nv-accent), #881337);
      color: #FFF9FA; border-color: rgba(212, 175, 55, 0.4);
      box-shadow: 0 6px 18px -6px rgba(190, 18, 60, 0.65);
    }
    .nv-search {
      width: 100%; max-width: 320px; min-height: 40px; padding: 9px 14px;
      border-radius: 10px; border: 1px solid var(--nv-border);
      background: var(--nv-surface-2); color: var(--nv-text);
      font-size: 0.86rem; outline: none;
    }
    .nv-search:focus { border-color: var(--nv-gold); }

    /* Editorial Section Headers */
    .nv-section { margin-bottom: 42px; }
    .nv-section-head {
      display: flex; align-items: baseline; justify-content: space-between;
      gap: 12px; margin-bottom: 18px;
      padding-bottom: 10px; border-bottom: 1px solid var(--nv-border);
    }
    .nv-section-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(1.45rem, 2.3vw, 1.95rem); font-weight: 700; letter-spacing: 0.01em;
    }
    .nv-section-sub { font-size: 0.78rem; color: var(--nv-gold); font-family: 'JetBrains Mono', monospace; text-transform: uppercase; letter-spacing: 0.1em; }

    /* Luxury Video Card Grid */
    .nv-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 22px;
    }
    .nv-card {
      background: var(--nv-surface); border: 1px solid var(--nv-border);
      border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;
      transition: transform 240ms ease, border-color 240ms ease, box-shadow 240ms ease;
    }
    .nv-card:hover {
      transform: translateY(-4px);
      border-color: rgba(212, 175, 55, 0.45);
      box-shadow: 0 20px 42px -18px rgba(0, 0, 0, 0.8), 0 0 30px -14px rgba(190, 18, 60, 0.35);
    }
    .nv-thumb { position: relative; aspect-ratio: 16 / 9; background: #140B10; overflow: hidden; }
    .nv-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 420ms ease; }
    .nv-card:hover .nv-thumb img { transform: scale(1.05); }
    .nv-thumb-vignette {
      position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(0deg, rgba(7, 7, 9, 0.85) 0%, transparent 50%);
    }
    .nv-thumb-duration {
      position: absolute; bottom: 10px; right: 12px;
      font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; font-weight: 600;
      padding: 3px 8px; border-radius: 6px;
      background: rgba(7, 7, 9, 0.78); color: #F8F4F0;
      border: 1px solid rgba(212, 175, 55, 0.25);
    }
    .nv-thumb-cat {
      position: absolute; top: 10px; left: 12px;
      font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
      padding: 3px 9px; border-radius: 6px;
      background: rgba(59, 10, 22, 0.88); color: #F9E8C9;
      border: 1px solid rgba(212, 175, 55, 0.28);
    }
    .nv-thumb-fallback {
      width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
      padding: 20px; text-align: center; font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.2rem; font-weight: 600; color: #F6F2EE;
      background: linear-gradient(135deg, #16080E, #2C0915);
    }
    .nv-card-body { padding: 15px 17px 18px; display: flex; flex-direction: column; gap: 6px; }
    .nv-meta { font-size: 0.74rem; color: var(--nv-muted); font-family: 'JetBrains Mono', monospace; }
    .nv-card-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.24rem; font-weight: 700; line-height: 1.25;
      transition: color 180ms ease;
    }
    .nv-card:hover .nv-card-title { color: var(--nv-gold); }

    /* Telegram VIP Community Showcase */
    .nv-tg-showcase {
      margin: 40px 0 28px; border-radius: 20px; padding: 32px;
      border: 1px solid rgba(212, 175, 55, 0.26);
      background: linear-gradient(125deg, #12070C 0%, #2B0713 55%, #0C0B10 100%);
      color: #FAF6F2;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px;
      box-shadow: 0 24px 50px -24px rgba(190, 18, 60, 0.45);
    }
    .nv-tg-title { font-family: 'Cormorant Garamond', Georgia, serif; font-size: clamp(1.5rem, 2.5vw, 2.15rem); font-weight: 700; }
    .nv-tg-desc { font-size: 0.9rem; color: #D5C8CD; max-width: 56ch; margin-top: 6px; }
    .nv-tg-actions { display: flex; flex-wrap: wrap; gap: 10px; }

    /* Single Video Post & Cinematic Player */
    .nv-article {
      margin: 24px 0; background: var(--nv-surface); border: 1px solid var(--nv-border);
      border-radius: 20px; padding: 28px;
      box-shadow: 0 24px 50px -28px rgba(0,0,0,0.75);
    }
    .nv-article-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(1.7rem, 3vw, 2.5rem); font-weight: 700; line-height: 1.12; margin: 8px 0 6px;
    }
    .nv-player-shell {
      margin: 20px 0; border-radius: 16px; overflow: hidden;
      border: 1px solid rgba(212, 175, 55, 0.25); background: #040406;
      box-shadow: 0 24px 56px -16px rgba(0, 0, 0, 0.92), 0 0 42px -16px rgba(190, 18, 60, 0.35);
    }
    .nv-player-stage { position: relative; aspect-ratio: 16 / 9; width: 100%; background: #040406; }
    .nv-player-stage video, .nv-player-stage iframe { width: 100%; height: 100%; border: 0; display: block; }
    .nv-player-status {
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 12px; padding: 24px;
      text-align: center; background: rgba(7, 7, 9, 0.84); color: #F6F2EE; z-index: 4;
    }
    .nv-spinner {
      width: 34px; height: 34px; border-radius: 999px;
      border: 2.5px solid rgba(212, 175, 55, 0.2);
      border-top-color: var(--nv-gold);
      animation: nvspin 0.85s linear infinite;
    }
    @keyframes nvspin { to { transform: rotate(360deg); } }
    .nv-server-bar {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      padding: 12px 16px; background: var(--nv-surface-2); border-top: 1px solid var(--nv-border);
    }
    .nv-gate-box {
      position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 24px; text-align: center; gap: 14px;
      background: radial-gradient(circle at center, rgba(59, 10, 22, 0.9), rgba(7, 7, 9, 0.96));
      color: #FAF6F2; z-index: 6;
    }

    /* 18+ Age Verification Overlay */
    .nv-age-backdrop {
      position: fixed; inset: 0; z-index: 9999; display: none;
      align-items: center; justify-content: center; padding: 20px;
      background: rgba(5, 4, 7, 0.94);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
    }
    .nv-age-backdrop.open { display: flex; }
    .nv-age-card {
      width: 100%; max-width: 460px; border-radius: 22px; padding: 34px 28px; text-align: center;
      background: linear-gradient(160deg, #150A0F 0%, #0C0C11 65%);
      border: 1px solid rgba(212, 175, 55, 0.3);
      box-shadow: 0 32px 70px -20px rgba(0, 0, 0, 0.95), 0 0 50px -18px rgba(190, 18, 60, 0.45);
      color: #FAF6F2;
    }
    .nv-age-crest {
      display: inline-flex; align-items: center; justify-content: center;
      width: 58px; height: 58px; border-radius: 999px; margin-bottom: 16px;
      font-family: 'Cormorant Garamond', Georgia, serif; font-size: 1.4rem; font-weight: 700;
      color: var(--nv-gold);
      border: 1px solid rgba(212, 175, 55, 0.45);
      background: rgba(59, 10, 22, 0.6);
    }

    .nv-ad-slot {
      margin: 20px 0; padding: 14px; border-radius: 12px;
      border: 1px dashed var(--nv-border); text-align: center; font-size: 0.82rem; color: var(--nv-muted);
    }
    .nv-ad-slot:empty { display: none; }
    .nv-footer {
      border-top: 1px solid var(--nv-border); margin-top: 44px; padding: 28px 0;
      font-size: 0.82rem; color: var(--nv-muted);
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px;
    }

    /* Mobile-First Sticky Bottom Navigation */
    .nv-mobile-bar {
      display: none; position: fixed; bottom: 0; left: 0; right: 0; z-index: 45;
      height: 58px; background: rgba(10, 10, 14, 0.96); backdrop-filter: blur(14px);
      border-top: 1px solid var(--nv-border);
      justify-content: space-around; align-items: center; font-size: 0.76rem; font-weight: 600;
    }
    html[data-theme="light"] .nv-mobile-bar { background: rgba(255, 255, 255, 0.96); }
    .nv-mobile-bar a, .nv-mobile-bar button {
      min-width: 56px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center;
      background: transparent; border: 0; color: var(--nv-muted); font: inherit; cursor: pointer;
    }
    .nv-mobile-bar a:hover, .nv-mobile-bar button:hover { color: var(--nv-gold); }

    @media (max-width: 860px) {
      .nv-nav { display: none; }
      .nv-hero { min-height: 390px; }
      .nv-hero-content { padding: 24px 20px; }
      .nv-article { padding: 16px; }
      .nv-tg-showcase { padding: 22px 20px; }
      .nv-mobile-bar { display: flex; }
      .nv-search { max-width: 100%; }
    }
  ]]></b:skin>
</head>
<body>
  <!-- Tasteful 18+ Age Confirmation Gate -->
  <div aria-modal='true' class='nv-age-backdrop' id='nv-age-gate' role='dialog'>
    <div class='nv-age-card'>
      <div class='nv-age-crest'>18+</div>
      <h2 style='font-family:Cormorant Garamond,Georgia,serif;font-size:1.85rem;font-weight:700;margin-bottom:10px'>${safeAgeTitle}</h2>
      <p style='font-size:0.88rem;line-height:1.65;color:#CFC5C9;margin-bottom:24px'>${safeAgeMsg}</p>
      <div style='display:flex;flex-direction:column;gap:10px'>
        <button class='nv-btn nv-btn-crimson' id='nv-age-enter' style='width:100%;min-height:46px;font-size:0.9rem' type='button'>I am 18 or Older &#8212; Enter</button>
        <a class='nv-btn' href='${safeAgeExit}' rel='noopener noreferrer' style='width:100%;min-height:44px;background:transparent;color:#A69EA4'>Leave Site</a>
      </div>
    </div>
  </div>

  <!-- Luxury 3-Zone Header -->
  <header class='nv-header'>
    <div class='nv-wrap nv-header-row'>
      <div class='nv-brand'>
        <span class='nv-brand-mark'/>
        <b:section id='header-widget' maxwidgets='1' showaddelement='yes'>
          <b:widget id='Header1' locked='true' title='${safeName}' type='Header' version='2'>
            <b:includable id='main'>
              <a expr:href='data:blog.homepageUrl'>
                <b:if cond='data:sourceUrl != &quot;&quot;'>
                  <img expr:alt='data:title' expr:src='data:sourceUrl'/>
                <b:else/>
                  <span><data:title/></span>
                </b:if>
              </a>
            </b:includable>
          </b:widget>
        </b:section>
      </div>

      <nav class='nv-nav'>
        <a expr:href='data:blog.homepageUrl'>Home</a>
        <a expr:href='data:blog.homepageUrl + &quot;#nv-trending&quot;'>Trending</a>
        <a expr:href='data:blog.homepageUrl + &quot;#nv-popular&quot;'>Popular</a>
        <a expr:href='data:blog.homepageUrl + &quot;#nv-catalog&quot;'>Browse All</a>
        <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
          <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram</a>
        </b:if>
      </nav>

      <div class='nv-header-actions'>
        <button class='nv-btn' id='sv-theme-toggle' type='button'>Theme</button>
      </div>
    </div>
  </header>

  <main class='nv-wrap'>
    <!-- Top Ad Placement Section (Editable via Blogger Layout) -->
    <b:section class='nv-ad-section' id='ad-slot-top' maxwidgets='2' showaddelement='yes'>
      <b:widget id='HTML91' locked='false' title='Top Leaderboard Ad' type='HTML' version='2'>
        <b:includable id='main'>
          <b:if cond='data:content != &quot;&quot;'>
            <div class='nv-ad-slot'><data:content/></div>
          </b:if>
        </b:includable>
      </b:widget>
    </b:section>

    <!-- Homepage Hero, Curated Shelves & Dynamic Blogger Feed Grid -->
    <b:if cond='data:view.isMultipleItems'>
      <section class='nv-hero' id='sv-hero-slider'>
        <img alt='${safeName}' class='nv-hero-bg' id='sv-hero-img' referrerpolicy='no-referrer' src='' style='display:none'/>
        <div class='nv-hero-scrim'/>
        <div class='nv-hero-content'>
          <div class='nv-hero-copy'>
            <div class='nv-hero-kicker' id='sv-hero-kicker'>Featured Premiere</div>
            <h1 class='nv-hero-title' id='sv-hero-title'>${safeName}</h1>
            <p class='nv-hero-desc' id='sv-hero-desc'>${safeTagline}</p>
            <div class='nv-hero-actions'>
              <a class='nv-btn nv-btn-crimson' expr:href='data:blog.homepageUrl + &quot;#nv-catalog&quot;' id='sv-hero-cta' style='min-height:46px;padding:10px 22px;font-size:0.9rem'>Watch Now</a>
            </div>
          </div>
          <div class='nv-hero-pager'>
            <button class='nv-btn' id='sv-hero-prev' type='button'>Prev</button>
            <span class='nv-hero-count' id='sv-hero-count'>1 / 1</span>
            <button class='nv-btn' id='sv-hero-next' type='button'>Next</button>
          </div>
        </div>
      </section>

      <!-- Search & Category Filter Toolbar -->
      <section class='nv-toolbar' id='nv-catalog'>
        <div class='nv-tabs' id='sv-label-tabs'>
          <button class='nv-tab active' data-label='All' type='button'>All</button>
        </div>
        <input class='nv-search' id='sv-search-box' placeholder='Search videos, labels, premieres...' type='search'/>
      </section>

      <!-- Filtered View (Visible during search or category selection) -->
      <section class='nv-section' id='nv-filtered-wrap' style='display:none'>
        <div class='nv-section-head'>
          <h2 class='nv-section-title' id='nv-filtered-heading'>Matching Videos</h2>
          <span class='nv-section-sub' id='nv-filtered-count'>0 Titles</span>
        </div>
        <div class='nv-grid' id='sv-filtered-grid'></div>
      </section>

      <!-- Curated Editorial Shelves (Shown when browsing All) -->
      <div id='nv-shelves-wrap'>
        <section class='nv-section' id='nv-trending'>
          <div class='nv-section-head'>
            <h2 class='nv-section-title'>Trending Now</h2>
            <span class='nv-section-sub'>Most Watched Tonight</span>
          </div>
          <div class='nv-grid' id='sv-trending-grid'></div>
        </section>

        <section class='nv-section' id='nv-featured'>
          <div class='nv-section-head'>
            <h2 class='nv-section-title'>Featured Premieres</h2>
            <span class='nv-section-sub'>VIP Selection</span>
          </div>
          <div class='nv-grid' id='sv-featured-grid'></div>
        </section>

        <section class='nv-section' id='nv-popular'>
          <div class='nv-section-head'>
            <h2 class='nv-section-title'>Popular &amp; Acclaimed</h2>
            <span class='nv-section-sub'>Viewer Favorites</span>
          </div>
          <div class='nv-grid' id='sv-popular-grid'></div>
        </section>

        <section class='nv-section' id='nv-latest'>
          <div class='nv-section-head'>
            <h2 class='nv-section-title'>Latest Uploads</h2>
            <span class='nv-section-sub'>Fresh Releases</span>
          </div>
          <div class='nv-grid' id='sv-feed-grid'></div>
        </section>
      </div>

      <!-- In-Feed Native Ad Placement -->
      <b:section class='nv-ad-section' id='ad-slot-infeed' maxwidgets='2' showaddelement='yes'>
        <b:widget id='HTML92' locked='false' title='In-Feed Ad Slot' type='HTML' version='2'>
          <b:includable id='main'>
            <b:if cond='data:content != &quot;&quot;'>
              <div class='nv-ad-slot'><data:content/></div>
            </b:if>
          </b:includable>
        </b:widget>
      </b:section>

      <!-- Telegram Channel & VIP Community Spotlight -->
      <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot; or &quot;${safeTgGroup}&quot; != &quot;&quot;'>
        <section class='nv-tg-showcase'>
          <div>
            <div style='font-family:JetBrains Mono,monospace;font-size:0.72rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--nv-gold);margin-bottom:6px'>Private Community Access</div>
            <h2 class='nv-tg-title'>Join Our Official Telegram Channel</h2>
            <p class='nv-tg-desc'>Receive instant notifications for midnight premieres, backup mirror links, and exclusive members-only releases.</p>
          </div>
          <div class='nv-tg-actions'>
            <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
              <a class='nv-btn nv-btn-crimson' href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Join Telegram Channel</a>
            </b:if>
            <b:if cond='&quot;${safeTgGroup}&quot; != &quot;&quot;'>
              <a class='nv-btn' href='${safeTgGroup}' rel='noopener noreferrer' style='background:rgba(255,255,255,0.06);color:#FAF6F2;border-color:rgba(212,175,55,0.35)' target='_blank'>Community Group</a>
            </b:if>
          </div>
        </section>
      </b:if>
    </b:if>

    <!-- Primary Blogger Blog1 Widget (Single Video Post Pages & SEO) -->
    <b:section class='main' id='main' maxwidgets='2' showaddelement='yes'>
      <b:widget id='Blog1' locked='true' title='Blog Posts' type='Blog' version='2'>
        <b:includable id='main'>
          <b:if cond='data:view.isSingleItem'>
            <b:loop values='data:posts' var='post'>
              <article class='nv-article' expr:data-post-id='data:post.id'>
                <div class='nv-meta'>
                  <data:post.dateHeader/>
                  <b:loop values='data:post.labels' var='lbl'>
                    &#160;&#183;&#160;<a expr:href='data:lbl.url' style='color:var(--nv-gold)'><data:lbl.name/></a>
                  </b:loop>
                </div>
                <h1 class='nv-article-title'><data:post.title/></h1>
                <div class='sv-post-content' style='margin-top:16px'>
                  <data:post.body/>
                </div>
              </article>

              <!-- Related Videos -->
              <section class='nv-section' style='margin-top:32px'>
                <div class='nv-section-head'>
                  <h2 class='nv-section-title'>Recommended For You</h2>
                  <span class='nv-section-sub'>Continue Watching</span>
                </div>
                <div class='nv-grid' id='sv-related-grid'></div>
              </section>
            </b:loop>
          </b:if>
        </b:includable>
      </b:widget>
    </b:section>

    <!-- Below Player Ad Slot (Top-Level Section for Single Post Views) -->
    <b:if cond='data:view.isSingleItem'>
      <b:section class='nv-ad-section' id='ad-slot-below-player' maxwidgets='1' showaddelement='yes'>
        <b:widget id='HTML93' locked='false' title='Below Player Ad' type='HTML' version='2'>
          <b:includable id='main'>
            <b:if cond='data:content != &quot;&quot;'>
              <div class='nv-ad-slot'><data:content/></div>
            </b:if>
          </b:includable>
        </b:widget>
      </b:section>
    </b:if>

    <!-- Optional Social Bar / Popunder Gadget -->
    <b:section id='ad-slot-social-bar' maxwidgets='2' showaddelement='yes'/>
  </main>

  <footer class='nv-wrap nv-footer'>
    <div>&#169; <span id='sv-year'>2026</span> ${safeName} &#183; ${safeFooter}</div>
    <div style='display:flex;gap:18px;flex-wrap:wrap'>
      <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
        <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram Channel</a>
      </b:if>
      <b:if cond='&quot;${safeTgGroup}&quot; != &quot;&quot;'>
        <a href='${safeTgGroup}' rel='noopener noreferrer' target='_blank'>Telegram Group</a>
      </b:if>
    </div>
  </footer>

  <!-- Mobile-First Luxury Bottom Navigation -->
  <nav class='nv-mobile-bar'>
    <a expr:href='data:blog.homepageUrl'>Home</a>
    <a expr:href='data:blog.homepageUrl + &quot;#nv-trending&quot;'>Trending</a>
    <a expr:href='data:blog.homepageUrl + &quot;#nv-catalog&quot;'>Browse</a>
    <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
      <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram</a>
    </b:if>
    <button id='sv-mobile-theme' type='button'>Theme</button>
  </nav>

  <script>
  //<![CDATA[
  (function () {
    var THEME_CONFIG = {
      heroLabel: '${escapeJsString(settings.heroLabel || 'Featured')}',
      trendingLabel: '${escapeJsString(settings.trendingLabel || 'Trending')}',
      popularLabel: '${escapeJsString(settings.popularLabel || 'Popular')}',
      maxResults: ${Math.max(6, Math.min(50, Number(settings.postsPerPage) || 16))},
      ageGateEnabled: ${settings.ageGateEnabled ? 'true' : 'false'},
      sponsorGateEnabled: ${settings.sponsorGateEnabled ? 'true' : 'false'},
      sponsorDirectUrl: '${escapeJsString(settings.sponsorDirectUrl || '')}',
      sponsorButtonLabel: '${escapeJsString(settings.sponsorButtonLabel || 'Open Sponsor Link')}',
      sponsorWaitSeconds: ${Math.max(3, Math.min(20, Number(settings.sponsorWaitSeconds) || 5))}
    };

    var yearEl = document.getElementById('sv-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Tasteful 18+ Age Confirmation Gate
    var ageGate = document.getElementById('nv-age-gate');
    var ageEnter = document.getElementById('nv-age-enter');
    var ageConfirmed = false;
    try { ageConfirmed = localStorage.getItem('nv_age_confirmed') === '1'; } catch (e) {}
    if (THEME_CONFIG.ageGateEnabled && ageGate && !ageConfirmed) {
      ageGate.classList.add('open');
      if (ageEnter) {
        ageEnter.onclick = function () {
          try { localStorage.setItem('nv_age_confirmed', '1'); } catch (e) {}
          ageGate.classList.remove('open');
        };
      }
    }

    // Telegram WebView adaptation
    try {
      if (window.Telegram && window.Telegram.WebApp) {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
      }
    } catch (e) {}

    // Theme Preference (UI preference only)
    var savedTheme = null;
    try { savedTheme = localStorage.getItem('sv_theme_mode'); } catch (e) {}
    if (savedTheme === 'dark' || savedTheme === 'light') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
    function toggleTheme() {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      try { localStorage.setItem('sv_theme_mode', cur); } catch (e) {}
    }
    var tBtn = document.getElementById('sv-theme-toggle');
    var mBtn = document.getElementById('sv-mobile-theme');
    if (tBtn) tBtn.onclick = toggleTheme;
    if (mBtn) mBtn.onclick = toggleTheme;

    function esc(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    }

    function extractThumb(entry) {
      if (entry.media$thumbnail && entry.media$thumbnail.url) {
        return entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/w960-h540-c/');
      }
      var html = (entry.content && entry.content.$t) || (entry.summary && entry.summary.$t) || '';
      var m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      return m ? m[1] : '';
    }

    function extractDuration(entry) {
      var html = (entry.content && entry.content.$t) || '';
      var m = html.match(/data-sv-duration=["']([^"']+)["']/i);
      return m ? m[1] : 'HD Video';
    }

    function extractUrl(entry) {
      var links = entry.link || [];
      for (var i = 0; i < links.length; i++) {
        if (links[i].rel === 'alternate') return links[i].href;
      }
      return '#';
    }

    function extractLabels(entry) {
      return (entry.category || []).map(function (c) { return c.term; });
    }

    function stripHtml(html) {
      var div = document.createElement('div');
      div.innerHTML = html || '';
      return (div.textContent || div.innerText || '').trim();
    }

    var allPosts = [];
    var activeLabel = 'All';
    var pathMatch = window.location.pathname.match(/\/search\/label\/([^/?#]+)/);
    if (pathMatch && pathMatch[1]) {
      try { activeLabel = decodeURIComponent(pathMatch[1]); } catch (e) {}
    }
    var searchMatch = window.location.search.match(/[?&]q=([^&]+)/);
    if (searchMatch && searchMatch[1] && document.getElementById('sv-search-box')) {
      try { document.getElementById('sv-search-box').value = decodeURIComponent(searchMatch[1].replace(/\+/g, ' ')); } catch (e) {}
    }
    var heroList = [];
    var heroIdx = 0;

    window.__svHandleFeed = function (json) {
      var entries = (json && json.feed && json.feed.entry) || [];
      allPosts = entries.map(function (entry) {
        var labels = extractLabels(entry);
        var rawBody = (entry.content && entry.content.$t) || (entry.summary && entry.summary.$t) || '';
        return {
          title: entry.title ? entry.title.$t : 'Untitled',
          url: extractUrl(entry),
          thumb: extractThumb(entry),
          duration: extractDuration(entry),
          labels: labels,
          published: entry.published ? entry.published.$t.slice(0, 10) : '',
          excerpt: stripHtml(rawBody).slice(0, 160)
        };
      });

      heroList = allPosts.filter(function (p) {
        return p.labels.indexOf(THEME_CONFIG.heroLabel) !== -1;
      });
      if (heroList.length === 0) heroList = allPosts.slice(0, 4);

      renderHero();
      renderLabelTabs();
      renderCatalogSections();
      renderRelatedGrid();
    };

    function renderHero() {
      var titleEl = document.getElementById('sv-hero-title');
      if (!titleEl || heroList.length === 0) return;
      var item = heroList[heroIdx % heroList.length];
      document.getElementById('sv-hero-kicker').textContent = (item.labels[0] || 'Featured Premiere') + (item.duration ? ' · ' + item.duration : '') + (item.published ? ' · ' + item.published : '');
      titleEl.textContent = item.title;
      document.getElementById('sv-hero-desc').textContent = item.excerpt || '';
      var cta = document.getElementById('sv-hero-cta');
      cta.href = item.url;
      cta.textContent = 'Watch Now';
      var countEl = document.getElementById('sv-hero-count');
      if (countEl) countEl.textContent = ((heroIdx % heroList.length) + 1) + ' / ' + heroList.length;
      var imgEl = document.getElementById('sv-hero-img');
      if (item.thumb) {
        imgEl.src = item.thumb;
        imgEl.style.display = 'block';
      } else {
        imgEl.style.display = 'none';
      }
    }

    var prevBtn = document.getElementById('sv-hero-prev');
    var nextBtn = document.getElementById('sv-hero-next');
    if (prevBtn) prevBtn.onclick = function () { if (heroList.length) { heroIdx = (heroIdx - 1 + heroList.length) % heroList.length; renderHero(); } };
    if (nextBtn) nextBtn.onclick = function () { if (heroList.length) { heroIdx = (heroIdx + 1) % heroList.length; renderHero(); } };

    function renderLabelTabs() {
      var tabsEl = document.getElementById('sv-label-tabs');
      if (!tabsEl) return;
      var labels = ['All'];
      allPosts.forEach(function (p) {
        p.labels.forEach(function (l) { if (labels.indexOf(l) === -1) labels.push(l); });
      });
      tabsEl.innerHTML = '';
      labels.forEach(function (lbl) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nv-tab' + (lbl === activeLabel ? ' active' : '');
        b.textContent = lbl;
        b.onclick = function () { activeLabel = lbl; renderLabelTabs(); renderCatalogSections(); };
        tabsEl.appendChild(b);
      });
    }

    function buildCardHtml(p) {
      var media = p.thumb
        ? '<img loading="lazy" referrerpolicy="no-referrer" alt="' + esc(p.title) + '" src="' + esc(p.thumb) + '"/>'
        : '<div class="nv-thumb-fallback">' + esc(p.title) + '</div>';
      var primaryCat = p.labels[0] || 'Exclusive';
      var metaText = primaryCat + (p.published ? ' · ' + p.published : '');
      return '<a class="nv-card" href="' + esc(p.url) + '">' +
        '<div class="nv-thumb">' +
          media +
          '<div class="nv-thumb-vignette"></div>' +
          '<span class="nv-thumb-cat">' + esc(primaryCat) + '</span>' +
          '<span class="nv-thumb-duration">' + esc(p.duration || 'HD') + '</span>' +
        '</div>' +
        '<div class="nv-card-body">' +
          '<div class="nv-meta">' + esc(metaText) + '</div>' +
          '<div class="nv-card-title">' + esc(p.title) + '</div>' +
        '</div>' +
      '</a>';
    }

    function renderCatalogSections() {
      var shelvesWrap = document.getElementById('nv-shelves-wrap');
      var filteredWrap = document.getElementById('nv-filtered-wrap');
      var searchBox = document.getElementById('sv-search-box');
      if (!shelvesWrap || !filteredWrap) return;

      var q = ((searchBox && searchBox.value) || '').trim().toLowerCase();
      if (activeLabel !== 'All' || q.length > 0) {
        shelvesWrap.style.display = 'none';
        filteredWrap.style.display = 'block';
        var matches = allPosts.filter(function (p) {
          var catOk = activeLabel === 'All' || p.labels.indexOf(activeLabel) !== -1;
          var qOk = !q || p.title.toLowerCase().indexOf(q) !== -1 || p.excerpt.toLowerCase().indexOf(q) !== -1 || p.labels.join(' ').toLowerCase().indexOf(q) !== -1;
          return catOk && qOk;
        });
        document.getElementById('nv-filtered-heading').textContent = activeLabel !== 'All' ? activeLabel : 'Search Results';
        document.getElementById('nv-filtered-count').textContent = matches.length + (matches.length === 1 ? ' Title' : ' Titles');
        document.getElementById('sv-filtered-grid').innerHTML = matches.map(buildCardHtml).join('') || '<p style="color:var(--nv-muted)">No matching videos found.</p>';
        return;
      }

      filteredWrap.style.display = 'none';
      shelvesWrap.style.display = 'block';

      var trending = allPosts.filter(function (p) { return p.labels.indexOf(THEME_CONFIG.trendingLabel) !== -1; });
      var featured = allPosts.filter(function (p) { return p.labels.indexOf(THEME_CONFIG.heroLabel) !== -1; });
      var popular = allPosts.filter(function (p) { return p.labels.indexOf(THEME_CONFIG.popularLabel) !== -1; });

      var tEl = document.getElementById('sv-trending-grid');
      var fEl = document.getElementById('sv-featured-grid');
      var pEl = document.getElementById('sv-popular-grid');
      var lEl = document.getElementById('sv-feed-grid');

      if (tEl) tEl.innerHTML = (trending.length ? trending : allPosts.slice(0, 3)).slice(0, 6).map(buildCardHtml).join('');
      if (fEl) fEl.innerHTML = (featured.length ? featured : allPosts.slice(0, 3)).slice(0, 6).map(buildCardHtml).join('');
      if (pEl) pEl.innerHTML = (popular.length ? popular : allPosts.slice(0, 3)).slice(0, 6).map(buildCardHtml).join('');
      if (lEl) lEl.innerHTML = allPosts.map(buildCardHtml).join('') || '<p style="color:var(--nv-muted)">Publish your first video post in Blogger to populate the catalog.</p>';
    }

    function renderRelatedGrid() {
      var rel = document.getElementById('sv-related-grid');
      if (!rel || allPosts.length === 0) return;
      var curUrl = window.location.href.split('#')[0];
      var picks = allPosts.filter(function (p) { return p.url !== curUrl; }).slice(0, 3);
      rel.innerHTML = picks.map(buildCardHtml).join('');
    }

    var searchEl = document.getElementById('sv-search-box');
    if (searchEl) searchEl.oninput = renderCatalogSections;

    var feedScript = document.createElement('script');
    feedScript.src = '/feeds/posts/default?alt=json-in-script&max-results=' + THEME_CONFIG.maxResults + '&callback=__svHandleFeed';
    document.body.appendChild(feedScript);

    // Post Page Cinematic Multi-Source Video Player (Loading, Error, Retry & Mirror Switch)
    function initPostPlayers() {
      var blocks = document.querySelectorAll('.sv-post-video');
      blocks.forEach(function (el) {
        if (el.getAttribute('data-sv-initialized') === '1') return;
        el.setAttribute('data-sv-initialized', '1');

        var sources = [];
        try {
          sources = JSON.parse(el.getAttribute('data-sv-sources') || '[]');
        } catch (e) {
          sources = [];
        }
        if (!Array.isArray(sources) || sources.length === 0) {
          el.innerHTML = '<div class="nv-player-shell"><div style="padding:32px;text-align:center;color:var(--nv-muted)">No video sources configured for this post.</div></div>';
          return;
        }

        var useGate = el.getAttribute('data-sv-sponsor-gate') === 'true' && THEME_CONFIG.sponsorGateEnabled && THEME_CONFIG.sponsorDirectUrl;
        var shell = document.createElement('div');
        shell.className = 'nv-player-shell';
        var stage = document.createElement('div');
        stage.className = 'nv-player-stage';
        var bar = document.createElement('div');
        bar.className = 'nv-server-bar';
        shell.appendChild(stage);
        shell.appendChild(bar);
        el.innerHTML = '';
        el.appendChild(shell);

        var currentIdx = 0;

        function showStatus(msg, isError, canRetry) {
          var existing = stage.querySelector('.nv-player-status');
          if (existing) existing.remove();
          var box = document.createElement('div');
          box.className = 'nv-player-status';
          if (!isError) {
            box.innerHTML = '<div class="nv-spinner"></div><span style="font-size:0.85rem;color:#D7CED2">' + esc(msg) + '</span>';
          } else {
            box.innerHTML =
              '<strong style="font-family:Cormorant Garamond,Georgia,serif;font-size:1.35rem;color:#F6F2EE">Playback Interrupted</strong>' +
              '<p style="font-size:0.84rem;color:#C8BCC1;max-width:360px">' + esc(msg) + '</p>' +
              (canRetry ? '<button class="nv-btn nv-btn-crimson" type="button" id="nv-retry-btn">Retry Server</button>' : '');
            if (canRetry) {
              setTimeout(function () {
                var rBtn = box.querySelector('#nv-retry-btn');
                if (rBtn) rBtn.onclick = function () { renderSource(currentIdx); };
              }, 0);
            }
          }
          stage.appendChild(box);
        }

        function clearStatus() {
          var existing = stage.querySelector('.nv-player-status');
          if (existing) existing.remove();
        }

        function renderSource(idx) {
          currentIdx = idx;
          var src = sources[idx];
          stage.innerHTML = '';
          if (!src) return;

          if (src.type === 'mp4') {
            showStatus('Preparing high-definition stream...', false, false);
            var v = document.createElement('video');
            v.controls = true;
            v.playsInline = true;
            if (el.getAttribute('data-sv-poster')) v.poster = el.getAttribute('data-sv-poster');
            v.src = src.url;
            v.onloadeddata = clearStatus;
            v.oncanplay = clearStatus;
            v.onwaiting = function () { showStatus('Buffering stream...', false, false); };
            v.onplaying = clearStatus;
            v.onerror = function () {
              if (idx + 1 < sources.length) {
                renderSource(idx + 1);
              } else {
                showStatus('This mirror could not load the stream. Retry or select another server below.', true, true);
              }
            };
            stage.appendChild(v);
          } else if (src.type === 'iframe') {
            showStatus('Loading external stream mirror...', false, false);
            var ifr = document.createElement('iframe');
            ifr.src = src.url;
            ifr.setAttribute('allowfullscreen', 'true');
            ifr.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
            ifr.onload = clearStatus;
            ifr.onerror = function () {
              showStatus('Mirror frame failed to respond. Retry or switch servers below.', true, true);
            };
            stage.appendChild(ifr);
          } else if (src.type === 'embed') {
            var wrap = document.createElement('div');
            wrap.style.width = '100%';
            wrap.style.height = '100%';
            wrap.innerHTML = src.embedHtml || '';
            stage.appendChild(wrap);
          }
          renderServerBar();
        }

        function renderServerBar() {
          bar.innerHTML = '<span class="nv-meta" style="margin-right:6px;color:var(--nv-gold)">Servers:</span>';
          sources.forEach(function (src, i) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'nv-btn' + (i === currentIdx ? ' nv-btn-crimson' : '');
            btn.style.minHeight = '34px';
            btn.style.padding = '5px 12px';
            btn.textContent = src.label || ('Server ' + (i + 1));
            btn.onclick = function () { renderSource(i); };
            bar.appendChild(btn);
          });
        }

        if (useGate) {
          var gate = document.createElement('div');
          gate.className = 'nv-gate-box';
          gate.innerHTML =
            '<span style="font-family:JetBrains Mono,monospace;font-size:0.72rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--nv-gold)">VIP Stream Access</span>' +
            '<strong style="font-family:Cormorant Garamond,Georgia,serif;font-size:1.65rem">Sponsor Verification</strong>' +
            '<p style="font-size:0.86rem;color:#D4C9CE;max-width:420px">Visit the sponsor link below and wait ' + THEME_CONFIG.sponsorWaitSeconds + ' seconds to reveal the player.</p>' +
            '<a class="nv-btn nv-btn-crimson" href="' + esc(THEME_CONFIG.sponsorDirectUrl) + '" target="_blank" rel="noopener noreferrer" id="sv-gate-link">' + esc(THEME_CONFIG.sponsorButtonLabel) + '</a>' +
            '<span class="nv-meta" id="sv-gate-timer" style="color:var(--nv-gold)">Waiting for sponsor verification...</span>';
          stage.appendChild(gate);
          gate.querySelector('#sv-gate-link').onclick = function () {
            var rem = THEME_CONFIG.sponsorWaitSeconds;
            var timerEl = gate.querySelector('#sv-gate-timer');
            timerEl.textContent = 'Revealing player in ' + rem + 's...';
            var iv = setInterval(function () {
              rem -= 1;
              if (rem <= 0) {
                clearInterval(iv);
                renderSource(0);
              } else {
                timerEl.textContent = 'Revealing player in ' + rem + 's...';
              }
            }, 1000);
          };
        } else {
          renderSource(0);
        }
      });
    }

    initPostPlayers();
  })();
  //]]>
  </script>
</body>
</html>`;
}
