import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Coins, Tv, Play, CheckCircle2, ExternalLink, Server, X, AlertCircle, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AdProfile, AuthUser, VideoItem, VideoSource } from '../types';

interface LockedPlayerModalProps {
  videoId: string | null;
  tenantSlug: string;
  user: AuthUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onUnlockedVideo: (videoId: string) => void;
}

interface VideoDetailResponse {
  video: VideoItem;
  unlocked: boolean;
  adsCompleted: number;
  adProfile: AdProfile | null;
  sources: VideoSource[];
}

export const LockedPlayerModal: React.FC<LockedPlayerModalProps> = ({
  videoId,
  tenantSlug,
  user,
  onClose,
  onRequireAuth,
  onUserUpdated,
  onUnlockedVideo,
}) => {
  const [detail, setDetail] = useState<VideoDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [activeSourceIdx, setActiveSourceIdx] = useState(0);
  const [pendingSession, setPendingSession] = useState<{
    sessionId: string;
    nonce: string;
    network: string;
    format: string;
    profileName: string;
    launchUrl: string;
    postbackTemplate: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const loadVideoDetail = useCallback(async () => {
    if (!videoId) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<VideoDetailResponse>(
        `/api/v1/public/video/${encodeURIComponent(tenantSlug)}/${encodeURIComponent(videoId)}`
      );
      setDetail(data);
      setActiveSourceIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load video');
    } finally {
      setLoading(false);
    }
  }, [videoId, tenantSlug]);

  useEffect(() => {
    setPendingSession(null);
    setStatusNote('');
    if (videoId) {
      loadVideoDetail();
    } else {
      setDetail(null);
    }
  }, [videoId, user?.id, loadVideoDetail]);

  // Poll pending S2S ad session verification status
  useEffect(() => {
    if (!pendingSession) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await apiFetch<{ status: string }>(`/api/v1/ads/session/${encodeURIComponent(pendingSession.sessionId)}`);
        if (res.status === 'verified' || res.status === 'consumed') {
          window.clearInterval(timer);
          setPendingSession(null);
          setStatusNote('Ad network S2S verification confirmed.');
          await loadVideoDetail();
          if (videoId) onUnlockedVideo(videoId);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [pendingSession, loadVideoDetail, videoId, onUnlockedVideo]);

  if (!videoId) return null;

  async function handleUnlockWithCoins() {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!videoId) return;
    setBusyAction(true);
    setError('');
    setStatusNote('');
    try {
      const res = await apiFetch<{ unlocked: boolean; user: AuthUser }>(
        `/api/v1/videos/${encodeURIComponent(videoId)}/unlock-coins`,
        { method: 'POST' }
      );
      onUserUpdated(res.user);
      setStatusNote('Coins deducted securely. Loading video stream...');
      await loadVideoDetail();
      onUnlockedVideo(videoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Coin unlock failed');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleStartAdSession() {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!videoId) return;
    setBusyAction(true);
    setError('');
    setStatusNote('');
    try {
      const sess = await apiFetch<{
        sessionId: string;
        nonce: string;
        network: string;
        format: string;
        profileName: string;
        launchUrl: string;
        postbackTemplate: string;
      }>('/api/v1/ads/session', {
        method: 'POST',
        body: JSON.stringify({ videoId, purpose: 'video_unlock', device: 'desktop' }),
      });
      setPendingSession(sess);
      setStatusNote(`Ad session ${sess.nonce} created. Waiting for ${sess.network} S2S postback verification.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start ad verification session');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleAdminVerifyS2S() {
    if (!pendingSession) return;
    setBusyAction(true);
    setError('');
    try {
      const res = await apiFetch<{ verified: boolean; unlocked: boolean; adsCompleted: number }>(
        '/api/v1/admin/ads/verify-postback',
        {
          method: 'POST',
          body: JSON.stringify({ sessionId: pendingSession.sessionId }),
        }
      );
      setPendingSession(null);
      setStatusNote(
        res.unlocked
          ? 'All required S2S ad verifications complete. Video unlocked.'
          : `Verified S2S postback (${res.adsCompleted} of ${detail?.video.required_ads ?? 2} completed).`
      );
      await loadVideoDetail();
      if (res.unlocked && videoId) onUnlockedVideo(videoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'S2S postback check failed');
    } finally {
      setBusyAction(false);
    }
  }

  const video = detail?.video;
  const sources = detail?.sources || [];
  const activeSource = sources[activeSourceIdx];
  const isAdmin = user?.role === 'super_admin' || user?.role === 'customer_admin';

  function handleSourceError() {
    if (activeSourceIdx + 1 < sources.length) {
      setActiveSourceIdx((prev) => prev + 1);
      setStatusNote('Primary stream failed. Automatically switched to fallback mirror.');
    } else {
      setError('All configured video sources failed to load.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#121824] dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold">
              {video?.title || 'Loading Stream...'}
            </h2>
            {video && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {video.category} · {video.duration} · {video.views_count.toLocaleString()} views
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Player Stage */}
        <div className="relative aspect-video w-full bg-slate-950">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Checking unlock status...
            </div>
          ) : detail?.unlocked && activeSource ? (
            activeSource.type === 'mp4' ? (
              <video
                key={activeSource.url}
                src={activeSource.url}
                poster={video?.poster_url || video?.thumbnail_url}
                controls
                autoPlay
                onError={handleSourceError}
                className="h-full w-full bg-black object-contain"
              />
            ) : activeSource.type === 'iframe' ? (
              <iframe
                key={activeSource.url}
                src={activeSource.url}
                title={video?.title || 'Video player'}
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
            <>
              {video?.poster_url && (
                <img
                  src={video.poster_url}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/60" />

              <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-slate-100">
                <div className="mb-3 flex items-center gap-2 text-amber-400">
                  <Lock className="h-5 w-5" />
                  <span className="font-display text-base font-semibold">Protected Video Stream</span>
                </div>
                <p className="mb-5 max-w-lg text-center text-xs leading-relaxed text-slate-300">
                  Unlock full playback by completing verified partner ads or redeeming coins from your wallet. Sources remain server-protected until verified.
                </p>

                <div className="grid w-full max-w-2xl grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Method A — Watch Ads */}
                  <div className="flex flex-col justify-between rounded-xl border border-slate-700/80 bg-slate-900/90 p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-amber-400">Method A · Watch Ads</span>
                        <span className="font-mono text-xs tabular-nums text-slate-300">
                          {detail?.adsCompleted ?? 0} of {video?.required_ads ?? 2} Verified
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-amber-500 transition-all"
                          style={{
                            width: `${Math.min(100, (((detail?.adsCompleted ?? 0) / Math.max(1, video?.required_ads ?? 2)) * 100))}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2.5 text-xs text-slate-400">
                        Network: {detail?.adProfile?.name || 'Configured Ad Profile'} ({detail?.adProfile?.network || 'monetag'})
                      </p>
                    </div>

                    <div className="mt-4 space-y-2">
                      {!pendingSession ? (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleStartAdSession}
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
                        >
                          <Tv className="h-3.5 w-3.5" />
                          <span>Start Rewarded Ad ({(detail?.adsCompleted ?? 0) + 1}/{video?.required_ads ?? 2})</span>
                        </button>
                      ) : (
                        <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs">
                          <div className="flex items-center justify-between font-mono text-[11px] text-amber-300">
                            <span>Nonce: {pendingSession.nonce}</span>
                            <RefreshCw className="h-3 w-3 animate-spin" />
                          </div>
                          {pendingSession.launchUrl && (
                            <a
                              href={pendingSession.launchUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                            >
                              <span>Open Partner Ad Offer</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={handleAdminVerifyS2S}
                              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Admin: Dispatch Signed S2S Postback</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Method B — Use Coins */}
                  <div className="flex flex-col justify-between rounded-xl border border-slate-700/80 bg-slate-900/90 p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-200">Method B · Use Coins</span>
                        <span className="font-mono text-xs tabular-nums text-amber-400">
                          {video?.coin_price ?? 0} Coins
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs text-slate-400">
                        {user
                          ? `Your Balance: ${user.coin_balance.toLocaleString()} Coins`
                          : 'Sign in to check your coin balance and unlock instantly.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleUnlockWithCoins}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-amber-500 hover:bg-slate-700 disabled:opacity-60"
                    >
                      <Coins className="h-3.5 w-3.5 text-amber-400" />
                      <span>
                        {user
                          ? `Unlock Now (${video?.coin_price ?? 0} Coins)`
                          : 'Sign In & Unlock With Coins'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer details & Multi-server source switcher */}
        <div className="space-y-3 p-5">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusNote && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusNote}</span>
            </div>
          )}

          {detail?.unlocked && sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Server className="h-3.5 w-3.5" />
                Playback Sources:
              </span>
              {sources.map((src, idx) => (
                <button
                  key={`${src.label}-${idx}`}
                  type="button"
                  onClick={() => setActiveSourceIdx(idx)}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeSourceIdx === idx
                      ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 text-slate-600 hover:border-slate-400 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Play className="h-3 w-3" />
                  <span>{src.label}</span>
                </button>
              ))}
            </div>
          )}

          {video?.description && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {video.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
