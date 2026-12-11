import React, { useMemo, useState } from 'react';
import {
  Search,
  Play,
  Send,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Tv,
} from 'lucide-react';
import type { BloggerPostItem, BloggerThemeSettings } from '../types';

interface StorefrontViewProps {
  settings: BloggerThemeSettings;
  posts: BloggerPostItem[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenPost: (post: BloggerPostItem) => void;
  onOpenXmlTab: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  settings,
  posts,
  theme,
  onToggleTheme,
  onOpenPost,
  onOpenXmlTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('All');
  const [heroIdx, setHeroIdx] = useState(0);

  const heroPosts = useMemo(() => {
    const tagged = posts.filter((p) => p.labels.includes(settings.heroLabel));
    return tagged.length > 0 ? tagged : posts.slice(0, 4);
  }, [posts, settings.heroLabel]);

  const activeHero = heroPosts[heroIdx % Math.max(1, heroPosts.length)];

  const labels = useMemo(() => {
    const set = new Set<string>(['All']);
    posts.forEach((p) => p.labels.forEach((l) => set.add(l)));
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const labelOk = selectedLabel === 'All' || p.labels.includes(selectedLabel);
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.labels.some((l) => l.toLowerCase().includes(q));
      return labelOk && qOk;
    });
  }, [posts, selectedLabel, searchQuery]);

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
      {/* Live Blogger Preview Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121824]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display text-sm font-semibold">{settings.siteName}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Standalone Blogger XML Preview · Powered by Blogger Posts &amp; Labels
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {settings.telegramChannelUrl && (
            <a
              href={settings.telegramChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-500 dark:border-slate-700 dark:text-slate-200"
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              <span>Telegram Channel</span>
            </a>
          )}
          {settings.telegramGroupUrl && (
            <a
              href={settings.telegramGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-500 sm:flex dark:border-slate-700 dark:text-slate-200"
            >
              <span>Community Group</span>
            </a>
          )}
          <button
            type="button"
            onClick={onOpenXmlTab}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-amber-500 dark:border-slate-700 dark:text-slate-200"
          >
            Customize Colors &amp; XML
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Top Blogger Layout Ad Gadget Preview */}
      {settings.topBannerHtml.trim() && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40">
          Top Leaderboard Ad Gadget (Blogger Layout HTML91) · Configured
        </div>
      )}

      {/* Hero Slider populated from Blogger Posts */}
      {activeHero && (
        <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121824] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-6">
            <div className="space-y-4">
              <div className="text-xs font-semibold" style={{ color: settings.accentColor }}>
                {activeHero.labels[0] || settings.heroLabel} · {activeHero.duration} · {activeHero.published}
              </div>
              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">
                {activeHero.title}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {activeHero.excerpt}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {activeHero.sources.length} Playback {activeHero.sources.length === 1 ? 'Source' : 'Sources'} · {activeHero.labels.join(' / ')}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onOpenPost(activeHero)}
                style={{ backgroundColor: settings.accentColor }}
                className="flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Watch Stream</span>
              </button>

              {heroPosts.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i - 1 + heroPosts.length) % heroPosts.length)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    aria-label="Previous featured post"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {(heroIdx % heroPosts.length) + 1} / {heroPosts.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i + 1) % heroPosts.length)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    aria-label="Next featured post"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative min-h-[260px] bg-slate-900 lg:col-span-6">
            <img
              src={activeHero.thumbnail}
              alt={activeHero.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>
        </section>
      )}

      {/* Search & Blogger Label Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {labels.map((lbl) => (
            <button
              key={lbl}
              type="button"
              onClick={() => setSelectedLabel(lbl)}
              style={
                selectedLabel === lbl
                  ? { backgroundColor: settings.accentColor, color: '#0B0F17', borderColor: 'transparent' }
                  : undefined
              }
              className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedLabel === lbl
                  ? 'font-semibold'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#121824] dark:text-slate-400'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts and labels..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-500 dark:border-slate-800 dark:bg-[#121824]"
          />
        </div>
      </section>

      {/* Blogger Posts Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#121824]">
          <p className="text-sm text-slate-500 dark:text-slate-400">No Blogger posts match the selected label or search query.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedLabel('All');
              setSearchQuery('');
            }}
            className="mt-3 rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => onOpenPost(post)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:border-amber-500/70 dark:border-slate-800 dark:bg-[#121824]"
            >
              <div className="relative aspect-video overflow-hidden bg-slate-900">
                <img
                  src={post.thumbnail}
                  alt={post.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono text-xs text-slate-100">
                  <span className="flex items-center gap-1.5">
                    <Tv className="h-3.5 w-3.5 text-amber-400" />
                    <span>{post.sources.length} {post.sources.length === 1 ? 'Source' : 'Sources'}</span>
                  </span>
                  <span className="tabular-nums">{post.duration}</span>
                </div>
              </div>
              <div className="space-y-1.5 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {post.labels[0] || 'Video'} · {post.published}
                </div>
                <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug group-hover:text-amber-500">
                  {post.title}
                </h3>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* In-Feed Blogger Ad Placement Slot Preview */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-5 py-4 text-xs dark:border-slate-700 dark:bg-slate-900/40">
        <div>
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            In-Feed Ad Placement (Blogger Layout HTML92)
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            Paste Adsterra Native, Monetag Banner, or AdSense code directly inside Blogger Dashboard &rarr; Layout.
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenXmlTab}
          className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:border-amber-500 dark:border-slate-700"
        >
          Configure Theme &amp; Ads
        </button>
      </section>
    </div>
  );
};
