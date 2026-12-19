import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { dbExecute, getStoredContent, saveStoredContent } from './db.ts';
import type { AppContent } from '../src/defaultContent.ts';

const IMAGEKIT_ROOT_FOLDER = '/Holan_Tower-Download_APPS';

const CATEGORY_FOLDER_MAP: Record<string, string> = {
  logo: `${IMAGEKIT_ROOT_FOLDER}/Logo`,
  hero: `${IMAGEKIT_ROOT_FOLDER}/Hero`,
  screenshots: `${IMAGEKIT_ROOT_FOLDER}/Screenshots`,
  'install-guide': `${IMAGEKIT_ROOT_FOLDER}/Install-Guide`,
  general: `${IMAGEKIT_ROOT_FOLDER}/General`,
};

const ALLOWED_PROXY_HOSTS = new Set<string>([
  'i.imghippo.com',
  'vbhplybsodeyxnwksucw.supabase.co',
  'ik.imagekit.io',
  'images.unsplash.com',
  'picsum.photos',
  'fastly.picsum.photos',
]);

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ITEMS = 30;
const CHROME_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  expiresAt: number;
}

const imageCache = new Map<string, CachedImage>();

export function getImageKitConfig(): {
  configured: boolean;
  privateKey: string;
  publicKey: string;
  urlEndpoint: string;
} {
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const publicKey = (process.env.IMAGEKIT_PUBLIC_KEY || '').trim();
  const urlEndpoint = (process.env.IMAGEKIT_URL_ENDPOINT || '').trim();
  return {
    configured: Boolean(privateKey && urlEndpoint),
    privateKey,
    publicKey,
    urlEndpoint: urlEndpoint.replace(/\/+$/, ''),
  };
}

export function resolveCategoryFolder(categoryInput?: string): { category: string; folderPath: string } {
  const normalized = (categoryInput || 'general').trim().toLowerCase();
  if (CATEGORY_FOLDER_MAP[normalized]) {
    return { category: normalized, folderPath: CATEGORY_FOLDER_MAP[normalized] };
  }
  return { category: 'general', folderPath: CATEGORY_FOLDER_MAP.general };
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }

  const version = net.isIP(normalized);
  if (version === 4) {
    const octets = normalized.split('.').map((n) => Number(n));
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = octets;
    if (a === 0) return true;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (version === 6) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fe80:')) return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('ff')) return true;
    return false;
  }

  return true;
}

export function collectContentImageUrls(content: AppContent): Set<string> {
  const urls = new Set<string>();
  if (content.logoUrl) urls.add(content.logoUrl);
  if (content.heroImageUrl) urls.add(content.heroImageUrl);
  if (content.heroBgImageUrl) urls.add(content.heroBgImageUrl);
  for (const img of content.interfaceImages || []) {
    if (img) urls.add(img);
  }
  for (const step of content.installSteps || []) {
    if (step?.imageUrl) urls.add(step.imageUrl);
  }
  return urls;
}

export function isAllowedProxyTarget(rawUrl: string, content: AppContent): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }
  if (parsed.username || parsed.password) {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.local') || net.isIP(hostname) !== 0) {
    return false;
  }

  if (ALLOWED_PROXY_HOSTS.has(hostname)) {
    return true;
  }

  const ik = getImageKitConfig();
  if (ik.urlEndpoint) {
    try {
      const ikHost = new URL(ik.urlEndpoint).hostname.toLowerCase();
      if (hostname === ikHost) return true;
    } catch {
      // ignore invalid configured endpoint
    }
  }

  const storedUrls = collectContentImageUrls(content);
  return storedUrls.has(rawUrl);
}

async function validatePublicNetworkUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('অবৈধ ইমেজ URL।');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('শুধুমাত্র HTTP বা HTTPS ইমেজ URL অনুমোদিত।');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URL-এ ইউজার তথ্য অনুমোদিত নয়।');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.local')) {
    throw new Error('অভ্যন্তরীণ হোস্ট অনুমোদিত নয়।');
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('প্রাইভেট বা লোকাল IP অনুমোদিত নয়।');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('হোস্ট খুঁজে পাওয়া যায়নি।');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('প্রাইভেট নেটওয়ার্ক ঠিকানা অনুমোদিত নয়।');
    }
  }

  return parsed;
}

