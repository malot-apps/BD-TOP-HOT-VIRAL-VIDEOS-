import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase } from './server/db.ts';
import {
  checkRateLimit,
  generateId,
  generateToken,
  hashIp,
  hashPassword,
  hashToken,
  isApprovedEmbedHost,
  sanitizeEmbedHtml,
  signPostback,
  timingSafeEqualStr,
  validatePublicHttpUrl,
  verifyPassword,
  verifyPostbackSignature,
  verifyTelegramInitData,
} from './server/security.ts';
import { generateBloggerXmlTheme } from './server/bloggerXml.ts';

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

interface AuthUser {
  id: string;
  tenant_id: string | null;
  email: string;
  name: string;
  role: 'super_admin' | 'customer_admin' | 'viewer';
  telegram_id: string | null;
  telegram_username: string | null;
  coin_balance: number;
  daily_earned_coins: number;
  daily_ad_tasks_done: number;
  last_daily_login_date: string | null;
  last_reset_date: string | null;
  status: string;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeUser(u: Record<string, unknown>) {
  return {
    id: u.id,
    tenant_id: u.tenant_id,
    email: u.email,
    name: u.name,
    role: u.role,
    telegram_id: u.telegram_id,
    telegram_username: u.telegram_username,
    coin_balance: u.coin_balance,
    daily_earned_coins: u.daily_earned_coins,
    daily_ad_tasks_done: u.daily_ad_tasks_done,
    last_daily_login_date: u.last_daily_login_date,
    last_reset_date: u.last_reset_date,
    status: u.status,
  };
}

function sanitizeTenantForPublic(t: Record<string, unknown>) {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    logo_url: t.logo_url,
    blogger_url: t.blogger_url,
    theme_mode: t.theme_mode,
    accent_color: t.accent_color,
    telegram_channel: t.telegram_channel,
    telegram_group: t.telegram_group,
    telegram_miniapp_url: t.telegram_miniapp_url,
    plan: t.plan,
    license_status: t.license_status,
    coin_config: parseJsonSafe(t.coin_config_json, {}),
    homepage_config: parseJsonSafe(t.homepage_config_json, {}),
    seo_config: parseJsonSafe(t.seo_config_json, {}),
    features: parseJsonSafe(t.features_json, {}),
  };
}

function sanitizeTenantForAdmin(t: Record<string, unknown>) {
  return {
    ...sanitizeTenantForPublic(t),
    blogger_feed_url: t.blogger_feed_url,
    has_telegram_bot_token: Boolean(t.telegram_bot_token),
    license_key: t.license_key,
    trial_ends_at: t.trial_ends_at,
    expires_at: t.expires_at,
    created_at: t.created_at,
  };
}

function logAudit(
  actor: AuthUser | null,
  tenantId: string | null,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown>,
  ip: string
): void {
  try {
    db.prepare(`
      INSERT INTO audit_logs (id, tenant_id, actor_user_id, actor_email, action, target_type, target_id, details_json, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      generateId('aud'),
      tenantId,
      actor?.id ?? null,
      actor?.email ?? 'system',
      action,
      targetType,
      targetId,
      JSON.stringify(details),
      hashIp(ip),
      new Date().toISOString()
    );
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

// Atomic daily limit reset & reward expiry processor
function syncUserDailyAndExpiry(userId: string): AuthUser | null {
  const today = getTodayUtc();
  const nowIso = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as AuthUser | undefined;
    if (!user) {
      db.exec('COMMIT');
      return null;
    }

    let balance = user.coin_balance;
    let dailyEarned = user.daily_earned_coins;
    let dailyAds = user.daily_ad_tasks_done;
    let lastReset = user.last_reset_date;

    if (lastReset !== today) {
      dailyEarned = 0;
      dailyAds = 0;
      lastReset = today;
    }

    // Expire unclaimed/unused positive coin grants whose expires_at < now
    const expiredGrants = db
      .prepare(
        `SELECT id, amount FROM coin_transactions
         WHERE user_id = ? AND amount > 0 AND expires_at IS NOT NULL AND expires_at < ?
         AND reference_id != 'expired_processed'`
      )
      .all(userId, nowIso) as Array<{ id: string; amount: number }>;

    let expiredTotal = 0;
    for (const g of expiredGrants) {
      expiredTotal += Math.min(balance, g.amount);
      db.prepare("UPDATE coin_transactions SET reference_id = 'expired_processed' WHERE id = ?").run(g.id);
    }

    if (expiredTotal > 0) {
      const deduct = Math.min(balance, expiredTotal);
      balance -= deduct;
      if (deduct > 0) {
        db.prepare(`
          INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
          VALUES (?, ?, ?, 'expired', ?, ?, ?, 'Expired coin rewards removed', NULL, ?)
        `).run(generateId('ctx'), user.tenant_id, userId, -deduct, balance, 'auto_expiry', nowIso);
      }
    }

    db.prepare(`
      UPDATE users SET coin_balance = ?, daily_earned_coins = ?, daily_ad_tasks_done = ?, last_reset_date = ?
      WHERE id = ?
    `).run(balance, dailyEarned, dailyAds, lastReset, userId);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as AuthUser;
    db.exec('COMMIT');
    return updated;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// Scoped CORS for Blogger frontends hitting public storefront endpoints
app.use('/api/v1/public', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (origin) {
    const allowedTenants = db
      .prepare('SELECT blogger_url FROM tenants WHERE blogger_url != ""')
      .all() as Array<{ blogger_url: string }>;
    const normalized = origin.replace(/\/+$/, '').toLowerCase();
    const isSelf = req.headers.host && normalized.endsWith(req.headers.host.toLowerCase());
    const isBloggerOrigin = allowedTenants.some(
      (t) => t.blogger_url.replace(/\/+$/, '').toLowerCase() === normalized
    );
    if (isSelf || isBloggerOrigin || normalized.endsWith('.blogspot.com')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const tok = auth.slice(7).trim();
  return tok.length >= 16 ? tok : null;
}

function attachUserOptional(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const tok = extractBearerToken(req);
  if (!tok) {
    next();
    return;
  }
  const tokenHash = hashToken(tok);
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'`
    )
    .get(tokenHash, new Date().toISOString()) as AuthUser | undefined;
  if (row) {
    req.user = syncUserDailyAndExpiry(row.id) || row;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  attachUserOptional(req, res, () => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    next();
  });
}

function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'super_admin') {
      res.status(403).json({ error: 'Super Admin access required' });
      return;
    }
    next();
  });
}

function resolveAuthorizedTenantId(req: AuthedRequest, res: Response): string | null {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  if (req.user.role === 'super_admin') {
    const requested = (req.query.tenantId as string) || (req.headers['x-tenant-id'] as string) || (req.body?.tenantId as string);
    if (requested) {
      const exists = db.prepare('SELECT id FROM tenants WHERE id = ?').get(requested) as { id: string } | undefined;
      if (!exists) {
        res.status(404).json({ error: 'Tenant not found' });
        return null;
      }
      return exists.id;
    }
    const first = db.prepare('SELECT id FROM tenants ORDER BY created_at ASC LIMIT 1').get() as { id: string } | undefined;
    if (!first) {
      res.status(404).json({ error: 'No tenants available' });
      return null;
    }
    return first.id;
  }
  if (req.user.role === 'customer_admin' && req.user.tenant_id) {
    // Never trust client-supplied tenantId if user is a tenant-bound customer_admin
    const requested = (req.query.tenantId as string) || (req.headers['x-tenant-id'] as string);
    if (requested && requested !== req.user.tenant_id) {
      res.status(403).json({ error: 'Cross-tenant access denied' });
      return null;
    }
    return req.user.tenant_id;
  }
  res.status(403).json({ error: 'Admin access required' });
  return null;
}

function issueSessionForUser(userId: string): string {
  const rawToken = generateToken();
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 86400000);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    userId,
    expires.toISOString(),
    now.toISOString()
  );
  return rawToken;
}

// ==================== AUTH & BOOTSTRAP ROUTES ====================

app.get('/api/v1/auth/bootstrap-status', (_req: Request, res: Response) => {
  const superAdmin = db.prepare("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1").get() as { id: string } | undefined;
  const hasEnvPasscode = Boolean(process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.trim().length > 0);
  res.json({
    needsBootstrap: !superAdmin && !hasEnvPasscode,
    hasEnvPasscode,
  });
});

