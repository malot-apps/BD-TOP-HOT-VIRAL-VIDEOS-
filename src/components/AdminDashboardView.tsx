import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Film,
  Code2,
  DollarSign,
  Coins,
  Settings,
  Cpu,
  Download,
  FileCode2,
  Plus,
  Trash2,
  Play,
  Save,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type {
  AdProfile,
  AuthUser,
  AutomationRule,
  CoinConfig,
  HomepageConfig,
  PostEmbed,
  SeoConfig,
  TenantSummary,
  VideoItem,
  VideoSource,
} from '../types';

interface AdminDashboardViewProps {
  user: AuthUser | null;
  tenantsList: Array<{ id: string; slug: string; name: string }>;
  activeTenantId: string;
  onSelectTenantId: (id: string) => void;
  onRequireAuth: () => void;
  onRefreshStorefront: () => void;
}

type AdminSection =
  | 'overview'
  | 'videos'
  | 'embeds'
  | 'monetization'
  | 'coins_users'
  | 'site_telegram'
  | 'automation'
  | 'backup_xml';

interface OverviewResponse {
  tenant: TenantSummary;
  metrics: {
    totalVideos: number;
    totalViews: number;
    totalUnlocks: number;
    brokenSources: number;
    totalViewers: number;
    circulatingCoins: number;
    adImpressions: number;
    adCompletions: number;
  };
  recentAudit: Array<{
    id: string;
    actor_email: string;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }>;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  tenantsList,
  activeTenantId,
  onSelectTenantId,
  onRequireAuth,
  onRefreshStorefront,
}) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [embeds, setEmbeds] = useState<PostEmbed[]>([]);
  const [adProfiles, setAdProfiles] = useState<AdProfile[]>([]);
  const [tenantUsers, setTenantUsers] = useState<AuthUser[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [xmlCode, setXmlCode] = useState('');
  const [xmlFilename, setXmlFilename] = useState('streamvault-theme.xml');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Editable Video Form
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidCategory, setVidCategory] = useState('Cinema & Craft');
  const [vidThumb, setVidThumb] = useState('/src/assets/images/hero_cinema_atelier_1797015440503.jpg');
  const [vidDuration, setVidDuration] = useState('12:00');
  const [vidCoinPrice, setVidCoinPrice] = useState(40);
  const [vidRequiredAds, setVidRequiredAds] = useState(2);
  const [vidAdProfileId, setVidAdProfileId] = useState('');
  const [vidFeatured, setVidFeatured] = useState(true);
  const [vidTrending, setVidTrending] = useState(false);
  const [vidRecommended, setVidRecommended] = useState(true);
  const [vidSources, setVidSources] = useState<VideoSource[]>([
    {
      label: 'Server 1 · Direct MP4',
      type: 'mp4',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      embedHtml: '',
    },
  ]);

  // Editable Post Embed Form
  const [peTitle, setPeTitle] = useState('');
  const [pePattern, setPePattern] = useState('/2026/*');
  const [peVideoId, setPeVideoId] = useState('');
  const [peCtaText, setPeCtaText] = useState('Join Telegram Channel');
  const [peCtaUrl, setPeCtaUrl] = useState('');
  const [peHtml, setPeHtml] = useState('');
  const [peParagraph, setPeParagraph] = useState(2);

  // Editable Ad Profile Form
  const [adName, setAdName] = useState('');
  const [adNetwork, setAdNetwork] = useState<'monetag' | 'adsterra' | 'custom'>('monetag');
  const [adFormat, setAdFormat] = useState<AdProfile['format']>('rewarded');
  const [adZoneId, setAdZoneId] = useState('');
  const [adDirectUrl, setAdDirectUrl] = useState('');
  const [adDevice, setAdDevice] = useState<'all' | 'mobile' | 'desktop' | 'telegram'>('all');
  const [adPlacement, setAdPlacement] = useState('player_lock');
  const [adWeight, setAdWeight] = useState(60);
  const [adFreqCap, setAdFreqCap] = useState(6);

  // Coin Adjustment State
  const [adjustDeltas, setAdjustDeltas] = useState<Record<string, number>>({});

  // Editable Tenant Settings
  const [coinCfg, setCoinCfg] = useState<CoinConfig | null>(null);
  const [hpCfg, setHpCfg] = useState<HomepageConfig | null>(null);
  const [seoCfg, setSeoCfg] = useState<SeoConfig | null>(null);
  const [siteName, setSiteName] = useState('');
  const [bloggerUrl, setBloggerUrl] = useState('');
  const [bloggerFeedUrl, setBloggerFeedUrl] = useState('');
  const [tgChannel, setTgChannel] = useState('');
  const [tgGroup, setTgGroup] = useState('');
  const [tgMiniApp, setTgMiniApp] = useState('');
  const [tgBotToken, setTgBotToken] = useState('');
  const [accentColor, setAccentColor] = useState('#F59E0B');

  const isAuthorizedAdmin = user?.role === 'super_admin' || user?.role === 'customer_admin';
  const tenantQuery = user?.role === 'super_admin' && activeTenantId ? `?tenantId=${encodeURIComponent(activeTenantId)}` : '';

  const loadAllAdminData = useCallback(async () => {
    if (!isAuthorizedAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [ov, vRes, peRes, adRes, uRes, auRes] = await Promise.all([
        apiFetch<OverviewResponse>(`/api/v1/admin/overview${tenantQuery}`),
        apiFetch<{ videos: VideoItem[] }>(`/api/v1/admin/videos${tenantQuery}`),
        apiFetch<{ postEmbeds: PostEmbed[] }>(`/api/v1/admin/post-embeds${tenantQuery}`),
        apiFetch<{ adProfiles: AdProfile[] }>(`/api/v1/admin/ad-profiles${tenantQuery}`),
        apiFetch<{ users: AuthUser[] }>(`/api/v1/admin/users${tenantQuery}`),
        apiFetch<{ rules: AutomationRule[] }>(`/api/v1/admin/automation${tenantQuery}`),
      ]);
      setOverview(ov);
      setVideos(vRes.videos);
      setEmbeds(peRes.postEmbeds);
      setAdProfiles(adRes.adProfiles);
      setTenantUsers(uRes.users);
      setAutomations(auRes.rules);

      setCoinCfg(ov.tenant.coin_config);
      setHpCfg(ov.tenant.homepage_config);
      setSeoCfg(ov.tenant.seo_config);
      setSiteName(ov.tenant.name);
      setBloggerUrl(ov.tenant.blogger_url || '');
      setBloggerFeedUrl(ov.tenant.blogger_feed_url || '');
      setTgChannel(ov.tenant.telegram_channel || '');
      setTgGroup(ov.tenant.telegram_group || '');
      setTgMiniApp(ov.tenant.telegram_miniapp_url || '');
      setAccentColor(ov.tenant.accent_color || '#F59E0B');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  }, [isAuthorizedAdmin, tenantQuery]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#121824]">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-4 font-display text-xl font-semibold">Admin Console Requires Authorization</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Sign in with your Customer Admin or claimed Super Admin account to manage videos, monetization profiles, coin rules, and Blogger XML exports.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-6 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            Sign In / Claim Admin Access
          </button>
        </div>
      </div>
    );
  }

  async function handleSaveVideo(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/v1/admin/videos${tenantQuery}`, {
        method: 'POST',
        body: JSON.stringify({
          id: editingVideoId || undefined,
          title: vidTitle,
          description: vidDesc,
          category: vidCategory,
          thumbnail_url: vidThumb,
          poster_url: vidThumb,
          duration: vidDuration,
          coin_price: vidCoinPrice,
          required_ads: vidRequiredAds,
          ad_network_profile_id: vidAdProfileId || null,
          is_featured: vidFeatured,
          is_trending: vidTrending,
          is_recommended: vidRecommended,
          sources: vidSources,
        }),
      });
      setEditingVideoId(null);
      setVidTitle('');
      setVidDesc('');
      setFeedback('Video saved and synced with storefront.');
      await loadAllAdminData();
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save video');
    }
  }

  async function handleDeleteVideo(id: string) {
    setError('');
    try {
      await apiFetch(`/api/v1/admin/videos/${encodeURIComponent(id)}${tenantQuery}`, { method: 'DELETE' });
      setFeedback('Video deleted.');
      await loadAllAdminData();
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleSaveEmbed(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/v1/admin/post-embeds${tenantQuery}`, {
        method: 'POST',
        body: JSON.stringify({
          title: peTitle,
          target_url_pattern: pePattern,
          video_id: peVideoId || null,
          cta_text: peCtaText,
          cta_url: peCtaUrl,
          custom_html: peHtml,
          autoInjectAfterParagraph: peParagraph,
          preventDuplicatePlayer: true,
        }),
      });
      setPeTitle('');
      setPeHtml('');
      setFeedback('Post embed configuration saved.');
      await loadAllAdminData();
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save embed');
    }
  }

  async function handleSaveAdProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/v1/admin/ad-profiles${tenantQuery}`, {
        method: 'POST',
        body: JSON.stringify({
          name: adName,
          network: adNetwork,
          format: adFormat,
          zone_id: adZoneId,
          direct_link_url: adDirectUrl,
          device_target: adDevice,
          placement: adPlacement,
          weight: adWeight,
          frequency_cap_per_hour: adFreqCap,
        }),
      });
      setAdName('');
      setAdZoneId('');
      setAdDirectUrl('');
      setFeedback('Ad network profile created with S2S HMAC secret.');
      await loadAllAdminData();
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ad profile');
    }
  }

  async function handleSaveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/v1/admin/settings${tenantQuery}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: siteName,
          blogger_url: bloggerUrl,
          blogger_feed_url: bloggerFeedUrl,
          telegram_channel: tgChannel,
          telegram_group: tgGroup,
          telegram_miniapp_url: tgMiniApp,
          telegram_bot_token: tgBotToken,
          accent_color: accentColor,
          coin_config: coinCfg,
          homepage_config: hpCfg,
          seo_config: seoCfg,
        }),
      });
      setTgBotToken('');
      setFeedback('Tenant settings saved.');
      await loadAllAdminData();
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  }

  async function handleAdjustCoins(targetUserId: string) {
    const delta = adjustDeltas[targetUserId] ?? 0;
    if (!delta) return;
    setError('');
    try {
      await apiFetch(`/api/v1/admin/users/${encodeURIComponent(targetUserId)}/adjust-coins${tenantQuery}`, {
        method: 'POST',
        body: JSON.stringify({ delta, reason: 'Admin console adjustment' }),
      });
      setFeedback(`Adjusted balance by ${delta} coins.`);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Coin adjustment failed');
    }
  }

  async function handleRunAutomation(ruleId: string) {
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ summary: string }>(`/api/v1/admin/automation/${encodeURIComponent(ruleId)}/run${tenantQuery}`, {
        method: 'POST',
      });
      setFeedback(res.summary);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Automation run failed');
    }
  }

  async function handleGenerateXml() {
    setError('');
    try {
      const res = await apiFetch<{ xml: string; filename: string }>(
        `/api/v1/admin/blogger-xml${tenantQuery}`
      );
      setXmlCode(res.xml);
      setXmlFilename(res.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate Blogger XML');
    }
  }

  function downloadTextFile(content: string, filename: string, mime = 'application/xml') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleExportBackup() {
    try {
      const data = await apiFetch<Record<string, unknown>>(`/api/v1/admin/backup${tenantQuery}`);
      downloadTextFile(JSON.stringify(data, null, 2), `${overview?.tenant.slug || 'tenant'}-backup.json`, 'application/json');
      setFeedback('Full JSON backup downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup export failed');
    }
  }

  async function handleApplyPreset(preset: 'high_yield' | 'strict_coins') {
    if (!coinCfg) return;
    const nextCoinCfg: CoinConfig =
      preset === 'high_yield'
        ? { ...coinCfg, dailyLoginReward: 15, adTaskReward: 20, dailyEarnLimit: 240, defaultRequiredAds: 3, defaultUnlockCoins: 60 }
        : { ...coinCfg, dailyLoginReward: 30, adTaskReward: 10, dailyEarnLimit: 100, defaultRequiredAds: 2, cooldownSeconds: 15 };
    setCoinCfg(nextCoinCfg);
    try {
      await apiFetch(`/api/v1/admin/settings${tenantQuery}`, {
        method: 'PUT',
        body: JSON.stringify({ coin_config: nextCoinCfg }),
      });
      setFeedback(`Applied ${preset === 'high_yield' ? 'High-Yield Ad' : 'Strict Coin Retention'} preset.`);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply preset');
    }
  }

  const navItems: Array<{ key: AdminSection; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: 'videos', label: 'Video Manager', icon: <Film className="h-4 w-4" /> },
    { key: 'embeds', label: 'Post Embeds', icon: <Code2 className="h-4 w-4" /> },
    { key: 'monetization', label: 'Monetization', icon: <DollarSign className="h-4 w-4" /> },
    { key: 'coins_users', label: 'Coins & Users', icon: <Coins className="h-4 w-4" /> },
    { key: 'site_telegram', label: 'Site, SEO & TG', icon: <Settings className="h-4 w-4" /> },
    { key: 'automation', label: 'Automation', icon: <Cpu className="h-4 w-4" /> },
    { key: 'backup_xml', label: 'Backup & XML', icon: <FileCode2 className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
      {/* Sidebar */}
      <aside className="w-full shrink-0 space-y-4 lg:w-64">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121824]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Managed Customer</div>
          {user?.role === 'super_admin' ? (
            <select
              value={activeTenantId}
              onChange={(e) => onSelectTenantId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
            >
              {tenantsList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="mt-1 font-display text-base font-semibold">{overview?.tenant.name}</div>
          )}
          <div className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {overview?.tenant.plan} · {overview?.tenant.license_status}
          </div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col dark:border-slate-800 dark:bg-[#121824]">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                section === item.key
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-6">
        {feedback && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
            {feedback}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* 1. OVERVIEW */}
        {section === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: 'Total Videos', val: overview.metrics.totalVideos, sub: `${overview.metrics.brokenSources} broken` },
                { label: 'Stream Views', val: overview.metrics.totalViews, sub: `${overview.metrics.totalUnlocks} unlocks` },
                { label: 'Registered Viewers', val: overview.metrics.totalViewers, sub: `${overview.metrics.circulatingCoins} coins` },
                { label: 'Verified Ad S2S', val: overview.metrics.adCompletions, sub: `${overview.metrics.adImpressions} impressions` },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121824]"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{kpi.val.toLocaleString()}</div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
              <div className="flex items-center justify-between pb-3">
                <h3 className="font-display text-base font-semibold">Recent Tenant Audit Log</h3>
                <button
                  type="button"
                  onClick={loadAllAdminData}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-y border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Action</th>
                      <th className="py-2.5 pr-4 font-medium">Actor</th>
                      <th className="py-2.5 pr-4 font-medium">Target</th>
                      <th className="py-2.5 text-right font-medium">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {overview.recentAudit.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-2.5 pr-4 font-mono">{row.action}</td>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{row.actor_email}</td>
                        <td className="py-2.5 pr-4 font-mono text-slate-500">{row.target_type} · {row.target_id}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. VIDEO MANAGER */}
        {section === 'videos' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveVideo}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">
                  {editingVideoId ? 'Edit Video' : 'Add New Video'}
                </h3>
                {editingVideoId && (
                  <button
                    type="button"
                    onClick={() => { setEditingVideoId(null); setVidTitle(''); setVidDesc(''); }}
                    className="text-xs text-amber-500 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Title</label>
                  <input
                    required
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder="Video title"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
                  <input
                    value={vidCategory}
                    onChange={(e) => setVidCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Thumbnail / Poster URL</label>
                  <input
                    value={vidThumb}
                    onChange={(e) => setVidThumb(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Duration</label>
                    <input
                      value={vidDuration}
                      onChange={(e) => setVidDuration(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Coins</label>
                    <input
                      type="number"
                      min={0}
                      value={vidCoinPrice}
                      onChange={(e) => setVidCoinPrice(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Req Ads</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={vidRequiredAds}
                      onChange={(e) => setVidRequiredAds(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Description</label>
                <textarea
                  rows={2}
                  value={vidDesc}
                  onChange={(e) => setVidDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {/* Multi-server Video Sources */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Video Sources (Direct URL / Approved Iframe / Custom Embed)</span>
                  <button
                    type="button"
                    onClick={() => setVidSources([...vidSources, { label: `Server ${vidSources.length + 1}`, type: 'mp4', url: '', embedHtml: '' }])}
                    className="flex items-center gap-1 text-xs font-medium text-amber-500 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Source
                  </button>
                </div>
                {vidSources.map((src, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-2.5 md:grid-cols-12 dark:border-slate-800">
                    <input
                      value={src.label}
                      onChange={(e) => {
                        const copy = [...vidSources];
                        copy[idx].label = e.target.value;
                        setVidSources(copy);
                      }}
                      placeholder="Server label"
                      className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs md:col-span-3 dark:border-slate-700 dark:bg-slate-900"
                    />
                    <select
                      value={src.type}
                      onChange={(e) => {
                        const copy = [...vidSources];
                        copy[idx].type = e.target.value as 'mp4' | 'iframe' | 'embed';
                        setVidSources(copy);
                      }}
                      className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs md:col-span-2 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="mp4">Direct MP4</option>
                      <option value="iframe">Iframe URL</option>
                      <option value="embed">Embed HTML</option>
                    </select>
                    {src.type === 'embed' ? (
                      <input
                        value={src.embedHtml}
                        onChange={(e) => {
                          const copy = [...vidSources];
                          copy[idx].embedHtml = e.target.value;
                          setVidSources(copy);
                        }}
                        placeholder="<iframe src='...'></iframe>"
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs md:col-span-6 dark:border-slate-700 dark:bg-slate-900"
                      />
                    ) : (
                      <input
                        value={src.url}
                        onChange={(e) => {
                          const copy = [...vidSources];
                          copy[idx].url = e.target.value;
                          setVidSources(copy);
                        }}
                        placeholder="https://..."
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs md:col-span-6 dark:border-slate-700 dark:bg-slate-900"
                      />
                    )}
                    <button
                      type="button"
                      disabled={vidSources.length <= 1}
                      onClick={() => setVidSources(vidSources.filter((_, i) => i !== idx))}
                      className="flex items-center justify-center rounded border border-slate-200 p-1.5 text-slate-500 hover:text-red-500 disabled:opacity-40 md:col-span-1 dark:border-slate-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={vidFeatured} onChange={(e) => setVidFeatured(e.target.checked)} />
                    Featured
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={vidTrending} onChange={(e) => setVidTrending(e.target.checked)} />
                    Trending
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={vidRecommended} onChange={(e) => setVidRecommended(e.target.checked)} />
                    Recommended
                  </label>
                  <select
                    value={vidAdProfileId}
                    onChange={(e) => setVidAdProfileId(e.target.value)}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">Auto-rotate Ad Profile</option>
                    {adProfiles.map((ap) => (
                      <option key={ap.id} value={ap.id}>{ap.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{editingVideoId ? 'Update Video' : 'Publish Video'}</span>
                </button>
              </div>
            </form>

            {/* Video Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
              <h3 className="mb-3 font-display text-base font-semibold">Video Library ({videos.length})</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-y border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 pr-4">Title</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4 text-right">Coins</th>
                      <th className="py-2.5 pr-4 text-right">Ads</th>
                      <th className="py-2.5 pr-4 text-right">Views</th>
                      <th className="py-2.5 pr-4">Health</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {videos.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 pr-4 font-medium">{v.title}</td>
                        <td className="py-2.5 pr-4 text-slate-500">{v.category}</td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{v.coin_price}</td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{v.required_ads}</td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{v.views_count}</td>
                        <td className="py-2.5 pr-4 font-mono text-emerald-500">{v.health_status}</td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(v.id);
                              setVidTitle(v.title);
                              setVidDesc(v.description);
                              setVidCategory(v.category);
                              setVidThumb(v.thumbnail_url);
                              setVidDuration(v.duration);
                              setVidCoinPrice(v.coin_price);
                              setVidRequiredAds(v.required_ads);
                              setVidFeatured(v.is_featured);
                              setVidTrending(v.is_trending);
                              setVidRecommended(v.is_recommended);
                              if (v.sources && v.sources.length > 0) setVidSources(v.sources);
                            }}
                            className="mr-3 text-amber-500 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(v.id)}
                            className="text-red-500 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. POST EMBED MANAGER */}
        {section === 'embeds' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveEmbed}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
            >
              <h3 className="font-display text-base font-semibold">Add Blogger Post Embed Rule</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <input
                  required
                  value={peTitle}
                  onChange={(e) => setPeTitle(e.target.value)}
                  placeholder="Embed Rule Title"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  value={pePattern}
                  onChange={(e) => setPePattern(e.target.value)}
                  placeholder="URL Pattern (e.g. /2026/*/review*)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={peVideoId}
                  onChange={(e) => setPeVideoId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">Select Linked Video</option>
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>{v.title}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={peParagraph}
                  onChange={(e) => setPeParagraph(Number(e.target.value))}
                  placeholder="Inject after paragraph #"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  value={peCtaText}
                  onChange={(e) => setPeCtaText(e.target.value)}
                  placeholder="Custom CTA Button Text"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  value={peCtaUrl}
                  onChange={(e) => setPeCtaUrl(e.target.value)}
                  placeholder="CTA Target URL (https://...)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <textarea
                rows={2}
                value={peHtml}
                onChange={(e) => setPeHtml(e.target.value)}
                placeholder="Optional sanitized post callout HTML..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Save Post Embed Rule
              </button>
            </form>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121824]">
              {embeds.map((pe) => (
                <div key={pe.id} className="flex items-center justify-between p-4 text-xs">
                  <div>
                    <div className="font-semibold">{pe.title}</div>
                    <div className="font-mono text-slate-500">
                      Pattern: {pe.target_url_pattern} · Duplicate Guard: {pe.display_rules.preventDuplicatePlayer !== false ? 'On' : 'Off'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/v1/admin/post-embeds/${encodeURIComponent(pe.id)}${tenantQuery}`, { method: 'DELETE' });
                      await loadAllAdminData();
                    }}
                    className="text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. MONETIZATION MANAGER */}
        {section === 'monetization' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveAdProfile}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
            >
              <h3 className="font-display text-base font-semibold">Add Ad Network Profile (Monetag / Adsterra / Telegram Mini App)</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <input
                  required
                  value={adName}
                  onChange={(e) => setAdName(e.target.value)}
                  placeholder="Profile Name (e.g. Monetag TMA)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={adNetwork}
                  onChange={(e) => setAdNetwork(e.target.value as 'monetag' | 'adsterra' | 'custom')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="monetag">Monetag</option>
                  <option value="adsterra">Adsterra</option>
                  <option value="custom">Custom Compatible Network</option>
                </select>
                <select
                  value={adFormat}
                  onChange={(e) => setAdFormat(e.target.value as AdProfile['format'])}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="rewarded">Rewarded Ad</option>
                  <option value="direct_link">Direct-Link Campaign</option>
                  <option value="telegram_miniapp">Telegram Mini App SDK</option>
                  <option value="banner">Banner Ad</option>
                  <option value="native">Native Ad</option>
                  <option value="social_bar">Social Bar</option>
                  <option value="popunder">Popunder</option>
                </select>
                <input
                  value={adZoneId}
                  onChange={(e) => setAdZoneId(e.target.value)}
                  placeholder="Zone / Placement ID"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  value={adDirectUrl}
                  onChange={(e) => setAdDirectUrl(e.target.value)}
                  placeholder="Direct Link / Offer URL (https://...)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={adDevice}
                  onChange={(e) => setAdDevice(e.target.value as 'all' | 'mobile' | 'desktop' | 'telegram')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="all">All Devices</option>
                  <option value="mobile">Mobile Only</option>
                  <option value="desktop">Desktop Only</option>
                  <option value="telegram">Telegram WebView</option>
                </select>
                <select
                  value={adPlacement}
                  onChange={(e) => setAdPlacement(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="player_lock">Locked Player Unlock</option>
                  <option value="miniapp_task">Telegram Mini App Task</option>
                  <option value="in_feed">In-Feed Storefront</option>
                  <option value="hero_below">Below Hero Banner</option>
                  <option value="post_embed">Post Embed Slot</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={adWeight}
                  onChange={(e) => setAdWeight(Number(e.target.value))}
                  placeholder="Rotation Weight %"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={adFreqCap}
                  onChange={(e) => setAdFreqCap(Number(e.target.value))}
                  placeholder="Hourly Frequency Cap"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Create Ad Network Profile
              </button>
            </form>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121824]">
              {adProfiles.map((ap) => (
                <div key={ap.id} className="space-y-1.5 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold">
                      {ap.name} · <span className="font-mono text-amber-500">{ap.network} / {ap.format}</span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500">
                      Weight {ap.weight}% · Cap {ap.frequency_cap_per_hour}/hr · {ap.impressions} imp · {ap.verified_completions} verified
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    S2S Postback URL: /api/v1/ads/postback/{ap.network}?subid=&#123;subid&#125;&amp;tx_id=&#123;tx_id&#125;&amp;sig=&#123;hmac_sha256&#125; · Secret: {ap.postback_secret}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. COINS & USERS */}
        {section === 'coins_users' && coinCfg && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
            >
              <h3 className="font-display text-base font-semibold">Tenant Coin &amp; Anti-Fraud Rules</h3>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {(
                  [
                    { key: 'dailyLoginReward', label: 'Daily Login Coins' },
                    { key: 'adTaskReward', label: 'Coins Per Ad Task' },
                    { key: 'dailyEarnLimit', label: 'Daily Coin Cap' },
                    { key: 'dailyAdTaskLimit', label: 'Daily Ad Task Cap' },
                    { key: 'rewardExpiryDays', label: 'Reward Expiry (Days)' },
                    { key: 'defaultUnlockCoins', label: 'Default Unlock Price' },
                    { key: 'defaultRequiredAds', label: 'Default Required Ads' },
                    { key: 'cooldownSeconds', label: 'Ad Cooldown (Sec)' },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <label className="mb-1 block text-xs text-slate-500">{field.label}</label>
                    <input
                      type="number"
                      min={0}
                      value={coinCfg[field.key]}
                      onChange={(e) => setCoinCfg({ ...coinCfg, [field.key]: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Save Coin Rules
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
              <h3 className="mb-3 font-display text-base font-semibold">Tenant Users &amp; Atomic Coin Adjustments</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-y border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4 text-right">Balance</th>
                      <th className="py-2 pr-4 text-right">Daily Earned</th>
                      <th className="py-2 text-right">Adjust Coins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {tenantUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-4">
                          <div className="font-medium">{u.name}</div>
                          <div className="text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-2.5 pr-4 font-mono">{u.role}</td>
                        <td className="py-2.5 pr-4 text-right font-mono font-semibold tabular-nums text-amber-500">
                          {u.coin_balance}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{u.daily_earned_coins}</td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              value={adjustDeltas[u.id] ?? 25}
                              onChange={(e) => setAdjustDeltas({ ...adjustDeltas, [u.id]: Number(e.target.value) })}
                              className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdjustCoins(u.id)}
                              className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white dark:bg-slate-700"
                            >
                              Apply
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 6. SITE, SEO & TELEGRAM */}
        {section === 'site_telegram' && hpCfg && seoCfg && (
          <form
            onSubmit={handleSaveSettings}
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
          >
            <h3 className="font-display text-base font-semibold">Branding, Blogger Connection, SEO &amp; Telegram Mini App</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Website Name</label>
                <input
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Accent Hex Color</label>
                <input
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Blogger Site URL</label>
                <input
                  value={bloggerUrl}
                  onChange={(e) => setBloggerUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Blogger Public JSON Feed URL</label>
                <input
                  value={bloggerFeedUrl}
                  onChange={(e) => setBloggerFeedUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Telegram Channel URL</label>
                <input
                  value={tgChannel}
                  onChange={(e) => setTgChannel(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Telegram Group URL</label>
                <input
                  value={tgGroup}
                  onChange={(e) => setTgGroup(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Telegram Mini App URL</label>
                <input
                  value={tgMiniApp}
                  onChange={(e) => setTgMiniApp(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">
                  Telegram Bot Token (Stored Server-Side Only {overview?.tenant.has_telegram_bot_token ? '· Configured' : ''})
                </label>
                <input
                  type="password"
                  value={tgBotToken}
                  onChange={(e) => setTgBotToken(e.target.value)}
                  placeholder="Leave blank to keep existing token"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">SEO Meta Title</label>
                <input
                  value={seoCfg.metaTitle}
                  onChange={(e) => setSeoCfg({ ...seoCfg, metaTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Hero Title</label>
                <input
                  value={hpCfg.heroTitle}
                  onChange={(e) => setHpCfg({ ...hpCfg, heroTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Save Site, SEO &amp; Telegram Settings
            </button>
          </form>
        )}

        {/* 7. AUTOMATION ENGINE */}
        {section === 'automation' && (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121824]">
            {automations.map((rule) => (
              <div key={rule.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="space-y-1">
                  <div className="font-display text-sm font-semibold">{rule.name}</div>
                  <div className="font-mono text-xs text-slate-500">
                    Trigger: {rule.trigger_type} · Cron: {rule.schedule_cron} · Status: {rule.last_status}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">{rule.last_summary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunAutomation(rule.id)}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Execute Now</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 8. BACKUP, PRESETS & BLOGGER XML */}
        {section === 'backup_xml' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
                <h3 className="font-display text-base font-semibold">JSON Backup &amp; Presets</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Export full tenant configuration JSON or apply commercial monetization presets.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Backup JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('high_yield')}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
                  >
                    Apply High-Yield Ad Preset
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('strict_coins')}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
                  >
                    Apply Strict Coin Preset
                  </button>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
                <h3 className="font-display text-base font-semibold">Blogger XML Theme Compiler</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generate a complete Blogger XML template wired to this tenant&apos;s API, Telegram WebView SDK, and ad placements.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateXml}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                  >
                    <FileCode2 className="h-3.5 w-3.5" /> Generate XML Theme
                  </button>
                  {xmlCode && (
                    <button
                      type="button"
                      onClick={() => downloadTextFile(xmlCode, xmlFilename, 'application/xml')}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" /> Download {xmlFilename}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {xmlCode && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121824]">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{xmlFilename}</span>
                  <span>{xmlCode.length.toLocaleString()} bytes</span>
                </div>
                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
                  {xmlCode}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
