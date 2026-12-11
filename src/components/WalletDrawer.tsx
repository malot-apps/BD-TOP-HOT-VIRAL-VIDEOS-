import React, { useEffect, useState } from 'react';
import { Coins, Gift, Tv, History, X, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser, CoinConfig, CoinTransaction } from '../types';

interface WalletDrawerProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  coinConfig: CoinConfig;
  onUserUpdated: (user: AuthUser) => void;
  onRequireAuth: () => void;
}

export const WalletDrawer: React.FC<WalletDrawerProps> = ({
  open,
  onClose,
  user,
  coinConfig,
  onUserUpdated,
  onRequireAuth,
}) => {
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    apiFetch<{ user: AuthUser; transactions: CoinTransaction[] }>('/api/v1/wallet/history')
      .then((res) => {
        setTransactions(res.transactions);
        onUserUpdated(res.user);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, user?.id]);

  if (!open) return null;

  async function handleClaimDailyLogin() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setMessage('');
    try {
      const res = await apiFetch<{ awarded: number; user: AuthUser }>('/api/v1/wallet/daily-login', {
        method: 'POST',
      });
      onUserUpdated(res.user);
      setMessage(`Claimed +${res.awarded} coins for today's login.`);
      const hist = await apiFetch<{ transactions: CoinTransaction[] }>('/api/v1/wallet/history');
      setTransactions(hist.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#121824] dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-amber-500" />
            <h2 className="font-display text-base font-semibold">Coin Wallet &amp; Rewards</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close wallet drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {!user ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Sign in or register a viewer account to track your coin balance, daily rewards, and unlocked videos.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Sign In / Create Account
              </button>
            </div>
          ) : (
            <>
              {/* Balance Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <span className="text-xs text-slate-500 dark:text-slate-400">Available Balance</span>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-3xl font-bold tabular-nums text-amber-500">
                    {user.coin_balance.toLocaleString()}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Daily: {user.daily_earned_coins} / {coinConfig.dailyEarnLimit}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Rewards expire {coinConfig.rewardExpiryDays} days after issuance. Daily ad tasks: {user.daily_ad_tasks_done} / {coinConfig.dailyAdTaskLimit}.
                </p>
              </div>

              {message && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              {/* Daily Tasks */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Daily Earning Tasks</h3>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <Gift className="h-4 w-4 text-amber-500" />
                    <div>
                      <div className="text-sm font-medium">Daily Login Bonus</div>
                      <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        +{coinConfig.dailyLoginReward} Coins
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClaimDailyLogin}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    Claim
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <Tv className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <div>
                      <div className="text-sm font-medium">Rewarded Ad Tasks</div>
                      <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        +{coinConfig.adTaskReward} Coins per S2S verified ad
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {user.daily_ad_tasks_done}/{coinConfig.dailyAdTaskLimit}
                  </span>
                </div>
              </div>

              {/* Ledger */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-500" />
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Transaction Ledger</h3>
                </div>
                {loading ? (
                  <p className="text-xs text-slate-500">Loading transactions...</p>
                ) : transactions.length === 0 ? (
                  <p className="text-xs text-slate-500">No coin transactions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                        <div className="min-w-0 pr-3">
                          <div className="truncate font-medium">{tx.description}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tx.type} · {new Date(tx.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <div className={tx.amount >= 0 ? 'font-semibold text-emerald-500' : 'font-semibold text-amber-500'}>
                            {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                          </div>
                          <div className="text-[11px] text-slate-500">Bal {tx.balance_after}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
