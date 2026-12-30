const fs = require('fs');
const path = require('path');
const { createClient } = require('@libsql/client');

let client = null;
let initPromise = null;

function getDbConfig() {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  const tursoToken = process.env.TURSO_AUTH_TOKEN;

  if (tursoUrl && tursoUrl.trim() !== '') {
    return {
      url: tursoUrl.trim(),
      authToken: tursoToken ? tursoToken.trim() : undefined,
      mode: 'turso',
    };
  }

  // Local SQLite fallback for development
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    console.warn(
      '[DriveEase DB] TURSO_DATABASE_URL is not set in a serverless environment. Falling back to in-memory /tmp SQLite. Configure Turso for persistent production data.'
    );
    return {
      url: 'file:/tmp/driveease.db',
      mode: 'tmp-sqlite',
    };
  }

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'driveease.db');
  return {
    url: `file:${dbPath}`,
    mode: 'local-sqlite',
  };
}

function getDb() {
  if (!client) {
    const config = getDbConfig();
    client = createClient({
      url: config.url,
      ...(config.authToken ? { authToken: config.authToken } : {}),
    });
  }
  return client;
}

function getDbMode() {
  return getDbConfig().mode;
}

async function query(sql, args = []) {
  const db = getDb();
  const result = await db.execute({ sql, args });
  return result.rows.map((row) => ({ ...row }));
}

async function queryOne(sql, args = []) {
  const rows = await query(sql, args);
  return rows.length > 0 ? rows[0] : null;
}

async function run(sql, args = []) {
  const db = getDb();
  const result = await db.execute({ sql, args });
  return {
    rowsAffected: Number(result.rowsAffected || 0),
    lastInsertRowid:
      result.lastInsertRowid !== undefined && result.lastInsertRowid !== null
        ? Number(result.lastInsertRowid)
        : null,
  };
}

async function ensureInitialized() {
  if (!initPromise) {
    const { initSchema } = require('./schema');
    const { seedDatabase } = require('./seed');
    initPromise = (async () => {
      await initSchema();
      await seedDatabase();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = {
  getDb,
  getDbMode,
  query,
  queryOne,
  run,
  ensureInitialized,
};
