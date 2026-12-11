import React, { useEffect, useState } from 'react';
import {
  Play,
  Server,
  ExternalLink,
  X,
  AlertCircle,
  Clock,
  RotateCcw,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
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
  const [playerState, setPlayerState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retryToken, setRetryToken] = useState(0);

  const requiresGate = Boolean(
    post?.sponsorGate && settings.sponsorGateEnabled && settings.sponsorDirectUrl.trim().length > 0
  );

  useEffect(() => {
    setActiveSourceIdx(0);
    setPlaybackNotice('');
    setCountdown(null);
    setGateRevealed(!requiresGate);
    setPlayerState('loading');
    setRetryToken((r) => r + 1);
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

  function selectSource(idx: number) {
    setActiveSourceIdx(idx);
    setPlaybackNotice('');
    setPlayerState(sources[idx]?.type === 'embed' ? 'ready' : 'loading');
    setRetryToken((r) => r + 1);
  }

  function handleRetry() {
    setPlaybackNotice('');
    setPlayerState(activeSource?.type === 'embed' ? 'ready' : 'loading');
    setRetryToken((r) => r + 1);
  }

  function handleSourceError() {
    if (activeSourceIdx + 1 < sources.length) {
      const nextIdx = activeSourceIdx + 1;
      setActiveSourceIdx(nextIdx);
      setPlayerState(sources[nextIdx]?.type === 'embed' ? 'ready' : 'loading');
      setPlaybackNotice(`Primary mirror unavailable. Switched automatically to ${sources[nextIdx].label}.`);
    } else {
      setPlayerState('error');
      setPlaybackNotice('Unable to load the selected stream mirror. Retry or choose another server below.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040306]/90 p-3 backdrop-blur-md sm:p-5">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-[#D4AF37]/30 bg-white text-stone-900 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95),0_0_55px_-20px_rgba(190,18,60,0.45)] dark:bg-[#0D0C12] dark:text-[#F6F2EE]">
        {/* Luxury Cinema Header */}
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-6 dark:border-[#D4AF37]/15">
          <div className="min-w-0">
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
              {post.labels[0] || 'Exclusive'} · {post.duration} · {post.published}
            </div>
            <h2 className="mt-0.5 truncate font-display text-xl font-bold sm:text-2xl">{post.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 text-stone-500 transition-colors hover:border-[#D4AF37] hover:text-stone-900 dark:border-white/15 dark:text-[#CFC3C8] dark:hover:text-white"
            aria-label="Close video player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Theater Stage */}
        <div className="relative aspect-video w-full bg-[#040306]">
          {!gateRevealed ? (
            <>
              <img
                src={post.thumbnail}
                alt={post.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#2B0713]/85 via-[#09070B]/90 to-[#040306]/95" />
              <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center text-[#FAF6F2]">
                <span className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.15em] text-[#E5C158]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>VIP Sponsor Unlock</span>
                </span>
                <h3 className="font-display text-2xl font-bold sm:text-3xl">Unlock Full Stream</h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#D4C8CD] sm:text-sm">
                  Open the sponsor link below and wait {settings.sponsorWaitSeconds} seconds to reveal the private stream player.
                </p>

                <a
                  href={settings.sponsorDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (countdown === null) setCountdown(settings.sponsorWaitSeconds);
                  }}
                  style={{ backgroundColor: settings.accentColor }}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/45 px-6 py-2.5 text-xs font-semibold text-white shadow-[0_12px_28px_-8px_rgba(190,18,60,0.7)] transition-all hover:brightness-110"
                >
                  <span>{settings.sponsorButtonLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#E5C158]" />
                </a>

                {countdown !== null && (
                  <div className="mt-3 flex items-center gap-1.5 font-mono text-xs text-[#E5C158]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Revealing stream in {countdown}s...</span>
                  </div>
                )}
              </div>
            </>
          ) : activeSource ? (
            <>
              {activeSource.type === 'mp4' ? (
                <video
                  key={`${activeSource.url}-${retryToken}`}
                  src={activeSource.url}
                  poster={post.thumbnail}
                  controls
                  playsInline
                  autoPlay
                  onLoadStart={() => setPlayerState('loading')}
                  onWaiting={() => setPlayerState('loading')}
                  onLoadedData={() => setPlayerState('ready')}
                  onCanPlay={() => setPlayerState('ready')}
                  onPlaying={() => setPlayerState('ready')}
                  onError={handleSourceError}
                  className="h-full w-full bg-black object-contain"
                />
              ) : activeSource.type === 'iframe' ? (
                <iframe
                  key={`${activeSource.url}-${retryToken}`}
                  src={activeSource.url}
                  title={post.title}
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allowFullScreen
                  onLoad={() => setPlayerState('ready')}
                  onError={handleSourceError}
                  className="h-full w-full border-0"
                />
              ) : (
                <div
                  key={`embed-${activeSourceIdx}-${retryToken}`}
                  className="flex h-full w-full items-center justify-center bg-black"
                  dangerouslySetInnerHTML={{ __html: activeSource.embedHtml }}
                />
              )}

              {/* Loading Overlay */}
              {playerState === 'loading' && (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#070709]/80 text-[#F6F2EE] backdrop-blur-sm">
                  <Loader2 className="h-8 w-8 animate-spin text-[#E5C158]" />
                  <span className="font-mono text-xs uppercase tracking-widest text-[#D5C9CE]">
                    Buffering {activeSource.label}...
                  </span>
                </div>
              )}

              {/* Error & Retry Overlay */}
              {playerState === 'error' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#070709]/92 p-6 text-center text-[#F6F2EE]">
                  <AlertCircle className="h-9 w-9 text-[#E11D48]" />
                  <h4 className="font-display text-2xl font-bold">Playback Interrupted</h4>
                  <p className="max-w-sm text-xs leading-relaxed text-[#CFC3C8]">
                    This video mirror did not respond. Retry the connection or switch to another server below.
                  </p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    style={{ backgroundColor: settings.accentColor }}
                    className="mt-1 inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4AF37]/40 px-5 py-2 text-xs font-semibold text-white transition-all hover:brightness-110"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry Server</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#A69EA4]">
              No valid video sources configured for this post.
            </div>
          )}
        </div>

        {/* Multi-Server Switcher & Metadata */}
        <div className="space-y-4 p-5 sm:p-6">
          {playbackNotice && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#3B0A16]/25 px-4 py-2.5 text-xs text-stone-800 dark:text-[#F6E5C4]">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#E5C158]" />
                <span>{playbackNotice}</span>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 font-mono text-[11px] font-semibold text-[#E5C158] hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {gateRevealed && sources.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-3 dark:border-[#D4AF37]/15 dark:bg-[#15131B]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 pr-1 font-mono text-xs font-medium text-stone-500 dark:text-[#E5C158]">
                  <Server className="h-3.5 w-3.5" />
                  <span>Mirrors:</span>
                </span>
                {sources.map((src, idx) => {
                  const active = activeSourceIdx === idx;
                  return (
                    <button
                      key={`${src.label}-${idx}`}
                      type="button"
                      onClick={() => selectSource(idx)}
                      style={
                        active
                          ? {
                              backgroundColor: settings.accentColor,
                              borderColor: settings.goldAccentColor,
                              color: '#FFF9FA',
                            }
                          : undefined
                      }
                      className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'shadow-[0_6px_16px_-6px_rgba(190,18,60,0.65)]'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-[#D4AF37] dark:border-white/10 dark:bg-[#1C1924] dark:text-[#D7CED2]'
                      }`}
                    >
                      <Play className="h-3 w-3" />
                      <span>{src.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleRetry}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-[#D4AF37] dark:border-white/10 dark:text-[#CFC3C8]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reload</span>
              </button>
            </div>
          )}

          <p className="text-sm leading-relaxed text-stone-600 dark:text-[#C8BCC1]">{post.excerpt}</p>

          {settings.belowPlayerAdHtml.trim() && (
            <div className="rounded-xl border border-dashed border-stone-300 p-3 text-center text-xs text-stone-500 dark:border-[#D4AF37]/25 dark:text-[#A69EA4]">
              Below-Player Ad Slot Active ({settings.belowPlayerAdHtml.slice(0, 60)}...)
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
