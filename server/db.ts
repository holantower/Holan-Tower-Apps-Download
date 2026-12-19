import { createClient, type Client, type InValue } from '@libsql/client';
import { defaultContent, type AppContent } from '../src/defaultContent.ts';

interface DbQueryResult {
  rows: Array<Record<string, unknown>>;
  rowsAffected: number;
}

interface SqlitePreparedLike {
  all: (...args: unknown[]) => Array<Record<string, unknown>>;
  run: (...args: unknown[]) => { changes: number };
}

interface SqliteDatabaseLike {
  prepare: (sql: string) => SqlitePreparedLike;
}

const FALLBACK_DB_PATH = '/tmp/holan-tower-fallback.db';

let tursoClient: Client | null = null;
let localDbPromise: Promise<SqliteDatabaseLike | null> | null = null;
let usingMemoryFallback = false;

const memoryStore = {
  appContent: new Map<string, { data: string; updated_at: string }>(),
  adminConfig: new Map<
    string,
    {
      id: string;
      username: string;
      password_hash: string;
      salt: string;
      created_at: string;
    }
  >(),
  imageAssets: new Map<string, Record<string, unknown>>(),
};

function cleanEnvValue(raw?: string): string {
  const trimmed = (raw || '').trim();
  return trimmed.replace(/^(['"])(.*)\1$/, '$2').trim();
}

function isTursoConfigured(): boolean {
  const url = cleanEnvValue(process.env.TURSO_DATABASE_URL);
  const authToken = cleanEnvValue(process.env.TURSO_AUTH_TOKEN);
  return Boolean(url && authToken);
}

function getTursoClient(): Client | null {
  if (!isTursoConfigured()) return null;
  if (!tursoClient) {
    tursoClient = createClient({
      url: cleanEnvValue(process.env.TURSO_DATABASE_URL),
      authToken: cleanEnvValue(process.env.TURSO_AUTH_TOKEN),
    });
  }
  return tursoClient;
}

async function getLocalDb(): Promise<SqliteDatabaseLike | null> {
  if (localDbPromise) return localDbPromise;
  localDbPromise = (async () => {
    try {
      const sqliteModuleName = 'better-sqlite3';
      const mod = (await import(sqliteModuleName)) as {
        default?: new (path: string) => SqliteDatabaseLike;
      };
      const DatabaseCtor = mod.default;
      if (!DatabaseCtor) {
        usingMemoryFallback = true;
        return null;
      }
      return new DatabaseCtor(FALLBACK_DB_PATH);
    } catch (err) {
      console.warn('better-sqlite3 unavailable in runtime, using in-memory store:', err);
      usingMemoryFallback = true;
      return null;
    }
  })();
  return localDbPromise;
}

function executeInMemory(sql: string, args: InValue[]): DbQueryResult {
  const compact = sql.replace(/\s+/g, ' ').trim();
  const upper = compact.toUpperCase();

  if (upper.startsWith('CREATE TABLE')) {
    return { rows: [], rowsAffected: 0 };
  }

  if (upper.startsWith('PRAGMA TABLE_INFO(ADMIN_CONFIG)')) {
    return {
      rows: [
        { name: 'id' },
        { name: 'username' },
        { name: 'password_hash' },
        { name: 'salt' },
        { name: 'created_at' },
      ],
      rowsAffected: 0,
    };
  }

  if (upper.startsWith('PRAGMA TABLE_INFO(IMAGE_ASSETS)')) {
    return {
      rows: [
        { name: 'id' },
        { name: 'category' },
        { name: 'target_path' },
        { name: 'source_url' },
        { name: 'imagekit_file_id' },
        { name: 'imagekit_url' },
        { name: 'folder_path' },
        { name: 'created_at' },
      ],
      rowsAffected: 0,
    };
  }

  if (upper.startsWith('SELECT DATA FROM APP_CONTENT')) {
    const id = String(args[0] ?? 'main');
    const row = memoryStore.appContent.get(id);
    return { rows: row ? [{ data: row.data }] : [], rowsAffected: 0 };
  }

  if (upper.startsWith('INSERT INTO APP_CONTENT')) {
    const id = String(args[0] ?? 'main');
    const data = String(args[1] ?? '');
    const updated_at = String(args[2] ?? '');
    memoryStore.appContent.set(id, { data, updated_at });
    return { rows: [], rowsAffected: 1 };
  }

  if (upper.startsWith('UPDATE APP_CONTENT')) {
    const data = String(args[0] ?? '');
    const updated_at = String(args[1] ?? '');
    const id = String(args[2] ?? 'main');
    memoryStore.appContent.set(id, { data, updated_at });
    return { rows: [], rowsAffected: 1 };
  }

  if (upper.startsWith('SELECT USERNAME, PASSWORD_HASH, SALT FROM ADMIN_CONFIG')) {
    const id = String(args[0] ?? 'primary');
    const row = memoryStore.adminConfig.get(id);
    return { rows: row ? [row] : [], rowsAffected: 0 };
  }

  if (upper.startsWith('INSERT INTO ADMIN_CONFIG')) {
    const id = String(args[0] ?? 'primary');
    if (memoryStore.adminConfig.has(id)) {
      return { rows: [], rowsAffected: 0 };
    }
    memoryStore.adminConfig.set(id, {
      id,
      username: String(args[1] ?? 'admin'),
      password_hash: String(args[2] ?? ''),
      salt: String(args[3] ?? ''),
      created_at: String(args[4] ?? ''),
    });
    return { rows: [], rowsAffected: 1 };
  }

  if (upper.startsWith('INSERT INTO IMAGE_ASSETS')) {
    const id = String(args[0] ?? '');
    memoryStore.imageAssets.set(id, {
      id,
      category: args[1],
      target_path: args[2],
      source_url: args[3],
      imagekit_file_id: args[4],
      imagekit_url: args[5],
      folder_path: args[6],
      created_at: args[7],
    });
    return { rows: [], rowsAffected: 1 };
  }

  return { rows: [], rowsAffected: 0 };
}

export async function dbExecute(sql: string, args: InValue[] = []): Promise<DbQueryResult> {
  const client = getTursoClient();
  if (client) {
    const result = await client.execute({ sql, args });
    return {
      rows: result.rows.map((row) => ({ ...row })),
      rowsAffected: result.rowsAffected ?? 0,
    };
  }

  const db = await getLocalDb();
  if (!db) {
    return executeInMemory(sql, args);
  }

  const normalized = sql.trim().toUpperCase();
  const sqliteArgs = args.map((arg) => (arg === undefined ? null : arg)) as Array<string | number | bigint | Buffer | null>;

  if (normalized.startsWith('SELECT') || normalized.startsWith('PRAGMA')) {
    const rows = db.prepare(sql).all(...sqliteArgs);
    return { rows, rowsAffected: 0 };
  }

  const info = db.prepare(sql).run(...sqliteArgs);
  return { rows: [], rowsAffected: info.changes };
}

export function getStorageMode(): 'turso' | 'sqlite-fallback' | 'memory-fallback' {
  if (isTursoConfigured()) return 'turso';
  return usingMemoryFallback ? 'memory-fallback' : 'sqlite-fallback';
}

function mergeWithDefaults(partial: Partial<AppContent>): AppContent {
  return {
    ...defaultContent,
    ...partial,
    features: Array.isArray(partial.features) && partial.features.length > 0 ? partial.features : defaultContent.features,
    installSteps: Array.isArray(partial.installSteps) && partial.installSteps.length > 0 ? partial.installSteps : defaultContent.installSteps,
    interfaceImages: Array.isArray(partial.interfaceImages) && partial.interfaceImages.length > 0 ? partial.interfaceImages : defaultContent.interfaceImages,
    faqs: Array.isArray(partial.faqs) && partial.faqs.length > 0 ? partial.faqs : defaultContent.faqs,
    whyFeatures: Array.isArray(partial.whyFeatures) && partial.whyFeatures.length > 0 ? partial.whyFeatures : defaultContent.whyFeatures,
    appDetails: {
      ...defaultContent.appDetails,
      ...(partial.appDetails || {}),
    },
  };
}

async function ensureTableColumns(
  tableName: 'image_assets' | 'admin_config',
  columns: Array<{ name: string; definition: string }>
): Promise<void> {
  const info = await dbExecute(`PRAGMA table_info(${tableName})`);
  const existing = new Set(info.rows.map((row) => String(row.name || '').toLowerCase()));
  for (const col of columns) {
    if (!existing.has(col.name.toLowerCase())) {
      await dbExecute(`ALTER TABLE ${tableName} ADD COLUMN ${col.name} ${col.definition}`);
    }
  }
}

export async function initDatabase(): Promise<void> {
  await dbExecute(`
    CREATE TABLE IF NOT EXISTS app_content (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS admin_config (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await dbExecute(`
    CREATE TABLE IF NOT EXISTS image_assets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      target_path TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL DEFAULT '',
      imagekit_file_id TEXT,
      imagekit_url TEXT NOT NULL DEFAULT '',
      folder_path TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    )
  `);

  await ensureTableColumns('admin_config', [
    { name: 'username', definition: "TEXT NOT NULL DEFAULT 'admin'" },
    { name: 'password_hash', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'salt', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'created_at', definition: "TEXT NOT NULL DEFAULT ''" },
  ]);

  await ensureTableColumns('image_assets', [
    { name: 'category', definition: "TEXT NOT NULL DEFAULT 'general'" },
    { name: 'target_path', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'source_url', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'imagekit_file_id', definition: 'TEXT' },
    { name: 'imagekit_url', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'folder_path', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'created_at', definition: "TEXT NOT NULL DEFAULT ''" },
  ]);

  const existing = await dbExecute('SELECT data FROM app_content WHERE id = ?', ['main']);
  const now = new Date().toISOString();

  if (existing.rows.length === 0) {
    await dbExecute(
      'INSERT INTO app_content (id, data, updated_at) VALUES (?, ?, ?)',
      ['main', JSON.stringify(defaultContent), now]
    );
    return;
  }

  try {
    const raw = String(existing.rows[0].data || '{}');
    const parsed = JSON.parse(raw) as Partial<AppContent>;
    let updated = mergeWithDefaults(parsed);
    let dirty = false;

    const hasOldTemplateSteps =
      !Array.isArray(parsed.installSteps) ||
      parsed.installSteps.some((step) => typeof step.imageUrl === 'string' && step.imageUrl.includes('picsum.photos/seed/step'));

    if (hasOldTemplateSteps || parsed.heroImageUrl === 'https://i.imghippo.com/files/KbLJ8581V.jpg') {
      updated = {
        ...updated,
        logoUrl: defaultContent.logoUrl,
        heroImageUrl: defaultContent.heroImageUrl,
        interfaceImages: defaultContent.interfaceImages,
        installSteps: defaultContent.installSteps,
        appDetails: defaultContent.appDetails,
        faqs: defaultContent.faqs,
      };
      dirty = true;
    }

    const oldHeroSubtitle =
      'হলান টাওয়ার অ্যাপের মাধ্যমে সার্ভিস চার্জ পরিশোধ, নোটিশ দেখা এবং মেইনটেন্যান্স আপডেট পাওয়া এখন আরও সহজ ও নিরাপদ।';
    if (
      parsed.heroSubtitle === oldHeroSubtitle ||
      (Array.isArray(parsed.features) && parsed.features.length <= 9 && !parsed.features.some((f) => f.title === 'ডেসকো আপডেট'))
    ) {
      updated = {
        ...updated,
        heroSubtitle: defaultContent.heroSubtitle,
        features: defaultContent.features,
      };
      dirty = true;
    }

    if (!parsed.heroBgImageUrl) {
      updated = {
        ...updated,
        heroBgImageUrl: defaultContent.heroBgImageUrl,
      };
      dirty = true;
    }

    if (dirty) {
      await dbExecute(
        'UPDATE app_content SET data = ?, updated_at = ? WHERE id = ?',
        [JSON.stringify(updated), now, 'main']
      );
    }
  } catch {
    await dbExecute(
      'UPDATE app_content SET data = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(defaultContent), now, 'main']
    );
  }
}

export async function getStoredContent(): Promise<AppContent> {
  const result = await dbExecute('SELECT data FROM app_content WHERE id = ?', ['main']);
  if (result.rows.length === 0) {
    return defaultContent;
  }
  try {
    const parsed = JSON.parse(String(result.rows[0].data || '{}')) as Partial<AppContent>;
    return mergeWithDefaults(parsed);
  } catch {
    return defaultContent;
  }
}

export async function saveStoredContent(content: AppContent): Promise<AppContent> {
  const normalized = mergeWithDefaults(content);
  const now = new Date().toISOString();
  await dbExecute(
    `INSERT INTO app_content (id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    ['main', JSON.stringify(normalized), now]
  );
  return normalized;
}
