import crypto from 'node:crypto';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : EPHEMERAL_SESSION_SECRET;
}

export function generateId(prefix = ''): string {
  const id = crypto.randomBytes(8).toString('hex');
  return prefix ? `${prefix}_${id}` : id;
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(token)
    .digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signPostback(secret: string, subid: string, txId: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${subid}:${txId}`)
    .digest('hex');
}

export function verifyPostbackSignature(
  secret: string,
  subid: string,
  txId: string,
  providedSig: string
): boolean {
  if (!secret || !subid || !txId || !providedSig) return false;
  const expected = signPostback(secret, subid, txId);
  return timingSafeEqualStr(expected, providedSig.trim().toLowerCase());
}

export interface TelegramAuthResult {
  valid: boolean;
  reason?: string;
  user?: {
    id: string;
    username: string;
    first_name: string;
    last_name?: string;
  };
}

export function verifyTelegramInitData(initData: string, botToken: string): TelegramAuthResult {
  if (!initData || !botToken) {
    return { valid: false, reason: 'Missing initData or botToken' };
  }
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  const authDateStr = params.get('auth_date');
  if (!hash || !authDateStr) {
    return { valid: false, reason: 'Missing hash or auth_date in Telegram initData' };
  }
  const authDate = Number(authDateStr);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || nowSec - authDate > 86400 || authDate - nowSec > 300) {
    return { valid: false, reason: 'Telegram auth_date expired or invalid' };
  }

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') {
      pairs.push(`${key}=${value}`);
    }
  });
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (!timingSafeEqualStr(computedHash, hash.toLowerCase())) {
    return { valid: false, reason: 'Telegram HMAC signature mismatch' };
  }

  const userRaw = params.get('user');
  if (!userRaw) {
    return { valid: false, reason: 'Missing user payload in Telegram initData' };
  }
  try {
    const parsed = JSON.parse(userRaw) as {
      id?: number | string;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
    if (!parsed.id) {
      return { valid: false, reason: 'Invalid Telegram user ID' };
    }
    return {
      valid: true,
      user: {
        id: String(parsed.id),
        username: parsed.username || `tg_${parsed.id}`,
        first_name: parsed.first_name || 'Telegram User',
        last_name: parsed.last_name,
      },
    };
  } catch {
    return { valid: false, reason: 'Malformed Telegram user JSON' };
  }
}

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

export function isPrivateHostname(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  return PRIVATE_IP_PATTERNS.some((re) => re.test(clean));
}

export function validatePublicHttpUrl(rawUrl: string, allowRelativeLocalAsset = false): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (allowRelativeLocalAsset && trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isPrivateHostname(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const APPROVED_EMBED_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
  'vimeo.com',
  'www.dailymotion.com',
  'geo.dailymotion.com',
  'iframe.mediadelivery.net',
  'videodelivery.net',
  'customer-m033z5x00ks6nunl.cloudflarestream.com',
  'streamable.com',
  'drive.google.com',
  'commondatastorage.googleapis.com',
  'interactive-examples.mdn.mozilla.net',
];

export function isApprovedEmbedHost(rawUrl: string): boolean {
  const valid = validatePublicHttpUrl(rawUrl, false);
  if (!valid) return false;
  try {
    const parsed = new URL(valid);
    const host = parsed.hostname.toLowerCase();
    return APPROVED_EMBED_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeEmbedHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  let clean = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, 'blocked:')
    .replace(/data\s*:text\/html/gi, 'blocked:');

  // Enforce sandbox on iframes if missing
  clean = clean.replace(/<iframe\b([^>]*)>/gi, (_match, attrs: string) => {
    const hasSandbox = /\bsandbox\s*=/i.test(attrs);
    const extra = hasSandbox
      ? ''
      : ' sandbox="allow-scripts allow-same-origin allow-presentation" referrerpolicy="no-referrer"';
    return `<iframe${attrs}${extra}>`;
  });
  return clean.trim();
}

// Simple sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => ts > windowStart);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

export function hashIp(ip: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(ip || 'unknown')
    .digest('hex')
    .slice(0, 16);
}
