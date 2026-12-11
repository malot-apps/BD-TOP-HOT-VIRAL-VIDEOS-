import React, { useEffect, useState } from 'react';
import { ShieldCheck, KeyRound, UserPlus, LogIn, X } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  activeTenantSlug: string;
  activeTenantName: string;
  onAuthenticated: (user: AuthUser) => void;
  initialMode?: 'viewer' | 'admin' | 'bootstrap';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  activeTenantSlug,
  activeTenantName,
  onAuthenticated,
  initialMode = 'viewer',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'admin' | 'bootstrap' | 'passcode'>('login');
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [adminScope, setAdminScope] = useState<'super_admin' | 'tenant'>('super_admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    apiFetch<{ needsBootstrap: boolean; hasEnvPasscode: boolean }>('/api/v1/auth/bootstrap-status')
      .then((st) => {
        setNeedsBootstrap(st.needsBootstrap);
        setHasEnvPasscode(st.hasEnvPasscode);
        if (initialMode === 'bootstrap' && st.needsBootstrap) {
          setMode('bootstrap');
        } else if (initialMode === 'admin') {
          setMode(st.needsBootstrap ? 'bootstrap' : st.hasEnvPasscode ? 'passcode' : 'admin');
        } else {
          setMode('login');
        }
      })
      .catch(() => {});
  }, [open, initialMode]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'bootstrap') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/v1/auth/bootstrap', {
          method: 'POST',
          body: JSON.stringify({ email, password, name }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (mode === 'passcode') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/v1/auth/passcode-login', {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (mode === 'register') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ tenantSlug: activeTenantSlug, email, password, name }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (mode === 'admin') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            tenantSlug: adminScope === 'tenant' ? activeTenantSlug : undefined,
            roleScope: adminScope,
            email,
            password,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ tenantSlug: activeTenantSlug, email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#121824] dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold">
            {mode === 'bootstrap'
              ? 'Claim Super Admin Workspace'
              : mode === 'register'
                ? `Create ${activeTenantName} Account`
                : mode === 'admin' || mode === 'passcode'
                  ? 'Platform & Customer Admin Sign In'
                  : `Sign In to ${activeTenantName}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close authentication modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Viewer Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            New Viewer
          </button>
          {needsBootstrap ? (
            <button
              type="button"
              onClick={() => { setMode('bootstrap'); setError(''); }}
              className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                mode === 'bootstrap' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Claim Owner
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setMode(hasEnvPasscode ? 'passcode' : 'admin'); setError(''); }}
              className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                mode === 'admin' || mode === 'passcode'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Admin Access
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'bootstrap' && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              First-run setup: Create the primary Super Admin account for this workspace. Once claimed, this setup route locks automatically.
            </p>
          )}

          {mode === 'register' && (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              Registering as a viewer on <strong>{activeTenantName}</strong> grants your Day 1 welcome coin reward immediately.
            </p>
          )}

          {mode === 'admin' && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAdminScope('super_admin')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium ${
                  adminScope === 'super_admin'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                }`}
              >
                Super Admin (Owner)
              </button>
              <button
                type="button"
                onClick={() => setAdminScope('tenant')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium ${
                  adminScope === 'tenant'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                }`}
              >
                Customer Admin ({activeTenantSlug})
              </button>
            </div>
          )}

          {mode === 'passcode' ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Server Super Admin Passcode
              </label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter configured SUPER_ADMIN_PASSCODE"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setMode('admin')}
                className="mt-2 text-xs text-amber-600 hover:underline dark:text-amber-400"
              >
                Or sign in with Customer Admin email &amp; password
              </button>
            </div>
          ) : (
            <>
              {(mode === 'register' || mode === 'bootstrap') && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={mode === 'bootstrap' ? 'Platform Owner' : 'Your Name'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Password {mode === 'bootstrap' ? '(min 8 chars)' : '(min 6 chars)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === 'bootstrap' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            {mode === 'bootstrap' && <ShieldCheck className="h-4 w-4" />}
            {mode === 'register' && <UserPlus className="h-4 w-4" />}
            {(mode === 'login' || mode === 'admin') && <LogIn className="h-4 w-4" />}
            {mode === 'passcode' && <KeyRound className="h-4 w-4" />}
            <span>
              {loading
                ? 'Processing...'
                : mode === 'bootstrap'
                  ? 'Claim Super Admin & Enter'
                  : mode === 'register'
                    ? 'Create Account & Claim Bonus'
                    : 'Sign In'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
