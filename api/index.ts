import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.js';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const apiPath = parsed.searchParams.get('__api_path');
      if (apiPath !== null) {
        parsed.searchParams.delete('__api_path');
        const qs = parsed.searchParams.toString();
        if (parsed.pathname === '/api/index' || parsed.pathname === '/api') {
          req.url = `/api/${apiPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
        } else {
          req.url = `${parsed.pathname}${qs ? `?${qs}` : ''}`;
        }
      }
    } catch {
      // keep original req.url
    }
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);
    try {
      app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
    } catch (err) {
      console.error('API handler error:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'সার্ভার সংযোগে সমস্যা হয়েছে।' }));
      }
      done();
    }
  });
}
