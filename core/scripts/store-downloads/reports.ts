import { gunzipSync } from 'node:zlib';
import { storeDate, type StoreDays, type SyncResult } from '../../packages/shared/src/store-sync.ts';

export const app = '6816632957';
export const packageName = 'me.cuberoot.app';
export class ReportError extends Error {
  declare message: SyncResult;
  constructor(code: Exclude<SyncResult, 'ok'>) { super(code); }
}

function check(value: unknown): asserts value {
  if (!value) throw new ReportError('invalid');
}

// Both exports can quote fields containing separators, quotes or line breaks.
function* records(bytes: Buffer, separator: string, required: string[]) {
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);
  const encoding = bytes[1] === 0 || bytes[0] === 0xff ? 'utf-16le' : 'utf-8';
  const text = new TextDecoder(encoding, { fatal: true }).decode(bytes) + '\n';
  let header: string[] | undefined;
  let fields: string[] = [];
  let value = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i+1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (ch === separator || ch === '\n')) {
      fields.push(value.trim());
      value = '';
      if (ch !== '\n') continue;
      if (fields.length === 1 && !fields[0]) { fields = []; continue; }
      if (!header) {
        header = fields;
        check(required.every(k => header!.includes(k)) && new Set(header).size === header.length);
      } else {
        check(header.length === fields.length);
        yield Object.fromEntries(header.map((name, index) => [name, fields[index]])) as Record<string, string>;
      }
      fields = [];
    } else value += ch;
  }
  check(header && !quoted);
}

function count(text: string) {
  check(/^\d+$/.test(text) && Number.isSafeInteger(Number(text)));
  return Number(text);
}

export function playMonth(bytes: Buffer, month: string): StoreDays {
  const days: StoreDays = {};
  for (const row of records(bytes, ',', ['Date', 'Package name', 'Daily User Installs'])) {
    const date = row.Date;
    check(row['Package name'] === packageName && storeDate(date) && date.slice(0,7) === month && !days[date]);
    days[date] = { play: count(row['Daily User Installs']) };
  }
  if (!Object.keys(days).length) throw new ReportError('waiting');
  return days;
}

export function appleInstance(segments: Buffer[]): StoreDays {
  const days: StoreDays = {};
  const columns = ['Date', 'App Apple Identifier', 'Download Type', 'Device', 'Counts'];
  for (const segment of segments) {
    for (const row of records(segment, '\t', columns)) {
      check(row['App Apple Identifier'] === app && storeDate(row.Date));
      const day = days[row.Date] ??= { ios: 0, macos: 0 };
      const type = row['Download Type'].replace(/\s+/g, ' ').toLowerCase();
      if (type !== 'first-time download') {
        check(['redownload', 'manual update', 'auto-update', 'auto update', 'automatic update', 'restore'].includes(type));
        continue;
      }
      const mac = /^(mac|macos|desktop)$/i.test(row.Device);
      check(mac || /^(iphone|ipad|ipod touch)$/i.test(row.Device));
      const key = mac ? 'macos' : 'ios';
      day[key] = day[key]! + count(row.Counts);
    }
  }
  if (!Object.keys(days).length) throw new ReportError('waiting');
  return days;
}
