export interface BloggerXmlOptions {
  tenantSlug: string;
  siteName: string;
  logoUrl: string;
  bloggerUrl: string;
  apiBaseUrl: string;
  themeMode: string;
  accentColor: string;
  telegramChannel: string;
  telegramGroup: string;
  heroTitle: string;
  heroSubtitle: string;
  metaTitle: string;
  metaDescription: string;
  schemaEnabled: boolean;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateBloggerXmlTheme(opts: BloggerXmlOptions): string {
  const safeName = escapeXml(opts.siteName || 'StreamVault');
  const safeTitle = escapeXml(opts.metaTitle || opts.siteName);
  const safeDesc = escapeXml(opts.metaDescription || 'Coin-based video streaming platform');
  const safeHeroTitle = escapeXml(opts.heroTitle || 'Featured Streams');
  const safeHeroSubtitle = escapeXml(opts.heroSubtitle || 'Earn coins or watch verified partner ads to unlock full videos.');
  const safeSlug = escapeXml(opts.tenantSlug);
  const safeApiBase = escapeXml(opts.apiBaseUrl.replace(/\/+$/, ''));
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(opts.accentColor) ? opts.accentColor : '#F59E0B';
  const safeTgChannel = escapeXml(opts.telegramChannel || '');
  const safeTgGroup = escapeXml(opts.telegramGroup || '');
  const initialTheme = opts.themeMode === 'light' ? 'light' : 'dark';

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' b:templateVersion='1.4.0' data-theme='${initialTheme}' expr:dir='data:blog.languageDirection' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0, viewport-fit=cover' name='viewport'/>
  <title>${safeTitle}</title>
  <meta content='${safeDesc}' name='description'/>
  <meta content='${safeTitle}' property='og:title'/>
  <meta content='${safeDesc}' property='og:description'/>
  <meta content='website' property='og:type'/>
  <link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&amp;family=JetBrains+Mono:wght@400;600&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>
  <script src='https://telegram.org/js/telegram-web-app.js'></script>
  <b:skin><![CDATA[
    :root {
      --sv-bg: #F8FAFC;
      --sv-surface: #FFFFFF;
      --sv-border: #E2E8F0;
      --sv-text: #0F172A;
      --sv-muted: #64748B;
      --sv-accent: ${safeAccent};
      --sv-accent-ink: #0F172A;
    }
    html[data-theme="dark"] {
      --sv-bg: #0B0F17;
      --sv-surface: #121824;
      --sv-border: #1E293B;
      --sv-text: #F8FAFC;
      --sv-muted: #94A3B8;
      --sv-accent: ${safeAccent};
      --sv-accent-ink: #0B0F17;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--sv-bg);
      color: var(--sv-text);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      line-height: 1.55;
      padding-bottom: 68px;
    }
    a { color: inherit; text-decoration: none; }
    .sv-container { max-width: 1240px; margin: 0 auto; padding: 0 20px; }
    .sv-header {
      position: sticky; top: 0; z-index: 40;
      background: var(--sv-surface);
      border-bottom: 1px solid var(--sv-border);
      backdrop-filter: blur(10px);
    }
    .sv-header-inner {
      display: flex; align-items: center; justify-content: space-between;
      gap: 24px; height: 64px;
    }
    .sv-brand {
      font-family: 'Bricolage Grotesque', sans-serif;
      font-weight: 700; font-size: 1.2rem; white-space: nowrap;
      display: flex; align-items: center; gap: 10px;
    }
    .sv-nav { display: flex; align-items: center; gap: 22px; font-size: 0.9rem; color: var(--sv-muted); }
    .sv-nav a:hover { color: var(--sv-text); }
    .sv-actions { display: flex; align-items: center; gap: 10px; }
    .sv-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      padding: 8px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600;
      border: 1px solid var(--sv-border); background: var(--sv-surface); color: var(--sv-text);
      cursor: pointer; transition: transform 150ms ease, opacity 150ms ease;
      white-space: nowrap;
    }
    .sv-btn:hover { opacity: 0.9; }
    .sv-btn-primary {
      background: var(--sv-accent); color: var(--sv-accent-ink); border-color: transparent;
    }
    .sv-hero {
      margin: 24px 0; border-radius: 14px; overflow: hidden;
      border: 1px solid var(--sv-border); background: var(--sv-surface);
      display: grid; grid-template-columns: 1.2fr 1fr; min-height: 360px;
    }
    .sv-hero-copy { padding: 36px; display: flex; flex-direction: column; justify-content: center; gap: 14px; }
    .sv-hero-copy h1 {
      font-family: 'Bricolage Grotesque', sans-serif;
      font-size: clamp(1.75rem, 3vw, 2.6rem); line-height: 1.15;
    }
    .sv-hero-media { position: relative; min-height: 240px; background: #0F172A; }
    .sv-hero-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sv-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 14px; margin: 24px 0 18px;
    }
    .sv-search {
      flex: 1; min-width: 220px; max-width: 360px;
      padding: 10px 14px; border-radius: 8px;
      border: 1px solid var(--sv-border); background: var(--sv-surface); color: var(--sv-text);
      font-size: 0.9rem;
    }
    .sv-tabs { display: flex; gap: 8px; overflow-x: auto; }
    .sv-tab {
      padding: 7px 14px; border-radius: 8px; border: 1px solid var(--sv-border);
      background: transparent; color: var(--sv-muted); font-size: 0.85rem; font-weight: 600; cursor: pointer;
    }
    .sv-tab.active { background: var(--sv-accent); color: var(--sv-accent-ink); border-color: transparent; }
    .sv-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px; margin-bottom: 40px;
    }
    .sv-card {
      background: var(--sv-surface); border: 1px solid var(--sv-border);
      border-radius: 12px; overflow: hidden; cursor: pointer;
      transition: transform 180ms ease, border-color 180ms ease;
    }
    .sv-card:hover { transform: translateY(-2px); border-color: var(--sv-accent); }
    .sv-thumb { position: relative; aspect-ratio: 16 / 9; background: #1E293B; overflow: hidden; }
    .sv-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sv-card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }
    .sv-card-title { font-weight: 600; font-size: 0.98rem; line-height: 1.35; }
    .sv-meta {
      font-size: 0.78rem; color: var(--sv-muted);
      font-family: 'JetBrains Mono', monospace;
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .sv-modal-backdrop {
      position: fixed; inset: 0; z-index: 60; background: rgba(2, 6, 23, 0.84);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .sv-modal-backdrop.open { display: flex; }
    .sv-modal {
      width: 100%; max-width: 860px; background: var(--sv-surface);
      border: 1px solid var(--sv-border); border-radius: 14px; overflow: hidden;
      max-height: 92vh; overflow-y: auto;
    }
    .sv-player-box {
      position: relative; aspect-ratio: 16 / 9; background: #020617;
      display: flex; align-items: center; justify-content: center;
    }
    .sv-lock-panel {
      padding: 28px; text-align: center; max-width: 560px;
      display: flex; flex-direction: column; gap: 16px; color: #F8FAFC;
    }
    .sv-unlock-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .sv-unlock-card {
      padding: 16px; border-radius: 10px; border: 1px solid #334155;
      background: rgba(15, 23, 42, 0.85); text-align: left;
      display: flex; flex-direction: column; gap: 10px;
    }
    .sv-mobile-nav {
      display: none; position: fixed; bottom: 0; left: 0; right: 0; z-index: 50;
      height: 58px; background: var(--sv-surface); border-top: 1px solid var(--sv-border);
      justify-content: space-around; align-items: center; font-size: 0.75rem;
    }
    @media (max-width: 860px) {
      .sv-nav { display: none; }
      .sv-hero { grid-template-columns: 1fr; }
      .sv-unlock-grid { grid-template-columns: 1fr; }
      .sv-mobile-nav { display: flex; }
    }
  ]]></b:skin>
</head>
<body>
  <header class='sv-header'>
    <div class='sv-container sv-header-inner'>
      <a class='sv-brand' expr:href='data:blog.homepageUrl'>
        <span>${safeName}</span>
      </a>
      <nav class='sv-nav'>
        <a href='#sv-featured'>Featured</a>
        <a href='#sv-catalog'>Catalog</a>
        <b:if cond='&quot;${safeTgChannel}&quot; != &quot;&quot;'>
          <a href='${safeTgChannel}' rel='noopener noreferrer' target='_blank'>Telegram</a>
        </b:if>
      </nav>
      <div class='sv-actions'>
        <span class='sv-meta' id='sv-wallet-badge'>0 Coins</span>
        <button class='sv-btn' id='sv-theme-btn' type='button'>Theme</button>
        <button class='sv-btn sv-btn-primary' id='sv-auth-btn' type='button'>Sign In</button>
      </div>
    </div>
  </header>

  <main class='sv-container'>
    <!-- Hero Showcase -->
    <section class='sv-hero' id='sv-featured'>
      <div class='sv-hero-copy'>
        <h1>${safeHeroTitle}</h1>
        <p style='color:var(--sv-muted)'>${safeHeroSubtitle}</p>
        <div style='display:flex;gap:10px;flex-wrap:wrap;margin-top:6px'>
          <button class='sv-btn sv-btn-primary' id='sv-daily-login-btn' type='button'>Claim Daily Login</button>
          <b:if cond='&quot;${safeTgGroup}&quot; != &quot;&quot;'>
            <a class='sv-btn' href='${safeTgGroup}' rel='noopener noreferrer' target='_blank'>Community Group</a>
          </b:if>
        </div>
      </div>
      <div class='sv-hero-media'>
        <img alt='${safeName}' id='sv-hero-img' referrerpolicy='no-referrer' src=''/>
      </div>
    </section>

    <!-- Ad Placement Slot: Hero Below -->
    <div id='sv-ad-hero-below' style='margin-bottom:24px'></div>

    <!-- Search & Category Filter Toolbar -->
    <section class='sv-toolbar' id='sv-catalog'>
      <div class='sv-tabs' id='sv-category-tabs'></div>
      <input class='sv-search' id='sv-search-input' placeholder='Search videos, topics...' type='search'/>
    </section>

    <!-- Dynamic Video Grid hydrated from Tenant Backend API -->
    <section class='sv-grid' id='sv-video-grid'></section>

    <!-- Blogger Standard Posts & Post Embed Injection Target -->
    <b:section class='main' id='main' showaddelement='yes'>
      <b:widget id='Blog1' locked='false' title='Blog Posts' type='Blog' version='2'>
        <b:includable id='main'>
          <b:loop values='data:posts' var='post'>
            <article class='sv-post-entry' expr:data-post-id='data:post.id' style='margin:28px 0;padding:22px;background:var(--sv-surface);border:1px solid var(--sv-border);border-radius:12px'>
              <h2 style='font-family:Bricolage Grotesque,sans-serif;margin-bottom:10px'><data:post.title/></h2>
              <div class='sv-post-body'><data:post.body/></div>
              <div class='sv-post-embed-slot'></div>
            </article>
          </b:loop>
        </b:includable>
      </b:widget>
    </b:section>
  </main>

  <!-- Locked Video Player Modal -->
  <div class='sv-modal-backdrop' id='sv-player-modal'>
    <div class='sv-modal'>
      <div style='display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid var(--sv-border)'>
        <strong id='sv-modal-title'>Video Player</strong>
        <button class='sv-btn' id='sv-modal-close' type='button'>Close</button>
      </div>
      <div class='sv-player-box' id='sv-player-stage'></div>
      <div style='padding:18px 20px'>
        <p id='sv-modal-desc' style='color:var(--sv-muted);font-size:0.92rem'></p>
        <div id='sv-server-list' style='display:flex;gap:8px;margin-top:12px;flex-wrap:wrap'></div>
      </div>
    </div>
  </div>

  <!-- Mobile Bottom Navigation -->
  <nav class='sv-mobile-nav'>
    <a href='#sv-featured'>Home</a>
    <a href='#sv-catalog'>Videos</a>
    <button class='sv-btn' id='sv-mobile-daily' style='padding:4px 10px' type='button'>Rewards</button>
    <button class='sv-btn' id='sv-mobile-auth' style='padding:4px 10px' type='button'>Account</button>
  </nav>

  <script>
  //<![CDATA[
  (function () {
    var CONFIG = {
      apiBase: '${safeApiBase}',
      tenantSlug: '${safeSlug}'
    };

    // Session token kept strictly in JS memory (never LocalStorage)
    var memorySession = { token: null, user: null };
    var storefrontData = { videos: [], adProfiles: [], postEmbeds: [] };
    var activeCategory = 'All';
    var activeVideo = null;
    var activePollTimer = null;

    function initTelegramWebApp() {
      try {
        if (window.Telegram && window.Telegram.WebApp) {
          var tg = window.Telegram.WebApp;
          tg.ready();
          tg.expand();
          if (tg.initData && CONFIG.apiBase) {
            fetch(CONFIG.apiBase + '/api/v1/auth/telegram', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ tenantSlug: CONFIG.tenantSlug, initData: tg.initData })
            })
              .then(function (r) { return r.json(); })
              .then(function (res) {
                if (res && res.token) {
                  memorySession.token = res.token;
                  memorySession.user = res.user;
                  updateWalletUI();
                }
              })
              .catch(function () {});
          }
        }
      } catch (e) {}
    }

