import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Check,
  Palette,
  Send,
  Tv,
  Globe,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_THEME_SETTINGS, generateStandaloneBloggerXml } from '../lib/bloggerThemeGenerator';
import type { BloggerPostItem, BloggerThemeSettings } from '../types';

interface ThemeCustomizerViewProps {
  settings: BloggerThemeSettings;
  onChange: (next: BloggerThemeSettings) => void;
  onImportFeedPosts: (posts: BloggerPostItem[]) => void;
}

const LUXURY_PRESETS = [
  { name: 'Crimson Noir', accent: '#BE123C', gold: '#D4AF37' },
  { name: 'Velvet Burgundy', accent: '#9F1239', gold: '#E5C158' },
  { name: 'Champagne Gold', accent: '#B45309', gold: '#F3D078' },
  { name: 'Midnight Plum', accent: '#86198F', gold: '#E2C07D' },
];

export const ThemeCustomizerView: React.FC<ThemeCustomizerViewProps> = ({
  settings,
  onChange,
  onImportFeedPosts,
}) => {
  const [copied, setCopied] = useState(false);
  const [blogFeedInput, setBlogFeedInput] = useState('https://');
  const [feedStatus, setFeedStatus] = useState('');

  const xmlString = useMemo(() => generateStandaloneBloggerXml(settings), [settings]);

  function handleDownloadXml() {
    const blob = new Blob([xmlString], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (settings.siteName || 'noir-velvet').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}-blogger-theme.xml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleCopyXml() {
    navigator.clipboard.writeText(xmlString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handlePreviewJsonpFeed(e: React.FormEvent) {
    e.preventDefault();
    setFeedStatus('');
    const clean = blogFeedInput.trim().replace(/\/+$/, '');
    if (!clean.startsWith('https://')) {
      setFeedStatus('Enter a valid https:// Blogger blog URL (e.g. https://yourblog.blogspot.com).');
      return;
    }
    const cbName = `__svPreviewFeed_${Date.now()}`;
    const script = document.createElement('script');
    (window as unknown as Record<string, unknown>)[cbName] = (json: {
      feed?: {
        entry?: Array<{
          id?: { $t?: string };
          title?: { $t?: string };
          published?: { $t?: string };
          link?: Array<{ rel?: string; href?: string }>;
          category?: Array<{ term?: string }>;
          media$thumbnail?: { url?: string };
          content?: { $t?: string };
          summary?: { $t?: string };
        }>;
      };
    }) => {
      try {
        const entries = json?.feed?.entry || [];
        if (entries.length === 0) {
          setFeedStatus('Connected to Blogger feed, but no public posts were found.');
          return;
        }
        const mapped: BloggerPostItem[] = entries.map((entry, i) => {
          const rawHtml = entry.content?.$t || entry.summary?.$t || '';
          const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
          const durMatch = rawHtml.match(/data-sv-duration=["']([^"']+)["']/i);
          const thumb = entry.media$thumbnail?.url
            ? entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/w960-h540-c/')
            : imgMatch?.[1] || '/src/assets/images/velvet_premiere_lounge_1797018964724.jpg';
          const altLink = entry.link?.find((l) => l.rel === 'alternate')?.href || '#';
          const textExcerpt = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
          return {
            id: entry.id?.$t || `feed_${i}`,
            title: entry.title?.$t || 'Untitled Post',
            url: altLink,
            published: entry.published?.$t?.slice(0, 10) || '',
            author: 'Blogger Author',
            thumbnail: thumb,
            labels: (entry.category || []).map((c) => c.term || 'Exclusive'),
            excerpt: textExcerpt,
            duration: durMatch?.[1] || 'HD Video',
            sponsorGate: false,
            sources: [],
          };
        });
        onImportFeedPosts(mapped);
        setFeedStatus(`Loaded ${mapped.length} live posts from ${clean} into the Live Storefront.`);
      } finally {
        delete (window as unknown as Record<string, unknown>)[cbName];
        script.remove();
      }
    };
    script.onerror = () => {
      delete (window as unknown as Record<string, unknown>)[cbName];
      script.remove();
      setFeedStatus('Could not load JSONP feed from that URL. Ensure the Blogger site is public.');
    };
    script.src = `${clean}/feeds/posts/default?alt=json-in-script&max-results=16&callback=${cbName}`;
    document.body.appendChild(script);
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Standalone Blogger XML Theme &amp; Customizer</h1>
          <p className="mt-1 text-xs text-stone-500 dark:text-[#A69EA4]">
            Customize luxury palette colors, section labels, 18+ verification gate, Telegram links, and download your upload-ready XML theme. Zero VPS or backend required.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_THEME_SETTINGS)}
            className="min-h-[40px] rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-medium transition-colors hover:border-[#D4AF37] dark:border-white/15"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleCopyXml}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold transition-colors hover:border-[#D4AF37] dark:border-white/15"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />}
            <span>{copied ? 'Copied XML' : 'Copy XML'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadXml}
            style={{ backgroundColor: settings.accentColor }}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(190,18,60,0.65)] transition-all hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5 text-[#E5C158]" />
            <span>Download theme.xml</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <div className="space-y-6 lg:col-span-5">
          {/* Branding & Luxury Palette */}
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold">Branding &amp; Luxury Palette</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {LUXURY_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      accentColor: preset.accent,
                      goldAccentColor: preset.gold,
                    })
                  }
                  className="flex items-center gap-2 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: preset.accent }} />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Brand Name</label>
                <input
                  value={settings.siteName}
                  onChange={(e) => onChange({ ...settings, siteName: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Hero Tagline</label>
                <input
                  value={settings.siteTagline}
                  onChange={(e) => onChange({ ...settings, siteTagline: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Crimson Accent</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) => onChange({ ...settings, accentColor: e.target.value })}
                      className="h-9 w-11 cursor-pointer rounded border border-stone-200 bg-transparent p-0.5 dark:border-white/15"
                    />
                    <input
                      value={settings.accentColor}
                      onChange={(e) => onChange({ ...settings, accentColor: e.target.value })}
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#171720]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Champagne Gold</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.goldAccentColor}
                      onChange={(e) => onChange({ ...settings, goldAccentColor: e.target.value })}
                      className="h-9 w-11 cursor-pointer rounded border border-stone-200 bg-transparent p-0.5 dark:border-white/15"
                    />
                    <input
                      value={settings.goldAccentColor}
                      onChange={(e) => onChange({ ...settings, goldAccentColor: e.target.value })}
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#171720]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Default Theme</label>
                  <select
                    value={settings.defaultTheme}
                    onChange={(e) => onChange({ ...settings, defaultTheme: e.target.value as 'dark' | 'light' })}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-[#171720]"
                  >
                    <option value="dark">Dark Mode (Recommended)</option>
                    <option value="light">Light Mode</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Feed Max Posts</label>
                  <input
                    type="number"
                    min={6}
                    max={50}
                    value={settings.postsPerPage}
                    onChange={(e) => onChange({ ...settings, postsPerPage: Number(e.target.value) })}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm dark:border-white/10 dark:bg-[#171720]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] text-stone-500 dark:text-[#A69EA4]">Featured Label</label>
                  <input
                    value={settings.heroLabel}
                    onChange={(e) => onChange({ ...settings, heroLabel: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-stone-500 dark:text-[#A69EA4]">Trending Label</label>
                  <input
                    value={settings.trendingLabel}
                    onChange={(e) => onChange({ ...settings, trendingLabel: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-stone-500 dark:text-[#A69EA4]">Popular Label</label>
                  <input
                    value={settings.popularLabel}
                    onChange={(e) => onChange({ ...settings, popularLabel: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 18+ Age Verification Gate Settings */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold">18+ Age Verification Gate</h2>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={settings.ageGateEnabled}
                onChange={(e) => onChange({ ...settings, ageGateEnabled: e.target.checked })}
              />
              <span>Require 18+ Age Confirmation Before Entering Storefront</span>
            </label>
            {settings.ageGateEnabled && (
              <div className="space-y-2.5 pt-1">
                <input
                  value={settings.ageGateTitle}
                  onChange={(e) => onChange({ ...settings, ageGateTitle: e.target.value })}
                  placeholder="Gate Title"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                />
                <textarea
                  rows={2}
                  value={settings.ageGateMessage}
                  onChange={(e) => onChange({ ...settings, ageGateMessage: e.target.value })}
                  placeholder="Confirmation Notice"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                />
                <input
                  value={settings.ageGateExitUrl}
                  onChange={(e) => onChange({ ...settings, ageGateExitUrl: e.target.value })}
                  placeholder="Exit Redirect URL (https://...)"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#171720]"
                />
              </div>
            )}
          </div>

          {/* Telegram & Optional Sponsor Direct-Link Gate */}
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold">Telegram &amp; Sponsor Gate</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Telegram Channel URL</label>
                <input
                  value={settings.telegramChannelUrl}
                  onChange={(e) => onChange({ ...settings, telegramChannelUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-[#171720]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Telegram Community Group URL</label>
                <input
                  value={settings.telegramGroupUrl}
                  onChange={(e) => onChange({ ...settings, telegramGroupUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-[#171720]"
                />
              </div>

              <div className="border-t border-stone-200 pt-3 dark:border-white/10">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={settings.sponsorGateEnabled}
                    onChange={(e) => onChange({ ...settings, sponsorGateEnabled: e.target.checked })}
                  />
                  <span>Enable Client-Side Sponsor Direct-Link Countdown Gate</span>
                </label>
                <p className="mt-1 text-[11px] text-stone-500 dark:text-[#A69EA4]">
                  Opens your Direct-Link campaign and waits a brief countdown before revealing the stream player.
                </p>

                {settings.sponsorGateEnabled && (
                  <div className="mt-3 space-y-2.5">
                    <input
                      value={settings.sponsorDirectUrl}
                      onChange={(e) => onChange({ ...settings, sponsorDirectUrl: e.target.value })}
                      placeholder="https://your-direct-link-url..."
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#171720]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={settings.sponsorButtonLabel}
                        onChange={(e) => onChange({ ...settings, sponsorButtonLabel: e.target.value })}
                        placeholder="Button Label"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
                      />
                      <input
                        type="number"
                        min={3}
                        max={20}
                        value={settings.sponsorWaitSeconds}
                        onChange={(e) => onChange({ ...settings, sponsorWaitSeconds: Number(e.target.value) })}
                        placeholder="Wait seconds"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs dark:border-white/10 dark:bg-[#171720]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Blogger Feed Test */}
          <form
            onSubmit={handlePreviewJsonpFeed}
            className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-[#D4AF37]/15 dark:bg-[#101015]"
          >
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold">Load Live Public Blogger Feed</h2>
            </div>
            <p className="text-xs text-stone-500 dark:text-[#A69EA4]">
              Test how this theme reads posts, thumbnails, and labels directly from any public Blogger URL.
            </p>
            <div className="flex gap-2">
              <input
                value={blogFeedInput}
                onChange={(e) => setBlogFeedInput(e.target.value)}
                placeholder="https://yourblog.blogspot.com"
                className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#171720]"
              />
              <button
                type="submit"
                style={{ backgroundColor: settings.accentColor }}
                className="flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Load Feed</span>
              </button>
            </div>
            {feedStatus && <p className="text-xs text-[#D4AF37]">{feedStatus}</p>}
          </form>
        </div>

        {/* XML Code Viewer */}
        <div className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-7 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tv className="h-4 w-4 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold">Upload-Ready Blogger XML Theme</h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-[#A69EA4]">
              {xmlString.length.toLocaleString()} bytes · b:layoutsVersion=&apos;3&apos;
            </span>
          </div>
          <pre className="max-h-[820px] flex-1 overflow-auto rounded-xl border border-white/10 bg-[#070709] p-4 font-mono text-[11px] leading-relaxed text-[#E9E2DC]">
            {xmlString}
          </pre>
        </div>
      </div>
    </div>
  );
};
