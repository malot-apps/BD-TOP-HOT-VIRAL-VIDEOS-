import React, { useEffect, useState } from 'react';
import { Play, Server, ExternalLink, X, AlertCircle, Clock } from 'lucide-react';
import type { BloggerPostItem, BloggerThemeSettings } from '../types';

interface VideoPlayerModalProps {
  post: BloggerPostItem | null;
  settings: BloggerThemeSettings;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ post, settings, onClose }) => {
  const [activeSourceIdx, setActiveSourceIdx] = useState(0);
  const [gateRevealed, setGateRevealed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [playbackNotice, setPlaybackNotice] = useState('');

  const requiresGate = Boolean(
    post?.sponsorGate && settings.sponsorGateEnabled && settings.sponsorDirectUrl.trim().length > 0
  );

  useEffect(() => {
    setActiveSourceIdx(0);
    setPlaybackNotice('');
    setCountdown(null);
    setGateRevealed(!requiresGate);
  }, [post?.id, requiresGate]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      setGateRevealed(true);
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  if (!post) return null;

  const sources = post.sources || [];
  const activeSource = sources[activeSourceIdx];

  function handleSourceError() {
    if (activeSourceIdx + 1 < sources.length) {
      setActiveSourceIdx((i) => i + 1);
      setPlaybackNotice('Primary video source failed. Switched to fallback mirror.');
    } else {
      setPlaybackNotice('Unable to load any configured video source for this post.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#121824] dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold">{post.title}</h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
              {post.labels.join(' · ')} · {post.duration} · {post.published}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close video player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Player Stage */}
        <div className="relative aspect-video w-full bg-slate-950">
          {!gateRevealed ? (
            <>
              <img
                src={post.thumbnail}
                alt={post.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-slate-950/80" />
              <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center text-slate-100">
                <h3 className="font-display text-lg font-semibold">Sponsor Support</h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
                  Open the sponsor link below and wait {settings.sponsorWaitSeconds} seconds to reveal the embedded video player.
                </p>

                <a
                  href={settings.sponsorDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (countdown === null) setCountdown(settings.sponsorWaitSeconds);
                  }}
                  style={{ backgroundColor: settings.accentColor }}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90"
                >
                  <span>{settings.sponsorButtonLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {countdown !== null && (
                  <div className="mt-3 flex items-center gap-1.5 font-mono text-xs text-amber-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Revealing player in {countdown}s...</span>
                  </div>
                )}
              </div>
            </>
          ) : activeSource ? (
            activeSource.type === 'mp4' ? (
              <video
                key={activeSource.url}
                src={activeSource.url}
                poster={post.thumbnail}
                controls
                playsInline
                autoPlay
                onError={handleSourceError}
                className="h-full w-full bg-black object-contain"
              />
            ) : activeSource.type === 'iframe' ? (
              <iframe
                key={activeSource.url}
                src={activeSource.url}
                title={post.title}
                sandbox="allow-scripts allow-same-origin allow-presentation"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center p-4"
                dangerouslySetInnerHTML={{ __html: activeSource.embedHtml }}
              />
            )
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No valid video sources configured for this post.
            </div>
          )}
        </div>

        {/* Multi-Server Switcher & Post Excerpt */}
        <div className="space-y-3 p-5">
          {playbackNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-600 dark:text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{playbackNotice}</span>
            </div>
          )}

          {gateRevealed && sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Server className="h-3.5 w-3.5" />
                Video Sources:
              </span>
              {sources.map((src, idx) => (
                <button
                  key={`${src.label}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveSourceIdx(idx);
                    setPlaybackNotice('');
                  }}
                  style={
                    activeSourceIdx === idx
                      ? { borderColor: settings.accentColor, color: settings.accentColor }
                      : undefined
                  }
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeSourceIdx === idx
                      ? 'bg-amber-500/10'
                      : 'border-slate-200 text-slate-600 hover:border-slate-400 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Play className="h-3 w-3" />
                  <span>{src.label}</span>
                </button>
              ))}
            </div>
          )}

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{post.excerpt}</p>

          {settings.belowPlayerAdHtml.trim() && (
            <div className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700">
              Below-Player Ad Slot Active ({settings.belowPlayerAdHtml.slice(0, 60)}...)
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
