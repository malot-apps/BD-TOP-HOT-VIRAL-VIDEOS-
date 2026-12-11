import React, { useEffect, useState } from 'react';
import { Download, Play, Code2, FileCode2 } from 'lucide-react';
import { DEFAULT_THEME_SETTINGS, generateStandaloneBloggerXml } from './lib/bloggerThemeGenerator';
import { SAMPLE_BLOGGER_POSTS } from './data/sampleBloggerPosts';
import type { BloggerPostItem, BloggerThemeSettings } from './types';
import { StorefrontView } from './components/StorefrontView';
import { ThemeCustomizerView } from './components/ThemeCustomizerView';
import { PostSnippetBuilderView } from './components/PostSnippetBuilderView';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { AgeGateModal } from './components/AgeGateModal';

type AppTab = 'preview' | 'xml' | 'builder';

const AGE_CONFIRMED_KEY = 'nv_age_confirmed';

export default function App() {
  const [tab, setTab] = useState<AppTab>('preview');
  const [settings, setSettings] = useState<BloggerThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [theme, setTheme] = useState<'dark' | 'light'>(DEFAULT_THEME_SETTINGS.defaultTheme);
  const [posts, setPosts] = useState<BloggerPostItem[]>(SAMPLE_BLOGGER_POSTS);
  const [activePost, setActivePost] = useState<BloggerPostItem | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AGE_CONFIRMED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  function handleConfirmAge() {
    setAgeConfirmed(true);
    try {
      localStorage.setItem(AGE_CONFIRMED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }

  function handlePreviewAgeGate() {
    setAgeConfirmed(false);
    try {
      localStorage.removeItem(AGE_CONFIRMED_KEY);
    } catch {
      // ignore storage errors
    }
  }

  function handleDownloadXml() {
    const xml = generateStandaloneBloggerXml(settings);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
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

  const showAgeGate = settings.ageGateEnabled && !ageConfirmed && tab === 'preview';

  return (
    <div className="min-h-screen bg-[#FAF7F5] pb-20 text-[#181216] dark:bg-[#070709] dark:text-[#F6F2EE] md:pb-0">
      {/* Subtle Top Atmospheric Burgundy Glow in Dark Mode */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 hidden h-[420px] bg-gradient-to-b from-[#3B0A16]/35 via-[#17050C]/15 to-transparent dark:block" />

      {/* Top Bar Contract: 3 zones, whitespace-nowrap shrink-0 */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF7F5]/90 backdrop-blur-xl dark:border-[#D4AF37]/15 dark:bg-[#070709]/88">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#preview"
            onClick={(e) => {
              e.preventDefault();
              setTab('preview');
            }}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-2xl font-bold tracking-wide text-stone-900 dark:text-[#FAF6F2]"
          >
            <span
              style={{
                background: `linear-gradient(135deg, ${settings.accentColor}, ${settings.goldAccentColor})`,
              }}
              className="h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_12px_rgba(190,18,60,0.8)]"
            />
            <span>{settings.siteName || 'Noir Velvet'}</span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            {(
              [
                { key: 'preview', label: 'Live Storefront' },
                { key: 'xml', label: 'Theme XML' },
                { key: 'builder', label: 'Post Builder' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                style={tab === item.key ? { borderColor: settings.goldAccentColor } : undefined}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1.5 transition-colors ${
                  tab === item.key
                    ? 'font-semibold text-stone-900 dark:text-[#E5C158]'
                    : 'border-transparent text-stone-500 hover:text-stone-900 dark:text-[#A69EA4] dark:hover:text-[#FAF6F2]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadXml}
              style={{ backgroundColor: settings.accentColor }}
              className="flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(190,18,60,0.65)] transition-all hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5 text-[#E5C158]" />
              <span>Download XML</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {tab === 'preview' && (
          <StorefrontView
            settings={settings}
            posts={posts}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenPost={(p) => setActivePost(p)}
            onOpenXmlTab={() => setTab('xml')}
            onPreviewAgeGate={handlePreviewAgeGate}
          />
        )}

        {tab === 'xml' && (
          <ThemeCustomizerView
            settings={settings}
            onChange={(next) => {
              setSettings(next);
              setTheme(next.defaultTheme);
            }}
            onImportFeedPosts={(imported) => {
              setPosts(imported);
              setTab('preview');
            }}
          />
        )}

        {tab === 'builder' && (
          <PostSnippetBuilderView
            onAddPreviewPost={(post) => {
              setPosts((prev) => [post, ...prev]);
              setTab('preview');
            }}
          />
        )}
      </main>

      <footer className="mt-14 border-t border-stone-200 py-7 text-center text-xs text-stone-500 dark:border-[#D4AF37]/15 dark:text-[#A69EA4]">
        {settings.siteName} · {settings.customFooterText} · Zero Backend Required
      </footer>

      {/* Luxury Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-stone-200 bg-[#FAF7F5]/95 text-xs font-medium backdrop-blur-lg md:hidden dark:border-[#D4AF37]/20 dark:bg-[#09080D]/95">
        {(
          [
            { key: 'preview', label: 'Storefront', Icon: Play },
            { key: 'xml', label: 'Theme XML', Icon: Code2 },
            { key: 'builder', label: 'Post Builder', Icon: FileCode2 },
          ] as const
        ).map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            style={tab === key ? { color: settings.goldAccentColor } : undefined}
            className={`flex min-h-[44px] items-center gap-1.5 px-3 py-2 ${
              tab === key ? 'font-semibold' : 'text-stone-500 dark:text-[#A69EA4]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <AgeGateModal open={showAgeGate} settings={settings} onConfirm={handleConfirmAge} />

      <VideoPlayerModal
        post={activePost}
        settings={settings}
        onClose={() => setActivePost(null)}
      />
    </div>
  );
}
