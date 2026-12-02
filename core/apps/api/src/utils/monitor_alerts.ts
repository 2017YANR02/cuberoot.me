import { readFile, readdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { adminRecipients, notify } from './notify.js';

export function notifyMonitorOwner(title: string, body: string, key: string, link = '/notifications') {
  return notify({ kind: 'monitor_alert', recipients: adminRecipients(), actorKey: '', actorName: '',
    title, excerpt: body, link, email: false, dedupeKey: createHash('sha256').update(key).digest('hex') });
}

/** Files survive API/DB outages. Delete only after idempotent insertion succeeds. */
export async function drainMonitorAlerts(directory = '/var/lib/cuberoot-ops-notices') {
  let files: string[];
  try { files = await readdir(directory); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return; throw error; }
  for (const file of files.filter(name => /^notice\.[a-zA-Z0-9]+\.json$/.test(name))) {
    const path = join(directory, file);
    const raw = await readFile(path, 'utf8');
    let alert;
    try { alert = JSON.parse(raw); } catch { continue; }
    if (!alert || typeof alert.title !== 'string' || typeof alert.body !== 'string') continue;
    await notifyMonitorOwner(alert.title, alert.body, 'ops:' + (alert.key || file));
    await unlink(path);
  }
}
