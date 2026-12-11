import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Copy, Check, BookOpen, Film } from 'lucide-react';
import { generateBloggerPostSnippet } from '../lib/bloggerThemeGenerator';
import type { BloggerPostItem, VideoSource } from '../types';

interface PostSnippetBuilderViewProps {
  onAddPreviewPost: (post: BloggerPostItem) => void;
}

export const PostSnippetBuilderView: React.FC<PostSnippetBuilderViewProps> = ({ onAddPreviewPost }) => {
  const [title, setTitle] = useState('Studio Session: Analog Mastering Workflow');
  const [label, setLabel] = useState('Featured');
  const [posterUrl, setPosterUrl] = useState('/src/assets/images/video_sound_design_1797015441138.jpg');
  const [duration, setDuration] = useState('12:30');
  const [summary, setSummary] = useState('Recorded live on 16mm and 24-track tape. Switch between servers below if playback buffers.');
  const [sponsorGate, setSponsorGate] = useState(false);
  const [sources, setSources] = useState<VideoSource[]>([
    {
      label: 'Server 1 · MP4',
      type: 'mp4',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      embedHtml: '',
    },
    {
      label: 'Server 2 · Mirror',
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
      author: 'Blogger Author',
      thumbnail: posterUrl || '/src/assets/images/hero_cinema_atelier_1797015440503.jpg',
      labels: [label || 'Video'],
      excerpt: summary,
      duration,
      sponsorGate,
      sources,
    };
    onAddPreviewPost(post);
    setAddedMsg('Added to Live Preview storefront.');
    setTimeout(() => setAddedMsg(''), 3000);
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Blogger Post Video Builder &amp; Installation Guide</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Build multi-source video blocks to paste directly into Blogger&apos;s HTML Post Editor — zero external CMS or backend needed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Builder Form */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#121824]">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-amber-500" />
            <h2 className="font-display text-base font-semibold">Post Video Configuration</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-500">Post Title (for Preview)</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Blogger Label</label>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Poster Image URL</label>
              <input
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-500">Duration</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-500">Post Description</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Video Sources (Direct MP4 / Iframe Embed / Custom HTML)</span>
              <button
                type="button"
                onClick={() =>
                  setSources([...sources, { label: `Server ${sources.length + 1}`, type: 'mp4', url: '', embedHtml: '' }])
                }
                className="flex items-center gap-1 text-xs font-medium text-amber-500 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Source
              </button>
            </div>

            {sources.map((src, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-2.5 sm:grid-cols-12 dark:border-slate-800">
                <input
                  value={src.label}
                  onChange={(e) => {
                    const copy = [...sources];
                    copy[idx].label = e.target.value;
                    setSources(copy);
                  }}
                  placeholder="Server label"
                  className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs sm:col-span-3 dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={src.type}
                  onChange={(e) => {
                    const copy = [...sources];
                    copy[idx].type = e.target.value as 'mp4' | 'iframe' | 'embed';
                    setSources(copy);
                  }}
                  className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-slate-700 dark:bg-slate-900"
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
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs sm:col-span-6 dark:border-slate-700 dark:bg-slate-900"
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
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs sm:col-span-6 dark:border-slate-700 dark:bg-slate-900"
                  />
                )}
                <button
                  type="button"
                  disabled={sources.length <= 1}
                  onClick={() => setSources(sources.filter((_, i) => i !== idx))}
                  className="flex items-center justify-center rounded border border-slate-200 p-1.5 text-slate-500 hover:text-red-500 disabled:opacity-40 sm:col-span-1 dark:border-slate-700"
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
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Test in Live Preview
            </button>
          </div>
          {addedMsg && <p className="text-xs text-emerald-500">{addedMsg}</p>}
        </div>

        {/* Generated Blogger HTML Snippet */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#121824]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Paste Into Blogger Post (HTML View)</h2>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:border-amber-500 dark:border-slate-700"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy HTML'}</span>
            </button>
          </div>
          <pre className="flex-1 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
            {snippetHtml}
          </pre>
        </div>
      </div>

      {/* Blogger Installation Guide */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121824]">
        <div className="mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-500" />
          <h2 className="font-display text-lg font-semibold">Direct Blogger Installation Instructions (Zero Backend)</h2>
        </div>
        <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <li>
            <strong>Upload the XML Theme:</strong> Open the <em>Theme XML</em> tab, customize your site title, accent color, and Telegram links, then click <strong>Download theme.xml</strong> (or use <code className="font-mono">blogger-theme.xml</code> from the project root). In Blogger Dashboard, go to <em>Theme &rarr; Restore &rarr; Upload</em>.
          </li>
          <li>
            <strong>Customize Colors Anytime:</strong> In Blogger Dashboard &rarr; <em>Theme &rarr; Customize</em>, adjust the <em>Accent Color</em>, <em>Dark/Light Background</em>, and <em>Surface</em> variables visually without editing code.
          </li>
          <li>
            <strong>Add Ad Network Codes:</strong> In Blogger Dashboard &rarr; <em>Layout</em>, open <strong>Top Leaderboard Ad</strong>, <strong>In-Feed Ad Slot</strong>, <strong>Below Player Ad</strong>, or <strong>ad-slot-social-bar</strong> and paste your AdSense, Adsterra, or Monetag HTML/JS tags.
          </li>
          <li>
            <strong>Publish Video Posts:</strong> In Blogger Post Editor, switch to <em>HTML View</em>, paste the snippet generated above (or upload a post thumbnail + add labels like <code className="font-mono">Featured</code>), and click <strong>Publish</strong>. The homepage Hero Slider, Category Filter Bar, Search, and Related Videos update automatically from your Blogger feed.
          </li>
        </ol>
      </div>
    </div>
  );
};
