/** Convert a proven exclusive frame boundary only. Preserve inclusive selections. */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function playerEnd(row, { first, lastExclusive: stop, frames = stop - first }, times) {
  if (![first, stop].every(Number.isInteger) || first < 0 || first >= stop ||
      stop > times.length || frames !== stop - first) throw Error('Inconsistent source frame range');
  const index = time => {
    const i = times.findIndex(t => t >= time);
    return i < 0 ? times.length : i;
  };
  const epsilon = .0000005;
  if (index(row.start) !== first) throw Error('Different first frame');
  const end = index(row.end + epsilon);
  if (end === stop) return row.end;
  if (end !== stop + 1 || Math.abs(times[stop] - row.end) > epsilon) throw Error('Different last frame');
  const last = times[stop - 1];
  if (last <= row.start || index(last + epsilon) !== stop) throw Error('Ambiguous final timestamp');
  return last;
}

if (process.argv[1] === import.meta.filename) {
  const [manifest, ranges, out] = process.argv.slice(2);
  const rows = JSON.parse(readFileSync(manifest, 'utf8'));
  const bounds = JSON.parse(readFileSync(ranges, 'utf8'));
  const byId = new Map(bounds.map(b => [b.id, b]));
  if (byId.size !== bounds.length) throw Error('Duplicate source ranges');
  for (const row of rows) {
    const b = byId.get(row.id);
    if (b?.first == null || b.lastExclusive == null) continue;
    const stat = statSync(row.file, { bigint: true });
    if (b.file !== row.file || stat.size !== BigInt(row.media.size) ||
        stat.mtimeNs !== BigInt(row.media.mtimeNs)) throw Error(row.id + ': source changed');
    const { packets } = JSON.parse(execFileSync('ffprobe', ['-v','error','-select_streams','v:0',
      '-show_entries','packet=pts_time,flags','-of','json',resolve(row.file)], { maxBuffer: 64 << 20 }));
    const pts = packets.filter(p => !p.flags?.includes('D')).map(p => +p.pts_time).sort((a,b) => a-b);
    if (pts.length < 60 || pts.some((v,i) => !Number.isFinite(v) || i && v <= pts[i-1]))
      throw Error(row.id + ': incomplete or ambiguous timestamps');
    row.end = playerEnd(row, b, pts.map(t => t - pts[0]));
  }
  writeFileSync(out, JSON.stringify(rows, null, 2) + '\n', { flag: 'wx' });
}