export async function fetchPublicImageBuffer(rawUrl: string): Promise<{ buffer: Buffer; contentType: string }> {
  const cached = imageCache.get(rawUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return { buffer: cached.buffer, contentType: cached.contentType };
  }

  let currentUrl = rawUrl;
  let finalResponse: globalThis.Response | null = null;

  for (let redirects = 0; redirects < 4; redirects++) {
    const validated = await validatePublicNetworkUrl(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': CHROME_USER_AGENT,
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          Referer: `${validated.origin}/`,
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('রিডাইরেক্ট অবস্থান পাওয়া যায়নি।');
        }
        currentUrl = new URL(location, validated.toString()).toString();
        continue;
      }

      finalResponse = response;
      break;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (!finalResponse) {
    throw new Error('অতিরিক্ত রিডাইরেক্টের কারণে ছবি লোড করা যায়নি।');
  }

  if (!finalResponse.ok) {
    throw new Error(`ছবি লোড ব্যর্থ হয়েছে (HTTP ${finalResponse.status})`);
  }

  const contentType = (finalResponse.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  if (!contentType.startsWith('image/')) {
    throw new Error('প্রাপ্ত ফাইলটি বৈধ ছবি নয়।');
  }

  const contentLength = Number(finalResponse.headers.get('content-length') || '0');
  if (contentLength > MAX_IMAGE_BYTES) {
    throw new Error('ছবির আকার অনুমোদিত সীমার (12 MB) চেয়ে বেশি।');
  }

  const arrayBuffer = await finalResponse.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error('ছবির আকার অনুমোদিত নয়।');
  }

  if (imageCache.size >= MAX_CACHE_ITEMS) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey) imageCache.delete(oldestKey);
  }
  imageCache.set(rawUrl, {
    buffer,
    contentType,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return { buffer, contentType };
}

export async function uploadToImageKit(options: {
  buffer: Buffer;
  contentType?: string;
  fileName: string;
  category?: string;
  targetPath?: string;
  sourceUrl?: string;
}): Promise<{ url: string; fileId: string; folderPath: string }> {
  const ik = getImageKitConfig();
  if (!ik.configured) {
    throw new Error('ImageKit সার্ভার কী সেট করা নেই। Settings -> Secrets থেকে IMAGEKIT_PRIVATE_KEY এবং IMAGEKIT_URL_ENDPOINT যুক্ত করুন।');
  }

  const { category, folderPath } = resolveCategoryFolder(options.category);
  const safeName = options.fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || `holan-tower-${Date.now()}.png`;
  const mime = options.contentType || 'image/png';
  const dataUri = `data:${mime};base64,${options.buffer.toString('base64')}`;

  const form = new FormData();
  form.append('file', dataUri);
  form.append('fileName', safeName);
  form.append('folder', folderPath);
  form.append('useUniqueFileName', 'true');

  const authHeader = `Basic ${Buffer.from(`${ik.privateKey}:`).toString('base64')}`;
  let response: globalThis.Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
      },
      body: form,
    });
    if ((response.status === 429 || response.status >= 502) && attempt < 2) {
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      continue;
    }
    break;
  }

  if (!response) {
    throw new Error('ImageKit সার্ভারে সংযোগ করা যায়নি।');
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    if (response.status === 429 || /rate\s*(limit|exceeded)/i.test(errText)) {
      throw new Error('ImageKit আপলোড সীমা সাময়িকভাবে পূর্ণ। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
    throw new Error(`ImageKit আপলোড ব্যর্থ হয়েছে (${response.status}): ${errText}`);
  }

  const payload = (await response.json()) as { url?: string; fileId?: string };
  if (!payload.url) {
    throw new Error('ImageKit থেকে বৈধ ছবির লিংক পাওয়া যায়নি।');
  }

  try {
    await dbExecute(
      `INSERT INTO image_assets (id, category, target_path, source_url, imagekit_file_id, imagekit_url, folder_path, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        category,
        options.targetPath || '',
        options.sourceUrl || 'upload',
        payload.fileId || '',
        payload.url,
        folderPath,
        new Date().toISOString(),
      ]
    );
  } catch (dbErr) {
    console.warn('Could not log image_assets row (non-fatal):', dbErr);
  }

  return {
    url: payload.url,
    fileId: payload.fileId || '',
    folderPath,
  };
}

function isAlreadyOnImageKit(url: string): boolean {
  const ik = getImageKitConfig();
  if (ik.urlEndpoint && url.startsWith(ik.urlEndpoint)) {
    return true;
  }
  return url.includes('ik.imagekit.io/holantower');
}

function inferExtension(contentType: string, sourceUrl: string): string {
  if (contentType.includes('png')) return 'png';
  if (contentType.includes('webp')) return 'webp';
  if (contentType.includes('gif')) return 'gif';
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg';
  const match = sourceUrl.match(/\.(png|jpg|jpeg|webp|gif)(?:\?|$)/i);
  return match ? match[1].toLowerCase() : 'png';
}

export interface MigrationState {
  status: 'idle' | 'running' | 'done' | 'error';
  migratedCount: number;
  skippedCount: number;
  failedCount: number;
  lastError?: string;
}

let migrationState: MigrationState = {
  status: 'idle',
  migratedCount: 0,
  skippedCount: 0,
  failedCount: 0,
};

export function getMigrationState(): MigrationState {
  return migrationState;
}

export async function migrateAllContentImages(): Promise<{
  migratedCount: number;
  skippedCount: number;
  failedCount: number;
  content: AppContent;
}> {
  const ik = getImageKitConfig();
  if (!ik.configured) {
    throw new Error('ImageKit সার্ভার কী সেট করা নেই। Settings -> Secrets থেকে IMAGEKIT_PRIVATE_KEY এবং IMAGEKIT_URL_ENDPOINT যুক্ত করুন।');
  }

  migrationState = { status: 'running', migratedCount: 0, skippedCount: 0, failedCount: 0 };

  const content = await getStoredContent();
  let migratedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let lastError: string | undefined;

  const migrateOne = async (url: string, category: string, targetPath: string, baseName: string): Promise<string> => {
    if (!url || !url.startsWith('http') || isAlreadyOnImageKit(url)) {
      skippedCount++;
      return url;
    }

    try {
      const { buffer, contentType } = await fetchPublicImageBuffer(url);
      const ext = inferExtension(contentType, url);
      const uploaded = await uploadToImageKit({
        buffer,
        contentType,
        fileName: `${baseName}.${ext}`,
        category,
        targetPath,
        sourceUrl: url,
      });
      migratedCount++;
      return uploaded.url;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`Migration failed for ${targetPath}:`, msg);
      lastError = `${targetPath}: ${msg}`;
      failedCount++;
      return url;
    }
  };

  content.logoUrl = await migrateOne(content.logoUrl, 'logo', 'logoUrl', 'holan-logo');
  content.heroImageUrl = await migrateOne(content.heroImageUrl, 'hero', 'heroImageUrl', 'holan-hero');

  for (let i = 0; i < content.interfaceImages.length; i++) {
    content.interfaceImages[i] = await migrateOne(
      content.interfaceImages[i],
      'screenshots',
      `interfaceImages.${i}`,
      `screenshot-${i + 1}`
    );
  }

  for (let i = 0; i < content.installSteps.length; i++) {
    content.installSteps[i] = {
      ...content.installSteps[i],
      imageUrl: await migrateOne(
        content.installSteps[i].imageUrl,
        'install-guide',
        `installSteps.${i}.imageUrl`,
        `install-step-${i + 1}`
      ),
    };
  }

  const saved = await saveStoredContent(content);
  migrationState = {
    status: failedCount > 0 && migratedCount === 0 ? 'error' : 'done',
    migratedCount,
    skippedCount,
    failedCount,
    lastError,
  };
  return { migratedCount, skippedCount, failedCount, content: saved };
}

export function hasLegacyHostedImages(content: AppContent): boolean {
  const urls = collectContentImageUrls(content);
  for (const url of urls) {
    if (
      url.startsWith('https://i.imghippo.com/') ||
      url.startsWith('https://vbhplybsodeyxnwksucw.supabase.co/')
    ) {
      return true;
    }
  }
  return false;
}

const HERO_BG_SOURCE_URL =
  'https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Hero/holan-hero-bg_m-0dP7G7O.webp';

export async function ensureHeroBgUploadedToImageKit(): Promise<{
  uploaded: boolean;
  url: string;
}> {
  const ik = getImageKitConfig();
  const content = await getStoredContent();
  const currentUrl = (content.heroBgImageUrl || '').trim();

  if (currentUrl && currentUrl.includes('/Holan_Tower-Download_APPS/Hero/')) {
    return { uploaded: false, url: currentUrl };
  }

  if (!ik.configured) {
    return { uploaded: false, url: currentUrl || HERO_BG_SOURCE_URL };
  }

  const sourceUrl = currentUrl || HERO_BG_SOURCE_URL;
  const { buffer, contentType } = await fetchPublicImageBuffer(sourceUrl);
  const ext = inferExtension(contentType, sourceUrl);
  const uploaded = await uploadToImageKit({
    buffer,
    contentType,
    fileName: `holan-hero-bg.${ext}`,
    category: 'hero',
    targetPath: 'heroBgImageUrl',
    sourceUrl,
  });

  content.heroBgImageUrl = uploaded.url;
  await saveStoredContent(content);
  return { uploaded: true, url: uploaded.url };
}


