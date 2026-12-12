import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { initDatabase, getStoredContent, saveStoredContent, getStorageMode } from './server/db.ts';
import { getAuthStatus, setupFirstAdmin, loginAdmin, requireAdmin } from './server/auth.ts';
import {
  fetchPublicImageBuffer,
  isAllowedProxyTarget,
  uploadToImageKit,
  migrateAllContentImages,
  getImageKitConfig,
} from './server/imagekit.ts';
import type { AppContent } from './src/defaultContent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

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

  if (candidate.fbLink && !isValidHttpUrlOrRelative(candidate.fbLink)) return false;
  if (candidate.webLink && !isValidHttpUrlOrRelative(candidate.webLink)) return false;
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

async function startServer(): Promise<void> {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      storage: getStorageMode(),
      imagekitConfigured: getImageKitConfig().configured,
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
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const result = await setupFirstAdmin(username, password);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'অ্যাডমিন সেটআপ ব্যর্থ হয়েছে।';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const result = await loginAdmin(username, password);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'লগইন ব্যর্থ হয়েছে।';
      res.status(401).json({ error: message });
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

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
