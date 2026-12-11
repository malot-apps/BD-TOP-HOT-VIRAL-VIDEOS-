import React, { useState } from 'react';
import { Check, ChevronRight, Download, FileCode2, BookOpen, Copy, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser } from '../types';

interface SetupWizardViewProps {
  user: AuthUser | null;
  activeTenantId: string;
  activeTenantSlug: string;
  onRequireAuth: () => void;
  onRefreshStorefront: () => void;
}

const STEPS = [
  '1. Website Name & Brand',
  '2. Connect Blogger Site',
  '3. Backend API Endpoint',
  '4. Ad Network Codes',
  '5. Coin & Reward Rules',
  '6. First Video Source',
  '7. Telegram Integration',
  '8. Preview & Publish XML',
];

export const SetupWizardView: React.FC<SetupWizardViewProps> = ({
  user,
  activeTenantId,
  activeTenantSlug,
  onRequireAuth,
  onRefreshStorefront,
}) => {
  const [step, setStep] = useState(0);
  const [siteName, setSiteName] = useState('Atelier Cinema');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [bloggerUrl, setBloggerUrl] = useState('https://your-channel.blogspot.com');
  const [bloggerFeedUrl, setBloggerFeedUrl] = useState('https://your-channel.blogspot.com/feeds/posts/default?alt=json');
  const [apiBaseUrl, setApiBaseUrl] = useState(typeof window !== 'undefined' ? window.location.origin : '');
  const [monetagZone, setMonetagZone] = useState('8492011');
  const [adsterraUrl, setAdsterraUrl] = useState('https://www.profitablecpmrate.com/direct-demo');
  const [dailyLoginCoins, setDailyLoginCoins] = useState(25);
  const [adTaskCoins, setAdTaskCoins] = useState(15);
  const [dailyCap, setDailyCap] = useState(180);
  const [firstVideoTitle, setFirstVideoTitle] = useState('Launch Documentary Feature');
  const [firstVideoUrl, setFirstVideoUrl] = useState('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4');
  const [tgChannel, setTgChannel] = useState('https://t.me/your_channel');
  const [tgGroup, setTgGroup] = useState('https://t.me/your_group');
  const [tgMiniApp, setTgMiniApp] = useState('https://t.me/YourBot/stream');

  const [xmlOutput, setXmlOutput] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const isAdmin = user?.role === 'super_admin' || user?.role === 'customer_admin';
  const tenantQuery = user?.role === 'super_admin' && activeTenantId ? `?tenantId=${encodeURIComponent(activeTenantId)}` : '';

  const jsonTemplate = JSON.stringify(
    {
      tenantSlug: activeTenantSlug,
      siteName,
      themeMode,
      accentColor,
      bloggerUrl,
      bloggerFeedUrl,
      apiBaseUrl,
      monetization: {
        monetagRewardedZone: monetagZone,
        adsterraDirectLink: adsterraUrl,
        s2sPostbackPath: '/api/v1/ads/postback/{network}?subid={subid}&tx_id={tx_id}&sig={hmac_sha256}',
      },
      coinRules: {
        dailyLoginReward: dailyLoginCoins,
        adTaskReward: adTaskCoins,
        dailyEarnLimit: dailyCap,
        rewardExpiryDays: 45,
      },
      telegram: {
        channel: tgChannel,
        group: tgGroup,
        miniAppUrl: tgMiniApp,
      },
    },
    null,
    2
  );

  async function handlePublishWizardToTenant() {
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    setError('');
    setStatusMsg('');
    try {
      await apiFetch(`/api/v1/admin/settings${tenantQuery}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: siteName,
          theme_mode: themeMode,
          accent_color: accentColor,
          blogger_url: bloggerUrl,
          blogger_feed_url: bloggerFeedUrl,
          telegram_channel: tgChannel,
          telegram_group: tgGroup,
          telegram_miniapp_url: tgMiniApp,
          coin_config: {
            dailyLoginReward: dailyLoginCoins,
            adTaskReward: adTaskCoins,
            dailyEarnLimit: dailyCap,
            dailyAdTaskLimit: 6,
            rewardExpiryDays: 45,
            defaultUnlockCoins: 40,
            defaultRequiredAds: 2,
            cooldownSeconds: 10,
          },
        }),
      });

      if (firstVideoTitle && firstVideoUrl) {
        await apiFetch(`/api/v1/admin/videos${tenantQuery}`, {
          method: 'POST',
          body: JSON.stringify({
            title: firstVideoTitle,
            description: 'Configured via StreamVault Customer Setup Wizard.',
            category: 'Featured',
            thumbnail_url: '/src/assets/images/hero_cinema_atelier_1797015440503.jpg',
            coin_price: 40,
            required_ads: 2,
            is_featured: true,
            sources: [{ label: 'Primary MP4', type: 'mp4', url: firstVideoUrl, embedHtml: '' }],
          }),
        });
      }

      const xmlRes = await apiFetch<{ xml: string }>(
        `/api/v1/admin/blogger-xml${tenantQuery ? `${tenantQuery}&` : '?'}apiBase=${encodeURIComponent(apiBaseUrl)}`
      );
      setXmlOutput(xmlRes.xml);
      setStatusMsg('Tenant configuration saved and Blogger XML theme compiled.');
      onRefreshStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish wizard configuration');
    }
  }

  function downloadXml() {
    if (!xmlOutput) return;
    const blob = new Blob([xmlOutput], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTenantSlug}-blogger-theme.xml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Customer Setup Wizard &amp; Installation Guide</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          8-step onboarding for non-technical customers: configure branding, Blogger feed, monetization zones, coin economy, and download your ready-to-upload Blogger XML theme.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Stepper Sidebar */}
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 lg:col-span-4 dark:border-slate-800 dark:bg-[#121824]">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                step === idx
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : idx < step
                    ? 'text-emerald-600 hover:bg-slate-100 dark:text-emerald-400 dark:hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span>{label}</span>
              {idx < step ? <Check className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
            </button>
          ))}
        </div>

        {/* Step Body */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-[#121824]">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold">{STEPS[step]}</h2>

            {step === 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Website Brand Name</label>
                  <input
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Default Theme Mode</label>
                  <select
                    value={themeMode}
                    onChange={(e) => setThemeMode(e.target.value as 'dark' | 'light')}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="dark">Cinema Dark</option>
                    <option value="light">Editorial Light</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Accent Color</label>
                  <input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Blogger Website URL</label>
                  <input
                    value={bloggerUrl}
                    onChange={(e) => setBloggerUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Blogger Public JSON Feed URL (for Auto-Importer)</label>
                  <input
                    value={bloggerFeedUrl}
                    onChange={(e) => setBloggerFeedUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <label className="mb-1 block text-xs text-slate-500">Deployed Backend API Base URL</label>
                <input
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only the public API base URL and tenant slug (<code className="font-mono">{activeTenantSlug}</code>) are embedded in the Blogger XML template. Private API secrets and HMAC signing keys remain strictly on the server.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Monetag Rewarded / Vignette Zone ID</label>
                  <input
                    value={monetagZone}
                    onChange={(e) => setMonetagZone(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Adsterra Direct-Link Campaign URL</label>
                  <input
                    value={adsterraUrl}
                    onChange={(e) => setAdsterraUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Daily Login Reward</label>
                  <input
                    type="number"
                    value={dailyLoginCoins}
                    onChange={(e) => setDailyLoginCoins(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Ad Task Reward</label>
                  <input
                    type="number"
                    value={adTaskCoins}
                    onChange={(e) => setAdTaskCoins(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Daily Coin Cap</label>
                  <input
                    type="number"
                    value={dailyCap}
                    onChange={(e) => setDailyCap(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">First Video Title</label>
                  <input
                    value={firstVideoTitle}
                    onChange={(e) => setFirstVideoTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Direct MP4 / Approved Video URL</label>
                  <input
                    value={firstVideoUrl}
                    onChange={(e) => setFirstVideoUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-500">Telegram Mini App Deep Link</label>
                  <input
                    value={tgMiniApp}
                    onChange={(e) => setTgMiniApp(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Click below to apply this wizard configuration to your active tenant and compile your downloadable Blogger XML theme.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handlePublishWizardToTenant}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    <FileCode2 className="h-3.5 w-3.5" />
                    <span>Save Configuration &amp; Compile XML</span>
                  </button>
                  {xmlOutput && (
                    <button
                      type="button"
                      onClick={downloadXml}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download theme.xml</span>
                    </button>
                  )}
                </div>

                {statusMsg && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{statusMsg}</span>
                  </div>
                )}
                {error && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={step === STEPS.length - 1}
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 dark:bg-slate-800"
            >
              Next Step
            </button>
          </div>
        </div>
      </div>

      {/* JSON Template + Installation Documentation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Live JSON Configuration Template</h3>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(jsonTemplate);
                setCopiedJson(true);
                setTimeout(() => setCopiedJson(false), 1800);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium dark:border-slate-700"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
            </button>
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
            {jsonTemplate}
          </pre>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-amber-500" />
            <h3 className="font-display text-base font-semibold">Deployment &amp; Blogger Installation Guide</h3>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong>Deploy Backend API:</strong> Run <code className="font-mono">npm run build &amp;&amp; npm start</code> on Cloud Run or Node 22+ VPS with persistent <code className="font-mono">/data/platform.db</code> storage. Set <code className="font-mono">SUPER_ADMIN_PASSCODE</code> or claim the first-run Owner form.
            </li>
            <li>
              <strong>Install Blogger XML Theme:</strong> Open your Blogger dashboard &rarr; <em>Theme &rarr; Restore &rarr; Upload</em> and select the downloaded <code className="font-mono">theme.xml</code> file.
            </li>
            <li>
              <strong>Configure S2S Postbacks:</strong> Paste your Monetag or Adsterra postback webhook URL from the Monetization Manager into your ad network dashboard using <code className="font-mono">&#123;subid&#125;</code> and HMAC <code className="font-mono">sig</code> parameters so rewards are never granted solely from client callbacks.
            </li>
            <li>
              <strong>Connect Telegram Mini App:</strong> Add your Bot Token in <em>Admin Console &rarr; Site, SEO &amp; TG</em> (stored strictly server-side) and link your Mini App URL via <code className="font-mono">@BotFather</code>.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};
