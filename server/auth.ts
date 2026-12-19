import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const FIXED_PIN_SALT = 'holan-tower-pin-salt-v1';
const FIXED_PIN_HASH =
  'b5694c36629d9c1c7571dec8fe478862a82cf2e61ff92a0b8c15ca5036a1ddfe7585fde11e930cbac0baf82fd3cf68a47b502f1aafbad03feddd0c7dfd912d34';

function normalizeEnvSecret(raw?: string): string {
  const cleaned = (raw || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  return cleaned.replace(/^(['"])(.*)\1$/, '$2').trim();
}

function getSessionSecret(): string {
  const configured = normalizeEnvSecret(process.env.SESSION_SECRET);
  if (configured) return configured;

  const stableSeed = [
    FIXED_PIN_HASH,
    normalizeEnvSecret(process.env.TURSO_AUTH_TOKEN),
    normalizeEnvSecret(process.env.IMAGEKIT_PRIVATE_KEY),
    normalizeEnvSecret(process.env.VERCEL_PROJECT_ID),
  ]
    .filter(Boolean)
    .join(':');

  return crypto
    .createHash('sha256')
    .update(`holan-session:${stableSeed}`)
    .digest('hex');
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

  if (
    expectedSig.length !== providedSig.length ||
    !crypto.timingSafeEqual(expectedSig, providedSig)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      base64UrlDecode(payloadPart).toString('utf8')
    ) as AdminTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (
      !payload.sub ||
      payload.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      payload.exp < now
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getAuthStatus(): Promise<{ needsSetup: boolean; fixedPin: boolean }> {
  return { needsSetup: false, fixedPin: true };
}

export async function loginAdmin(
  usernameInput: string,
  passwordInput: string
): Promise<{ token: string; username: string }> {
  const username = usernameInput.trim() || 'admin';
  const password = normalizePinDigits(passwordInput);
  if (!password) {
    throw new Error('পিন দিন।');
  }

  const derived = crypto.scryptSync(password, FIXED_PIN_SALT, 64);
  const expected = Buffer.from(FIXED_PIN_HASH, 'hex');
  if (
    derived.length !== expected.length ||
    !crypto.timingSafeEqual(derived, expected)
  ) {
    throw new Error('ভুল পিন! আবার চেষ্টা করুন।');
  }

  return { token: signToken(username), username };
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'অননুমোদিত অ্যাক্সেস। অনুগ্রহ করে অ্যাডমিন লগইন করুন।',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({
      error: 'সেশন মেয়াদ শেষ অথবা অবৈধ টোকেন। পুনরায় লগইন করুন।',
    });
    return;
  }

  req.admin = payload;
  next();
}
