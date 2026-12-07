// Each preview CLI runs in its own process. SQLite releases this file lock even
// if the worker exits during a cold build or while bringing up the shared Vite port.
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

export function lockPreviewResource(cache, resource) {
  const db = new DatabaseSync(join(cache, resource + '.sqlite'), { timeout: 30 * 60_000 });
  try {
    db.exec('BEGIN IMMEDIATE');
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
