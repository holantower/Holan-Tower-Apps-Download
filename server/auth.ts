import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { dbExecute } from './db.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function normalizeEnvSecret(raw?: string): string {
  const cleaned = (raw || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  return cleaned.replace(/^(['"])(.*)\1$/, '$2').trim();
}

export function hasEnvPasscode(): boolean {
  return getEnvPasscode().length > 0;
}

function getEnvPasscode(): string {
  return (
    normalizeEnvSecret(process.env.ADMIN_PASSCODE) ||
    normalizeEnvSecret(process.env.ADMIN_PIN) ||
    normalizeEnvSecret(process.env.PASSCODE)
  );
}

function getSessionSecret(): string {
  const configured = normalizeEnvSecret(process.env.SESSION_SECRET);
  if (configured) return configured;

  const stableSeed = [
    getEnvPasscode(),
    normalizeEnvSecret(process.env.TURSO_AUTH_TOKEN),
    normalizeEnvSecret(process.env.IMAGEKIT_PRIVATE_KEY),
  ]
    .filter(Boolean)
    .join(':');

  if (stableSeed) {
    return crypto.createHash('sha256').update(`holan-session:${stableSeed}`).digest('hex');
  }
  return EPHEMERAL_SESSION_SECRET;
}

function normalizePinDigits(raw: string): string {
  const bengaliDigits = '০১২৩৪৫৬৭৮৯';
  return raw
    .trim()
    .replace(/[০-৯]/g, (ch) => {
      const idx = bengaliDigits.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    });
}

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

function signToken(username: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminTokenPayload = {
    sub: username,
    role: 'admin',
    iat: now,
    exp: now + 60 * 60 * 24,
  };
  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${signature}`;
}

export function verifyToken(token: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  const signingInput = `${headerPart}.${payloadPart}`;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(signingInput)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = base64UrlDecode(signaturePart);
  } catch {
    return null;
  }

  if (expectedSig.length !== providedSig.length || !crypto.timingSafeEqual(expectedSig, providedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadPart).toString('utf8')) as AdminTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function getClaimedAdmin(): Promise<{ username: string; passwordHash: string; salt: string } | null> {
  const res = await dbExecute('SELECT username, password_hash, salt FROM admin_config WHERE id = ?', ['primary']);
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  const passwordHash = String(row.password_hash || '').trim();
  const salt = String(row.salt || '').trim();
  if (!passwordHash || !salt) return null;
  return {
    username: String(row.username || ''),
    passwordHash,
    salt,
  };
}

export async function getAuthStatus(): Promise<{ needsSetup: boolean; configuredViaEnv: boolean }> {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return { needsSetup: false, configuredViaEnv: true };
  }
  const claimed = await getClaimedAdmin();
  return { needsSetup: !claimed, configuredViaEnv: false };
}

export async function setupFirstAdmin(usernameInput: string, passwordInput: string): Promise<{ token: string; username: string }> {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    throw new Error('অ্যাডমিন পিন ইতিমধ্যেই সার্ভার এনভায়রনমেন্টে সেট করা আছে।');
  }

  const username = usernameInput.trim() || 'admin';
  const password = normalizePinDigits(passwordInput);
  if (password.length < 4) {
    throw new Error('পিন কমপক্ষে ৪ অক্ষরের হতে হবে।');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const now = new Date().toISOString();

  const existing = await getClaimedAdmin();
  if (existing) {
    throw new Error('অ্যাডমিন পিন ইতিমধ্যেই সেট করা হয়েছে। পিন দিয়ে লগইন করুন।');
  }

  await dbExecute(
    `INSERT INTO admin_config (id, username, password_hash, salt, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       username = excluded.username,
       password_hash = excluded.password_hash,
       salt = excluded.salt,
       created_at = excluded.created_at`,
    ['primary', username, derived, salt, now]
  );

  return { token: signToken(username), username };
}

export async function loginAdmin(usernameInput: string, passwordInput: string): Promise<{ token: string; username: string }> {
  const username = usernameInput.trim() || 'admin';
  const password = normalizePinDigits(passwordInput);
  if (!password) {
    throw new Error('পিন দিন।');
  }

  const envPass = normalizePinDigits(getEnvPasscode());
  if (envPass.length > 0) {
    if (!constantTimeStringMatch(password, envPass)) {
      throw new Error('ভুল পিন! আবার চেষ্টা করুন।');
    }
    return { token: signToken(username), username };
  }

  const claimed = await getClaimedAdmin();
  if (!claimed) {
    const err = new Error('প্রথমে প্রথমবারের মতো অ্যাডমিন পিন সেটআপ করুন।') as Error & {
      needsSetup?: boolean;
      statusCode?: number;
    };
    err.needsSetup = true;
    err.statusCode = 409;
    throw err;
  }

  const derived = crypto.scryptSync(password, claimed.salt, 64);
  const stored = Buffer.from(claimed.passwordHash, 'hex');
  if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) {
    throw new Error('ভুল পিন! আবার চেষ্টা করুন।');
  }

  return { token: signToken(claimed.username || 'admin'), username: claimed.username || 'admin' };
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'অননুমোদিত অ্যাক্সেস। অনুগ্রহ করে অ্যাডমিন লগইন করুন।' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'সেশন মেয়াদ শেষ অথবা অবৈধ টোকেন। পুনরায় লগইন করুন।' });
    return;
  }

  req.admin = payload;
  next();
}
