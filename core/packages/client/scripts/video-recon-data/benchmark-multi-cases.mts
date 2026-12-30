/** Only the evaluation harness opens a manifest or a take file. */
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { VIDEO_EVENTS, type VideoEvent } from '../../lib/video-recon/multi/types';
import { runDirectory } from './sets.mts';
import { referenceTurns, type Labels, type ReferenceTurn } from './benchmark-multi-score.mts';
import type { Selection } from './benchmark-multi-pixels.mts';
import type { Evaluation, ReferenceRange } from './benchmark-multi-path.mts';

export const root = resolve(import.meta.dirname, '../../../../..');
export const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
export const read = <T,>(path: string): T => JSON.parse(readFileSync(path, 'utf8'));
export async function videoDigest(file: string) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

interface Entry extends Selection, Pick<Evaluation, 'solvedAtEnd' | 'notation' | 'evidence'> {
  id: string; event: VideoEvent; file: string; source?: string; sourcePage?: string;
  sourceType?: string; type?: string; reference?: string; normalization?: string;
  excludeFromScoring?: boolean; scope?: string; coverage?: string;
  scramble?: string | string[] | null; scrambleOrigin?: string; moves?: Labels; sha256?: string;
}

export interface Clip {
  set: string; id: string; event: VideoEvent;
  file: string; sha256: string; manifest: string; manifestSha256: string;
  source?: string; sourceType?: string; reference?: string; normalization?: string;
  selection: Selection; expectedFrames?: number;
  scramble: string; scrambleOrigin: 'provided' | 'derived' | 'none'; truth: ReferenceTurn[] | null;
  evaluation?: Evaluation; excludedFromScoring?: boolean; referenceScope?: string;
  answerFile?: string; answerSha256?: string;
}

/** Only supplement an existing, unlabelled movie with the unsealed answer.
 * Never let an answer file change the movie, selection or scramble. */
function supplementaryAnswer(group: string, path: string, entry: Entry, sha256: string) {
  if (entry.event !== 'sq1' || path !== join(group, 'real/eval/manifest.json') || entry.moves?.length) return;
  const file = join(dirname(path), 'answers-sq1.json');
  if (!existsSync(file)) return;
  assertEvaluation(file);
  const matches = read<Entry[]>(file).filter(a => a.id === entry.id);
  if (!matches.length) return;
  const [answer] = matches;
  if (matches.length !== 1 || answer.sha256 !== sha256 || answer.event !== entry.event ||
      answer.file !== entry.file || !answer.moves?.length || answer.excludeFromScoring ||
      answer.scramble !== undefined && answer.scramble !== entry.scramble) {
    throw new Error('Conflicting independent answer for ' + entry.id);
  }
  return { answer, answerFile: relative(root, file), answerSha256: digest(file) };
}

/** Evidence for reference interpretation stays separate from the original
 * manifest. Bind it by both ID and movie SHA, never by name alone. */
