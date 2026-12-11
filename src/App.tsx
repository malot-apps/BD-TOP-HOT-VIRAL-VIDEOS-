import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from './lib/api';
import type { AdProfile, AuthUser, PostEmbed, TenantSummary, VideoItem } from './types';
import { StorefrontView } from './components/StorefrontView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SuperAdminView } from './components/SuperAdminView';
import { SetupWizardView } from './components/SetupWizardView';
import { LockedPlayerModal } from './components/LockedPlayerModal';
import { WalletDrawer } from './components/WalletDrawer';
import { AuthModal } from './components/AuthModal';

type AppView = 'storefront' | 'admin' | 'super' | 'wizard';

export default function App() {
  const [view, setView] = useState<AppView>('storefront');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<AuthUser | null>(null);

  const [tenantsList, setTenantsList] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [activeTenantSlug, setActiveTenantSlug] = useState('atelier-cinema');
  const [activeTenant, setActiveTenant] = useState<TenantSummary | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [adProfiles, setAdProfiles] = useState<AdProfile[]>([]);
  const [postEmbeds, setPostEmbeds] = useState<PostEmbed[]>([]);

  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'viewer' | 'admin' | 'bootstrap'>('viewer');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const loadTenants = useCallback(async () => {
    try {
      const res = await apiFetch<{ tenants: Array<{ id: string; slug: string; name: string }> }>('/api/v1/public/tenants');
      setTenantsList(res.tenants);
      if (res.tenants.length > 0 && !res.tenants.some((t) => t.slug === activeTenantSlug)) {
        setActiveTenantSlug(res.tenants[0].slug);
      }
    } catch {
      // Ignore initial load error
    }
  }, [activeTenantSlug]);

  const loadStorefront = useCallback(async () => {
    if (!activeTenantSlug) return;
    try {
      const data = await apiFetch<{
        tenant: TenantSummary;
        videos: VideoItem[];
        adProfiles: AdProfile[];
        postEmbeds: PostEmbed[];
      }>(`/api/v1/public/storefront/${encodeURIComponent(activeTenantSlug)}`);
      setActiveTenant(data.tenant);
      setVideos(data.videos);
      setAdProfiles(data.adProfiles);
      setPostEmbeds(data.postEmbeds);
    } catch {
      // Ignore transient error
    }
  }, [activeTenantSlug, user?.id]);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  async function handleSignOut() {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
  }

  function openAuth(mode: 'viewer' | 'admin' | 'bootstrap' = 'viewer') {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  }

  const activeTenantId = activeTenant?.id || tenantsList[0]?.id || 'ten_atelier';

  return (
    <div className="min-h-screen bg-slate-50 pb-16 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 md:pb-0">
      {/* Top Bar Contract: Strict 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0B0F17]/95">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#storefront"
            onClick={(e) => {
              e.preventDefault();
              setView('storefront');
            }}
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
          >
            StreamVault
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {(
              [
                { key: 'storefront', label: 'Storefront' },
                { key: 'admin', label: 'Admin Console' },
                { key: 'super', label: 'Super Admin' },
                { key: 'wizard', label: 'Setup Wizard' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  view === item.key
                    ? 'border-amber-500 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-amber-500 dark:border-slate-700 dark:text-white"
              >
                Sign Out ({user.name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('viewer')}
                className="whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Viewport */}
      <main>
        {view === 'storefront' && (
          <StorefrontView
            tenantsList={tenantsList}
            tenant={activeTenant}
            videos={videos}
            adProfiles={adProfiles}
            postEmbeds={postEmbeds}
            user={user}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onSelectTenantSlug={(slug) => setActiveTenantSlug(slug)}
            onOpenVideo={(vidId) => setActiveVideoId(vidId)}
            onOpenWallet={() => setWalletOpen(true)}
          />
        )}

        {view === 'admin' && (
          <AdminDashboardView
            user={user}
            tenantsList={tenantsList}
            activeTenantId={activeTenantId}
            onSelectTenantId={(id) => {
              const found = tenantsList.find((t) => t.id === id);
              if (found) setActiveTenantSlug(found.slug);
            }}
            onRequireAuth={() => openAuth('admin')}
            onRefreshStorefront={loadStorefront}
          />
        )}

        {view === 'super' && (
          <SuperAdminView
            user={user}
            onRequireBootstrapOrLogin={() => openAuth('bootstrap')}
            onOpenTenantInAdmin={(id) => {
              const found = tenantsList.find((t) => t.id === id);
              if (found) setActiveTenantSlug(found.slug);
              setView('admin');
            }}
            onRefreshTenants={loadTenants}
          />
        )}

        {view === 'wizard' && (
          <SetupWizardView
            user={user}
            activeTenantId={activeTenantId}
            activeTenantSlug={activeTenantSlug}
            onRequireAuth={() => openAuth('admin')}
            onRefreshStorefront={loadStorefront}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        StreamVault Commercial Video &amp; Blogger Monetization Platform · {activeTenant?.name || 'Multi-Tenant SaaS'}
      </footer>

      {/* Mobile Bottom Nav (<= 15% mobile viewport height) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-slate-200 bg-white text-xs font-medium md:hidden dark:border-slate-800 dark:bg-[#0B0F17]">
        {(
          [
            { key: 'storefront', label: 'Streams' },
            { key: 'admin', label: 'Admin' },
            { key: 'super', label: 'Owner' },
            { key: 'wizard', label: 'Setup' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setView(item.key)}
            className={`px-3 py-2 ${view === item.key ? 'font-semibold text-amber-500' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Modals & Drawers */}
      <LockedPlayerModal
        videoId={activeVideoId}
        tenantSlug={activeTenantSlug}
        user={user}
        onClose={() => setActiveVideoId(null)}
        onRequireAuth={() => openAuth('viewer')}
        onUserUpdated={(u) => setUser(u)}
        onUnlockedVideo={() => loadStorefront()}
      />

      <WalletDrawer
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        user={user}
        coinConfig={
          activeTenant?.coin_config || {
            dailyLoginReward: 25,
            adTaskReward: 15,
            dailyEarnLimit: 180,
            dailyAdTaskLimit: 6,
            rewardExpiryDays: 45,
            defaultUnlockCoins: 40,
            defaultRequiredAds: 2,
            cooldownSeconds: 10,
          }
        }
        onUserUpdated={(u) => setUser(u)}
        onRequireAuth={() => {
          setWalletOpen(false);
          openAuth('viewer');
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        activeTenantSlug={activeTenantSlug}
        activeTenantName={activeTenant?.name || 'StreamVault'}
        initialMode={authInitialMode}
        onAuthenticated={(u) => {
          setUser(u);
          loadStorefront();
        }}
      />
    </div>
  );
}