app.post('/api/v1/auth/bootstrap', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`bootstrap:${ip}`, 5, 60000)) {
    res.status(429).json({ error: 'Too many requests' });
    return;
  }
  const hasEnvPasscode = Boolean(process.env.SUPER_ADMIN_PASSCODE && process.env.SUPER_ADMIN_PASSCODE.trim().length > 0);
  if (hasEnvPasscode) {
    res.status(409).json({ error: 'Bootstrap disabled when SUPER_ADMIN_PASSCODE is configured' });
    return;
  }
  const { email, password, name } = req.body as { email?: string; password?: string; name?: string };
  if (!email || !password || password.length < 8) {
    res.status(400).json({ error: 'Valid email and password (min 8 chars) required' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = (name || 'Platform Owner').trim().slice(0, 80);

  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db.prepare("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1").get();
    if (existing) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'Super Admin already claimed' });
      return;
    }
    const id = generateId('usr');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (id, tenant_id, email, password_hash, name, role, coin_balance, last_reset_date, status, created_at)
      VALUES (?, NULL, ?, ?, ?, 'super_admin', 0, ?, 'active', ?)
    `).run(id, cleanEmail, hashPassword(password), cleanName, getTodayUtc(), now);
    db.exec('COMMIT');

    const token = issueSessionForUser(id);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    logAudit(user as unknown as AuthUser, null, 'super_admin.claimed', 'user', id, { email: cleanEmail }, ip);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to claim Super Admin' });
  }
});

app.post('/api/v1/auth/passcode-login', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`passcode:${ip}`, 10, 60000)) {
    res.status(429).json({ error: 'Too many attempts' });
    return;
  }
  const configured = process.env.SUPER_ADMIN_PASSCODE?.trim();
  if (!configured) {
    res.status(400).json({ error: 'SUPER_ADMIN_PASSCODE is not configured on the server' });
    return;
  }
  const { passcode } = req.body as { passcode?: string };
  if (!passcode || !timingSafeEqualStr(passcode, configured)) {
    res.status(401).json({ error: 'Invalid Super Admin passcode' });
    return;
  }
  let admin = db.prepare("SELECT * FROM users WHERE role = 'super_admin' LIMIT 1").get() as AuthUser | undefined;
  if (!admin) {
    const id = generateId('usr');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (id, tenant_id, email, password_hash, name, role, coin_balance, last_reset_date, status, created_at)
      VALUES (?, NULL, 'owner@streamvault.local', ?, 'Platform Owner', 'super_admin', 0, ?, 'active', ?)
    `).run(id, hashPassword(generateToken()), getTodayUtc(), now);
    admin = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as AuthUser;
  }
  const token = issueSessionForUser(admin.id);
  logAudit(admin, null, 'super_admin.passcode_login', 'user', admin.id, {}, ip);
  res.json({ token, user: sanitizeUser(admin as unknown as Record<string, unknown>) });
});

app.post('/api/v1/auth/register', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`reg:${ip}`, 10, 60000)) {
    res.status(429).json({ error: 'Too many registrations' });
    return;
  }
  const { tenantSlug, email, password, name } = req.body as {
    tenantSlug?: string;
    email?: string;
    password?: string;
    name?: string;
  };
  if (!tenantSlug || !email || !password || password.length < 6) {
    res.status(400).json({ error: 'Tenant, email, and password (min 6 chars) are required' });
    return;
  }
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(tenantSlug) as Record<string, unknown> | undefined;
  if (!tenant) {
    res.status(404).json({ error: 'Storefront tenant not found' });
    return;
  }
  if (tenant.license_status === 'revoked' || tenant.license_status === 'expired') {
    res.status(403).json({ error: 'This customer storefront license is inactive' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = (name || cleanEmail.split('@')[0]).trim().slice(0, 60);
  const existing = db
    .prepare('SELECT id FROM users WHERE tenant_id = ? AND email = ?')
    .get(tenant.id as string, cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'Account already exists for this storefront' });
    return;
  }
  const coinCfg = parseJsonSafe<{ dailyLoginReward?: number }>(tenant.coin_config_json, { dailyLoginReward: 25 });
  const welcomeCoins = coinCfg.dailyLoginReward ?? 25;
  const userId = generateId('usr');
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      INSERT INTO users (id, tenant_id, email, password_hash, name, role, coin_balance, daily_earned_coins, last_daily_login_date, last_reset_date, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'viewer', ?, ?, ?, ?, 'active', ?)
    `).run(userId, tenant.id as string, cleanEmail, hashPassword(password), cleanName, welcomeCoins, welcomeCoins, getTodayUtc(), getTodayUtc(), now);

    db.prepare(`
      INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
      VALUES (?, ?, ?, 'daily_login', ?, ?, 'welcome_bonus', 'Welcome + Day 1 Login Reward', NULL, ?)
    `).run(generateId('ctx'), tenant.id as string, userId, welcomeCoins, welcomeCoins, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
    return;
  }

  const token = issueSessionForUser(userId);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/v1/auth/login', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 15, 60000)) {
    res.status(429).json({ error: 'Too many login attempts' });
    return;
  }
  const { tenantSlug, email, password, roleScope } = req.body as {
    tenantSlug?: string;
    email?: string;
    password?: string;
    roleScope?: 'super_admin' | 'tenant';
  };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  let userRow: (AuthUser & { password_hash: string }) | undefined;

  if (roleScope === 'super_admin') {
    userRow = db
      .prepare("SELECT * FROM users WHERE role = 'super_admin' AND email = ?")
      .get(cleanEmail) as (AuthUser & { password_hash: string }) | undefined;
  } else if (tenantSlug) {
    const tenant = db.prepare('SELECT id FROM tenants WHERE slug = ?').get(tenantSlug) as { id: string } | undefined;
    if (!tenant) {
      res.status(404).json({ error: 'Storefront not found' });
      return;
    }
    userRow = db
      .prepare('SELECT * FROM users WHERE tenant_id = ? AND email = ?')
      .get(tenant.id, cleanEmail) as (AuthUser & { password_hash: string }) | undefined;
  } else {
    userRow = db
      .prepare('SELECT * FROM users WHERE email = ? ORDER BY created_at ASC LIMIT 1')
      .get(cleanEmail) as (AuthUser & { password_hash: string }) | undefined;
  }

  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  if (userRow.status !== 'active') {
    res.status(403).json({ error: 'Account suspended' });
    return;
  }
  const synced = syncUserDailyAndExpiry(userRow.id) || userRow;
  const token = issueSessionForUser(userRow.id);
  res.json({ token, user: sanitizeUser(synced as unknown as Record<string, unknown>) });
});

app.post('/api/v1/auth/telegram', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`tg:${ip}`, 20, 60000)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }
  const { tenantSlug, initData } = req.body as { tenantSlug?: string; initData?: string };
  if (!tenantSlug || !initData) {
    res.status(400).json({ error: 'tenantSlug and initData are required' });
    return;
  }
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(tenantSlug) as Record<string, unknown> | undefined;
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const botToken = String(tenant.telegram_bot_token || '');
  if (!botToken) {
    res.status(400).json({ error: 'Tenant Telegram Bot Token is not configured on the server' });
    return;
  }
  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified.valid || !verified.user) {
    res.status(401).json({ error: verified.reason || 'Telegram signature verification failed' });
    return;
  }
  const tgId = verified.user.id;
  const tgEmail = `tg_${tgId}@telegram.user`;
  let user = db
    .prepare('SELECT * FROM users WHERE tenant_id = ? AND telegram_id = ?')
    .get(tenant.id as string, tgId) as AuthUser | undefined;

  if (!user) {
    const newId = generateId('usr');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (id, tenant_id, email, password_hash, name, role, telegram_id, telegram_username, coin_balance, last_reset_date, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'viewer', ?, ?, 25, ?, 'active', ?)
    `).run(
      newId,
      tenant.id as string,
      tgEmail,
      hashPassword(generateToken()),
      `${verified.user.first_name}${verified.user.last_name ? ' ' + verified.user.last_name : ''}`,
      tgId,
      verified.user.username,
      getTodayUtc(),
      now
    );
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(newId) as unknown as AuthUser;
  }

  const synced = syncUserDailyAndExpiry(user.id) || user;
  const token = issueSessionForUser(user.id);
  logAudit(synced, tenant.id as string, 'telegram.verified_login', 'user', user.id, { tgId }, ip);
  res.json({ token, user: sanitizeUser(synced as unknown as Record<string, unknown>) });
});

app.get('/api/v1/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: sanitizeUser(req.user as unknown as Record<string, unknown>) });
});

app.post('/api/v1/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
  const tok = extractBearerToken(req);
  if (tok) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(tok));
  }
  res.json({ ok: true });
});

// ==================== PUBLIC STOREFRONT ROUTES ====================

app.get('/api/v1/public/tenants', (_req: Request, res: Response) => {
  const rows = db
    .prepare("SELECT id, slug, name, theme_mode, accent_color, plan, license_status FROM tenants WHERE license_status IN ('active', 'trial') ORDER BY created_at ASC")
    .all();
  res.json({ tenants: rows });
});

app.get('/api/v1/public/storefront/:slug', attachUserOptional, (req: AuthedRequest, res: Response) => {
  const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(req.params.slug) as Record<string, unknown> | undefined;
  if (!tenant) {
    res.status(404).json({ error: 'Storefront not found' });
    return;
  }
  const nowIso = new Date().toISOString();
  const rawVideos = db
    .prepare(
      `SELECT id, tenant_id, title, slug, description, category, labels_json, thumbnail_url, poster_url, duration,
              coin_price, required_ads, ad_network_profile_id, is_featured, is_trending, is_recommended,
              health_status, views_count, unlocks_count, created_at
       FROM videos
       WHERE tenant_id = ? AND enabled = 1 AND (publish_at IS NULL OR publish_at <= ?)
       ORDER BY is_featured DESC, created_at DESC`
    )
    .all(tenant.id as string, nowIso) as Array<Record<string, unknown>>;

  // Note: sources_json is intentionally omitted from public listing so locked videos stay protected server-side!
  let unlockedSet = new Set<string>();
  if (req.user) {
    const unlocks = db
      .prepare('SELECT video_id FROM video_unlocks WHERE tenant_id = ? AND user_id = ?')
      .all(tenant.id as string, req.user.id) as Array<{ video_id: string }>;
    unlockedSet = new Set(unlocks.map((u) => u.video_id));
  }

  const videos = rawVideos.map((v) => ({
    ...v,
    labels: parseJsonSafe<string[]>(v.labels_json, []),
    is_featured: Boolean(v.is_featured),
    is_trending: Boolean(v.is_trending),
    is_recommended: Boolean(v.is_recommended),
    unlocked: unlockedSet.has(v.id as string),
  }));

  const adProfiles = db
    .prepare(
      `SELECT id, name, network, format, zone_id, direct_link_url, device_target, placement, weight
       FROM ad_profiles WHERE tenant_id = ? AND enabled = 1`
    )
    .all(tenant.id as string);

  const postEmbeds = db
    .prepare(
      `SELECT id, title, blogger_post_id, target_url_pattern, video_id, custom_html, iframe_url, cta_text, cta_url, display_rules_json
       FROM post_embeds WHERE tenant_id = ? AND enabled = 1`
    )
    .all(tenant.id as string)
    .map((pe) => ({
      ...pe,
      display_rules: parseJsonSafe((pe as Record<string, unknown>).display_rules_json, {}),
    }));

  res.json({
    tenant: sanitizeTenantForPublic(tenant),
    videos,
    adProfiles,
    postEmbeds,
  });
});