export function evaluationFor(path: string, id: string, sha256: string, defaults: Evaluation = {}, event?: VideoEvent): Evaluation {
  const extra = join(dirname(path), 'evaluation.json');
  let evaluation = defaults;
  if (existsSync(extra) && basename(path) === 'manifest.json') {
    assertEvaluation(extra);
    const rows = read<(Evaluation & {id: string; sha256: string})[]>(extra).filter(r => r.id === id);
    if (rows.length > 1 || rows[0] && rows[0].sha256 !== sha256) throw new Error('Conflicting evaluation metadata for ' + id);
    if (rows[0]) {
      const { solvedAtEnd, notation, evidence } = rows[0];
      if (solvedAtEnd !== undefined && defaults.solvedAtEnd !== undefined && defaults.solvedAtEnd !== solvedAtEnd ||
          notation !== undefined && defaults.notation !== undefined && defaults.notation !== notation) {
        throw new Error('Conflicting evaluation metadata for ' + id);
      }
      evaluation = {
        solvedAtEnd: solvedAtEnd ?? defaults.solvedAtEnd, notation: notation ?? defaults.notation,
        evidence: evidence ?? defaults.evidence, source: relative(root, extra), sourceSha256: digest(extra),
      };
    }
  }
  if (evaluation.solvedAtEnd !== undefined && typeof evaluation.solvedAtEnd !== 'boolean' ||
      evaluation.notation !== undefined && !['lowcubes', 'simulator'].includes(evaluation.notation)) {
    throw new Error('Bad reference metadata for ' + id);
  }
  // A local range is an annotation of the parent movie. Never turn
  // independent reference boundaries into a decode selection or request.
  const ranges = join(dirname(path), 'ranges.json');
  if (basename(path) === 'manifest.json' && existsSync(ranges)) {
    assertEvaluation(ranges);
    const entries = read<ReferenceRange[]>(ranges).filter(r => r.parentId === id);
    const seen = new Set<string>();
    for (const r of entries) {
      if (!r.id || r.sha256 !== sha256 || event && r.event !== event || seen.has(r.kind) ||
          !['prefix', 'suffix'].includes(r.kind) || !Number.isFinite(r.start) || !Number.isFinite(r.end) ||
          r.start < 0 || r.end <= r.start || !Array.isArray(r.moves) || !r.moves.length) {
        throw new Error('Invalid or conflicting range for ' + id);
      }
      seen.add(r.kind);
      r.moves = referenceTurns(r.moves)!;
      if (r.moves.some((move, i) => move.startSeconds === undefined || move.endSeconds === undefined ||
          move.startSeconds < r.start || move.endSeconds > r.end || (i > 0 && move.startSeconds < r.moves[i - 1].startSeconds!))) {
        throw new Error('Missing, unordered or out-of-range reference timing for ' + r.id);
      }
    }
    if (entries.length) evaluation = {
      ...evaluation, ranges: { source: relative(root, ranges), sha256: digest(ranges), entries },
    };
  }
  return evaluation;
}

function sources(group: string, set: string, manifest?: string): [string, Entry, number?][] {
  if (manifest) {
    assertEvaluation(manifest);
    if (basename(realpathSync(manifest)) === 'ranges.json') throw new Error('Use the parent manifest, ranges are scoring-only');
    const entries = read<Entry[]>(manifest);
    if (!Array.isArray(entries)) throw new Error('Expected manifest array in ' + manifest);
    return entries.map(item => [manifest, item]);
  }
  const route = set.startsWith('development-') ? 'public/' + set : set;
  const split = /^(real|public)\/([^/]+)(?:\/([\w-]+)(?:\.json)?)?$/.exec(route);
  if (split || set === 'real' || set === 'public' || set === 'baseline' || set === 'special') {
    const directory = split ? runDirectory(join(group, split[1]), split[2])
      : set === 'real' || set === 'public' ? join(group, set, 'eval') : join(group, 'real', set);
    assertEvaluation(directory);
    if (split?.[3]) return sources(group, set, runDirectory(directory, split[3]) + '.json');
    const list = join(directory, 'manifest.json');
    if (existsSync(list)) return sources(group, set, list);
    return readdirSync(join(directory, 'clips')).filter(f => f.endsWith('.mp4')).sort().map(file => {
      const id = file.slice(0, -4);
      const ref = join(directory, 'reference', id + '.json');
      const data = read<Entry & { solution?: Labels; resultsUrl?: string }>(ref);
      if (data.id && data.id !== id) throw new Error('Reference mismatch for ' + file);
      return [ref, { id, event: data.event, file: '../clips/' + file, sha256: data.sha256,
        scramble: data.scramble, scrambleOrigin: data.scrambleOrigin, moves: data.moves ?? data.solution, source: data.source ?? data.resultsUrl,
        sourceType: data.sourceType }];
    });
  }
  const demo = set === 'demo';
  const base = demo ? join(root, '.local-data/recon-synthetic') : runDirectory(join(group, 'fast/runs'), set);
  assertEvaluation(base);
  const prefix = demo ? 'demo-' : '';
  return VIDEO_EVENTS.flatMap<[string, Entry, number?]>(event => {
    const dir = join(base, prefix + event);
    if (!existsSync(dir) || demo && event === '333') return [];
    const path = join(dir, 'take.json');
    const take = read<Pick<Entry, 'scramble' | 'moves'> & { puzzle: string; schema: string; solved?: boolean }>(path);
    if (take.puzzle !== event || !take.moves?.length) throw new Error('Incomplete reference in ' + path);
    const completed = join(dir, 'complete.json');
    const info = existsSync(completed) ? read<{ frames: number; hashes?: Record<string, string> }>(completed) : undefined;
    const hashes = info?.hashes;
    if (hashes && hashes['take.json'] !== digest(path)) throw new Error('Label digest changed in ' + path);
    return [[path, { id: event, event, file: 'solve.mp4', sourceType: take.schema, solvedAtEnd: take.solved,
      sha256: hashes?.['solve.mp4'], scramble: take.scramble, moves: take.moves }, info?.frames]];
  });
}

