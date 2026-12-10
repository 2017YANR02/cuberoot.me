/** Editable ordered lines: preserve blank rows and the caret within its item. */
export function numberAnnouncementLines(text: string, caret = text.length) {
  if (!text) return { text: '', caret: 0 };
  const prefix = /^\s*\d+[.)、]\s*/;
  const lines = text.split('\n');
  const before = text.slice(0, caret).split('\n');
  const row = before.length - 1;
  const oldPrefix = lines[row].match(prefix)?.[0].length ?? 0;
  const numbered = lines.map((line, index) => `${index + 1}. ${line.replace(prefix, '')}`);
  return { text: numbered.join('\n'), caret: numbered.slice(0, row).reduce((sum, line) => sum + line.length + 1, 0) + `${row + 1}. `.length + Math.max(0, before[row].length - oldPrefix) };
}
export function announcementItems(text: string) {
  return text.split('\n').map(line => line.replace(/^\s*\d+[.)、]\s*/, '').trim()).filter(Boolean);
}

export type AnnouncementPart = { type: 'text'; text: string } | { type: 'link'; text: string; href: string };

const ANNOUNCEMENT_URL_RE = /https?:\/\/[^\s<>"'\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/gi;
const TRAILING_PUNCT_RE = /[.,;:!?'")\]}]/;

function trimUrlCandidate(raw: string) {
  let url = raw;
  while (url.length > 0) {
    const last = url[url.length - 1];
    if (last === ')' && (url.match(/\(/g)?.length ?? 0) >= (url.match(/\)/g)?.length ?? 0)) break;
    if (last === ']' && (url.match(/\[/g)?.length ?? 0) >= (url.match(/\]/g)?.length ?? 0)) break;
    if (!TRAILING_PUNCT_RE.test(last)) break;
    url = url.slice(0, -1);
  }
  return url;
}

function isValidHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function announcementLineParts(line: string): AnnouncementPart[] {
  const parts: AnnouncementPart[] = [];
  let cursor = 0;
  for (const match of line.matchAll(ANNOUNCEMENT_URL_RE)) {
    const start = match.index ?? 0;
    const url = trimUrlCandidate(match[0]);
    if (!isValidHttpUrl(url)) continue;
    if (start > cursor) parts.push({ type: 'text', text: line.slice(cursor, start) });
    parts.push({ type: 'link', text: url, href: url });
    cursor = start + url.length;
  }
  if (cursor < line.length) parts.push({ type: 'text', text: line.slice(cursor) });
  return parts;
}