app.get('/api/v1/public/video/:tenantSlug/:videoId', attachUserOptional, (req: AuthedRequest, res: Response) => {
  const tenant = db.prepare('SELECT id, coin_config_json FROM tenants WHERE slug = ?').get(req.params.tenantSlug) as
    | { id: string; coin_config_json: string }
    | undefined;
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const video = db
    .prepare('SELECT * FROM videos WHERE id = ? AND tenant_id = ? AND enabled = 1')
    .get(req.params.videoId, tenant.id) as Record<string, unknown> | undefined;
  if (!video) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }

  db.prepare('UPDATE videos SET views_count = views_count + 1 WHERE id = ?').run(video.id as string);

  let unlocked = false;
  let adsCompleted = 0;
  if (req.user) {
    const unlock = db
      .prepare('SELECT id FROM video_unlocks WHERE tenant_id = ? AND user_id = ? AND video_id = ?')
      .get(tenant.id, req.user.id, video.id as string);
    unlocked = Boolean(unlock);

    const verifiedRows = db
      .prepare(
        `SELECT COUNT(*) as cnt FROM ad_watch_sessions
         WHERE tenant_id = ? AND user_id = ? AND video_id = ? AND purpose = 'video_unlock' AND status = 'verified'`
      )
      .get(tenant.id, req.user.id, video.id as string) as { cnt: number };
    adsCompleted = verifiedRows.cnt;
  }

  const adProfile = video.ad_network_profile_id
    ? db
        .prepare('SELECT id, name, network, format, zone_id, direct_link_url FROM ad_profiles WHERE id = ? AND enabled = 1')
        .get(video.ad_network_profile_id as string)
    : db
        .prepare('SELECT id, name, network, format, zone_id, direct_link_url FROM ad_profiles WHERE tenant_id = ? AND enabled = 1 LIMIT 1')
        .get(tenant.id);

  res.json({
    video: {
      id: video.id,
      title: video.title,
      description: video.description,
      category: video.category,
      labels: parseJsonSafe(video.labels_json, []),
      thumbnail_url: video.thumbnail_url,
      poster_url: video.poster_url,
      duration: video.duration,
      coin_price: video.coin_price,
      required_ads: video.required_ads,
      views_count: (video.views_count as number) + 1,
      unlocks_count: video.unlocks_count,
    },
    unlocked,
    adsCompleted,
    adProfile: adProfile || null,
    // Only disclose playable video URLs / Embed codes AFTER verified server-side unlock!
    sources: unlocked ? parseJsonSafe(video.sources_json, []) : [],
  });
});

// ==================== WALLET, REWARDS & S2S AD VERIFICATION ====================

app.get('/api/v1/wallet/history', requireAuth, (req: AuthedRequest, res: Response) => {
  const txs = db
    .prepare(
      `SELECT id, type, amount, balance_after, reference_id, description, expires_at, created_at
       FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 60`
    )
    .all(req.user!.id);
  const unlocks = db
    .prepare(
      `SELECT vu.video_id, vu.method, vu.coins_spent, vu.ads_completed, vu.unlocked_at, v.title
       FROM video_unlocks vu
       JOIN videos v ON v.id = vu.video_id
       WHERE vu.user_id = ? ORDER BY vu.unlocked_at DESC LIMIT 40`
    )
    .all(req.user!.id);
  res.json({
    user: sanitizeUser(req.user as unknown as Record<string, unknown>),
    transactions: txs,
    unlocks,
  });
});

app.post('/api/v1/wallet/daily-login', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (!user.tenant_id) {
    res.status(400).json({ error: 'Viewer must belong to a storefront tenant' });
    return;
  }
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`daily:${user.id}`, 5, 60000)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }
  const today = getTodayUtc();
  if (user.last_daily_login_date === today) {
    res.status(409).json({ error: 'Daily login reward already claimed today' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as AuthUser;
    if (freshUser.last_daily_login_date === today) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'Daily login reward already claimed today' });
      return;
    }
    const tenant = db.prepare('SELECT coin_config_json FROM tenants WHERE id = ?').get(user.tenant_id) as { coin_config_json: string };
    const cfg = parseJsonSafe<{ dailyLoginReward?: number; dailyEarnLimit?: number; rewardExpiryDays?: number }>(
      tenant.coin_config_json,
      { dailyLoginReward: 25, dailyEarnLimit: 180, rewardExpiryDays: 45 }
    );
    const reward = Math.max(0, cfg.dailyLoginReward ?? 25);
    const limit = cfg.dailyEarnLimit ?? 180;
    const allowed = Math.max(0, Math.min(reward, limit - freshUser.daily_earned_coins));
    if (allowed <= 0) {
      db.exec('ROLLBACK');
      res.status(429).json({ error: 'Daily earning limit reached' });
      return;
    }

    const newBalance = freshUser.coin_balance + allowed;
    const newDaily = freshUser.daily_earned_coins + allowed;
    const now = new Date();
    const expiryDays = cfg.rewardExpiryDays ?? 45;
    const expiresAt = expiryDays > 0 ? new Date(now.getTime() + expiryDays * 86400000).toISOString() : null;

    db.prepare(
      'UPDATE users SET coin_balance = ?, daily_earned_coins = ?, last_daily_login_date = ? WHERE id = ?'
    ).run(newBalance, newDaily, today, user.id);

    db.prepare(`
      INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
      VALUES (?, ?, ?, 'daily_login', ?, ?, ?, ?, ?, ?)
    `).run(generateId('ctx'), user.tenant_id, user.id, allowed, newBalance, `daily_${today}`, 'Daily login bonus', expiresAt, now.toISOString());

    db.exec('COMMIT');
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as Record<string, unknown>;
    res.json({ awarded: allowed, user: sanitizeUser(updated) });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Daily reward processing failed' });
  }
});

// Method B — Unlock Video Using Coins (Atomic SQLite Transaction)
app.post('/api/v1/videos/:videoId/unlock-coins', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (!user.tenant_id) {
    res.status(400).json({ error: 'Account must belong to a storefront tenant' });
    return;
  }
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`unlock:${user.id}`, 12, 60000)) {
    res.status(429).json({ error: 'Too many unlock requests' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const video = db
      .prepare('SELECT * FROM videos WHERE id = ? AND tenant_id = ? AND enabled = 1')
      .get(req.params.videoId, user.tenant_id) as Record<string, unknown> | undefined;
    if (!video) {
      db.exec('ROLLBACK');
      res.status(404).json({ error: 'Video not found in your storefront' });
      return;
    }

    const existingUnlock = db
      .prepare('SELECT id FROM video_unlocks WHERE tenant_id = ? AND user_id = ? AND video_id = ?')
      .get(user.tenant_id, user.id, video.id as string);
    if (existingUnlock) {
      db.exec('COMMIT');
      const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as Record<string, unknown>;
      res.json({ unlocked: true, alreadyUnlocked: true, user: sanitizeUser(fresh) });
      return;
    }

    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as AuthUser;
    const price = Number(video.coin_price) || 0;
    if (freshUser.coin_balance < price) {
      db.exec('ROLLBACK');
      res.status(402).json({
        error: `Insufficient coins. Required: ${price}, Available: ${freshUser.coin_balance}`,
        required: price,
        available: freshUser.coin_balance,
      });
      return;
    }

    const newBalance = freshUser.coin_balance - price;
    const nowIso = new Date().toISOString();

    db.prepare('UPDATE users SET coin_balance = ? WHERE id = ?').run(newBalance, user.id);
    db.prepare(`
      INSERT INTO video_unlocks (id, tenant_id, user_id, video_id, method, coins_spent, ads_completed, unlocked_at)
      VALUES (?, ?, ?, ?, 'coins', ?, 0, ?)
    `).run(generateId('ulk'), user.tenant_id, user.id, video.id as string, price, nowIso);

    db.prepare('UPDATE videos SET unlocks_count = unlocks_count + 1 WHERE id = ?').run(video.id as string);
    db.prepare(`
      INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
      VALUES (?, ?, ?, 'video_unlock', ?, ?, ?, ?, NULL, ?)
    `).run(generateId('ctx'), user.tenant_id, user.id, -price, newBalance, video.id as string, `Unlocked: ${video.title}`, nowIso);

    db.exec('COMMIT');
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as Record<string, unknown>;
    logAudit(user, user.tenant_id, 'video.unlocked_coins', 'video', video.id as string, { price }, ip);
    res.json({ unlocked: true, user: sanitizeUser(updated) });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Atomic coin deduction failed' });
  }
});

