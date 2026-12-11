import type { BloggerThemeSettings, VideoSource } from '../types';

export const DEFAULT_THEME_SETTINGS: BloggerThemeSettings = {
  siteName: 'Atelier Stream',
  siteTagline: 'Independent documentary reels, studio sessions, and field films powered by Blogger.',
  defaultTheme: 'dark',
  accentColor: '#F59E0B',
  heroLabel: 'Featured',
  trendingLabel: 'Trending',
  postsPerPage: 12,
  telegramChannelUrl: 'https://t.me/your_channel',
  telegramGroupUrl: 'https://t.me/your_group',
  sponsorGateEnabled: false,
  sponsorDirectUrl: 'https://www.profitablecpmrate.com/your-direct-link',
  sponsorButtonLabel: 'Open Sponsor Link to Continue',
  sponsorWaitSeconds: 5,
  topBannerHtml: '',
  inFeedAdHtml: '',
  belowPlayerAdHtml: '',
  socialBarScriptNote: '',
  customFooterText: 'Powered by Blogger',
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
  const safeDuration = escapeXmlAttr(opts.duration || '10:00');
  const safeSummary = opts.summary.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<div class="sv-post-video" data-sv-duration="${safeDuration}" data-sv-poster="${safePoster}" data-sv-sponsor-gate="${opts.sponsorGate ? 'true' : 'false'}" data-sv-sources='${jsonAttr}'>
  <noscript><p>Enable JavaScript to load the video player.</p></noscript>
</div>
<p>${safeSummary}</p>`;
}

export function generateStandaloneBloggerXml(settings: BloggerThemeSettings): string {
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(settings.accentColor) ? settings.accentColor : '#F59E0B';
  const safeName = escapeXmlAttr(settings.siteName || 'StreamVault');
  const safeTagline = escapeXmlAttr(settings.siteTagline || '');
  const safeTgChannel = escapeXmlAttr(settings.telegramChannelUrl || '');
  const safeTgGroup = escapeXmlAttr(settings.telegramGroupUrl || '');
  const safeFooter = escapeXmlAttr(settings.customFooterText || 'Powered by Blogger');
  const initialTheme = settings.defaultTheme === 'light' ? 'light' : 'dark';

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' b:templateVersion='2.0.0' data-theme='${initialTheme}' expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0, viewport-fit=cover' name='viewport'/>
  <b:include data='blog' name='all-head-content'/>
  <title><data:blog.pageTitle/></title>
  <meta expr:content='data:blog.metaDescription' name='description'/>
  <meta expr:content='data:blog.pageTitle' property='og:title'/>
  <meta expr:content='data:blog.metaDescription' property='og:description'/>
  <meta content='website' property='og:type'/>
  <meta content='summary_large_image' name='twitter:card'/>
  <link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&amp;family=JetBrains+Mono:wght@400;500&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>
  <script src='https://telegram.org/js/telegram-web-app.js'></script>

  <b:skin><![CDATA[
    /*
    <Group description="Theme Colors" selector="body">
      <Variable name="accent.color" description="Accent Color" type="color" default="${safeAccent}" value="${safeAccent}"/>
      <Variable name="dark.bg" description="Dark Background" type="color" default="#0B0F17" value="#0B0F17"/>
      <Variable name="dark.surface" description="Dark Surface" type="color" default="#121824" value="#121824"/>
      <Variable name="light.bg" description="Light Background" type="color" default="#F8FAFC" value="#F8FAFC"/>
      <Variable name="light.surface" description="Light Surface" type="color" default="#FFFFFF" value="#FFFFFF"/>
    </Group>
    */
    :root {
      --sv-bg: $(light.bg);
      --sv-surface: $(light.surface);
      --sv-border: #E2E8F0;
      --sv-text: #0F172A;
      --sv-muted: #64748B;
      --sv-accent: $(accent.color);
      --sv-accent-ink: #0F172A;
    }
    html[data-theme="dark"] {
      --sv-bg: $(dark.bg);
      --sv-surface: $(dark.surface);
      --sv-border: #1E293B;
      --sv-text: #F8FAFC;
      --sv-muted: #94A3B8;
      --sv-accent: $(accent.color);
      --sv-accent-ink: #0B0F17;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--sv-bg);
      color: var(--sv-text);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      padding-bottom: 64px;
    }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; height: auto; }
    .sv-wrap { max-width: 1280px; margin: 0 auto; padding: 0 20px; }

    /* Header (3-Zone Bar) */
    .sv-header {
      position: sticky; top: 0; z-index: 40;
      background: var(--sv-surface);
      border-bottom: 1px solid var(--sv-border);
    }
    .sv-header-row {
      display: flex; align-items: center; justify-content: space-between;
      gap: 24px; height: 64px;
    }
    .sv-brand {
      font-family: 'Bricolage Grotesque', sans-serif;
      font-size: 1.2rem; font-weight: 700; white-space: nowrap; flex-shrink: 0;
    }
    .sv-brand img { max-height: 36px; width: auto; display: block; }
    .sv-nav { display: flex; align-items: center; gap: 20px; font-size: 0.9rem; color: var(--sv-muted); }
    .sv-nav a:hover { color: var(--sv-text); }
    .sv-header-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .sv-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      padding: 8px 14px; border-radius: 8px; font-size: 0.82rem; font-weight: 600;
      border: 1px solid var(--sv-border); background: var(--sv-surface); color: var(--sv-text);
      cursor: pointer; white-space: nowrap; transition: opacity 150ms ease, border-color 150ms ease;
    }
    .sv-btn:hover { border-color: var(--sv-accent); }
    .sv-btn-primary { background: var(--sv-accent); color: var(--sv-accent-ink); border-color: transparent; }

    /* Hero Slider */
    .sv-hero {
      margin: 24px 0; border-radius: 16px; overflow: hidden;
      border: 1px solid var(--sv-border); background: var(--sv-surface);
      display: grid; grid-template-columns: 1.1fr 1fr; min-height: 360px;
    }
    .sv-hero-copy { padding: 36px; display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    .sv-hero-kicker { font-size: 0.78rem; font-weight: 600; color: var(--sv-accent); }
    .sv-hero-title { font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(1.6rem, 3vw, 2.5rem); line-height: 1.15; }
    .sv-hero-desc { font-size: 0.94rem; color: var(--sv-muted); max-width: 54ch; }
    .sv-hero-media { position: relative; min-height: 240px; background: #0F172A; }
    .sv-hero-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sv-hero-controls { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }

    /* Search & Label Filter Bar */
    .sv-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 14px; margin: 22px 0 18px;
    }
    .sv-tabs { display: flex; gap: 6px; overflow-x: auto; max-width: 100%; padding-bottom: 2px; }
    .sv-tab {
      padding: 7px 14px; border-radius: 8px; border: 1px solid var(--sv-border);
      background: transparent; color: var(--sv-muted); font-size: 0.82rem; font-weight: 600;
      cursor: pointer; white-space: nowrap;
    }
    .sv-tab.active { background: var(--sv-accent); color: var(--sv-accent-ink); border-color: transparent; }
    .sv-search {
      width: 100%; max-width: 300px; padding: 9px 14px; border-radius: 8px;
      border: 1px solid var(--sv-border); background: var(--sv-surface); color: var(--sv-text);
      font-size: 0.88rem;
    }

    /* Responsive Video Card Grid */
    .sv-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 20px; margin-bottom: 36px;
    }
    .sv-card {
      background: var(--sv-surface); border: 1px solid var(--sv-border);
      border-radius: 12px; overflow: hidden; display: flex; flex-direction: column;
      transition: transform 180ms ease, border-color 180ms ease;
    }
    .sv-card:hover { transform: translateY(-2px); border-color: var(--sv-accent); }
    .sv-thumb { position: relative; aspect-ratio: 16 / 9; background: #1E293B; overflow: hidden; }
    .sv-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sv-thumb-fallback {
      width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
      padding: 20px; text-align: center; font-family: 'Bricolage Grotesque', sans-serif;
      font-weight: 600; color: #E2E8F0; background: linear-gradient(135deg, #0F172A, #1E293B);
    }
    .sv-card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
    .sv-meta {
      font-size: 0.76rem; color: var(--sv-muted);
      font-family: 'JetBrains Mono', monospace;
    }
    .sv-card-title { font-family: 'Bricolage Grotesque', sans-serif; font-size: 1rem; font-weight: 600; line-height: 1.35; }

    /* Post Page & Multi-Source Video Player */
    .sv-article {
      margin: 24px 0; background: var(--sv-surface); border: 1px solid var(--sv-border);
      border-radius: 14px; padding: 26px;
    }
    .sv-article-title { font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(1.4rem, 2.5vw, 2.1rem); margin-bottom: 8px; }
    .sv-player-shell { margin: 18px 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--sv-border); background: #020617; }
    .sv-player-stage { position: relative; aspect-ratio: 16 / 9; width: 100%; background: #020617; }
    .sv-player-stage video, .sv-player-stage iframe { width: 100%; height: 100%; border: 0; display: block; }
    .sv-server-bar {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      padding: 10px 14px; background: var(--sv-surface); border-top: 1px solid var(--sv-border);
    }
    .sv-gate-box {
      position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 24px; text-align: center; gap: 14px; background: rgba(2, 6, 23, 0.9); color: #F8FAFC;
    }
    .sv-ad-slot {
      margin: 20px 0; padding: 14px; border-radius: 10px;
      border: 1px dashed var(--sv-border); text-align: center; font-size: 0.82rem; color: var(--sv-muted);
    }
    .sv-ad-slot:empty { display: none; }
    .sv-footer {
      border-top: 1px solid var(--sv-border); margin-top: 40px; padding: 26px 0;
      font-size: 0.82rem; color: var(--sv-muted);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 14px;
    }
    .sv-mobile-bar {
      display: none; position: fixed; bottom: 0; left: 0; right: 0; z-index: 45;
      height: 56px; background: var(--sv-surface); border-top: 1px solid var(--sv-border);
      justify-content: space-around; align-items: center; font-size: 0.78rem;
    }
    @media (max-width: 860px) {
      .sv-nav { display: none; }
      .sv-hero { grid-template-columns: 1fr; }
      .sv-article { padding: 16px; }
      .sv-mobile-bar { display: flex; }
    }
  ]]></b:skin>
</head>
<body>
  <!-- Header -->
  <header class='sv-header'>
    <div class='sv-wrap sv-header-row'>
      <div class='sv-brand'>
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

      <nav class='sv-nav'>
        <a expr:href='data:blog.homepageUrl'>Home</a>
        <a expr:href='data:blog.homepageUrl + &quot;#sv-catalog&quot;'>Catalog</a>
        <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
          <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram Channel</a>
        </b:if>
        <b:if cond='&quot;${safeTgGroup}&quot; != &quot;&quot;'>
          <a href='${safeTgGroup}' rel='noopener noreferrer' target='_blank'>Community Group</a>
        </b:if>
      </nav>

      <div class='sv-header-actions'>
        <button class='sv-btn' id='sv-theme-toggle' type='button'>Theme</button>
      </div>
    </div>
  </header>

  <main class='sv-wrap'>
    <!-- Top Ad Placement Section (Editable via Blogger Layout) -->
    <b:section class='sv-ad-section' id='ad-slot-top' maxwidgets='2' showaddelement='yes'>
      <b:widget id='HTML91' locked='false' title='Top Leaderboard Ad' type='HTML' version='2'>
        <b:includable id='main'>
          <b:if cond='data:content != &quot;&quot;'>
            <div class='sv-ad-slot'><data:content/></div>
          </b:if>
        </b:includable>
      </b:widget>
    </b:section>

    <!-- Homepage Hero & Dynamic Blogger Feed Grid (Index Views) -->
    <b:if cond='data:view.isMultipleItems'>
      <section class='sv-hero' id='sv-hero-slider'>
        <div class='sv-hero-copy'>
          <div>
            <div class='sv-hero-kicker' id='sv-hero-kicker'>Featured</div>
            <h1 class='sv-hero-title' id='sv-hero-title'>${safeName}</h1>
            <p class='sv-hero-desc' id='sv-hero-desc'>${safeTagline}</p>
          </div>
          <div class='sv-hero-controls'>
            <a class='sv-btn sv-btn-primary' expr:href='data:blog.homepageUrl + &quot;#sv-catalog&quot;' id='sv-hero-cta'>Explore Videos</a>
            <div style='display:flex;gap:8px'>
              <button class='sv-btn' id='sv-hero-prev' type='button'>Prev</button>
              <button class='sv-btn' id='sv-hero-next' type='button'>Next</button>
            </div>
          </div>
        </div>
        <div class='sv-hero-media'>
          <img alt='${safeName}' id='sv-hero-img' referrerpolicy='no-referrer' src='' style='display:none'/>
          <div class='sv-thumb-fallback' id='sv-hero-fallback'>${safeName}</div>
        </div>
      </section>

      <section class='sv-toolbar' id='sv-catalog'>
        <div class='sv-tabs' id='sv-label-tabs'>
          <button class='sv-tab active' data-label='All' type='button'>All</button>
        </div>
        <input class='sv-search' id='sv-search-box' placeholder='Search posts and videos...' type='search'/>
      </section>

      <section class='sv-grid' id='sv-feed-grid'></section>

      <!-- In-Feed Native Ad Placement -->
      <b:section class='sv-ad-section' id='ad-slot-infeed' maxwidgets='2' showaddelement='yes'>
        <b:widget id='HTML92' locked='false' title='In-Feed Ad Slot' type='HTML' version='2'>
          <b:includable id='main'>
            <b:if cond='data:content != &quot;&quot;'>
              <div class='sv-ad-slot'><data:content/></div>
            </b:if>
          </b:includable>
        </b:widget>
      </b:section>
    </b:if>

    <!-- Primary Blogger Blog1 Widget (Post Pages, Static Pages, & SEO Fallback) -->
    <b:section class='main' id='main' maxwidgets='2' showaddelement='yes'>
      <b:widget id='Blog1' locked='true' title='Blog Posts' type='Blog' version='2'>
        <b:includable id='main'>
          <b:if cond='data:view.isSingleItem'>
            <b:loop values='data:posts' var='post'>
              <article class='sv-article' expr:data-post-id='data:post.id'>
                <div class='sv-meta'>
                  <data:post.dateHeader/>
                  <b:loop values='data:post.labels' var='lbl'>
                    &#160;&#183;&#160;<a expr:href='data:lbl.url'><data:lbl.name/></a>
                  </b:loop>
                </div>
                <h1 class='sv-article-title'><data:post.title/></h1>
                <div class='sv-post-content' style='margin-top:16px'>
                  <data:post.body/>
                </div>
              </article>

              <!-- Related Posts by Label -->
              <section style='margin-top:28px'>
                <h2 style='font-family:Bricolage Grotesque,sans-serif;font-size:1.25rem;margin-bottom:14px'>Related Videos</h2>
                <div class='sv-grid' id='sv-related-grid'></div>
              </section>
            </b:loop>
          </b:if>
        </b:includable>
      </b:widget>
    </b:section>

    <!-- Below Player Ad Slot (Top-Level Section for Single Post Views) -->
    <b:if cond='data:view.isSingleItem'>
      <b:section class='sv-ad-section' id='ad-slot-below-player' maxwidgets='1' showaddelement='yes'>
        <b:widget id='HTML93' locked='false' title='Below Player Ad' type='HTML' version='2'>
          <b:includable id='main'>
            <b:if cond='data:content != &quot;&quot;'>
              <div class='sv-ad-slot'><data:content/></div>
            </b:if>
          </b:includable>
        </b:widget>
      </b:section>
    </b:if>

    <!-- Optional Social Bar / Popunder Gadget -->
    <b:section id='ad-slot-social-bar' maxwidgets='2' showaddelement='yes'/>
  </main>

  <footer class='sv-wrap sv-footer'>
    <div>&#169; <span id='sv-year'>2026</span> ${safeName} &#183; ${safeFooter}</div>
    <div style='display:flex;gap:16px;flex-wrap:wrap'>
      <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
        <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram Channel</a>
      </b:if>
      <b:if cond='&quot;${safeTgGroup}&quot; != &quot;&quot;'>
        <a href='${safeTgGroup}' rel='noopener noreferrer' target='_blank'>Telegram Group</a>
      </b:if>
    </div>
  </footer>

  <!-- Mobile Bottom Navigation -->
  <nav class='sv-mobile-bar'>
    <a expr:href='data:blog.homepageUrl'>Home</a>
    <a expr:href='data:blog.homepageUrl + &quot;#sv-catalog&quot;'>Videos</a>
    <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
      <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram</a>
    </b:if>
    <button class='sv-btn' id='sv-mobile-theme' style='padding:4px 10px' type='button'>Theme</button>
  </nav>

  <script>
  //<![CDATA[
  (function () {
    var THEME_CONFIG = {
      heroLabel: '${escapeJsString(settings.heroLabel || 'Featured')}',
      trendingLabel: '${escapeJsString(settings.trendingLabel || 'Trending')}',
      maxResults: ${Math.max(6, Math.min(50, Number(settings.postsPerPage) || 12))},
      sponsorGateEnabled: ${settings.sponsorGateEnabled ? 'true' : 'false'},
      sponsorDirectUrl: '${escapeJsString(settings.sponsorDirectUrl || '')}',
      sponsorButtonLabel: '${escapeJsString(settings.sponsorButtonLabel || 'Open Sponsor Link')}',
      sponsorWaitSeconds: ${Math.max(3, Math.min(20, Number(settings.sponsorWaitSeconds) || 5))}
    };

    var yearEl = document.getElementById('sv-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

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
        return entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/w720-h405-c/');
      }
      var html = (entry.content && entry.content.$t) || (entry.summary && entry.summary.$t) || '';
      var m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      return m ? m[1] : '';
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

    // Native Blogger JSON Feed Loader (No Backend Required)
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
          labels: labels,
          published: entry.published ? entry.published.$t.slice(0, 10) : '',
          excerpt: stripHtml(rawBody).slice(0, 140)
        };
      });

      heroList = allPosts.filter(function (p) {
        return p.labels.indexOf(THEME_CONFIG.heroLabel) !== -1;
      });
      if (heroList.length === 0) heroList = allPosts.slice(0, 4);

      renderHero();
      renderLabelTabs();
      renderFeedGrid();
      renderRelatedGrid();
    };

    function renderHero() {
      var titleEl = document.getElementById('sv-hero-title');
      if (!titleEl || heroList.length === 0) return;
      var item = heroList[heroIdx % heroList.length];
      document.getElementById('sv-hero-kicker').textContent = (item.labels[0] || 'Featured') + (item.published ? ' · ' + item.published : '');
      titleEl.textContent = item.title;
      document.getElementById('sv-hero-desc').textContent = item.excerpt || '';
      document.getElementById('sv-hero-cta').href = item.url;
      document.getElementById('sv-hero-cta').textContent = 'Watch Stream';
      var imgEl = document.getElementById('sv-hero-img');
      var fbEl = document.getElementById('sv-hero-fallback');
      if (item.thumb) {
        imgEl.src = item.thumb;
        imgEl.style.display = 'block';
        fbEl.style.display = 'none';
      } else {
        imgEl.style.display = 'none';
        fbEl.style.display = 'flex';
        fbEl.textContent = item.title;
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
        b.className = 'sv-tab' + (lbl === activeLabel ? ' active' : '');
        b.textContent = lbl;
        b.onclick = function () { activeLabel = lbl; renderLabelTabs(); renderFeedGrid(); };
        tabsEl.appendChild(b);
      });
    }

    function buildCardHtml(p) {
      var media = p.thumb
        ? '<img loading="lazy" referrerpolicy="no-referrer" alt="' + esc(p.title) + '" src="' + esc(p.thumb) + '"/>'
        : '<div class="sv-thumb-fallback">' + esc(p.title) + '</div>';
      var metaText = (p.labels[0] || 'Video') + (p.published ? ' · ' + p.published : '');
      return '<a class="sv-card" href="' + esc(p.url) + '">' +
        '<div class="sv-thumb">' + media + '</div>' +
        '<div class="sv-card-body">' +
          '<div class="sv-meta">' + esc(metaText) + '</div>' +
          '<div class="sv-card-title">' + esc(p.title) + '</div>' +
        '</div>' +
      '</a>';
    }

    function renderFeedGrid() {
      var grid = document.getElementById('sv-feed-grid');
      if (!grid) return;
      var q = ((document.getElementById('sv-search-box') || {}).value || '').toLowerCase();
      var list = allPosts.filter(function (p) {
        var catOk = activeLabel === 'All' || p.labels.indexOf(activeLabel) !== -1;
        var qOk = !q || p.title.toLowerCase().indexOf(q) !== -1 || p.excerpt.toLowerCase().indexOf(q) !== -1;
        return catOk && qOk;
      });
      grid.innerHTML = list.map(buildCardHtml).join('') || '<p style="color:var(--sv-muted)">No matching posts found.</p>';
    }

    function renderRelatedGrid() {
      var rel = document.getElementById('sv-related-grid');
      if (!rel || allPosts.length === 0) return;
      var curUrl = window.location.href.split('#')[0];
      var picks = allPosts.filter(function (p) { return p.url !== curUrl; }).slice(0, 3);
      rel.innerHTML = picks.map(buildCardHtml).join('');
    }

    var searchEl = document.getElementById('sv-search-box');
    if (searchEl) searchEl.oninput = renderFeedGrid;

    // Load Blogger native JSON feed
    var feedScript = document.createElement('script');
    feedScript.src = '/feeds/posts/default?alt=json-in-script&max-results=' + THEME_CONFIG.maxResults + '&callback=__svHandleFeed';
    document.body.appendChild(feedScript);

    // Post Page Multi-Source Video Player Initializer (Prevents Duplicate Players)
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
          el.innerHTML = '<div class="sv-player-shell"><div style="padding:24px;text-align:center;color:#94A3B8">No valid video sources attached to this post.</div></div>';
          return;
        }

        var useGate = el.getAttribute('data-sv-sponsor-gate') === 'true' && THEME_CONFIG.sponsorGateEnabled && THEME_CONFIG.sponsorDirectUrl;
        var shell = document.createElement('div');
        shell.className = 'sv-player-shell';
        var stage = document.createElement('div');
        stage.className = 'sv-player-stage';
        var bar = document.createElement('div');
        bar.className = 'sv-server-bar';
        shell.appendChild(stage);
        shell.appendChild(bar);
        el.innerHTML = '';
        el.appendChild(shell);

        var currentIdx = 0;

        function renderSource(idx) {
          currentIdx = idx;
          var src = sources[idx];
          stage.innerHTML = '';
          if (!src) return;
          if (src.type === 'mp4') {
            var v = document.createElement('video');
            v.controls = true;
            v.playsInline = true;
            if (el.getAttribute('data-sv-poster')) v.poster = el.getAttribute('data-sv-poster');
            v.src = src.url;
            v.onerror = function () {
              if (idx + 1 < sources.length) renderSource(idx + 1);
            };
            stage.appendChild(v);
          } else if (src.type === 'iframe') {
            var ifr = document.createElement('iframe');
            ifr.src = src.url;
            ifr.setAttribute('allowfullscreen', 'true');
            ifr.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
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
          bar.innerHTML = '<span class="sv-meta" style="margin-right:6px">Sources:</span>';
          sources.forEach(function (src, i) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sv-btn' + (i === currentIdx ? ' sv-btn-primary' : '');
            btn.textContent = src.label || ('Server ' + (i + 1));
            btn.onclick = function () { renderSource(i); };
            bar.appendChild(btn);
          });
        }

        if (useGate) {
          var gate = document.createElement('div');
          gate.className = 'sv-gate-box';
          gate.innerHTML =
            '<strong>Sponsor Support</strong>' +
            '<p style="font-size:0.85rem;color:#CBD5E1;max-width:420px">Visit the sponsor link below and wait ' + THEME_CONFIG.sponsorWaitSeconds + ' seconds to load the video player.</p>' +
            '<a class="sv-btn sv-btn-primary" href="' + esc(THEME_CONFIG.sponsorDirectUrl) + '" target="_blank" rel="noopener noreferrer" id="sv-gate-link">' + esc(THEME_CONFIG.sponsorButtonLabel) + '</a>' +
            '<span class="sv-meta" id="sv-gate-timer">Waiting for click...</span>';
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
