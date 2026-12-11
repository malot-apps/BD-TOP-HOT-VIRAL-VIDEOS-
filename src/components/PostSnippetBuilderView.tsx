import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Copy, Check, BookOpen, Film } from 'lucide-react';
import { generateBloggerPostSnippet } from '../lib/bloggerThemeGenerator';
import type { BloggerPostItem, VideoSource } from '../types';

interface PostSnippetBuilderViewProps {
  onAddPreviewPost: (post: BloggerPostItem) => void;
}

export const PostSnippetBuilderView: React.FC<PostSnippetBuilderViewProps> = ({ onAddPreviewPost }) => {
  const [title, setTitle] = useState('Midnight Rouge: Private Screening Encore');
  const [label, setLabel] = useState('Featured');
  const [posterUrl, setPosterUrl] = useState('/src/assets/images/velvet_premiere_lounge_1797018964724.jpg');
  const [duration, setDuration] = useState('22:15');
  const [summary, setSummary] = useState('Curated after-hours release with multiple HD mirrors. Switch servers below if playback buffers.');
  const [sponsorGate, setSponsorGate] = useState(false);
  const [sources, setSources] = useState<VideoSource[]>([
    {
      label: 'Server 1 · 1080p MP4',
      type: 'mp4',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      embedHtml: '',
    },
    {
      label: 'Server 2 · Backup Mirror',
      type: 'mp4',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      embedHtml: '',
    },
  ]);
  const [copied, setCopied] = useState(false);
  const [addedMsg, setAddedMsg] = useState('');

  const snippetHtml = useMemo(
    () =>
      generateBloggerPostSnippet({
        posterUrl,
        duration,
        summary,
        sponsorGate,
        sources,
      }),
    [posterUrl, duration, summary, sponsorGate, sources]
  );

  function handleCopy() {
    navigator.clipboard.writeText(snippetHtml);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleAddToPreview() {
    const post: BloggerPostItem = {
      id: `custom_${Date.now()}`,
      title: title || 'Custom Video Post',
      url: `#post/custom-${Date.now()}`,
      published: new Date().toISOString().slice(0, 10),
      author: 'Noir Editorial',
      thumbnail: posterUrl || '/src/assets/images/velvet_premiere_lounge_1797018964724.jpg',
      labels: [label || 'Featured'],
      excerpt: summary,
      duration,
      views: 'New',
      sponsorGate,
      sources,
    };
    onAddPreviewPost(post);
    setAddedMsg('Added to Live Storefront preview.');
    setTimeout(() => setAddedMsg(''), 3000);
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Blogger Post Video Builder &amp; Setup Guide</h1>
        <p className="mt-1 text-xs text-stone-500 dark:text-[#A69EA4]">
          Build multi-source MP4, iframe, or custom HTML embed blocks ready to paste into Blogger&apos;s HTML Post Editor — zero backend required.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Builder Form */}
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-7 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-display text-xl font-bold">Post Stream Configuration</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Post Title (for Preview)</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Primary Label (Featured / Trending / Popular)</label>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Poster Image URL</label>
              <input
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Duration</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-stone-500 dark:text-[#A69EA4]">Post Synopsis</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] dark:border-white/10 dark:bg-[#171720]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 dark:text-[#A69EA4]">
                Video Sources (Direct MP4 / Iframe URL / Custom HTML Embed)
              </span>
              <button
                type="button"
                onClick={() =>
                  setSources([...sources, { label: `Server ${sources.length + 1}`, type: 'mp4', url: '', embedHtml: '' }])
                }
                className="flex items-center gap-1 text-xs font-semibold text-[#D4AF37] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Mirror
              </button>
            </div>

            {sources.map((src, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 p-2.5 sm:grid-cols-12 dark:border-white/10 dark:bg-[#171720]/50"
              >
                <input
                  value={src.label}
                  onChange={(e) => {
                    const copy = [...sources];
                    copy[idx].label = e.target.value;
                    setSources(copy);
                  }}
                  placeholder="Server label"
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs sm:col-span-3 dark:border-white/10 dark:bg-[#171720]"
                />
                <select
                  value={src.type}
                  onChange={(e) => {
                    const copy = [...sources];
                    copy[idx].type = e.target.value as 'mp4' | 'iframe' | 'embed';
                    setSources(copy);
                  }}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-white/10 dark:bg-[#171720]"
                >
                  <option value="mp4">Direct MP4</option>
                  <option value="iframe">Iframe URL</option>
                  <option value="embed">Embed Code</option>
                </select>
                {src.type === 'embed' ? (
                  <input
                    value={src.embedHtml}
                    onChange={(e) => {
                      const copy = [...sources];
                      copy[idx].embedHtml = e.target.value;
                      setSources(copy);
                    }}
                    placeholder="<iframe src='...'></iframe>"
                    className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs sm:col-span-6 dark:border-white/10 dark:bg-[#171720]"
                  />
                ) : (
                  <input
                    value={src.url}
                    onChange={(e) => {
                      const copy = [...sources];
                      copy[idx].url = e.target.value;
                      setSources(copy);
                    }}
                    placeholder="https://..."
                    className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs sm:col-span-6 dark:border-white/10 dark:bg-[#171720]"
                  />
                )}
                <button
                  type="button"
                  disabled={sources.length <= 1}
                  onClick={() => setSources(sources.filter((_, i) => i !== idx))}
                  className="flex items-center justify-center rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:text-rose-500 disabled:opacity-40 sm:col-span-1 dark:border-white/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={sponsorGate}
                onChange={(e) => setSponsorGate(e.target.checked)}
              />
              <span>Require Sponsor Direct-Link Click Before Reveal (when enabled in Theme XML)</span>
            </label>

            <button
              type="button"
              onClick={handleAddToPreview}
              className="min-h-[40px] rounded-xl border border-[#D4AF37]/40 bg-[#BE123C] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(190,18,60,0.6)] hover:brightness-110"
            >
              Test in Live Storefront
            </button>
          </div>
          {addedMsg && <p className="text-xs text-emerald-500">{addedMsg}</p>}
        </div>

        {/* Generated Blogger HTML Snippet */}
        <div className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-5 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Paste Into Blogger Post (HTML View)</h2>
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium hover:border-[#D4AF37] dark:border-white/15"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />}
              <span>{copied ? 'Copied' : 'Copy HTML'}</span>
            </button>
          </div>
          <pre className="flex-1 overflow-auto rounded-xl border border-white/10 bg-[#070709] p-4 font-mono text-[11px] leading-relaxed text-[#E9E2DC]">
            {snippetHtml}
          </pre>
        </div>
      </div>

      {/* Blogger Installation Guide */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-[#D4AF37]/15 dark:bg-[#101015]">
        <div className="mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#D4AF37]" />
          <h2 className="font-display text-2xl font-bold">Direct Blogger Installation Guide (Zero Backend)</h2>
        </div>
        <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-stone-600 dark:text-[#C8BCC1]">
          <li>
            <strong>Upload the XML Theme:</strong> Open the <em>Theme XML</em> tab, customize your brand name, crimson/gold colors, 18+ age gate, and Telegram links, then click <strong>Download theme.xml</strong> (or upload <code className="font-mono text-[#D4AF37]">blogger-theme.xml</code> from the project root) in Blogger &rarr; <em>Theme &rarr; Restore</em>.
          </li>
          <li>
            <strong>Customize Colors Anytime:</strong> In Blogger &rarr; <em>Theme &rarr; Customize</em>, tweak Crimson Accent, Champagne Gold, Matte Black, and Surface variables visually.
          </li>
          <li>
            <strong>Configure Ad Placements:</strong> In Blogger &rarr; <em>Layout</em>, edit <strong>Top Leaderboard Ad</strong>, <strong>In-Feed Ad Slot</strong>, <strong>Below Player Ad</strong>, or <strong>ad-slot-social-bar</strong> to paste your Adsterra, Monetag, or custom ad scripts.
          </li>
          <li>
            <strong>Publish Multi-Source Video Posts:</strong> Switch Blogger&apos;s Post Editor to <em>HTML View</em>, paste the generated snippet, add labels like <code className="font-mono text-[#D4AF37]">Trending</code>, <code className="font-mono text-[#D4AF37]">Featured</code>, or <code className="font-mono text-[#D4AF37]">Popular</code>, and click <strong>Publish</strong>.
          </li>
        </ol>
      </div>
    </div>
  );
};
