/**
 * Sanitizer-free helpers for algorithm markup (`algHtml`).
 *
 * Everything here works on markup that is ALREADY canonical `sanitizeAlgHtml`
 * output (catalog data is stored that way). Never feed untrusted HTML to these
 * functions; `./alg-html` sanitizes first and then calls into this module.
 * Keeping it separate means `./alg` (and the analysis worker) never bundle
 * sanitize-html, htmlparser2 and postcss.
 */

export interface AlgTextEdit { start: number; end: number; text: string }
export interface AlgHtmlRun { start: number; end: number; text: string; tags: string[] }

export function escapeAlgText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Decode the entities `sanitizeAlgHtml` can emit (plus numeric references); plain text out. */
export function decodeAlgEntities(text: string): string {
  const entities: Record<string, string> = { amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', nbsp: ' ' };
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, entity: string) => {
    if (entity.startsWith('#')) {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return entities[entity.toLowerCase()] ?? whole;
  });
}

/** Source offsets and allowed inline tags of canonical markup. */
export function algHtmlRunsOfSanitized(sanitized: string): AlgHtmlRun[] {
  const runs: AlgHtmlRun[] = [];
  const tags: string[] = [];
  let offset = 0;
  for (const part of sanitized.split(/(<[^>]*>)/g)) {
    if (part.startsWith('</')) { tags.pop(); continue; }
    if (part.startsWith('<')) { tags.push(part); continue; }
    const text = decodeAlgEntities(part);
    if (text) runs.push({ start: offset, end: offset + text.length, text, tags: [...tags] });
    offset += text.length;
  }
  return runs;
}

/** Edit move text while retaining the markup of every untouched character.
 * New merged moves have no inferred finger assignment; source markup remains
 * available on the original entry. Never carry a deleted move's finger onto
 * a different move merely because it occupied the same string position.
 */
export function applyAlgTextEdits(runs: readonly AlgHtmlRun[], edits: readonly AlgTextEdit[]): string {
  const chars: Array<{ text: string; tags: string[] }> = [];
  for (const run of runs) {
    for (const text of run.text.split('')) chars.push({ text, tags: run.tags });
  }
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    chars.splice(edit.start, edit.end - edit.start, ...edit.text.split('').map(text => ({ text, tags: [] })));
  }
  let out = '';
  let active: string[] = [];
  const close = (tag: string) => `</${tag.match(/^<([a-z]+)/)![1]}>`;
  for (const char of chars) {
    let common = 0;
    while (common < active.length && active[common] === char.tags[common]) common++;
    out += active.slice(common).reverse().map(close).join('');
    out += char.tags.slice(common).join('');
    out += escapeAlgText(char.text);
    active = char.tags;
  }
  return out + active.reverse().map(close).join('');
}

// The OLL 15 import and its OLL 16 mirror marked the last front flick as a
// middle-finger move. Recognize the two old catalog signatures in saved links.
const legacyOllFrontFlicks = new Map([
  ["(R' F' M F') (r U R' F R)",
    "<strong>(R' </strong><u><strong>F'</strong></u><strong> M F') (r U R' </strong><s><strong>F</strong></s><strong> R)</strong>"],
  ["(L F M F) (l' U' L F' L')",
    "<strong>(L </strong><u><strong>F</strong></u><strong> M F) (l' U' L </strong><s><strong>F'</strong></s><strong> L')</strong>"],
]);

export function correctOllFrontFlickHtml(alg: string, html: string): string {
  const legacy = legacyOllFrontFlicks.get(alg.trim());
  if (!legacy) return html;
  const signature = html.trim().replace(/<\/strong><strong>/g, '').replace(/&#(?:x27|39);/gi, "'");
  return signature === legacy ? html.replace(/<\/?s>/g, '') : html;
}


type InitialU2Entry = { alg: string; algHtml?: string; gen?: string };
interface HtmlTextOps {
  text(html: string): string;
  edit(html: string, edits: readonly AlgTextEdit[]): string;
}

/** Catalog convention: only an initial U half-turn loses its direction mark.
 * Keep later signed half-turns and all finger annotations unchanged. */
export function canonicalizeInitialU2With<T extends InitialU2Entry>(entry: T, ops: HtmlTextOps): T {
  if (entry.gen === 'y2') return entry;
  const initialTurn = /^[\s(]*U2'(?=$|[\s)URFDLBMESxyzurfdlb])/;
  const initial = initialTurn.exec(entry.alg);
  if (!initial) return entry;
  const index = initial[0].length - 1;
  const alg = entry.alg.slice(0, index) + entry.alg.slice(index + 1);
  if (!entry.algHtml) return { ...entry, alg };
  const htmlText = ops.text(entry.algHtml);
  const htmlInitial = initialTurn.exec(htmlText);
  const algHtml = htmlInitial ? ops.edit(entry.algHtml, [{ start: htmlInitial[0].length - 1, end: htmlInitial[0].length, text: '' }]) : entry.algHtml;
  return { ...entry, alg, algHtml };
}

/** {@link canonicalizeInitialU2With} for catalog markup that is already canonical sanitizer output. */
export function canonicalizeInitialU2Trusted<T extends InitialU2Entry>(entry: T): T {
  return canonicalizeInitialU2With(entry, {
    text: html => algHtmlRunsOfSanitized(html).map(run => run.text).join(''),
    edit: (html, edits) => (edits.length ? applyAlgTextEdits(algHtmlRunsOfSanitized(html), edits) : html),
  });
}
