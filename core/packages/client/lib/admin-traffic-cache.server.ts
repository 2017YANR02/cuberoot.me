import { execFile as rawExecFile } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { HOUR, parseHistory, type History } from './admin-traffic-history';

const dir = join(homedir(), 'Developer/cuberoot.me/.local-data/traffic-archive');
const file = join(dir, 'history.json');
const execFile = promisify(rawExecFile);

function decode(text: string): History {
  const data = parseHistory(text);
  // Only the last 90 days are needed for display. Keep the complete daily archive on disk.
  return { version: 1, savedAt: data.savedAt, hours: data.hours, days: data.days.slice(-180) };
}

export async function readArchive() {
  if (process.env.NODE_ENV !== 'development') throw Error('Local traffic only');
  const local = await readFile(file, 'utf8').then(decode).catch(() => null);
  try {
    const { stdout } = await execFile('ssh', ['-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
      '-o', 'ConnectTimeout=6', 'cuberoot', 'cat /var/lib/cuberoot-traffic-archive/history.json'],
      { timeout: 12000, maxBuffer: 8 * 1024 * 1024 });
    const history = decode(stdout);
    if (local && history.savedAt < local.savedAt) return { history: local, offline: true };
    if (!local || local.savedAt !== history.savedAt) {
      await mkdir(dir, { recursive: true, mode: 0o700 });
      const temp = file + '.' + randomUUID();
      await writeFile(temp, stdout, { mode: 0o600, flag: 'wx' });
      await rename(temp, file);
    }
    return { history, offline: false };
  } catch {
    if (!local) throw Error('History unavailable');
    return { history: local, offline: true };
  }
}

export function archiveEnd(history: History, now: number) {
  // Collections start at ten past. Leave one minute for the source queries.
  const scheduled = Math.floor((now - 11 * 60000) / HOUR) * HOUR;
  const last = history.hours.at(-1)?.end ?? 0;
  return Math.max(scheduled, Math.min(last, Math.floor(now / HOUR) * HOUR));
}
