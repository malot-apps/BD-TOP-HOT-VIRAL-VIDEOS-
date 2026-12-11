import React, { useEffect, useState } from 'react';
import { DEFAULT_THEME_SETTINGS, generateStandaloneBloggerXml } from './lib/bloggerThemeGenerator';
import { SAMPLE_BLOGGER_POSTS } from './data/sampleBloggerPosts';
import type { BloggerPostItem, BloggerThemeSettings } from './types';
import { StorefrontView } from './components/StorefrontView';
import { ThemeCustomizerView } from './components/ThemeCustomizerView';
import { PostSnippetBuilderView } from './components/PostSnippetBuilderView';
import { VideoPlayerModal } from './components/VideoPlayerModal';

type AppTab = 'preview' | 'xml' | 'builder';

export default function App() {
  const [tab, setTab] = useState<AppTab>('preview');
  const [settings, setSettings] = useState<BloggerThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [theme, setTheme] = useState<'dark' | 'light'>(DEFAULT_THEME_SETTINGS.defaultTheme);
  const [posts, setPosts] = useState<BloggerPostItem[]>(SAMPLE_BLOGGER_POSTS);
  const [activePost, setActivePost] = useState<BloggerPostItem | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  function handleDownloadXml() {
    const xml = generateStandaloneBloggerXml(settings);
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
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

  return (
    <div className="min-h-screen bg-slate-50 pb-16 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 md:pb-0">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0B0F17]/95">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#preview"
            onClick={(e) => {
              e.preventDefault();
              setTab('preview');
            }}
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {settings.siteName || 'StreamVault'}
          </a>

          {/* Zone 2: Clean Single-Line Links */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {(
              [
                { key: 'preview', label: 'Live Preview' },
                { key: 'xml', label: 'Theme XML' },
                { key: 'builder', label: 'Post Builder' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                style={tab === item.key ? { borderColor: settings.accentColor } : undefined}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  tab === item.key
                    ? 'text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
              className="whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90"
            >
              Download XML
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

      <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {settings.siteName} · Standalone Blogger XML Streaming Theme · Zero Backend Required
      </footer>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-slate-200 bg-white text-xs font-medium md:hidden dark:border-slate-800 dark:bg-[#0B0F17]">
        {(
          [
            { key: 'preview', label: 'Preview' },
            { key: 'xml', label: 'Theme XML' },
            { key: 'builder', label: 'Post Builder' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            style={tab === item.key ? { color: settings.accentColor } : undefined}
            className={`px-3 py-2 ${tab === item.key ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <VideoPlayerModal
        post={activePost}
        settings={settings}
        onClose={() => setActivePost(null)}
      />
    </div>
  );
}
