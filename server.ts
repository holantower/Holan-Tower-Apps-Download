import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { createApiApp, ensureDatabaseInitialized } from './server/app.ts';
import { getStoredContent } from './server/db.ts';
import {
  getImageKitConfig,
  hasLegacyHostedImages,
  migrateAllContentImages,
  ensureHeroBgUploadedToImageKit,
} from './server/imagekit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function runStartupImageMigration(): Promise<void> {
  if (!getImageKitConfig().configured) return;
  try {
    const heroBgResult = await ensureHeroBgUploadedToImageKit();
    if (heroBgResult.uploaded) {
      console.log(`Hero background uploaded to ImageKit: ${heroBgResult.url}`);
    }
    const current = await getStoredContent();
    if (hasLegacyHostedImages(current)) {
      const result = await migrateAllContentImages();
      console.log(
        `ImageKit auto-migration finished: uploaded=${result.migratedCount}, skipped=${result.skippedCount}, failed=${result.failedCount}`
      );
    }
  } catch (err) {
    console.error('ImageKit startup migration error:', err);
  }
}

async function startServer(): Promise<void> {
  await ensureDatabaseInitialized();

  const app = createApiApp();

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
    void runStartupImageMigration();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
