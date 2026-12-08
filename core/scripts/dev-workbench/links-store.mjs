import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function valid(entry) {
  if (!entry || typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 160 ||
      typeof entry.status !== 'string' || entry.status.length > 600 ||
      typeof entry.url !== 'string' || entry.url.length > 4096 || !URL.canParse(entry.url)) return false;
  const url = new URL(entry.url);
  return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
}

export async function handleLinks(core, req, res) {
  let change;
  if (req.method === 'POST') {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 65536) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
    try { change = JSON.parse(Buffer.concat(chunks).toString()); } catch {}
    if (!valid(change?.entry) || (change.previous != null &&
        (!valid(change.previous) || !Number.isSafeInteger(change.previous.id)))) {
      res.writeHead(400).end(); return;
    }
  }

  const dir = join(core, '..', '.local-data', 'dev-workbench');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'links.sqlite'), { timeout: 3000 });
  try {
    db.exec('BEGIN IMMEDIATE');
    db.exec('CREATE TABLE IF NOT EXISTS links (id INTEGER PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, status TEXT NOT NULL)');
    const insert = db.prepare('INSERT INTO links (name, url, status) VALUES (?, ?, ?)');
    if (!db.prepare('SELECT 1 FROM links LIMIT 1').get()) {
      const defaults = JSON.parse(readFileSync(new URL('./business-links.json', import.meta.url), 'utf8'));
      for (const { name, url, status } of defaults) insert.run(name, url, status);
    }
    if (change) {
      const { name, url, status } = change.entry;
      const old = change.previous;
      if (old) {
        const result = db.prepare('UPDATE links SET name=?, url=?, status=? WHERE id=? AND name=? AND url=? AND status=?')
          .run(name, url, status, old.id, old.name, old.url, old.status);
        if (!result.changes) { res.writeHead(409).end(); return; }
      } else insert.run(name, url, status);
    }
    const rows = db.prepare('SELECT id, name, url, status FROM links ORDER BY id').all();
    db.exec('COMMIT');
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(rows));
  } finally { db.close(); }
}