function assertEvaluation(file: string) {
  if (realpathSync(file).split('/').includes('train-only')) throw new Error('Training data cannot be evaluated here');
}

export async function loadClips(group: string, sets: string[], events: string[], ids: string[], manifest?: string) {
  const clips: Clip[] = [];
  for (const set of sets) {
    const entries = sources(group, set, set === 'manifest' ? manifest : undefined);
    if (!entries.length) throw new Error('Empty dataset ' + set);
    for (const [path, entry, expectedFrames] of entries) {
      const { event, id, start, end, crop, transform, normalization } = entry;
      if (!VIDEO_EVENTS.includes(event) || !id || !entry.file) throw new Error('Expected event, id and file in ' + path);
      if (events.length && !events.includes(event) || ids.length && !ids.includes(id)) continue;
      if (clips.some(c => c.set === set && c.id === id)) throw new Error('Repeated clip ID ' + id);
      const file = resolve(dirname(path), entry.file);
      assertEvaluation(path);
      assertEvaluation(file);
      const sha256 = await videoDigest(file);
      if (entry.sha256 && sha256 !== entry.sha256.toLowerCase()) throw new Error('Video digest changed in ' + file);
      // Some demonstrations supply an equivalent setup derived from the
      // answer for playback. It must never reach the solver or state checks.
      const derived = entry.scrambleOrigin === 'derived' || basename(realpathSync(path)) === 'demonstration-setups.json';
      const excluded = entry.excludeFromScoring === true || entry.scope === 'unlabelled';
      const extra = excluded ? undefined : supplementaryAnswer(group, path, entry, sha256);
      const labels = extra?.answer ?? entry;
      const sourceManifest = relative(root, path);
      if (clips.some(c => c.id === id && c.sha256 === sha256 && (c.manifest === sourceManifest ||
          c.answerFile === sourceManifest || extra && (extra.answerFile === c.manifest || extra.answerFile === c.answerFile)))) {
        throw new Error('Duplicate independent answer for ' + id);
      }
      const scramble = derived || excluded ? '' : (Array.isArray(entry.scramble) ? entry.scramble.join(' ') : entry.scramble ?? '').trim();
      clips.push({
        set, id, event, file: relative(root, file), sha256, manifest: sourceManifest, manifestSha256: digest(path),
        source: entry.source ?? entry.sourcePage, sourceType: entry.sourceType ?? entry.type, normalization,
        reference: entry.reference && !/^https?:\/\//i.test(entry.reference)
          ? relative(root, resolve(dirname(path), entry.reference)) : entry.reference,
        selection: { start, end, crop, transform }, expectedFrames, scramble, truth: excluded ? null : referenceTurns(labels.moves),
        answerFile: extra?.answerFile, answerSha256: extra?.answerSha256,
        excludedFromScoring: excluded, referenceScope: entry.scope ?? entry.coverage,
        scrambleOrigin: derived ? 'derived' : scramble ? 'provided' : 'none',
        evaluation: excluded ? undefined : evaluationFor(path, id, sha256, {
          solvedAtEnd: labels.solvedAtEnd, notation: labels.notation, evidence: labels.evidence,
        }, event),
      });
    }
  }
  const missing = [...events.filter(e => !clips.some(c => c.event === e)), ...ids.filter(id => !clips.some(c => c.id === id))];
  if (missing.length || !clips.length) throw new Error('No input for requested selection ' + missing.join(', '));
  return clips;
}
