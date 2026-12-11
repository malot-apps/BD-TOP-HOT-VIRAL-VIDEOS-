import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Key, ShieldCheck, Activity, Plus, UserPlus, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser, TenantSummary } from '../types';

interface SuperAdminViewProps {
  user: AuthUser | null;
  onRequireBootstrapOrLogin: () => void;
  onOpenTenantInAdmin: (tenantId: string) => void;
  onRefreshTenants: () => void;
}

interface SuperOverviewResponse {
  counts: {
    totalTenants: number;
    activeLicenses: number;
    trialTenants: number;
    totalUsers: number;
    totalVideos: number;
    totalTransactions: number;
    totalVerifiedAds: number;
  };
  tenants: TenantSummary[];
  platformSettings: {
    platformName?: string;
    defaultTrialDays?: number;
    allowPublicRegistration?: boolean;
    maintenanceMode?: boolean;
  };
  auditLogs: Array<{
    id: string;
    tenant_id: string | null;
    actor_email: string;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }>;
  systemHealth: {
    sqliteWalMode: boolean;
    uptimeSeconds: number;
    memoryMb: number;
  };
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  user,
  onRequireBootstrapOrLogin,
  onOpenTenantInAdmin,
  onRefreshTenants,
}) => {
  const [data, setData] = useState<SuperOverviewResponse | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create Tenant Form
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newPlan, setNewPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');
  const [newBloggerUrl, setNewBloggerUrl] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');

  // Provision Admin on Existing Tenant
  const [adminModalTenantId, setAdminModalTenantId] = useState<string | null>(null);
  const [subAdminEmail, setSubAdminEmail] = useState('');
  const [subAdminPass, setSubAdminPass] = useState('');

  const loadOverview = useCallback(async () => {
    if (user?.role !== 'super_admin') return;
    setError('');
    try {
      const res = await apiFetch<SuperOverviewResponse>('/api/v1/super/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load super admin console');
    }
  }, [user?.role]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (user?.role !== 'super_admin') {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#121824]">
          <ShieldCheck className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-4 font-display text-xl font-semibold">Central Owner / Super Admin Console</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Claim the first-run Super Admin workspace or sign in as the Platform Owner to manage commercial customer tenants, license keys, plans, and platform health.
          </p>
          <button
            type="button"
            onClick={onRequireBootstrapOrLogin}
            className="mt-6 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            Claim / Sign In as Super Admin
          </button>
        </div>
      </div>
    );
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ id: string; slug: string; licenseKey: string }>('/api/v1/super/tenants', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          slug: newSlug || undefined,
          plan: newPlan,
          blogger_url: newBloggerUrl,
          adminEmail: newAdminEmail || undefined,
          adminPassword: newAdminPass || undefined,
        }),
      });
      setNewName('');
      setNewSlug('');
      setNewBloggerUrl('');
      setNewAdminEmail('');
      setNewAdminPass('');
      setFeedback(`Created customer tenant "${res.slug}" with license ${res.licenseKey}.`);
      await loadOverview();
      onRefreshTenants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create tenant');
    }
  }

  async function handleUpdateLicense(
    tenant: TenantSummary,
    patch: { plan?: string; license_status?: string; regenerateKey?: boolean; features?: TenantSummary['features'] }
  ) {
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ license_key: string }>(`/api/v1/super/tenants/${encodeURIComponent(tenant.id)}/license`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setFeedback(`Updated license for ${tenant.name} (${res.license_key}).`);
      await loadOverview();
      onRefreshTenants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'License update failed');
    }
  }

  async function handleCreateSubAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!adminModalTenantId) return;
    setError('');
    try {
      const res = await apiFetch<{ email: string }>(
        `/api/v1/super/tenants/${encodeURIComponent(adminModalTenantId)}/admins`,
        {
          method: 'POST',
          body: JSON.stringify({ email: subAdminEmail, password: subAdminPass }),
        }
      );
      setFeedback(`Provisioned Customer Admin login: ${res.email}`);
      setAdminModalTenantId(null);
      setSubAdminEmail('');
      setSubAdminPass('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to provision customer admin');
    }
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Multi-Customer Platform Control</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Isolate customer tenants, issue or revoke commercial licenses, configure feature flags, and monitor system health.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium dark:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {[
              { label: 'Customer Tenants', val: data.counts.totalTenants, sub: `${data.counts.activeLicenses} active` },
              { label: 'Trial Accounts', val: data.counts.trialTenants, sub: '14-day default' },
              { label: 'Total Accounts', val: data.counts.totalUsers, sub: `${data.counts.totalVideos} videos` },
              { label: 'Coin Ledger Entries', val: data.counts.totalTransactions, sub: `${data.counts.totalVerifiedAds} S2S ads` },
              {
                label: 'Engine Health',
                val: `${data.systemHealth.memoryMb} MB`,
                sub: `SQLite WAL · ${data.systemHealth.uptimeSeconds}s up`,
              },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121824]"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{k.val}</div>
                <div className="mt-1 font-mono text-[11px] text-slate-500">{k.sub}</div>
              </div>
            ))}
          </div>

          {/* Create New Commercial Customer */}
          <form
            onSubmit={handleCreateTenant}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
          >
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">Provision New Customer Tenant &amp; License</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Customer Brand Name"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="Slug (auto if blank)"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={newPlan}
                onChange={(e) => setNewPlan(e.target.value as 'starter' | 'pro' | 'enterprise')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="starter">Starter Plan ($29/mo)</option>
                <option value="pro">Pro Plan ($79/mo)</option>
                <option value="enterprise">Enterprise Plan ($199/mo)</option>
              </select>
              <input
                value={newBloggerUrl}
                onChange={(e) => setNewBloggerUrl(e.target.value)}
                placeholder="Blogger URL (https://site.blogspot.com)"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Initial Customer Admin Email (optional)"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="password"
                minLength={6}
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="Admin Password (min 6 chars)"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Customer &amp; Issue License</span>
            </button>
          </form>

          {/* Customer License Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
            <h2 className="mb-3 font-display text-base font-semibold">Customer Tenants &amp; License Control</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-y border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4">Customer</th>
                    <th className="py-2.5 pr-4">License Key</th>
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Features</th>
                    <th className="py-2.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {data.tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold">{t.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">{t.slug}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px]">
                        <div>{t.license_key}</div>
                        <button
                          type="button"
                          onClick={() => handleUpdateLicense(t, { regenerateKey: true })}
                          className="text-amber-500 hover:underline"
                        >
                          Rotate Key
                        </button>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={t.plan}
                          onChange={(e) => handleUpdateLicense(t, { plan: e.target.value })}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="starter">Starter</option>
                          <option value="pro">Pro</option>
                          <option value="enterprise">Enterprise</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={t.license_status}
                          onChange={(e) => handleUpdateLicense(t, { license_status: e.target.value })}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="active">Active</option>
                          <option value="trial">Trial</option>
                          <option value="expired">Expired</option>
                          <option value="revoked">Revoked</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {(
                            [
                              { key: 'multiNetworkAds', label: 'Multi-Ad' },
                              { key: 'telegramMiniApp', label: 'TMA' },
                              { key: 'automationEngine', label: 'Auto' },
                            ] as const
                          ).map((f) => (
                            <label key={f.key} className="flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={Boolean(t.features[f.key])}
                                onChange={(e) =>
                                  handleUpdateLicense(t, {
                                    features: { ...t.features, [f.key]: e.target.checked },
                                  })
                                }
                              />
                              {f.label}
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAdminModalTenantId(t.id)}
                            className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs hover:border-amber-500 dark:border-slate-700"
                          >
                            <UserPlus className="h-3 w-3" /> Add Admin
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenTenantInAdmin(t.id)}
                            className="rounded bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                          >
                            Open Console
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Admin Modal */}
          {adminModalTenantId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
              <form
                onSubmit={handleCreateSubAdmin}
                className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]"
              >
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-amber-500" />
                  <h3 className="font-display text-base font-semibold">Create Tenant Customer Admin</h3>
                </div>
                <input
                  type="email"
                  required
                  value={subAdminEmail}
                  onChange={(e) => setSubAdminEmail(e.target.value)}
                  placeholder="admin@customer-domain.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={subAdminPass}
                  onChange={(e) => setSubAdminPass(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAdminModalTenantId(null)}
                    className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950"
                  >
                    Create Admin
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Global Platform Audit Logs */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121824]">
            <div className="mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">Platform-Wide Security &amp; Audit Logs</h2>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-200 text-xs dark:divide-slate-800">
              {data.auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <span className="font-mono font-semibold">{log.action}</span>
                    <span className="ml-2 text-slate-500">by {log.actor_email}</span>
                    {log.tenant_id && <span className="ml-2 font-mono text-slate-400">({log.tenant_id})</span>}
                  </div>
                  <span className="font-mono tabular-nums text-slate-500">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