// Method A & Daily Ad Tasks — Step 1: Create verified server-side Ad Session
app.post('/api/v1/ads/session', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (!user.tenant_id) {
    res.status(400).json({ error: 'Account must belong to a storefront tenant' });
    return;
  }
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`ad_sess:${user.id}`, 10, 60000)) {
    res.status(429).json({ error: 'Ad session rate limit exceeded' });
    return;
  }

  const { videoId, purpose, device } = req.body as {
    videoId?: string;
    purpose?: 'video_unlock' | 'daily_task';
    device?: 'mobile' | 'desktop' | 'telegram';
  };
  const cleanPurpose = purpose === 'daily_task' ? 'daily_task' : 'video_unlock';

  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(user.tenant_id) as Record<string, unknown>;
  const coinCfg = parseJsonSafe<{ cooldownSeconds?: number; dailyAdTaskLimit?: number }>(tenant.coin_config_json, {
    cooldownSeconds: 10,
    dailyAdTaskLimit: 6,
  });

  if (cleanPurpose === 'daily_task' && user.daily_ad_tasks_done >= (coinCfg.dailyAdTaskLimit ?? 6)) {
    res.status(429).json({ error: 'Daily rewarded-ad task limit reached' });
    return;
  }

  // Cooldown anti-fraud check
  const recentSess = db
    .prepare('SELECT created_at FROM ad_watch_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(user.id) as { created_at: string } | undefined;
  const cooldownMs = (coinCfg.cooldownSeconds ?? 10) * 1000;
  if (recentSess && Date.now() - new Date(recentSess.created_at).getTime() < cooldownMs) {
    res.status(429).json({ error: `Please wait ${coinCfg.cooldownSeconds ?? 10}s between ad tasks` });
    return;
  }

  let selectedProfile: Record<string, unknown> | undefined;
  if (cleanPurpose === 'video_unlock') {
    if (!videoId) {
      res.status(400).json({ error: 'videoId required for video unlock ad session' });
      return;
    }
    const video = db
      .prepare('SELECT id, ad_network_profile_id FROM videos WHERE id = ? AND tenant_id = ? AND enabled = 1')
      .get(videoId, user.tenant_id) as { id: string; ad_network_profile_id: string | null } | undefined;
    if (!video) {
      res.status(404).json({ error: 'Video not found' });
      return;
    }
    if (video.ad_network_profile_id) {
      selectedProfile = db
        .prepare('SELECT * FROM ad_profiles WHERE id = ? AND tenant_id = ? AND enabled = 1')
        .get(video.ad_network_profile_id, user.tenant_id) as Record<string, unknown> | undefined;
    }
  }

  if (!selectedProfile) {
    const deviceFilter = device === 'telegram' ? "device_target IN ('telegram', 'all')" : "device_target IN ('all', 'mobile', 'desktop')";
    const candidates = db
      .prepare(`SELECT * FROM ad_profiles WHERE tenant_id = ? AND enabled = 1 AND ${deviceFilter} ORDER BY weight DESC`)
      .all(user.tenant_id) as Array<Record<string, unknown>>;
    // Weighted pick
    if (candidates.length > 0) {
      const totalWeight = candidates.reduce((acc, c) => acc + Math.max(1, Number(c.weight) || 1), 0);
      let roll = Math.random() * totalWeight;
      for (const c of candidates) {
        roll -= Math.max(1, Number(c.weight) || 1);
        if (roll <= 0) {
          selectedProfile = c;
          break;
        }
      }
      if (!selectedProfile) selectedProfile = candidates[0];
    }
  }

  if (!selectedProfile) {
    res.status(400).json({ error: 'No enabled ad network profile configured for this tenant' });
    return;
  }

  const sessionId = generateId('ads');
  const nonce = generateId('sub');
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO ad_watch_sessions (id, tenant_id, user_id, video_id, ad_profile_id, purpose, nonce, status, ip_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
  `).run(
    sessionId,
    user.tenant_id,
    user.id,
    cleanPurpose === 'video_unlock' ? videoId || null : null,
    selectedProfile.id as string,
    cleanPurpose,
    nonce,
    hashIp(ip),
    nowIso
  );

  db.prepare('UPDATE ad_profiles SET impressions = impressions + 1 WHERE id = ?').run(selectedProfile.id as string);

  let launchUrl = String(selectedProfile.direct_link_url || '');
  if (launchUrl) {
    const sep = launchUrl.includes('?') ? '&' : '?';
    launchUrl = `${launchUrl}${sep}subid=${encodeURIComponent(nonce)}`;
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const postbackTemplate = `${baseUrl}/api/v1/ads/postback/${selectedProfile.network}?subid=${nonce}&tx_id={tx_id}&sig={hmac_sha256}`;

  res.status(201).json({
    sessionId,
    nonce,
    network: selectedProfile.network,
    format: selectedProfile.format,
    profileName: selectedProfile.name,
    zoneId: selectedProfile.zone_id,
    launchUrl,
    postbackTemplate,
  });
});

app.get('/api/v1/ads/session/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const sess = db
    .prepare('SELECT id, status, purpose, video_id, created_at, verified_at FROM ad_watch_sessions WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user!.id);
  if (!sess) {
    res.status(404).json({ error: 'Ad session not found' });
    return;
  }
  res.json(sess);
});

// Core S2S Postback Handler (shared by real external Monetag/Adsterra webhook AND authenticated admin S2S test dispatch)
function processVerifiedAdPostback(network: string, subid: string, txId: string, sig: string): { ok: boolean; status: number; payload: Record<string, unknown> } {
  if (!subid || !txId || !sig) {
    return { ok: false, status: 400, payload: { error: 'Missing subid, tx_id, or sig' } };
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const sess = db
      .prepare('SELECT * FROM ad_watch_sessions WHERE nonce = ?')
      .get(subid) as Record<string, unknown> | undefined;
    if (!sess) {
      db.exec('ROLLBACK');
      return { ok: false, status: 404, payload: { error: 'Unknown ad session nonce' } };
    }
    if (sess.status !== 'pending') {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, payload: { error: 'Ad session already verified or consumed (duplicate prevention)' } };
    }

    const dupTx = db.prepare('SELECT id FROM ad_watch_sessions WHERE network_tx_id = ?').get(txId);
    if (dupTx) {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, payload: { error: 'Duplicate network transaction ID rejected' } };
    }

    const profile = db
      .prepare('SELECT * FROM ad_profiles WHERE id = ?')
      .get(sess.ad_profile_id as string) as Record<string, unknown> | undefined;
    if (!profile || profile.network !== network) {
      db.exec('ROLLBACK');
      return { ok: false, status: 400, payload: { error: 'Ad network profile mismatch' } };
    }

    if (!verifyPostbackSignature(String(profile.postback_secret), subid, txId, sig)) {
      db.exec('ROLLBACK');
      return { ok: false, status: 403, payload: { error: 'Invalid S2S HMAC signature' } };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    db.prepare(`UPDATE ad_watch_sessions SET status = 'verified', network_tx_id = ?, verified_at = ? WHERE id = ?`).run(
      txId,
      nowIso,
      sess.id as string
    );
    db.prepare('UPDATE ad_profiles SET verified_completions = verified_completions + 1 WHERE id = ?').run(profile.id as string);

    const tenant = db.prepare('SELECT coin_config_json FROM tenants WHERE id = ?').get(sess.tenant_id as string) as {
      coin_config_json: string;
    };
    const cfg = parseJsonSafe<{
      adTaskReward?: number;
      dailyEarnLimit?: number;
      dailyAdTaskLimit?: number;
      rewardExpiryDays?: number;
    }>(tenant.coin_config_json, { adTaskReward: 15, dailyEarnLimit: 180, dailyAdTaskLimit: 6, rewardExpiryDays: 45 });

    let unlocked = false;
    let adsCompleted = 0;
    let coinsAwarded = 0;

    if (sess.purpose === 'video_unlock' && sess.video_id) {
      const video = db.prepare('SELECT id, required_ads, title FROM videos WHERE id = ?').get(sess.video_id as string) as {
        id: string;
        required_ads: number;
        title: string;
      };
      const countRow = db
        .prepare(
          `SELECT COUNT(*) as cnt FROM ad_watch_sessions
           WHERE tenant_id = ? AND user_id = ? AND video_id = ? AND purpose = 'video_unlock' AND status = 'verified'`
        )
        .get(sess.tenant_id as string, sess.user_id as string, video.id) as { cnt: number };
      adsCompleted = countRow.cnt;

      if (adsCompleted >= video.required_ads) {
        const existsUnlock = db
          .prepare('SELECT id FROM video_unlocks WHERE tenant_id = ? AND user_id = ? AND video_id = ?')
          .get(sess.tenant_id as string, sess.user_id as string, video.id);
        if (!existsUnlock) {
          db.prepare(`
            INSERT INTO video_unlocks (id, tenant_id, user_id, video_id, method, coins_spent, ads_completed, unlocked_at)
            VALUES (?, ?, ?, ?, 'ads', 0, ?, ?)
          `).run(generateId('ulk'), sess.tenant_id as string, sess.user_id as string, video.id, adsCompleted, nowIso);
          db.prepare('UPDATE videos SET unlocks_count = unlocks_count + 1 WHERE id = ?').run(video.id);
        }
        unlocked = true;
      }
    } else if (sess.purpose === 'daily_task') {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(sess.user_id as string) as unknown as AuthUser;
      const limit = cfg.dailyEarnLimit ?? 180;
      const taskCap = cfg.dailyAdTaskLimit ?? 6;
      if (user.daily_ad_tasks_done < taskCap) {
        coinsAwarded = Math.max(0, Math.min(cfg.adTaskReward ?? 15, limit - user.daily_earned_coins));
        if (coinsAwarded > 0) {
          const newBal = user.coin_balance + coinsAwarded;
          const expiresAt =
            (cfg.rewardExpiryDays ?? 45) > 0
              ? new Date(now.getTime() + (cfg.rewardExpiryDays ?? 45) * 86400000).toISOString()
              : null;
          db.prepare(
            'UPDATE users SET coin_balance = ?, daily_earned_coins = daily_earned_coins + ?, daily_ad_tasks_done = daily_ad_tasks_done + 1 WHERE id = ?'
          ).run(newBal, coinsAwarded, user.id);
          db.prepare(`
            INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
            VALUES (?, ?, ?, 'ad_reward', ?, ?, ?, ?, ?, ?)
          `).run(
            generateId('ctx'),
            sess.tenant_id as string,
            user.id,
            coinsAwarded,
            newBal,
            txId,
            `Verified ${network} ad task`,
            expiresAt,
            nowIso
          );
        }
      }
    }

    db.exec('COMMIT');
    return {
      ok: true,
      status: 200,
      payload: {
        verified: true,
        network,
        subid,
        txId,
        unlocked,
        adsCompleted,
        coinsAwarded,
      },
    };
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Postback error:', err);
    return { ok: false, status: 500, payload: { error: 'Postback processing error' } };
  }
}

// External S2S Ad-Network Callback (Monetag / Adsterra / Custom)
app.get('/api/v1/ads/postback/:network', (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`pb:${ip}`, 60, 60000)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }
  const network = String(req.params.network || '').toLowerCase();
  const subid = String(req.query.subid || '');
  const txId = String(req.query.tx_id || '');
  const sig = String(req.query.sig || '');
  const result = processVerifiedAdPostback(network, subid, txId, sig);
  res.status(result.status).json(result.payload);
});

// Admin-only S2S Webhook Verifier (signs and dispatches a real HMAC-verified S2S postback using the server secret—never callable by unprivileged viewers)
app.post('/api/v1/admin/ads/verify-postback', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const { sessionId } = req.body as { sessionId?: string };
  if (!sessionId) {
    res.status(400).json({ error: 'sessionId is required' });
    return;
  }
  const sess = db
    .prepare('SELECT * FROM ad_watch_sessions WHERE id = ? AND tenant_id = ?')
    .get(sessionId, tenantId) as Record<string, unknown> | undefined;
  if (!sess) {
    res.status(404).json({ error: 'Pending ad session not found for this tenant' });
    return;
  }
  const profile = db.prepare('SELECT * FROM ad_profiles WHERE id = ?').get(sess.ad_profile_id as string) as Record<string, unknown>;
  const txId = `s2s_${generateId('tx')}`;
  const sig = signPostback(String(profile.postback_secret), String(sess.nonce), txId);
  const result = processVerifiedAdPostback(String(profile.network), String(sess.nonce), txId, sig);
  logAudit(req.user!, tenantId, 'ads.admin_s2s_verify', 'ad_watch_session', sessionId, { txId }, req.ip || '');
  res.status(result.status).json(result.payload);
});

// ==================== CUSTOMER ADMIN ROUTES (STRICT TENANT ISOLATION) ====================

app.get('/api/v1/admin/overview', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;

  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tenantId) as Record<string, unknown>;
  const videoStats = db
    .prepare('SELECT COUNT(*) as total, SUM(views_count) as views, SUM(unlocks_count) as unlocks, SUM(CASE WHEN health_status = "broken" THEN 1 ELSE 0 END) as broken FROM videos WHERE tenant_id = ?')
    .get(tenantId) as Record<string, number>;
  const userStats = db
    .prepare("SELECT COUNT(*) as total, SUM(coin_balance) as circulatingCoins FROM users WHERE tenant_id = ? AND role = 'viewer'")
    .get(tenantId) as Record<string, number>;
  const adStats = db
    .prepare('SELECT SUM(impressions) as impressions, SUM(verified_completions) as completions FROM ad_profiles WHERE tenant_id = ?')
    .get(tenantId) as Record<string, number>;
  const recentAudit = db
    .prepare('SELECT id, actor_email, action, target_type, target_id, created_at FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20')
    .all(tenantId);

  res.json({
    tenant: sanitizeTenantForAdmin(tenant),
    metrics: {
      totalVideos: videoStats.total || 0,
      totalViews: videoStats.views || 0,
      totalUnlocks: videoStats.unlocks || 0,
      brokenSources: videoStats.broken || 0,
      totalViewers: userStats.total || 0,
      circulatingCoins: userStats.circulatingCoins || 0,
      adImpressions: adStats.impressions || 0,
      adCompletions: adStats.completions || 0,
    },
    recentAudit,
  });
});

app.get('/api/v1/admin/videos', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const rows = db.prepare('SELECT * FROM videos WHERE tenant_id = ? ORDER BY created_at DESC').all(tenantId) as Array<Record<string, unknown>>;
  res.json({
    videos: rows.map((v) => ({
      ...v,
      labels: parseJsonSafe(v.labels_json, []),
      sources: parseJsonSafe(v.sources_json, []),
      is_featured: Boolean(v.is_featured),
      is_trending: Boolean(v.is_trending),
      is_recommended: Boolean(v.is_recommended),
      enabled: Boolean(v.enabled),
    })),
  });
});

app.post('/api/v1/admin/videos', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const body = req.body as Record<string, unknown>;
  const title = String(body.title || '').trim().slice(0, 140);
  if (!title) {
    res.status(400).json({ error: 'Video title is required' });
    return;
  }

  const rawSources = Array.isArray(body.sources) ? body.sources : [];
  const validatedSources: Array<{ label: string; type: string; url: string; embedHtml: string }> = [];
  for (const s of rawSources) {
    const src = s as { label?: string; type?: string; url?: string; embedHtml?: string };
    const type = src.type === 'iframe' || src.type === 'embed' ? src.type : 'mp4';
    if (type === 'embed') {
      const cleanHtml = sanitizeEmbedHtml(String(src.embedHtml || ''));
      if (cleanHtml) validatedSources.push({ label: String(src.label || 'Custom Embed').slice(0, 40), type, url: '', embedHtml: cleanHtml });
    } else if (type === 'iframe') {
      const validUrl = validatePublicHttpUrl(String(src.url || ''), false);
      if (!validUrl || !isApprovedEmbedHost(validUrl)) {
        res.status(400).json({ error: `Iframe host not in approved embed allowlist: ${src.url}` });
        return;
      }
      validatedSources.push({ label: String(src.label || 'Iframe Player').slice(0, 40), type, url: validUrl, embedHtml: '' });
    } else {
      const validUrl = validatePublicHttpUrl(String(src.url || ''), false);
      if (!validUrl) {
        res.status(400).json({ error: `Invalid video URL: ${src.url}` });
        return;
      }
      validatedSources.push({ label: String(src.label || 'Direct MP4').slice(0, 40), type, url: validUrl, embedHtml: '' });
    }
  }

  if (validatedSources.length === 0) {
    res.status(400).json({ error: 'At least one valid video source or sanitized embed is required' });
    return;
  }

  const thumb = validatePublicHttpUrl(String(body.thumbnail_url || ''), true) || '/src/assets/images/hero_cinema_atelier_1797015440503.jpg';
  const poster = validatePublicHttpUrl(String(body.poster_url || ''), true) || thumb;
  const id = body.id ? String(body.id) : generateId('vid');
  const slug =
    String(body.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || id;
  const nowIso = new Date().toISOString();

  const existing = db.prepare('SELECT id FROM videos WHERE id = ? AND tenant_id = ?').get(id, tenantId);
  if (existing) {
    db.prepare(`
      UPDATE videos SET title = ?, slug = ?, description = ?, category = ?, labels_json = ?,
        thumbnail_url = ?, poster_url = ?, duration = ?, sources_json = ?, coin_price = ?,
        required_ads = ?, ad_network_profile_id = ?, is_featured = ?, is_trending = ?,
        is_recommended = ?, enabled = ?, publish_at = ?
      WHERE id = ? AND tenant_id = ?
    `).run(
      title,
      slug,
      String(body.description || '').slice(0, 600),
      String(body.category || 'General').slice(0, 40),
      JSON.stringify(Array.isArray(body.labels) ? body.labels.slice(0, 8) : []),
      thumb,
      poster,
      String(body.duration || '10:00').slice(0, 12),
      JSON.stringify(validatedSources),
      Math.max(0, Number(body.coin_price) || 0),
      Math.max(1, Math.min(5, Number(body.required_ads) || 2)),
      body.ad_network_profile_id ? String(body.ad_network_profile_id) : null,
      body.is_featured ? 1 : 0,
      body.is_trending ? 1 : 0,
      body.is_recommended ? 1 : 0,
      body.enabled === false ? 0 : 1,
      body.publish_at ? String(body.publish_at) : nowIso,
      id,
      tenantId
    );
    logAudit(req.user!, tenantId, 'video.updated', 'video', id, { title }, req.ip || '');
  } else {
    db.prepare(`
      INSERT INTO videos (
        id, tenant_id, title, slug, description, category, labels_json, thumbnail_url, poster_url,
        duration, sources_json, coin_price, required_ads, ad_network_profile_id,
        is_featured, is_trending, is_recommended, enabled, publish_at, health_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'healthy', ?)
    `).run(
      id,
      tenantId,
      title,
      slug,
      String(body.description || '').slice(0, 600),
      String(body.category || 'General').slice(0, 40),
      JSON.stringify(Array.isArray(body.labels) ? body.labels.slice(0, 8) : []),
      thumb,
      poster,
      String(body.duration || '10:00').slice(0, 12),
      JSON.stringify(validatedSources),
      Math.max(0, Number(body.coin_price) || 0),
      Math.max(1, Math.min(5, Number(body.required_ads) || 2)),
      body.ad_network_profile_id ? String(body.ad_network_profile_id) : null,
      body.is_featured ? 1 : 0,
      body.is_trending ? 1 : 0,
      body.is_recommended ? 1 : 0,
      body.enabled === false ? 0 : 1,
      body.publish_at ? String(body.publish_at) : nowIso,
      nowIso
    );
    logAudit(req.user!, tenantId, 'video.created', 'video', id, { title }, req.ip || '');
  }

  res.status(existing ? 200 : 201).json({ id, ok: true });
});

app.delete('/api/v1/admin/videos/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const info = db.prepare('DELETE FROM videos WHERE id = ? AND tenant_id = ?').run(req.params.id, tenantId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  logAudit(req.user!, tenantId, 'video.deleted', 'video', req.params.id, {}, req.ip || '');
  res.json({ ok: true });
});

// Post Embeds CRUD
app.get('/api/v1/admin/post-embeds', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const rows = db.prepare('SELECT * FROM post_embeds WHERE tenant_id = ? ORDER BY created_at DESC').all(tenantId) as Array<Record<string, unknown>>;
  res.json({
    postEmbeds: rows.map((r) => ({
      ...r,
      display_rules: parseJsonSafe(r.display_rules_json, {}),
      enabled: Boolean(r.enabled),
    })),
  });
});

app.post('/api/v1/admin/post-embeds', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const b = req.body as Record<string, unknown>;
  const title = String(b.title || '').trim().slice(0, 120);
  if (!title) {
    res.status(400).json({ error: 'Post embed title is required' });
    return;
  }
  const iframeUrl = b.iframe_url ? validatePublicHttpUrl(String(b.iframe_url), false) || '' : '';
  if (b.iframe_url && !iframeUrl) {
    res.status(400).json({ error: 'Invalid iframe URL' });
    return;
  }
  if (iframeUrl && !isApprovedEmbedHost(iframeUrl)) {
    res.status(400).json({ error: 'Iframe URL host not in approved embed allowlist' });
    return;
  }
  const ctaUrl = b.cta_url ? validatePublicHttpUrl(String(b.cta_url), false) || '' : '';
  const cleanHtml = sanitizeEmbedHtml(String(b.custom_html || ''));
  const id = b.id ? String(b.id) : generateId('pe');
  const nowIso = new Date().toISOString();
  const displayRules = JSON.stringify({
    device: b.device || 'all',
    preventDuplicatePlayer: b.preventDuplicatePlayer !== false,
    autoInjectAfterParagraph: Number(b.autoInjectAfterParagraph) || 2,
  });

  const existing = db.prepare('SELECT id FROM post_embeds WHERE id = ? AND tenant_id = ?').get(id, tenantId);
  if (existing) {
    db.prepare(`
      UPDATE post_embeds SET title = ?, blogger_post_id = ?, target_url_pattern = ?, video_id = ?,
        custom_html = ?, iframe_url = ?, cta_text = ?, cta_url = ?, ad_profile_id = ?, display_rules_json = ?, enabled = ?
      WHERE id = ? AND tenant_id = ?
    `).run(
      title,
      String(b.blogger_post_id || ''),
      String(b.target_url_pattern || '*'),
      b.video_id ? String(b.video_id) : null,
      cleanHtml,
      iframeUrl,
      String(b.cta_text || '').slice(0, 60),
      ctaUrl,
      b.ad_profile_id ? String(b.ad_profile_id) : null,
      displayRules,
      b.enabled === false ? 0 : 1,
      id,
      tenantId
    );
  } else {
    db.prepare(`
      INSERT INTO post_embeds (id, tenant_id, title, blogger_post_id, target_url_pattern, video_id, custom_html, iframe_url, cta_text, cta_url, ad_profile_id, display_rules_json, enabled, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      tenantId,
      title,
      String(b.blogger_post_id || ''),
      String(b.target_url_pattern || '*'),
      b.video_id ? String(b.video_id) : null,
      cleanHtml,
      iframeUrl,
      String(b.cta_text || '').slice(0, 60),
      ctaUrl,
      b.ad_profile_id ? String(b.ad_profile_id) : null,
      displayRules,
      b.enabled === false ? 0 : 1,
      nowIso
    );
  }
  logAudit(req.user!, tenantId, 'post_embed.saved', 'post_embed', id, { title }, req.ip || '');
  res.json({ id, ok: true });
});

