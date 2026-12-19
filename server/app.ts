import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { initDatabase, getStoredContent, saveStoredContent, getStorageMode } from './db.ts';
import { getAuthStatus, setupFirstAdmin, loginAdmin, requireAdmin, hasEnvPasscode } from './auth.ts';
import {
  fetchPublicImageBuffer,
  isAllowedProxyTarget,
  uploadToImageKit,
  migrateAllContentImages,
  getImageKitConfig,
  getMigrationState,
} from './imagekit.ts';
import type { AppContent } from '../src/defaultContent.ts';

function isValidHttpUrlOrRelative(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateContentPayload(body: unknown): body is AppContent {
  if (!body || typeof body !== 'object') return false;
  const candidate = body as Partial<AppContent>;

  if (typeof candidate.buildingName !== 'string' || !candidate.buildingName.trim()) return false;
  if (!isValidHttpUrlOrRelative(candidate.logoUrl)) return false;
  if (!isValidHttpUrlOrRelative(candidate.heroImageUrl)) return false;
  if (candidate.heroBgImageUrl && !isValidHttpUrlOrRelative(candidate.heroBgImageUrl)) return false;

  if (candidate.fbLink && !isValidHttpUrlOrRelative(candidate.fbLink)) return false;
  if (candidate.webLink && !isValidHttpUrlOrRelative(candidate.webLink)) return false;
  if (candidate.downloadUrl && !isValidHttpUrlOrRelative(candidate.downloadUrl)) return false;
  if (
    candidate.supportLink &&
    typeof candidate.supportLink === 'string' &&
    candidate.supportLink.trim()
  ) {
    const sup = candidate.supportLink.trim();
    const isTelOrMail = sup.startsWith('tel:') || sup.startsWith('mailto:');
    if (!isTelOrMail && !isValidHttpUrlOrRelative(sup)) return false;
  }
  if (candidate.mapEmbedUrl && !isValidHttpUrlOrRelative(candidate.mapEmbedUrl)) return false;

  if (Array.isArray(candidate.interfaceImages)) {
    for (const img of candidate.interfaceImages) {
      if (!isValidHttpUrlOrRelative(img)) return false;
    }
  }

  if (Array.isArray(candidate.installSteps)) {
    for (const step of candidate.installSteps) {
      if (!step || typeof step !== 'object') return false;
      if (step.imageUrl && !isValidHttpUrlOrRelative(step.imageUrl)) return false;
    }
  }

  return true;
}

let initPromise: Promise<void> | null = null;

export function ensureDatabaseInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = initDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  const jsonParser = express.json({ limit: '15mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (typeof req.body === 'string') {
      try {
        req.body = req.body.trim() ? JSON.parse(req.body) : {};
      } catch {
        req.body = {};
      }
      next();
      return;
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        const text = req.body.toString('utf8').trim();
        req.body = text ? JSON.parse(text) : {};
      } catch {
        req.body = {};
      }
      next();
      return;
    }
    if (req.body !== undefined) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
    if (
      hasEnvPasscode() &&
      (req.path === '/auth/status' || req.path === '/auth/login' || req.path === '/health')
    ) {
      next();
      return;
    }
    try {
      await ensureDatabaseInitialized();
      next();
    } catch (error) {
      console.error('Database initialization error:', error);
      res.status(500).json({ error: 'ডাটাবেজ সংযোগে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      storage: getStorageMode(),
      imagekitConfigured: getImageKitConfig().configured,
      migration: getMigrationState(),
    });
  });

  app.get('/api/content', async (_req: Request, res: Response) => {
    try {
      const content = await getStoredContent();
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: content });
    } catch (error) {
      console.error('Error loading content:', error);
      res.status(500).json({ error: 'কনটেন্ট লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/image-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'ইমেজ URL দেওয়া হয়নি।' });
      return;
    }

    try {
      const storedContent = await getStoredContent();
      if (!isAllowedProxyTarget(rawUrl, storedContent)) {
        res.status(403).json({ error: 'এই ছবির উৎস অনুমোদিত নয়।' });
        return;
      }

      const { buffer, contentType } = await fetchPublicImageBuffer(rawUrl);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.send(buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ছবি প্রক্সি করতে ব্যর্থ হয়েছে।';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const status = await getAuthStatus();
      res.json(status);
    } catch (error) {
      console.error('Auth status error:', error);
      res.status(500).json({ error: 'অথেনটিকেশন স্ট্যাটাস পাওয়া যায়নি।' });
    }
  });

  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username : 'admin';
      const secret =
        typeof req.body?.pin === 'string'
          ? req.body.pin
          : typeof req.body?.password === 'string'
            ? req.body.password
            : '';
      const result = await setupFirstAdmin(username, secret);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'অ্যাডমিন সেটআপ ব্যর্থ হয়েছে।';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username : 'admin';
      const secret =
        typeof req.body?.pin === 'string'
          ? req.body.pin
          : typeof req.body?.password === 'string'
            ? req.body.password
            : '';
      const result = await loginAdmin(username, secret);
      res.json(result);
    } catch (error) {
      const errObj = error as { message?: string; needsSetup?: boolean; statusCode?: number };
      const message = errObj?.message || 'লগইন ব্যর্থ হয়েছে।';
      const status = typeof errObj?.statusCode === 'number' ? errObj.statusCode : 401;
      res.status(status).json({
        error: message,
        ...(errObj?.needsSetup ? { needsSetup: true } : {}),
      });
    }
  });

  app.put('/api/content', requireAdmin, async (req: Request, res: Response) => {
    try {
      const payload = req.body?.data;
      if (!validateContentPayload(payload)) {
        res.status(400).json({ error: 'অবৈধ কনটেন্ট ফরম্যাট।' });
        return;
      }
      const saved = await saveStoredContent(payload);
      res.json({ data: saved });
    } catch (error) {
      console.error('Save content error:', error);
      res.status(500).json({ error: 'কনটেন্ট সেভ করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/images/upload', requireAdmin, async (req: Request, res: Response) => {
    try {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : `image-${Date.now()}.png`;
      const category = typeof req.body?.category === 'string' ? req.body.category : 'general';
      const targetPath = typeof req.body?.targetPath === 'string' ? req.body.targetPath : '';

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'সঠিক ইমেজ ফাইল নির্বাচন করুন।' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'ছবির আকার ১০ মেগাবাইটের মধ্যে হতে হবে।' });
        return;
      }

      const uploaded = await uploadToImageKit({
        buffer,
        contentType: match[1],
        fileName,
        category,
        targetPath,
        sourceUrl: 'direct-upload',
      });
      res.json(uploaded);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ছবি আপলোড ব্যর্থ হয়েছে।';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/images/migrate', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const result = await migrateAllContentImages();
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ছবিগুলো ImageKit-এ স্থানান্তর ব্যর্থ হয়েছে।';
      res.status(500).json({ error: message });
    }
  });

  return app;
}
