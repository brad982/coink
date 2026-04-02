/**
 * Coink – SQLite database adapter
 *
 * Wraps Node.js's built-in DatabaseSync to expose a pg-compatible async
 * interface: { query(sql, params) → Promise<{rows, rowCount}>, getClient() }
 *
 * SQL translation performed automatically:
 *   $1,$2,…  →  ?         (positional placeholders)
 *   NOW()    →  datetime('now')
 *   true     →  1          (SQLite has no boolean type)
 *   false    →  0
 *   expires_at > datetime('now')  →  epoch comparison (avoids ISO-string collation bug)
 */

import { DatabaseSync } from 'node:sqlite';
import { readFileSync }  from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join }  from 'path';
import 'dotenv/config';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH   = process.env.SQLITE_PATH || join(__dirname, '../../coink.db');

// ── Open & configure ──────────────────────────────────────────────────────────
const _db = new DatabaseSync(DB_PATH);
_db.exec('PRAGMA journal_mode = WAL;');
_db.exec('PRAGMA foreign_keys = ON;');

// ── Apply schema (idempotent – uses IF NOT EXISTS) ────────────────────────────
try {
  const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  _db.exec(schema);
} catch (err) {
  console.error('Failed to apply schema:', err.message);
  process.exit(1);
}

// ── SQL dialect converter ─────────────────────────────────────────────────────
function convertSql(sql) {
  return sql
    // PostgreSQL positional params → SQLite ?
    .replace(/\$\d+/g, '?')
    // NOW() → datetime('now')
    .replace(/\bNOW\(\)/gi, "datetime('now')")
    // expires_at comparison: use epoch so ISO strings compare correctly
    .replace(
      /expires_at\s*>\s*datetime\('now'\)/gi,
      "expires_at > cast(strftime('%s','now') as integer)"
    )
    // Boolean literals
    .replace(/\btrue\b/gi,  '1')
    .replace(/\bfalse\b/gi, '0');
}

// Convert null-prototype SQLite rows → plain objects
function plain(row) { return row ? Object.assign({}, row) : row; }

// ── Core query runner (synchronous under the hood) ────────────────────────────
function runQuery(sql, params = []) {
  const converted = convertSql(sql.trim());
  const upper     = converted.trimStart().toUpperCase();
  const stmt      = _db.prepare(converted);

  if (upper.startsWith('SELECT') || upper.startsWith('WITH')) {
    const rows = params.length ? stmt.all(...params) : stmt.all();
    return { rows: rows.map(plain), rowCount: rows.length };
  }

  // INSERT / UPDATE / DELETE — may include RETURNING
  if (upper.includes(' RETURNING ')) {
    const rows = params.length ? stmt.all(...params) : stmt.all();
    return { rows: rows.map(plain), rowCount: rows.length };
  }

  const result = params.length ? stmt.run(...params) : stmt.run();
  return { rows: [], rowCount: result.changes };
}

// ── Shared query helper (handles BEGIN/COMMIT/ROLLBACK) ───────────────────────
function makeQueryFn(onControl) {
  return function query(sql, params) {
    try {
      const trimmed = sql.trim().toUpperCase();
      if (trimmed === 'BEGIN')    { onControl('BEGIN');    return Promise.resolve({ rows: [], rowCount: 0 }); }
      if (trimmed === 'COMMIT')   { onControl('COMMIT');   return Promise.resolve({ rows: [], rowCount: 0 }); }
      if (trimmed === 'ROLLBACK') { onControl('ROLLBACK'); return Promise.resolve({ rows: [], rowCount: 0 }); }
      return Promise.resolve(runQuery(sql, params));
    } catch (err) {
      return Promise.reject(err);
    }
  };
}

// ── Exported adapter ──────────────────────────────────────────────────────────
const db = {
  /** Fire-and-forget query (no transaction) */
  query: makeQueryFn((cmd) => _db.exec(cmd)),

  /** Returns a transaction-aware client (mirrors pg's pool.connect()) */
  getClient() {
    let active = false;

    const client = {
      query: makeQueryFn((cmd) => {
        _db.exec(cmd);
        active = cmd === 'BEGIN' ? true : (cmd === 'COMMIT' || cmd === 'ROLLBACK') ? false : active;
      }),
      release() {
        if (active) {
          try { _db.exec('ROLLBACK'); } catch {}
          active = false;
        }
      },
    };

    return Promise.resolve(client);
  },
};

export default db;