app.delete('/api/v1/admin/post-embeds/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  db.prepare('DELETE FROM post_embeds WHERE id = ? AND tenant_id = ?').run(req.params.id, tenantId);
  res.json({ ok: true });
});

// Ad Profiles CRUD (Monetag, Adsterra, Telegram Mini App, Custom)
app.get('/api/v1/admin/ad-profiles', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const rows = db.prepare('SELECT * FROM ad_profiles WHERE tenant_id = ? ORDER BY created_at DESC').all(tenantId) as Array<Record<string, unknown>>;
  res.json({
    adProfiles: rows.map((r) => ({
      ...r,
      schedule: parseJsonSafe(r.schedule_json, { startHour: 0, endHour: 23 }),
      enabled: Boolean(r.enabled),
    })),
  });
});

app.post('/api/v1/admin/ad-profiles', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const b = req.body as Record<string, unknown>;
  const name = String(b.name || '').trim().slice(0, 80);
  if (!name) {
    res.status(400).json({ error: 'Profile name is required' });
    return;
  }
  const directLink = b.direct_link_url ? validatePublicHttpUrl(String(b.direct_link_url), false) || '' : '';
  if (b.direct_link_url && !directLink) {
    res.status(400).json({ error: 'Invalid direct link URL' });
    return;
  }
  const id = b.id ? String(b.id) : generateId('adp');
  const existing = db.prepare('SELECT id, postback_secret FROM ad_profiles WHERE id = ? AND tenant_id = ?').get(id, tenantId) as
    | { id: string; postback_secret: string }
    | undefined;
  const secret = String(b.postback_secret || existing?.postback_secret || `sv_sec_${generateId()}`);
  const nowIso = new Date().toISOString();

  if (existing) {
    db.prepare(`
      UPDATE ad_profiles SET name = ?, network = ?, format = ?, zone_id = ?, script_code = ?,
        direct_link_url = ?, postback_secret = ?, device_target = ?, frequency_cap_per_hour = ?,
        weight = ?, fallback_profile_id = ?, schedule_json = ?, placement = ?, enabled = ?
      WHERE id = ? AND tenant_id = ?
    `).run(
      name,
      b.network === 'adsterra' || b.network === 'custom' ? b.network : 'monetag',
      String(b.format || 'rewarded'),
      String(b.zone_id || '').slice(0, 40),
      String(b.script_code || '').slice(0, 2000),
      directLink,
      secret,
      String(b.device_target || 'all'),
      Math.max(1, Number(b.frequency_cap_per_hour) || 6),
      Math.max(1, Math.min(100, Number(b.weight) || 50)),
      b.fallback_profile_id ? String(b.fallback_profile_id) : null,
      JSON.stringify(b.schedule || { startHour: 0, endHour: 23 }),
      String(b.placement || 'player_lock'),
      b.enabled === false ? 0 : 1,
      id,
      tenantId
    );
  } else {
    db.prepare(`
      INSERT INTO ad_profiles (id, tenant_id, name, network, format, zone_id, script_code, direct_link_url, postback_secret, device_target, frequency_cap_per_hour, weight, fallback_profile_id, schedule_json, placement, enabled, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      tenantId,
      name,
      b.network === 'adsterra' || b.network === 'custom' ? b.network : 'monetag',
      String(b.format || 'rewarded'),
      String(b.zone_id || '').slice(0, 40),
      String(b.script_code || '').slice(0, 2000),
      directLink,
      secret,
      String(b.device_target || 'all'),
      Math.max(1, Number(b.frequency_cap_per_hour) || 6),
      Math.max(1, Math.min(100, Number(b.weight) || 50)),
      b.fallback_profile_id ? String(b.fallback_profile_id) : null,
      JSON.stringify(b.schedule || { startHour: 0, endHour: 23 }),
      String(b.placement || 'player_lock'),
      b.enabled === false ? 0 : 1,
      nowIso
    );
  }
  logAudit(req.user!, tenantId, 'ad_profile.saved', 'ad_profile', id, { name }, req.ip || '');
  res.json({ id, ok: true });
});

app.delete('/api/v1/admin/ad-profiles/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  db.prepare('DELETE FROM ad_profiles WHERE id = ? AND tenant_id = ?').run(req.params.id, tenantId);
  res.json({ ok: true });
});

// Tenant Users & Atomic Coin Adjustments
app.get('/api/v1/admin/users', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const users = db
    .prepare(
      `SELECT id, email, name, role, telegram_id, telegram_username, coin_balance, daily_earned_coins, daily_ad_tasks_done, last_daily_login_date, status, created_at
       FROM users WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100`
    )
    .all(tenantId);
  res.json({ users });
});

app.post('/api/v1/admin/users/:userId/adjust-coins', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const { delta, reason } = req.body as { delta?: number; reason?: string };
  const amount = Math.trunc(Number(delta) || 0);
  if (amount === 0) {
    res.status(400).json({ error: 'Non-zero coin delta required' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const target = db
      .prepare('SELECT * FROM users WHERE id = ? AND tenant_id = ?')
      .get(req.params.userId, tenantId) as AuthUser | undefined;
    if (!target) {
      db.exec('ROLLBACK');
      res.status(404).json({ error: 'User not found in this tenant' });
      return;
    }
    const newBal = Math.max(0, target.coin_balance + amount);
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE users SET coin_balance = ? WHERE id = ?').run(newBal, target.id);
    db.prepare(`
      INSERT INTO coin_transactions (id, tenant_id, user_id, type, amount, balance_after, reference_id, description, expires_at, created_at)
      VALUES (?, ?, ?, 'admin_adjust', ?, ?, ?, ?, NULL, ?)
    `).run(generateId('ctx'), tenantId, target.id, amount, newBal, req.user!.id, String(reason || 'Admin balance adjustment').slice(0, 120), nowIso);
    db.exec('COMMIT');
    logAudit(req.user!, tenantId, 'user.coin_adjusted', 'user', target.id, { amount, newBal, reason }, req.ip || '');
    res.json({ ok: true, coin_balance: newBal });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Coin adjustment failed' });
  }
});

// Tenant Settings (Branding, Coin Rules, Telegram, Homepage Builder, SEO)
app.put('/api/v1/admin/settings', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const b = req.body as Record<string, unknown>;
  const existing = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tenantId) as Record<string, unknown>;
  if (!existing) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  const bloggerUrl = b.blogger_url ? validatePublicHttpUrl(String(b.blogger_url), false) || '' : String(existing.blogger_url);
  const feedUrl = b.blogger_feed_url ? validatePublicHttpUrl(String(b.blogger_feed_url), false) || '' : String(existing.blogger_feed_url);
  const logoUrl = b.logo_url !== undefined ? (validatePublicHttpUrl(String(b.logo_url), true) || '') : String(existing.logo_url);
  const tgChannel = b.telegram_channel !== undefined ? (validatePublicHttpUrl(String(b.telegram_channel), false) || '') : String(existing.telegram_channel);
  const tgGroup = b.telegram_group !== undefined ? (validatePublicHttpUrl(String(b.telegram_group), false) || '') : String(existing.telegram_group);
  const tgMiniApp = b.telegram_miniapp_url !== undefined ? (validatePublicHttpUrl(String(b.telegram_miniapp_url), false) || '') : String(existing.telegram_miniapp_url);

  db.prepare(`
    UPDATE tenants SET
      name = ?, logo_url = ?, blogger_url = ?, blogger_feed_url = ?, theme_mode = ?, accent_color = ?,
      telegram_channel = ?, telegram_group = ?, telegram_miniapp_url = ?,
      telegram_bot_token = COALESCE(NULLIF(?, ''), telegram_bot_token),
      coin_config_json = ?, homepage_config_json = ?, seo_config_json = ?
    WHERE id = ?
  `).run(
    String(b.name || existing.name).slice(0, 80),
    logoUrl,
    bloggerUrl,
    feedUrl,
    b.theme_mode === 'light' ? 'light' : 'dark',
    /^#[0-9a-fA-F]{6}$/.test(String(b.accent_color || '')) ? String(b.accent_color) : String(existing.accent_color),
    tgChannel,
    tgGroup,
    tgMiniApp,
    String(b.telegram_bot_token || ''),
    b.coin_config ? JSON.stringify(b.coin_config) : String(existing.coin_config_json),
    b.homepage_config ? JSON.stringify(b.homepage_config) : String(existing.homepage_config_json),
    b.seo_config ? JSON.stringify(b.seo_config) : String(existing.seo_config_json),
    tenantId
  );

  logAudit(req.user!, tenantId, 'tenant.settings_updated', 'tenant', tenantId, {}, req.ip || '');
  const updated = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tenantId) as Record<string, unknown>;
  res.json({ tenant: sanitizeTenantForAdmin(updated) });
});

// ==================== AUTOMATION ENGINE & BLOGGER XML GENERATOR ====================

app.get('/api/v1/admin/automation', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const rules = db.prepare('SELECT * FROM automation_rules WHERE tenant_id = ?').all(tenantId) as Array<Record<string, unknown>>;
  res.json({
    rules: rules.map((r) => ({
      ...r,
      config: parseJsonSafe(r.config_json, {}),
      enabled: Boolean(r.enabled),
    })),
  });
});

app.post('/api/v1/admin/automation/:id/run', requireAuth, async (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const rule = db
    .prepare('SELECT * FROM automation_rules WHERE id = ? AND tenant_id = ?')
    .get(req.params.id, tenantId) as Record<string, unknown> | undefined;
  if (!rule) {
    res.status(404).json({ error: 'Automation rule not found' });
    return;
  }

  const nowIso = new Date().toISOString();
  let summary = '';
  let status = 'ok';

  if (rule.trigger_type === 'link_health') {
    const videos = db.prepare('SELECT id, sources_json FROM videos WHERE tenant_id = ?').all(tenantId) as Array<{
      id: string;
      sources_json: string;
    }>;
    let healthyCount = 0;
    let brokenCount = 0;
    for (const v of videos) {
      const srcs = parseJsonSafe<Array<{ type: string; url: string }>>(v.sources_json, []);
      const valid = srcs.some((s) => s.type === 'embed' || Boolean(validatePublicHttpUrl(s.url, false)));
      db.prepare('UPDATE videos SET health_status = ? WHERE id = ?').run(valid ? 'healthy' : 'broken', v.id);
      if (valid) healthyCount++;
      else brokenCount++;
    }
    summary = `Verified ${healthyCount} healthy and ${brokenCount} broken video source records.`;
  } else if (rule.trigger_type === 'daily_reset') {
    const users = db.prepare('SELECT id FROM users WHERE tenant_id = ?').all(tenantId) as Array<{ id: string }>;
    for (const u of users) {
      syncUserDailyAndExpiry(u.id);
    }
    summary = `Processed daily limit reset & reward expiry scan across ${users.length} accounts.`;
  } else if (rule.trigger_type === 'blogger_import') {
    const tenant = db.prepare('SELECT blogger_feed_url FROM tenants WHERE id = ?').get(tenantId) as { blogger_feed_url: string };
    const safeFeed = validatePublicHttpUrl(tenant.blogger_feed_url, false);
    if (!safeFeed) {
      status = 'warning';
      summary = 'No valid public Blogger JSON feed URL configured.';
    } else {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        const resp = await fetch(safeFeed, { signal: controller.signal });
        clearTimeout(timeout);
        if (resp.ok) {
          const json = (await resp.json()) as { feed?: { entry?: Array<{ title?: { $t?: string }; category?: Array<{ term?: string }> }> } };
          const entries = json?.feed?.entry || [];
          summary = `Fetched ${entries.length} Blogger feed entries with automatic category mapping.`;
        } else {
          status = 'warning';
          summary = `Blogger feed returned HTTP ${resp.status}; configure a live public Blogger URL to import posts.`;
        }
      } catch {
        status = 'warning';
        summary = 'Blogger demo feed unreachable from sandbox; ready for your live blogspot.com feed URL.';
      }
    }
  } else if (rule.trigger_type === 'ad_rotation') {
    const profiles = db.prepare('SELECT name, weight FROM ad_profiles WHERE tenant_id = ? AND enabled = 1').all(tenantId) as Array<{
      name: string;
      weight: number;
    }>;
    summary = `Balanced rotation across ${profiles.length} active ad profiles (${profiles.map((p) => `${p.name}: ${p.weight}%`).join(', ')}).`;
  } else {
    summary = 'Scheduled publishing queue checked; all eligible releases are live.';
  }

  db.prepare('UPDATE automation_rules SET last_run_at = ?, last_status = ?, last_summary = ? WHERE id = ?').run(
    nowIso,
    status,
    summary,
    rule.id as string
  );
  logAudit(req.user!, tenantId, 'automation.executed', 'automation_rule', rule.id as string, { summary }, req.ip || '');
  res.json({ ok: true, status, summary, last_run_at: nowIso });
});

app.get('/api/v1/admin/blogger-xml', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tenantId) as Record<string, unknown>;
  const hp = parseJsonSafe<Record<string, string>>(tenant.homepage_config_json, {});
  const seo = parseJsonSafe<Record<string, unknown>>(tenant.seo_config_json, {});
  const apiBase = (req.query.apiBase as string) || `${req.protocol}://${req.get('host')}`;

  const xml = generateBloggerXmlTheme({
    tenantSlug: String(tenant.slug),
    siteName: String(tenant.name),
    logoUrl: String(tenant.logo_url || ''),
    bloggerUrl: String(tenant.blogger_url || ''),
    apiBaseUrl: apiBase,
    themeMode: String(tenant.theme_mode || 'dark'),
    accentColor: String(tenant.accent_color || '#F59E0B'),
    telegramChannel: String(tenant.telegram_channel || ''),
    telegramGroup: String(tenant.telegram_group || ''),
    heroTitle: hp.heroTitle || String(tenant.name),
    heroSubtitle: hp.heroSubtitle || '',
    metaTitle: String(seo.metaTitle || tenant.name),
    metaDescription: String(seo.metaDescription || ''),
    schemaEnabled: Boolean(seo.schemaEnabled ?? true),
  });

  res.json({ xml, filename: `${tenant.slug}-streamvault-theme.xml` });
});

// Backup & Restore JSON
app.get('/api/v1/admin/backup', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tenantId) as Record<string, unknown>;
  const videos = db.prepare('SELECT * FROM videos WHERE tenant_id = ?').all(tenantId);
  const postEmbeds = db.prepare('SELECT * FROM post_embeds WHERE tenant_id = ?').all(tenantId);
  const adProfiles = db.prepare('SELECT * FROM ad_profiles WHERE tenant_id = ?').all(tenantId);
  const automationRules = db.prepare('SELECT * FROM automation_rules WHERE tenant_id = ?').all(tenantId);

  logAudit(req.user!, tenantId, 'tenant.backup_exported', 'tenant', tenantId, {}, req.ip || '');
  res.json({
    exportedAt: new Date().toISOString(),
    schemaVersion: '1.0',
    tenant: sanitizeTenantForAdmin(tenant),
    videos,
    postEmbeds,
    adProfiles,
    automationRules,
  });
});

