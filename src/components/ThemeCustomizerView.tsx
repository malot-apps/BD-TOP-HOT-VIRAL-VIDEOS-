import React, { useMemo, useState } from 'react';
import { Copy, Download, Check, Palette, Send, Tv, Globe, RefreshCw } from 'lucide-react';
import { DEFAULT_THEME_SETTINGS, generateStandaloneBloggerXml } from '../lib/bloggerThemeGenerator';
import type { BloggerPostItem, BloggerThemeSettings } from '../types';

interface ThemeCustomizerViewProps {
  settings: BloggerThemeSettings;
  onChange: (next: BloggerThemeSettings) => void;
  onImportFeedPosts: (posts: BloggerPostItem[]) => void;
}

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
    const slug = (settings.siteName || 'streamvault').toLowerCase().replace(/[^a-z0-9]+/g, '-');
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
    let clean = blogFeedInput.trim().replace(/\/+$/, '');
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
          const thumb = entry.media$thumbnail?.url
            ? entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, '/w720-h405-c/')
            : imgMatch?.[1] || '/src/assets/images/hero_cinema_atelier_1797015440503.jpg';
          const altLink = entry.link?.find((l) => l.rel === 'alternate')?.href || '#';
          const textExcerpt = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
          return {
            id: entry.id?.$t || `feed_${i}`,
            title: entry.title?.$t || 'Untitled Post',
            url: altLink,
            published: entry.published?.$t?.slice(0, 10) || '',
            author: 'Blogger Author',
            thumbnail: thumb,
            labels: (entry.category || []).map((c) => c.term || 'Video'),
            excerpt: textExcerpt,
            duration: 'Video Post',
            sponsorGate: false,
            sources: [],
          };
        });
        onImportFeedPosts(mapped);
        setFeedStatus(`Loaded ${mapped.length} live posts from ${clean} into the Live Preview.`);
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
    script.src = `${clean}/feeds/posts/default?alt=json-in-script&max-results=12&callback=${cbName}`;
    document.body.appendChild(script);
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Standalone Blogger XML Theme &amp; Customizer</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure your colors, labels, Telegram links, and optional direct-link sponsor gate, then download your upload-ready Blogger XML file. No VPS or backend required.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_THEME_SETTINGS)}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleCopyXml}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:border-amber-500 dark:border-slate-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied XML' : 'Copy XML'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadXml}
            style={{ backgroundColor: settings.accentColor }}
            className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download theme.xml</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <div className="space-y-6 lg:col-span-5">
          {/* Branding & Colors */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">Branding &amp; Appearance</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Site Title</label>
                <input
                  value={settings.siteName}
                  onChange={(e) => onChange({ ...settings, siteName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Hero Tagline</label>
                <input
                  value={settings.siteTagline}
                  onChange={(e) => onChange({ ...settings, siteTagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Default Theme</label>
                  <select
                    value={settings.defaultTheme}
                    onChange={(e) => onChange({ ...settings, defaultTheme: e.target.value as 'dark' | 'light' })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="dark">Dark Mode</option>
                    <option value="light">Light Mode</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) => onChange({ ...settings, accentColor: e.target.value })}
                      className="h-9 w-11 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                    />
                    <input
                      value={settings.accentColor}
                      onChange={(e) => onChange({ ...settings, accentColor: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Hero Slider Label</label>
                  <input
                    value={settings.heroLabel}
                    onChange={(e) => onChange({ ...settings, heroLabel: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-500">Feed Max Posts</label>
                  <input
                    type="number"
                    min={6}
                    max={50}
                    value={settings.postsPerPage}
                    onChange={(e) => onChange({ ...settings, postsPerPage: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Telegram & Optional Sponsor Direct-Link Gate */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-sky-500" />
              <h2 className="font-display text-base font-semibold">Telegram &amp; Ad Gate Settings</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Telegram Channel URL</label>
                <input
                  value={settings.telegramChannelUrl}
                  onChange={(e) => onChange({ ...settings, telegramChannelUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Telegram Group URL</label>
                <input
                  value={settings.telegramGroupUrl}
                  onChange={(e) => onChange({ ...settings, telegramGroupUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={settings.sponsorGateEnabled}
                    onChange={(e) => onChange({ ...settings, sponsorGateEnabled: e.target.checked })}
                  />
                  <span>Enable Optional Client-Side Sponsor Direct-Link Gate</span>
                </label>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Opens your Direct-Link campaign (Adsterra/Monetag) and waits a brief timer before revealing the video player. No fake ad verification or backend required.
                </p>

                {settings.sponsorGateEnabled && (
                  <div className="mt-3 space-y-2.5">
                    <input
                      value={settings.sponsorDirectUrl}
                      onChange={(e) => onChange({ ...settings, sponsorDirectUrl: e.target.value })}
                      placeholder="https://your-direct-link-url..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={settings.sponsorButtonLabel}
                        onChange={(e) => onChange({ ...settings, sponsorButtonLabel: e.target.value })}
                        placeholder="Button Label"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="number"
                        min={3}
                        max={20}
                        value={settings.sponsorWaitSeconds}
                        onChange={(e) => onChange({ ...settings, sponsorWaitSeconds: Number(e.target.value) })}
                        placeholder="Wait seconds"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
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
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
          >
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">Test With Any Public Blogger URL</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview how the theme pulls titles, thumbnails, and labels directly from a public Blogger JSONP feed.
            </p>
            <div className="flex gap-2">
              <input
                value={blogFeedInput}
                onChange={(e) => setBlogFeedInput(e.target.value)}
                placeholder="https://yourblog.blogspot.com"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-slate-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Load Feed</span>
              </button>
            </div>
            {feedStatus && <p className="text-xs text-amber-600 dark:text-amber-400">{feedStatus}</p>}
          </form>
        </div>

        {/* XML Code Viewer */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#121824]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tv className="h-4 w-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">Upload-Ready Blogger XML Theme</h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {xmlString.length.toLocaleString()} bytes · b:layoutsVersion=&apos;3&apos;
            </span>
          </div>
          <pre className="max-h-[680px] flex-1 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
            {xmlString}
          </pre>
        </div>
      </div>
    </div>
  );
};
