import { link, mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { summarizeVideoRun, type VideoRun, type VideoRunSummary } from '@cuberoot/shared/recon-video-run';

const directory = (root: string) => join(root, '.local-data', 'video-recon', 'admin-runs');

/** A local CLI import and an admin tab may finish at the same time. Publish a
 * complete record atomically. A retry never overwrites the previous receipt. */
export async function writeLocalVideoRun(root: string, row: VideoRun) {
  if (!Number.isSafeInteger(row.reconId) || row.reconId < 1 || !/^[a-f0-9-]{36}$/.test(row.id))
    throw new Error('Invalid receipt');
  const dir = directory(root);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, randomUUID() + '.tmp');
  await writeFile(temp, JSON.stringify(row), { flag: 'wx', mode: 0o600 });
  try {
    await link(temp, join(dir, row.reconId + '-' + row.id + '.json'));
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw e;
  } finally {
    await unlink(temp);
  }
}

export async function readLocalVideoRuns(root: string, id?: number) {
  const dir = directory(root);
  const entries = await readdir(dir, { withFileTypes: true }).catch((e: NodeJS.ErrnoException) => {
    if (e.code === 'ENOENT') return [];
    throw e;
  });
  const files = entries.filter(entry => entry.isFile() && /^[1-9]\d*-[a-f0-9-]{36}\.json$/.test(entry.name) &&
    (!id || entry.name.startsWith(id + '-')));
  const history: VideoRun[] = [];
  const latest = new Map<number, VideoRunSummary>();
  // Bound open files, including on a large archive. Never label a broken archive "untested".
  for (let offset = 0; offset < files.length; offset += 32) {
    const runs = await Promise.all(files.slice(offset, offset + 32).map(async file => {
      const row: VideoRun = JSON.parse(await readFile(join(dir, file.name), 'utf8'));
      if (row.version !== 1 || row.source !== 'pixels' || row.mode !== 'given' || !row.recordedAt ||
        row.reconId + '-' + row.id + '.json' !== file.name) throw new Error('Invalid receipt');
      return row;
    }));
    for (const row of runs) {
      if (id) { history.push(row); continue; }
      const prev = latest.get(row.reconId);
      if (!prev || prev.recordedAt < row.recordedAt)
        latest.set(row.reconId, summarizeVideoRun(row, row.solved || !!prev?.previouslySolved));
      else if (row.solved) prev.previouslySolved = true;
    }
  }
  return id ? { runs: history.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)).slice(0, 50) }
    : { rows: [...latest.values()] };
}