    function updateWalletUI() {
      var badge = document.getElementById('sv-wallet-badge');
      var authBtn = document.getElementById('sv-auth-btn');
      if (memorySession.user) {
        badge.textContent = memorySession.user.coin_balance + ' Coins';
        authBtn.textContent = memorySession.user.name;
      } else {
        badge.textContent = 'Guest';
        authBtn.textContent = 'Sign In';
      }
    }

    function loadStorefront() {
      fetch(CONFIG.apiBase + '/api/v1/public/storefront/' + encodeURIComponent(CONFIG.tenantSlug))
        .then(function (r) { return r.json(); })
        .then(function (data) {
          storefrontData = data;
          if (data.videos && data.videos.length > 0) {
            document.getElementById('sv-hero-img').src = data.videos[0].thumbnail_url;
          }
          renderCategories();
          renderGrid();
          injectPostEmbeds();
        })
        .catch(function (err) {
          console.error('Storefront load error', err);
        });
    }

    function renderCategories() {
      var cats = ['All'];
      (storefrontData.videos || []).forEach(function (v) {
        if (cats.indexOf(v.category) === -1) cats.push(v.category);
      });
      var holder = document.getElementById('sv-category-tabs');
      holder.innerHTML = '';
      cats.forEach(function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sv-tab' + (c === activeCategory ? ' active' : '');
        btn.textContent = c;
        btn.onclick = function () {
          activeCategory = c;
          renderCategories();
          renderGrid();
        };
        holder.appendChild(btn);
      });
    }

    function renderGrid() {
      var query = (document.getElementById('sv-search-input').value || '').toLowerCase();
      var grid = document.getElementById('sv-video-grid');
      grid.innerHTML = '';
      (storefrontData.videos || []).filter(function (v) {
        var matchCat = activeCategory === 'All' || v.category === activeCategory;
        var matchQ = !query || v.title.toLowerCase().indexOf(query) !== -1 || v.description.toLowerCase().indexOf(query) !== -1;
        return matchCat && matchQ;
      }).forEach(function (v) {
        var card = document.createElement('div');
        card.className = 'sv-card';
        card.onclick = function () { openVideoModal(v); };
        card.innerHTML =
          '<div class="sv-thumb"><img loading="lazy" referrerpolicy="no-referrer" alt="" src="' + escapeAttr(v.thumbnail_url) + '"/></div>' +
          '<div class="sv-card-body">' +
            '<div class="sv-meta">' + escapeHtml(v.category) + ' &middot; ' + escapeHtml(v.duration) + ' &middot; ' + v.coin_price + ' Coins or ' + v.required_ads + ' Ads</div>' +
            '<div class="sv-card-title">' + escapeHtml(v.title) + '</div>' +
          '</div>';
        grid.appendChild(card);
      });
    }

    function injectPostEmbeds() {
      var posts = document.querySelectorAll('.sv-post-entry');
      posts.forEach(function (postEl) {
        var slot = postEl.querySelector('.sv-post-embed-slot');
        if (!slot || slot.getAttribute('data-sv-injected') === '1') return;
        var match = (storefrontData.postEmbeds || [])[0];
        if (!match) return;
        slot.setAttribute('data-sv-injected', '1');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sv-btn sv-btn-primary';
        btn.style.marginTop = '14px';
        btn.textContent = 'Watch Embedded Video: ' + match.title;
        btn.onclick = function () {
          var targetVid = (storefrontData.videos || []).find(function (x) { return x.id === match.video_id; });
          if (targetVid) openVideoModal(targetVid);
        };
        slot.appendChild(btn);
      });
    }

    function openVideoModal(video) {
      activeVideo = video;
      document.getElementById('sv-modal-title').textContent = video.title;
      document.getElementById('sv-modal-desc').textContent = video.description;
      document.getElementById('sv-player-modal').classList.add('open');
      checkAndRenderPlayer(video);
    }

    function checkAndRenderPlayer(video) {
      var stage = document.getElementById('sv-player-stage');
      var headers = memorySession.token ? { Authorization: 'Bearer ' + memorySession.token } : {};
      fetch(CONFIG.apiBase + '/api/v1/public/video/' + encodeURIComponent(CONFIG.tenantSlug) + '/' + encodeURIComponent(video.id), {
        headers: headers
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.unlocked && res.sources && res.sources.length > 0) {
            renderUnlockedSource(res.sources[0], res.sources);
          } else {
            renderLockedView(video, res.adsCompleted || 0);
          }
        })
        .catch(function () {
          renderLockedView(video, 0);
        });
    }

    function renderUnlockedSource(src, allSources) {
      var stage = document.getElementById('sv-player-stage');
      stage.innerHTML = '';
      if (src.type === 'mp4') {
        var vid = document.createElement('video');
        vid.controls = true;
        vid.autoplay = true;
        vid.style.width = '100%';
        vid.style.height = '100%';
        vid.src = src.url;
        vid.onerror = function () {
          if (allSources.length > 1) renderUnlockedSource(allSources[1], allSources.slice(1));
        };
        stage.appendChild(vid);
      } else if (src.type === 'iframe') {
        var ifr = document.createElement('iframe');
        ifr.src = src.url;
        ifr.style.width = '100%';
        ifr.style.height = '100%';
        ifr.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        ifr.setAttribute('allowfullscreen', 'true');
        stage.appendChild(ifr);
      }
    }

    function renderLockedView(video, adsDone) {
      var stage = document.getElementById('sv-player-stage');
      stage.innerHTML =
        '<div class="sv-lock-panel">' +
          '<strong>Video Locked &mdash; Choose Unlock Method</strong>' +
          '<div class="sv-unlock-grid">' +
            '<div class="sv-unlock-card">' +
              '<strong>Method A: Watch Ads</strong>' +
              '<span class="sv-meta">' + adsDone + ' of ' + video.required_ads + ' Ads Verified</span>' +
              '<button type="button" class="sv-btn sv-btn-primary" id="sv-watch-ad-btn">Start Verified Ad</button>' +
            '</div>' +
            '<div class="sv-unlock-card">' +
              '<strong>Method B: Use Coins</strong>' +
              '<span class="sv-meta">' + video.coin_price + ' Coins Required</span>' +
              '<button type="button" class="sv-btn" id="sv-coin-unlock-btn">Unlock With Coins</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('sv-coin-unlock-btn').onclick = function () {
        if (!memorySession.token) return promptSignIn();
        fetch(CONFIG.apiBase + '/api/v1/videos/' + encodeURIComponent(video.id) + '/unlock-coins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + memorySession.token }
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res.user) { memorySession.user = res.user; updateWalletUI(); }
            if (res.unlocked) checkAndRenderPlayer(video);
          });
      };

      document.getElementById('sv-watch-ad-btn').onclick = function () {
        if (!memorySession.token) return promptSignIn();
        fetch(CONFIG.apiBase + '/api/v1/ads/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + memorySession.token },
          body: JSON.stringify({ videoId: video.id, purpose: 'video_unlock' })
        })
          .then(function (r) { return r.json(); })
          .then(function (sess) {
            if (sess.launchUrl) window.open(sess.launchUrl, '_blank', 'noopener,noreferrer');
            if (activePollTimer) clearInterval(activePollTimer);
            activePollTimer = setInterval(function () {
              fetch(CONFIG.apiBase + '/api/v1/ads/session/' + encodeURIComponent(sess.sessionId), {
                headers: { Authorization: 'Bearer ' + memorySession.token }
              })
                .then(function (r) { return r.json(); })
                .then(function (st) {
                  if (st.status === 'verified' || st.status === 'consumed') {
                    clearInterval(activePollTimer);
                    checkAndRenderPlayer(video);
                  }
                });
            }, 2500);
          });
      };
    }

    function promptSignIn() {
      var email = window.prompt('Enter your account email:');
      var pass = email ? window.prompt('Enter password:') : null;
      if (!email || !pass) return;
      fetch(CONFIG.apiBase + '/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantSlug: CONFIG.tenantSlug, email: email, password: pass })
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.token) {
            memorySession.token = res.token;
            memorySession.user = res.user;
            updateWalletUI();
            if (activeVideo) checkAndRenderPlayer(activeVideo);
          }
        });
    }

    function escapeHtml(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    }
    function escapeAttr(s) { return escapeHtml(s); }

    document.getElementById('sv-theme-btn').onclick = function () {
      var html = document.documentElement;
      html.setAttribute('data-theme', html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    };
    document.getElementById('sv-auth-btn').onclick = promptSignIn;
    document.getElementById('sv-mobile-auth').onclick = promptSignIn;
    document.getElementById('sv-search-input').oninput = renderGrid;
    document.getElementById('sv-modal-close').onclick = function () {
      if (activePollTimer) clearInterval(activePollTimer);
      document.getElementById('sv-player-modal').classList.remove('open');
      document.getElementById('sv-player-stage').innerHTML = '';
    };
    document.getElementById('sv-daily-login-btn').onclick = function () {
      if (!memorySession.token) return promptSignIn();
      fetch(CONFIG.apiBase + '/api/v1/wallet/daily-login', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + memorySession.token }
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.user) { memorySession.user = res.user; updateWalletUI(); }
        });
    };

    initTelegramWebApp();
    loadStorefront();
  })();
  //]]>
  </script>
</body>
</html>`;
}
