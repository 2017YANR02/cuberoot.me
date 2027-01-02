import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { DOWNLOAD_PLATFORMS, type DownloadChannel, type DownloadDay, type DownloadReport } from '@cuberoot/shared/product-analytics';

type Source = 'files' | 'clicks';
type Part = { from: string; to: string; partial: boolean; days: Map<string, DownloadDay> };
const logs = {
  files: { dir: '/www/wwwlogs', name: 'static.cuberoot.me.log' },
  clicks: { dir: '/root/.pm2/logs', name: 'core-api-out.log' },
};
const archive = '/var/lib/cuberoot-log-archive';
const packages = '/www/wwwroot/toolkit/downloads';
const dayRow = (date: string): DownloadDay => ({ date, clicks: {}, full: {}, ranges: {} });
const kinds = ['clicks', 'full', 'ranges'] as const;
const archived = new Map<string, Part>();
const months = 'JanFebMarAprMayJunJulAugSepOctNovDec';

function logDate(s: string) {
  const month = months.indexOf(s.slice(3,6));
  if (month < 0 || month % 3) return '';
  return s.slice(7,11) + '-' + String(month / 3 + 1).padStart(2, '0') + '-' + s.slice(0,2);
}

export async function scanDownloadLog(path: string, source: Source, sizes: Map<string, number>) {
  const part: Part = { from: '', to: '', partial: false, days: new Map() };
  const input = createReadStream(path);
  const stream = path.endsWith('.gz') ? input.pipe(createGunzip()) : input;
  if (stream !== input) input.on('error', err => stream.destroy(err));
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  try {
    for await (const line of lines) {
      let date: string;
      if (source === 'files') {
        // cuberoot_traffic uses UTC on this host. Match the request field, never the referrer.
        const prefix = /^\S+ - \S+ \[(\d\d\/\w{3}\/\d{4}):\d\d:\d\d:\d\d \+0000\] "/.exec(line);
        if (!prefix) continue;
        date = logDate(prefix[1]);
      } else {
        const timestamp = /^\{[^\n]*?"time":"(\d{4}-\d\d-\d\d)T/.exec(line);
        if (!timestamp) continue;
        date = timestamp[1];
      }
      if (!date) continue;
      if (!part.from || date < part.from) part.from = date;
      if (date > part.to) part.to = date;
      let kind: typeof kinds[number], channel: DownloadChannel;
      if (source === 'clicks') {
        if (!line.includes('"download_click"')) continue;
        let row;
        try { row = JSON.parse(line); } catch { continue; }
        if (row.event !== 'download_click' || typeof row.channel !== 'string' || !Object.hasOwn(DOWNLOAD_PLATFORMS, row.channel)) continue;
        channel = row.channel as DownloadChannel;
        if (DOWNLOAD_PLATFORMS[channel] !== row.platform || !['zh', 'en'].includes(row.language)) continue;
        kind = 'clicks';
      } else {
        const m = /^[^"]+"GET \/downloads\/(android\/(?:CubeRoot-[\w.-]+|latest)\.apk|macos\/CubeRoot-[\w.-]+\.(?:dmg|zip)|windows\/CubeRoot-[\w.-]+-(installer|portable)\.exe)(?:\?[^ "]*?)? HTTP\/[\d.]+" (200|206) (\d+) /.exec(line);
        if (!m) continue;
        // The historical dmg channel covers both formats of the direct Mac download.
        channel = m[2] === 'portable' ? 'windows-portable' : m[2] === 'installer' ? 'windows-installer' : m[1].endsWith('.apk') ? 'apk' : 'dmg';
        if (m[3] === '206') kind = 'ranges';
        else {
          if (!sizes.has(m[1])) {
            part.partial = true;
            continue;
          }
          const bytes = Number(m[4]);
          if (m[1] === 'android/latest.apk') {
            // This alias changes at release time. Also accept the size of a retained immutable APK.
            if (![...sizes].some(([key,size]) => key.startsWith('android/') && size === bytes)) continue;
          } else if (sizes.get(m[1]) !== bytes) continue;
          kind = 'full';
        }
      }
      const day = part.days.get(date) ?? dayRow(date);
      day[kind][channel] = (day[kind][channel] ?? 0) + 1;
      part.days.set(date, day);
    }
  } finally { lines.close(); input.destroy(); stream.destroy(); }
  return part;
}

async function collect() {
  const now = Date.now();
  const start = new Date(now - 29 * 86400000).toISOString().slice(0, 10);
  const sizes = new Map<string, number>();
  const days = new Map<string, DownloadDay>();
  const coverage: DownloadReport['coverage'] = { files: null, clicks: null };
  const keep = new Set<string>();
  for (const source of ['files','clicks'] as const) {
    const { dir, name } = logs[source];
    let partial = false;
    if (source === 'files') {
      for (const platform of ['android','windows','macos']) {
        try {
          for (const entry of await readdir(join(packages, platform))) {
            if (!/^(?:CubeRoot-[\w.-]+\.(?:apk|exe|dmg|zip)|latest\.apk)$/.test(entry)) continue;
            const file = platform + '/' + entry;
            sizes.set(file, (await stat(join(packages, file))).size);
          }
        } catch { partial = true; }
      }
      if (!sizes.size) continue;
    }
    // Rotation and long-term storage often contain the very same log. Read one copy per rotation.
    const paths = new Map<string,string>();
    for (const folder of [archive, dir]) {
      try {
        for (const file of await readdir(folder, { withFileTypes: true })) {
          if (!file.isFile() || !file.name.startsWith(name)) continue;
          const suffix = file.name.slice(name.length);
          if (suffix && !/^-\d{8}(?:\.gz)?$/.test(suffix)) continue;
          const key = suffix.slice(1,9);
          if (key && key < start.replaceAll('-', '')) continue;
          if (key || folder === dir) paths.set(key, join(folder, file.name));
        }
      } catch { partial = true; }
    }
    if (!paths.has('')) partial = true;
    let from = '', to = '';
    for (const [rotation, path] of [...paths].sort(([a],[b]) => (a || 'z').localeCompare(b || 'z'))) {
      try {
        const key = source + rotation;
        keep.add(key);
        const part = archived.get(key) ?? await scanDownloadLog(path, source, sizes);
        if (!part.from || part.to < start) continue;
        partial ||= part.partial;
        if (rotation && !part.partial && path.endsWith('.gz')) archived.set(key, part);
        if (to && Date.parse(part.from) - Date.parse(to) > 86400000) partial = true;
        from ||= part.from < start ? start : part.from;
        to = part.to;
        for (const [date, row] of part.days) {
          if (date < start) continue;
          const target = days.get(date) ?? dayRow(date);
          for (const kind of kinds) for (const channel of Object.keys(row[kind]) as DownloadChannel[]) {
            target[kind][channel] = (target[kind][channel] ?? 0) + row[kind][channel]!;
          }
          days.set(date, target);
        }
      } catch { partial = true; }
    }
    if (from) coverage[source] = { from, to, partial };
  }
  for (const k of archived.keys()) if (!keep.has(k)) archived.delete(k);
  return { generatedAt: new Date(now).toISOString(), coverage, days: [...days.values()].sort((a,b) => b.date.localeCompare(a.date)) };
}

// Bound concurrent work on active logs even across repeated admin refreshes.
let pending: ReturnType<typeof collect> | undefined;
export function downloadTotals() {
  if (!pending) pending = collect().finally(() => { setTimeout(() => { pending = undefined; }, 60000).unref(); });
  return pending;
}