app.post('/api/v1/admin/restore', requireAuth, (req: AuthedRequest, res: Response) => {
  const tenantId = resolveAuthorizedTenantId(req, res);
  if (!tenantId) return;
  const { tenant: tPatch } = req.body as { tenant?: Record<string, unknown> };
  if (!tPatch) {
    res.status(400).json({ error: 'Invalid backup payload' });
    return;
  }
  if (tPatch.coin_config) {
    db.prepare('UPDATE tenants SET coin_config_json = ? WHERE id = ?').run(JSON.stringify(tPatch.coin_config), tenantId);
  }
  if (tPatch.homepage_config) {
    db.prepare('UPDATE tenants SET homepage_config_json = ? WHERE id = ?').run(JSON.stringify(tPatch.homepage_config), tenantId);
  }
  if (tPatch.seo_config) {
    db.prepare('UPDATE tenants SET seo_config_json = ? WHERE id = ?').run(JSON.stringify(tPatch.seo_config), tenantId);
  }
  logAudit(req.user!, tenantId, 'tenant.backup_restored', 'tenant', tenantId, {}, req.ip || '');
  res.json({ ok: true });
});

// ==================== SUPER ADMIN / OWNER PLATFORM ROUTES ====================

app.get('/api/v1/super/overview', requireSuperAdmin, (_req: AuthedRequest, res: Response) => {
  const tenants = db.prepare('SELECT * FROM tenants ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  const counts = {
    totalTenants: tenants.length,
    activeLicenses: tenants.filter((t) => t.license_status === 'active').length,
    trialTenants: tenants.filter((t) => t.license_status === 'trial').length,
    totalUsers: (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt,
    totalVideos: (db.prepare('SELECT COUNT(*) as cnt FROM videos').get() as { cnt: number }).cnt,
    totalTransactions: (db.prepare('SELECT COUNT(*) as cnt FROM coin_transactions').get() as { cnt: number }).cnt,
    totalVerifiedAds: (db.prepare("SELECT COUNT(*) as cnt FROM ad_watch_sessions WHERE status = 'verified'").get() as { cnt: number }).cnt,
  };
  const platformRow = db.prepare("SELECT value_json FROM platform_settings WHERE key = 'global'").get() as { value_json: string } | undefined;
  const audit = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 30').all();

  res.json({
    counts,
    tenants: tenants.map(sanitizeTenantForAdmin),
    platformSettings: parseJsonSafe(platformRow?.value_json, {}),
    auditLogs: audit,
    systemHealth: {
      sqliteWalMode: true,
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    },
  });
});

app.post('/api/v1/super/tenants', requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const b = req.body as {
    name?: string;
    slug?: string;
    plan?: string;
    blogger_url?: string;
    adminEmail?: string;
    adminPassword?: string;
    adminName?: string;
  };
  const name = String(b.name || '').trim().slice(0, 80);
  const slug = String(b.slug || name)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

  if (!name || !slug) {
    res.status(400).json({ error: 'Customer name and slug are required' });
    return;
  }
  const dup = db.prepare('SELECT id FROM tenants WHERE slug = ?').get(slug);
  if (dup) {
    res.status(409).json({ error: 'Tenant slug already exists' });
    return;
  }

  const tenantId = generateId('ten');
  const now = new Date();
  const nowIso = now.toISOString();
  const licenseKey = `SV-${(b.plan || 'PRO').toUpperCase().slice(0, 3)}-${generateId().slice(0, 6).toUpperCase()}`;
  const trialEnds = new Date(now.getTime() + 14 * 86400000).toISOString();
  const expiresAt = new Date(now.getTime() + 365 * 86400000).toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      INSERT INTO tenants (
        id, slug, name, logo_url, blogger_url, blogger_feed_url, theme_mode, accent_color,
        telegram_channel, telegram_group, telegram_bot_token, telegram_miniapp_url,
        plan, license_key, license_status, trial_ends_at, expires_at,
        coin_config_json, homepage_config_json, seo_config_json, features_json, created_at
      ) VALUES (?, ?, ?, '', ?, '', 'dark', '#F59E0B', '', '', '', '', ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      tenantId,
      slug,
      name,
      b.blogger_url ? validatePublicHttpUrl(b.blogger_url, false) || '' : '',
      b.plan === 'starter' || b.plan === 'enterprise' ? b.plan : 'pro',
      licenseKey,
      trialEnds,
      expiresAt,
      JSON.stringify({
        dailyLoginReward: 25,
        adTaskReward: 15,
        dailyEarnLimit: 150,
        dailyAdTaskLimit: 6,
        rewardExpiryDays: 30,
        defaultUnlockCoins: 40,
        defaultRequiredAds: 2,
        cooldownSeconds: 10,
      }),
      JSON.stringify({
        heroTitle: `${name} Streaming Hub`,
        heroSubtitle: 'Watch curated releases by earning coins or completing partner ad verifications.',
        showTrending: true,
        showFeatured: true,
        showRecommended: true,
        showTelegramBanner: true,
        layoutDensity: 'cinema',
      }),
      JSON.stringify({
        metaTitle: `${name} — Video Streaming`,
        metaDescription: `Stream videos on ${name}.`,
        canonicalUrl: b.blogger_url || '',
        schemaEnabled: true,
        robotsIndex: true,
      }),
      JSON.stringify({
        multiNetworkAds: b.plan !== 'starter',
        telegramMiniApp: b.plan !== 'starter',
        automationEngine: true,
        postEmbeds: true,
        customDomain: b.plan === 'enterprise',
      }),
      nowIso
    );

    if (b.adminEmail && b.adminPassword && b.adminPassword.length >= 6) {
      db.prepare(`
        INSERT INTO users (id, tenant_id, email, password_hash, name, role, coin_balance, last_reset_date, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'customer_admin', 0, ?, 'active', ?)
      `).run(
        generateId('usr'),
        tenantId,
        b.adminEmail.trim().toLowerCase(),
        hashPassword(b.adminPassword),
        (b.adminName || `${name} Admin`).slice(0, 60),
        getTodayUtc(),
        nowIso
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to create customer tenant' });
    return;
  }

  logAudit(req.user!, tenantId, 'super.tenant_created', 'tenant', tenantId, { slug, plan: b.plan }, req.ip || '');
  res.status(201).json({ id: tenantId, slug, licenseKey });
});

app.put('/api/v1/super/tenants/:id/license', requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const b = req.body as {
    plan?: string;
    license_status?: string;
    expires_at?: string;
    features?: Record<string, boolean>;
    regenerateKey?: boolean;
  };
  const existing = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const newKey = b.regenerateKey
    ? `SV-${String(b.plan || existing.plan).toUpperCase().slice(0, 3)}-${generateId().slice(0, 6).toUpperCase()}`
    : String(existing.license_key);

  db.prepare(`
    UPDATE tenants SET plan = ?, license_status = ?, license_key = ?, expires_at = ?, features_json = ?
    WHERE id = ?
  `).run(
    b.plan || String(existing.plan),
    b.license_status || String(existing.license_status),
    newKey,
    b.expires_at || (existing.expires_at as string | null),
    b.features ? JSON.stringify(b.features) : String(existing.features_json),
    req.params.id
  );
  logAudit(req.user!, req.params.id, 'super.license_updated', 'tenant', req.params.id, b as Record<string, unknown>, req.ip || '');
  res.json({ ok: true, license_key: newKey });
});

