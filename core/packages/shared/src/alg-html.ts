import sanitizeHtml from 'sanitize-html';
import {
  algHtmlRunsOfSanitized, applyAlgTextEdits, canonicalizeInitialU2With, correctOllFrontFlickHtml, decodeAlgEntities, escapeAlgText,
  type AlgHtmlRun, type AlgTextEdit,
} from './alg-html-core';

export { correctOllFrontFlickHtml, escapeAlgText, type AlgTextEdit };

/** Finger annotations have identical parsing rules in the browser, SSR and API. */
const options: sanitizeHtml.IOptions = {
  allowedTags: ['u', 's', 'em', 'strong', 'sub', 'sup'],
  allowedAttributes: { u: ['class'] },
  allowedClasses: { u: ['wavy'] },
  parseStyleAttributes: false,
};

export function sanitizeAlgHtml(html: string): string {
  return sanitizeHtml(html, options);
}

/** Apply the same textual normalization to inline markup, never accept a second move sequence. */
export function matchingAlgHtml(text: string, html: unknown, normalize: (text: string) => string = value => value): string {
  if (html == null || html === '') return '';
  if (typeof html !== 'string') throw new Error('Invalid solution annotations');
  const clean = sanitizeAlgHtml(normalize(sanitizeAlgHtml(html)));
  if (algHtmlText(clean) !== text) throw new Error('Solution annotations do not match the solution');
  return clean;
}

/** Catalog markup may change spacing, but never moves, grouping or grip notation. */
export function algHtmlMatchesText(text: string, html: unknown): boolean {
  return html == null || html === '' || (typeof html === 'string'
    && algHtmlText(html).replace(/\s+/g, '') === text.replace(/\s+/g, ''));
}

/** Legacy read/edit fallback. Never let stale presentation become a second algorithm. */
export function consistentAlgEntry<T extends { alg: string; algHtml?: string }>(entry: T): T {
  if (entry.algHtml == null) return entry;
  const html = algHtmlMatchesText(entry.alg, entry.algHtml) ? sanitizeAlgHtml(entry.algHtml) : '';
  if (!html || !algHtmlRuns(html).some(run => run.tags.length)) {
    const { algHtml: _discarded, ...plain } = entry;
    return plain as T;
  }
  return html === entry.algHtml ? entry : { ...entry, algHtml: html };
}

/** Source offsets and allowed inline tags, shared by editors and notation renderers. */
export function algHtmlRuns(html: string): AlgHtmlRun[] {
  return algHtmlRunsOfSanitized(sanitizeAlgHtml(html));
}

/** A local text replacement retains marks outside the changed selection. */
export function replaceAlgHtmlText(html: string, text: string): string {
  const before = algHtmlText(html);
  let start = 0;
  while (start < before.length && start < text.length && before[start] === text[start]) start++;
  let end = before.length, nextEnd = text.length;
  while (end > start && nextEnd > start && before[end - 1] === text[nextEnd - 1]) { end--; nextEnd--; }
  return editAlgHtmlText(html, [{ start, end, text: text.slice(start, nextEnd) }]);
}

/** Decode only after the HTML parser has removed all markup; return plain text. */
export function algHtmlText(html: string): string {
  return decodeAlgEntities(sanitizeHtml(html, { ...options, allowedTags: [], allowedAttributes: {} }));
}

/** Only algHtml fields are markup; preserve every algorithm and metadata value. */
export function sanitizeAlgHtmlFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeAlgHtmlFields);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [
    key,
    key === 'algHtml' && typeof child === 'string' ? sanitizeAlgHtml(child) : sanitizeAlgHtmlFields(child),
  ]));
}

/** Edit move text while retaining the markup of every untouched character. */
export function editAlgHtmlText(html: string, edits: readonly AlgTextEdit[]): string {
  if (!edits.length) return html;
  return applyAlgTextEdits(algHtmlRuns(html), edits);
}

/** Catalog convention: only an initial U half-turn loses its direction mark.
 * Keep later signed half-turns and all finger annotations unchanged. */
export function canonicalizeInitialU2<T extends { alg: string; algHtml?: string; gen?: string }>(entry: T): T {
  return canonicalizeInitialU2With(entry, { text: algHtmlText, edit: editAlgHtmlText });
}
