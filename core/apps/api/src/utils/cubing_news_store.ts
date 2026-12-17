import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function newsFile() {
  const dir = process.env.CUBING_NEWS_DATA_DIR;
  if (!dir && process.env.NODE_ENV === 'production') return undefined;
  return resolve(dir || '../../../.local-data/cubing-news', 'news.sqlite');
}

// HTTP never opens the writer, reads credentials or runs a search.
export function discoveries() {
  const file = newsFile();
  if (!file || !existsSync(file)) return [];
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(`SELECT id, title, original, summary, section, href, model, publishedAt
      FROM stories WHERE publishedAt >= ? ORDER BY publishedAt DESC LIMIT 80`)
      .all(new Date(Date.now() - 30 * 86400000).toISOString());
  } finally {
    db.close();
  }
}

export function openNewsWriter(file: string) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY, href TEXT UNIQUE, fingerprint TEXT UNIQUE, original TEXT,
      title TEXT, summary TEXT, section TEXT, model TEXT, publishedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS reservations (
      slot TEXT, operation TEXT, micros INTEGER NOT NULL, PRIMARY KEY(slot,operation)
    );
  `);
  return db;
}

// Reserve in millionths of a yuan before dispatch, even on timeout. One statement
// enforces both the monthly limit and unique operation across overlapping workers.
export function reserve(db: DatabaseSync, slot: string, op: string, micros: number) {
  return db.prepare(`INSERT OR IGNORE INTO reservations(slot,operation,micros)
    SELECT ?,?,? WHERE (SELECT coalesce(sum(micros),0) FROM reservations
    WHERE slot LIKE ?) + ? <= 30000000`).run(slot, op, micros, slot.slice(0, 7) + '%', micros).changes === 1;
}