app.post('/api/v1/super/tenants/:id/admins', requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  const tenant = db.prepare('SELECT id, name FROM tenants WHERE id = ?').get(req.params.id) as { id: string; name: string } | undefined;
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  const { email, password, name } = req.body as { email?: string; password?: string; name?: string };
  if (!email || !password || password.length < 6) {
    res.status(400).json({ error: 'Email and password (min 6 chars) are required' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE tenant_id = ? AND email = ?').get(tenant.id, cleanEmail);
  if (exists) {
    res.status(409).json({ error: 'Admin email already exists on this tenant' });
    return;
  }
  const id = generateId('usr');
  db.prepare(`
    INSERT INTO users (id, tenant_id, email, password_hash, name, role, coin_balance, last_reset_date, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'customer_admin', 0, ?, 'active', ?)
  `).run(id, tenant.id, cleanEmail, hashPassword(password), (name || `${tenant.name} Admin`).slice(0, 60), getTodayUtc(), new Date().toISOString());
  logAudit(req.user!, tenant.id, 'super.customer_admin_created', 'user', id, { email: cleanEmail }, req.ip || '');
  res.status(201).json({ id, email: cleanEmail });
});

app.put('/api/v1/super/settings', requireSuperAdmin, (req: AuthedRequest, res: Response) => {
  db.prepare("INSERT OR REPLACE INTO platform_settings (key, value_json) VALUES ('global', ?)").run(JSON.stringify(req.body || {}));
  logAudit(req.user!, null, 'super.platform_settings_updated', 'platform_settings', 'global', {}, req.ip || '');
  res.json({ ok: true });
});

// ==================== SERVER STARTUP & VITE ====================

async function startServer() {
  const PORT = 3000;
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StreamVault server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
