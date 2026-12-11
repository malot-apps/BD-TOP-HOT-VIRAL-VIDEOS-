import React, { useMemo, useState } from 'react';
import {
  Search,
  Play,
  Send,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Flame,
  Sparkles,
  Crown,
  Clock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { BloggerPostItem, BloggerThemeSettings } from '../types';

interface StorefrontViewProps {
  settings: BloggerThemeSettings;
  posts: BloggerPostItem[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenPost: (post: BloggerPostItem) => void;
  onOpenXmlTab: () => void;
  onPreviewAgeGate: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  settings,
  posts,
  theme,
  onToggleTheme,
  onOpenPost,
  onOpenXmlTab,
  onPreviewAgeGate,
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

  const trendingPosts = useMemo(() => {
    const matched = posts.filter((p) => p.labels.includes(settings.trendingLabel));
    return (matched.length > 0 ? matched : posts).slice(0, 3);
  }, [posts, settings.trendingLabel]);

  const featuredPosts = useMemo(() => {
    const matched = posts.filter((p) => p.labels.includes(settings.heroLabel));
    return (matched.length > 0 ? matched : posts).slice(0, 3);
  }, [posts, settings.heroLabel]);

  const popularPosts = useMemo(() => {
    const matched = posts.filter((p) => p.labels.includes(settings.popularLabel));
    return (matched.length > 0 ? matched : posts).slice(0, 3);
  }, [posts, settings.popularLabel]);

  const isFiltering = selectedLabel !== 'All' || searchQuery.trim().length > 0;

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

  const renderVideoCard = (post: BloggerPostItem) => {
    const primaryLabel = post.labels[0] || 'Exclusive';
    return (
      <article
        key={post.id}
        onClick={() => onOpenPost(post)}
        className="group cursor-pointer overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:shadow-[0_22px_45px_-20px_rgba(190,18,60,0.4)] dark:border-[#D4AF37]/15 dark:bg-[#101015]"
      >
        <div className="relative aspect-video overflow-hidden bg-[#140A0E]">
          <img
            src={post.thumbnail}
            alt={post.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709]/85 via-transparent to-black/20" />

          <span className="absolute left-3 top-3 rounded-md border border-[#D4AF37]/30 bg-[#3B0A16]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F7E5C4] backdrop-blur-sm">
            {primaryLabel}
          </span>

          <span className="absolute bottom-2.5 right-3 rounded-md border border-[#D4AF37]/25 bg-[#070709]/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#F6F2EE] backdrop-blur-sm">
            {post.duration}
          </span>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span
              style={{ backgroundColor: settings.accentColor }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/50 text-white shadow-[0_0_28px_rgba(190,18,60,0.75)]"
            >
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </div>

        <div className="space-y-1.5 p-4 sm:p-5">
          <div className="flex items-center justify-between font-mono text-[11px] text-stone-500 dark:text-[#A69EA4]">
            <span>
              {post.sources.length} {post.sources.length === 1 ? 'Server' : 'Servers'} · {post.published}
            </span>
            {post.views && <span style={{ color: settings.goldAccentColor }}>{post.views} views</span>}
          </div>
          <h3 className="line-clamp-2 font-display text-xl font-bold leading-snug text-stone-900 transition-colors group-hover:text-[#BE123C] dark:text-[#F6F2EE] dark:group-hover:text-[#E5C158]">
            {post.title}
          </h3>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-10 px-4 py-6 sm:px-6">
      {/* Compact Storefront Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-[#D4AF37]/15 dark:bg-[#101015]/90">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display text-base font-bold tracking-wide text-stone-900 dark:text-[#E5C158]">
            {settings.siteName}
          </span>
          <span className="text-xs text-stone-500 dark:text-[#A69EA4]">
            Blogger Native Feed Preview · Dark Luxury Edition
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPreviewAgeGate}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#D4AF37] dark:border-white/10 dark:text-[#D5C9CE] dark:hover:border-[#D4AF37]/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Preview 18+ Gate</span>
          </button>

          <button
            type="button"
            onClick={onOpenXmlTab}
            className="min-h-[38px] rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#D4AF37] dark:border-white/10 dark:text-[#D5C9CE] dark:hover:border-[#D4AF37]/50"
          >
            Customize Theme &amp; Ads
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-stone-200 p-2 text-stone-600 transition-colors hover:border-[#D4AF37] dark:border-white/10 dark:text-[#E5C158]"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Top Blogger Layout Ad Slot Preview */}
      {settings.topBannerHtml.trim() && (
        <div className="rounded-xl border border-dashed border-stone-300 bg-stone-100/80 px-4 py-3 text-center text-xs text-stone-500 dark:border-[#D4AF37]/25 dark:bg-[#101015]/60 dark:text-[#A69EA4]">
          Top Leaderboard Ad Gadget (Blogger Layout HTML91) · Active
        </div>
      )}

      {/* Full-Bleed Cinematic Featured Hero Slider */}
      {activeHero && (
        <section className="group relative flex min-h-[420px] items-end overflow-hidden rounded-3xl border border-stone-300 bg-[#0A080C] shadow-[0_28px_64px_-22px_rgba(0,0,0,0.88),0_0_60px_-20px_rgba(190,18,60,0.3)] sm:min-h-[490px] dark:border-[#D4AF37]/25">
          <img
            src={activeHero.thumbnail}
            alt={activeHero.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070709]/95 via-[#280612]/75 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/35 to-transparent" />

          <div className="relative z-10 flex w-full flex-col justify-between gap-6 p-6 sm:p-10 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-4">
              <div
                style={{ color: settings.goldAccentColor }}
                className="font-mono text-xs font-medium uppercase tracking-[0.16em]"
              >
                {activeHero.labels[0] || settings.heroLabel} · {activeHero.duration} · {activeHero.published}
              </div>

              <h1 className="font-display text-3xl font-bold leading-[1.05] tracking-tight text-[#FAF6F2] [text-wrap:balance] sm:text-5xl">
                {activeHero.title}
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#D8CED2] sm:text-base">
                {activeHero.excerpt}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenPost(activeHero)}
                  style={{ backgroundColor: settings.accentColor }}
                  className="flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#D4AF37]/40 px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_32px_-8px_rgba(190,18,60,0.7)] transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Watch Now</span>
                </button>

                <span className="font-mono text-xs text-[#CFC3C8]">
                  {activeHero.sources.length} {activeHero.sources.length === 1 ? 'Stream Source' : 'Stream Mirrors'} ·{' '}
                  {activeHero.labels.join(' / ')}
                </span>
              </div>
            </div>

            {heroPosts.length > 1 && (
              <div className="flex items-center gap-1 self-start rounded-xl border border-[#D4AF37]/25 bg-[#101015]/80 p-1.5 text-[#FAF6F2] backdrop-blur-md lg:self-end">
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i - 1 + heroPosts.length) % heroPosts.length)}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#CFC3C8] transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Previous featured video"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-mono text-xs tabular-nums text-[#E5C158]">
                  {(heroIdx % heroPosts.length) + 1} / {heroPosts.length}
                </span>
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i + 1) % heroPosts.length)}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#CFC3C8] transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Next featured video"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Search & Category Navigation */}
      <section className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#D4AF37]/15 dark:bg-[#101015]">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {labels.map((lbl) => {
            const active = selectedLabel === lbl;
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => setSelectedLabel(lbl)}
                style={
                  active
                    ? {
                        backgroundColor: settings.accentColor,
                        borderColor: settings.goldAccentColor,
                        color: '#FFF9FA',
                      }
                    : undefined
                }
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'shadow-[0_6px_18px_-6px_rgba(190,18,60,0.65)]'
                    : 'border-stone-200 bg-transparent text-stone-600 hover:border-[#D4AF37]/50 hover:text-stone-900 dark:border-white/10 dark:text-[#A69EA4] dark:hover:text-white'
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-[#A69EA4]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search titles, categories..."
            className="min-h-[40px] w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-10 pr-3 text-sm text-stone-900 outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720] dark:text-[#F6F2EE]"
          />
        </div>
      </section>

      {/* Filtered Results OR Curated Luxury Shelves */}
      {isFiltering ? (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-stone-200 pb-3 dark:border-[#D4AF37]/15">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              {selectedLabel !== 'All' ? selectedLabel : 'Search Results'}
            </h2>
            <span className="font-mono text-xs uppercase tracking-wider text-[#D4AF37]">
              {filteredPosts.length} {filteredPosts.length === 1 ? 'Title' : 'Titles'}
            </span>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center dark:border-[#D4AF37]/15 dark:bg-[#101015]">
              <p className="text-sm text-stone-500 dark:text-[#A69EA4]">
                No videos match the current category or search query.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedLabel('All');
                  setSearchQuery('');
                }}
                className="mt-4 min-h-[40px] rounded-xl border border-[#D4AF37]/40 px-5 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#3B0A16]/40"
              >
                Show Full Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPosts.map(renderVideoCard)}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-12">
          {/* Trending Now */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-stone-200 pb-3 dark:border-[#D4AF37]/15">
              <div className="flex items-center gap-2.5">
                <Flame className="h-5 w-5 text-[#BE123C]" />
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Trending Now</h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4AF37]">
                Most Watched
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {trendingPosts.map(renderVideoCard)}
            </div>
          </section>

          {/* Featured Premieres */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-stone-200 pb-3 dark:border-[#D4AF37]/15">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-[#D4AF37]" />
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Featured Premieres</h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4AF37]">
                VIP Selection
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredPosts.map(renderVideoCard)}
            </div>
          </section>

          {/* Popular & Acclaimed */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-stone-200 pb-3 dark:border-[#D4AF37]/15">
              <div className="flex items-center gap-2.5">
                <Crown className="h-5 w-5 text-[#D4AF37]" />
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Popular Releases</h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4AF37]">
                Audience Choice
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {popularPosts.map(renderVideoCard)}
            </div>
          </section>

          {/* Latest Uploads */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-stone-200 pb-3 dark:border-[#D4AF37]/15">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-[#BE123C]" />
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Latest Uploads</h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4AF37]">
                {posts.length} Total Videos
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map(renderVideoCard)}
            </div>
          </section>
        </div>
      )}

      {/* In-Feed Blogger Ad Placement Slot Preview */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-stone-300 bg-stone-100/70 px-5 py-4 text-xs dark:border-[#D4AF37]/25 dark:bg-[#101015]/60">
        <div>
          <div className="font-semibold text-stone-800 dark:text-[#F6F2EE]">
            In-Feed Ad Placement (Blogger Layout HTML92)
          </div>
          <div className="text-stone-500 dark:text-[#A69EA4]">
            Paste Adsterra Native, Monetag Banner, or custom ad scripts inside Blogger Dashboard &rarr; Layout.
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenXmlTab}
          className="min-h-[38px] rounded-xl border border-stone-300 px-4 py-1.5 font-semibold transition-colors hover:border-[#D4AF37] dark:border-white/15 dark:text-[#E5C158]"
        >
          Configure Theme &amp; Ads
        </button>
      </section>

      {/* Telegram Channel & VIP Community Section */}
      {(settings.telegramChannelUrl || settings.telegramGroupUrl) && (
        <section className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#16070D] via-[#2B0713] to-[#0A090D] p-7 text-[#FAF6F2] shadow-[0_24px_60px_-24px_rgba(190,18,60,0.5)] sm:p-10">
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E5C158]">
                Private Community Access
              </div>
              <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
                Join Our Official Telegram Lounge
              </h2>
              <p className="text-sm leading-relaxed text-[#D7CBD0]">
                Receive midnight drop alerts, high-speed backup mirrors, and direct access to new private premieres before anyone else.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {settings.telegramChannelUrl && (
                <a
                  href={settings.telegramChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: settings.accentColor }}
                  className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D4AF37]/40 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(190,18,60,0.65)] transition-all hover:brightness-110"
                >
                  <Send className="h-4 w-4 text-[#E5C158]" />
                  <span>Telegram Channel</span>
                </a>
              )}

              {settings.telegramGroupUrl && (
                <a
                  href={settings.telegramGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-[#FAF6F2] backdrop-blur-sm transition-colors hover:bg-white/[0.12]"
                >
                  <Users className="h-4 w-4 text-[#E5C158]" />
                  <span>VIP Community Group</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
