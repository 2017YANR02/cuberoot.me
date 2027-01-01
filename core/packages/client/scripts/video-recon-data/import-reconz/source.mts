/**
 * Public official 4x4–7x7 reconstructions. Keep the raw pages for audit.
 * No writes to the reconstruction API or database. Only fetch the fixed public scope.
 * From core, node --import tsx packages/client/scripts/video-recon-data/import-reconz/source.mts <snapshot-dir> [--fetch]
 * Defaults to an offline replay of an existing snapshot. Use a new directory for a new snapshot.
 */
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { parseHTML } from 'linkedom';
import { checkReconCompletion, normalizeReconMoveSuffixOrder } from '@cuberoot/shared/recon-completion';

const indexUrl = 'https://reco.nz/?sort=id_desc&official=on&4x4=on&5x5=on&6x6=on&7x7=on';
const { positionals, values } = parseArgs({ allowPositionals: true, options: {fetch: {type:'boolean'}} });
assert(positionals.length === 1, 'Select an output directory');
const output = resolve(positionals[0]);
const path = (name: string) => join(output, name);
const read = (name: string) => readFileSync(path(name), 'utf8');
function save(name: string, value: unknown) {
  const dest = path(name);
  writeFileSync(dest + '.part', typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
  renameSync(dest + '.part', dest);
}
async function snapshot(name: string, url: string) {
  if (existsSync(path(name))) return read(name);
  assert(values.fetch, 'Missing offline snapshot ' + name);
  await wait(900);
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(url + ' returned HTTP ' + response.status);
  const html = await response.text();
  assert(html.includes(name.startsWith('list-') ? 'solve-row' : 'id="reconstruction"'), 'Unexpected page from ' + url);
  save(name, html);
  appendFileSync(path('requests.jsonl'), JSON.stringify({time:new Date(), url, size:Buffer.byteLength(html)}) + '\n');
  return html;
}
function listing(html: string) {
  const { document } = parseHTML(html);
  const items = [...document.querySelectorAll('tr.solve-row')].map(tr => {
    const cells = [...tr.querySelectorAll('td')].map(td => td.textContent?.trim() ?? '');
    assert.equal(cells.length, 11);
    const [sid, event, time, person, method, date, comp, tags, moveCount, tps, reconstructor] = cells;
    const id = Number(sid);
    assert(sid === tr.getAttribute('data-id') && Number.isSafeInteger(id) && id > 0);
    assert(['4x4', '5x5', '6x6', '7x7'].includes(event) && Number(time) > 0);
    return { id, event, single: Number(time), person, method, date, comp, tags, moveCount, tps, reconstructor,
      sourceUrl: 'https://reco.nz/solve/' + id };
  });
  assert(items.length > 0);
  return { items, more: [...document.querySelectorAll('.pagination a')].some(a => a.textContent?.trim() === 'Next') };
}
type Item = ReturnType<typeof listing>['items'][number];
function notation(line: string) {
  const k = line.indexOf('//');
  const moves = k < 0 ? line : line.slice(0, k);
  // A prime immediately followed by a layer prefix belongs to the previous move.
  const separated = moves.replace(/[’‘′＇]/g, "'").replace(/'(?=\d+(?:-\d+)?[rludfbRLUDFB])/g, "' ");
  return normalizeReconMoveSuffixOrder(separated)
    .replace(/(?<![A-Za-z0-9])(\d*)b(?=2?'?(?![A-Za-z0-9]))/g, '$1Bw') + (k < 0 ? '' : line.slice(k));
}
function video(raw: string) {
  if (!raw) return '';
  const url = new URL(raw, indexUrl);
  if (!['https:', 'http:'].includes(url.protocol)) return '';
  const yt = /^(?:www\.)?youtube(?:-nocookie)?\.com$/.test(url.hostname) && /^\/(?:embed|live)\/([\w-]{11})\/?$/.exec(url.pathname);
  if (!yt) return url.href;
  const start = url.search.match(/[?&](?:start|t)=(\d+)s?(?:&|$)/)?.[1];
  return 'https://www.youtube.com/watch?v=' + yt[1] + (start && /^\d+s?$/.test(start) ? '&t=' + parseInt(start) + 's' : '');
}
function detail(row: Item, html: string) {
  const { document } = parseHTML(html);
  assert.equal(document.querySelector('#solver-link')?.textContent?.trim(), row.person);
  assert.equal(document.querySelector('#reconstructor-link')?.textContent?.trim(), row.reconstructor);
  const title = document.querySelector('h1')?.textContent;
  assert(title?.includes(row.event) && Number(title.match(/ - ([.\d]+) [4-7]x[4-7] solve/)?.[1]) === row.single, title);
  const block = document.querySelector('#reconstruction');
  assert(block);
  // The setup can wrap across many lines, or be absent. For absent setups
  // the external player uses an orientation and type=alg, not a scramble.
  const link = document.querySelector('a[href*="alg.cubing.net/?"]')?.getAttribute('href');
  assert(link);
  const player = new URL(link).searchParams;
  const noSetup = player.get('type') === 'alg';
  const lines = (s: string) => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const visible = lines((block.textContent ?? '').trim());
  const flatten = (s: string) => s.replace(/\s/g, '');
  const algorithm = (player.get('alg') ?? '').replace(/&#45;/g, '-');
  const playerSetup = (player.get('setup') ?? '').replace(/&#45;/g, '-');
  const setup = noSetup ? '' : playerSetup;
  assert.equal(flatten(visible.join('')), flatten(setup + algorithm), 'Player and displayed notation disagree');
  // A copied player URL sometimes leaves its puzzle parameter attached to
  // the final move. Only strip the exact puzzle suffix for the selected event.
  const suffix = '&puzzle=' + row.event + 'x' + row.event[0];
  const rawSetup = setup.trim().endsWith(suffix) ? setup.trim().slice(0, -suffix.length) : setup;
  // Keep "misscramble" and missing-scramble notes as evidence even though
  // the simulator must only receive the moves. A player camera orientation
  // is metadata and must not be prefixed to an official scramble.
  const setupLines = lines(rawSetup);
  const setupNotes = setupLines.flatMap(l => l.includes('//') ? [l.slice(l.indexOf('//') + 2).trim()] : []);
  const scramble = setupLines.map(l => notation(l.split('//')[0].trim())).join(' ').trim();
  const solution = lines(algorithm).map(notation).join('\n');
  const stats = [...document.querySelectorAll('#solvestats tr')].map(tr =>
    [...tr.querySelectorAll('th,td')].map(c => c.textContent?.trim() ?? ''));
  const embeds = [...document.querySelectorAll('iframe[src]')].map(el => el.getAttribute('src')?.trim() ?? '').filter(Boolean);
  const urls = embeds.map(video).filter(Boolean);
  const notes = [...document.querySelectorAll('.container p')].map(p => p.textContent?.trim()).filter(Boolean).join('\n');
  const description = document.querySelector('meta[property="og:description"]')?.getAttribute('content') ?? '';
  return {...row, scramble, solution, videoUrl: urls[0] ?? '', videoUrls: urls, embeds, notes, stats,
    description, setupNotes: setupNotes.length ? setupNotes : undefined,
    playerOrientation: noSetup && playerSetup ? notation(playerSetup) : undefined,
    setupType: noSetup ? 'algorithm-only' : !scramble ? 'not-supplied' : 'supplied',
    strippedParameter: rawSetup !== setup ? suffix : undefined,
    sourceHash: createHash('sha256').update(html).digest('hex')};
}
mkdirSync(output, {recursive: true});
const items: Item[] = [];
for (let page=1; ; page++) {
  const result = listing(await snapshot('list-' + page + '.html', indexUrl + (page > 1 ? '&page=' + page : '')));
  assert(!items.length || items.at(-1)!.id > result.items[0].id, 'Pagination repeated or shifted');
  items.push(...result.items);
  if (!result.more) break;
}
assert(items.every((row,i) => i === 0 || row.id < items[i - 1].id), 'Duplicate ID or shifted pagination');
save('index.json', items);
const all = new Map<number, ReturnType<typeof detail>>();
const checks = new Map<number, unknown>();
const errors = new Map<number, string>();
function exportSnapshot() {
  save('rows.json', items.flatMap(item=>all.get(item.id)??[]));
  save('checks.json', Object.fromEntries(checks));
  save('errors.json', Object.fromEntries(errors));
  console.log(new Date(), all.size, items.length, errors.size);
}
try {
  for (const item of items) {
    const filename = item.id + '.html';
    const html = await snapshot(filename, item.sourceUrl);
    try {
      const row = detail(item, html);
      const { status } = await checkReconCompletion(row);
      const { scramble, solution, sourceHash } = row;
      const reason = status === 'solved' ? undefined
        : !scramble ? 'source-no-scramble'
        : row.setupNotes?.some(note => /\bmis[- ]?s?crambl/i.test(note)) ? 'source-misscramble'
        : row.tags.includes('[+2]') ? 'source-penalty'
        : /can.t really see/i.test(solution.split('\n').at(-1)!) ? 'source-partial'
        : /^'\s/m.test(solution) ? 'source-detached-prime'
        : 'source-replay-' + status;
      checks.set(row.id, {status, solution, scramble, reason, sourceHash});
      all.set(item.id, row);
    } catch (e) {
      errors.set(item.id,String(e));
    }
    if (values.fetch && all.size % 10 === 0) exportSnapshot();
  }
} finally {
  exportSnapshot();
}
if (errors.size) process.exitCode = 1;
