import React, { useMemo, useState } from 'react';
import {
  Search,
  Play,
  Lock,
  Unlock,
  Coins,
  Send,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import type { AdProfile, AuthUser, PostEmbed, TenantSummary, VideoItem } from '../types';

interface StorefrontViewProps {
  tenantsList: Array<{ id: string; slug: string; name: string }>;
  tenant: TenantSummary | null;
  videos: VideoItem[];
  adProfiles: AdProfile[];
  postEmbeds: PostEmbed[];
  user: AuthUser | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectTenantSlug: (slug: string) => void;
  onOpenVideo: (videoId: string) => void;
  onOpenWallet: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  tenantsList,
  tenant,
  videos,
  adProfiles,
  postEmbeds,
  user,
  theme,
  onToggleTheme,
  onSelectTenantSlug,
  onOpenVideo,
  onOpenWallet,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sectionTab, setSectionTab] = useState<'all' | 'featured' | 'trending' | 'recommended'>('all');
  const [heroIdx, setHeroIdx] = useState(0);

  const featuredVideos = useMemo(() => {
    const f = videos.filter((v) => v.is_featured);
    return f.length > 0 ? f : videos.slice(0, 3);
  }, [videos]);

  const activeHero = featuredVideos[heroIdx % Math.max(1, featuredVideos.length)];

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    videos.forEach((v) => set.add(v.category));
    return Array.from(set);
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      const catOk = selectedCategory === 'All' || v.category === selectedCategory;
      const tabOk =
        sectionTab === 'all' ||
        (sectionTab === 'featured' && v.is_featured) ||
        (sectionTab === 'trending' && v.is_trending) ||
        (sectionTab === 'recommended' && v.is_recommended);
      const qOk =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.labels.some((l) => l.toLowerCase().includes(q));
      return catOk && tabOk && qOk;
    });
  }, [videos, selectedCategory, sectionTab, searchQuery]);

  const inFeedAd = adProfiles.find((p) => p.placement === 'in_feed' || p.format === 'native');

  if (!tenant) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16 text-center text-sm text-slate-500">
        Loading storefront workspace...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
      {/* Storefront Workspace Toolbar (Below Top Bar Contract) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121824]">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="tenant-select">
            Active Customer Site:
          </label>
          <select
            id="tenant-select"
            value={tenant.slug}
            onChange={(e) => {
              setHeroIdx(0);
              setSelectedCategory('All');
              onSelectTenantSlug(e.target.value);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {tenantsList.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <span className="hidden text-xs text-slate-400 sm:inline">
            {tenant.blogger_url} · {tenant.plan} plan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tenant.telegram_channel && (
            <a
              href={tenant.telegram_channel}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-500 dark:border-slate-700 dark:text-slate-200"
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              <span>Telegram Channel</span>
            </a>
          )}
          <button
            type="button"
            onClick={onOpenWallet}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-slate-800 transition-colors hover:border-amber-500 dark:border-slate-700 dark:text-amber-400"
          >
            <Wallet className="h-3.5 w-3.5 text-amber-500" />
            <span>{user ? `${user.coin_balance.toLocaleString()} Coins` : 'Wallet & Rewards'}</span>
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

      {/* Hero Slider */}
      {activeHero && (
        <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121824] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-9 lg:col-span-6">
            <div className="space-y-4">
              <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
                Featured Release · {activeHero.category} · {activeHero.duration}
              </div>
              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">
                {activeHero.title}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {activeHero.description}
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Unlock via {activeHero.required_ads} verified ads or {activeHero.coin_price} coins · {activeHero.views_count.toLocaleString()} views
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onOpenVideo(activeHero.id)}
                className="flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{activeHero.unlocked ? 'Watch Unlocked Stream' : 'Unlock & Watch'}</span>
              </button>

              {featuredVideos.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i - 1 + featuredVideos.length) % featuredVideos.length)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    aria-label="Previous featured video"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {(heroIdx % featuredVideos.length) + 1} / {featuredVideos.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i + 1) % featuredVideos.length)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    aria-label="Next featured video"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative min-h-[260px] bg-slate-900 lg:col-span-6">
            <img
              src={activeHero.thumbnail_url}
              alt={activeHero.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>
        </section>
      )}

      {/* Search & Category Filter Controls */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(
              [
                { key: 'all', label: 'Latest' },
                { key: 'featured', label: 'Featured' },
                { key: 'trending', label: 'Trending' },
                { key: 'recommended', label: 'Recommended' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSectionTab(tab.key)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  sectionTab === tab.key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search videos, topics..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-500 dark:border-slate-800 dark:bg-[#121824]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#121824] dark:text-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Responsive Video Grid */}
      {filteredVideos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#121824]">
          <p className="text-sm text-slate-500 dark:text-slate-400">No videos match the current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSectionTab('all');
              setSearchQuery('');
            }}
            className="mt-3 rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVideos.map((v) => (
            <article
              key={v.id}
              onClick={() => onOpenVideo(v.id)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:border-amber-500/70 dark:border-slate-800 dark:bg-[#121824]"
            >
              <div className="relative aspect-video overflow-hidden bg-slate-900">
                <img
                  src={v.thumbnail_url}
                  alt={v.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-slate-100">
                  <span className="flex items-center gap-1.5 font-mono tabular-nums">
                    {v.unlocked ? (
                      <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    <span>{v.unlocked ? 'Unlocked' : `${v.coin_price} Coins · ${v.required_ads} Ads`}</span>
                  </span>
                  <span className="font-mono tabular-nums">{v.duration}</span>
                </div>
              </div>
              <div className="space-y-1.5 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {v.category} · {v.views_count.toLocaleString()} views
                </div>
                <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug group-hover:text-amber-500">
                  {v.title}
                </h3>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Configured In-Feed Ad Placement Slot */}
      {inFeedAd && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-100/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sponsored Placement · {inFeedAd.network} ({inFeedAd.format})
            </div>
            <div className="text-sm font-medium">{inFeedAd.name} · Zone {inFeedAd.zone_id}</div>
          </div>
          {inFeedAd.direct_link_url && (
            <a
              href={inFeedAd.direct_link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:border-amber-500 dark:border-slate-700"
            >
              <span>Visit Sponsor</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </section>
      )}

      {/* Post Embed Integration Preview */}
      {postEmbeds.length > 0 && (
        <section className="space-y-4 border-t border-slate-200 pt-8 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Blogger Post Embeds</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configured article-level player injections with duplicate-player protection and custom CTAs.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {postEmbeds.map((pe) => (
              <div
                key={pe.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
              >
                <div className="space-y-2">
                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    Pattern: {pe.target_url_pattern} · After paragraph {pe.display_rules.autoInjectAfterParagraph ?? 2}
                  </div>
                  <h3 className="font-display text-base font-semibold">{pe.title}</h3>
                  {pe.custom_html && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {pe.custom_html.replace(/<[^>]+>/g, '')}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {pe.video_id && (
                    <button
                      type="button"
                      onClick={() => onOpenVideo(pe.video_id!)}
                      className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Open Embedded Video</span>
                    </button>
                  )}
                  {pe.cta_text && pe.cta_url && (
                    <a
                      href={pe.cta_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
                    >
                      <span>{pe.cta_text}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
