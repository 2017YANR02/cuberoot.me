import { Hono } from 'hono';
import {
  canonicalize3x3WideMoves,
  deleteAuf,
  etm,
  flattenAlg,
  gen,
  htm,
  mergeAdjacentMoves,
  qtm,
  relabelYMoveString,
  sqtm,
  stm,
  stripComments,
  tokenizeMoves,
} from '@cuberoot/shared/alg-notation';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { applyMirrorGen } from '@cuberoot/shared/alg-mirror';
import { generateTimerScramble, type EventId } from '@cuberoot/shared/timer';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/apply-token';
import { isSolved } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { walkMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { solveTimerSmallHints } from '@cuberoot/puzzle-solvers/timer-small-hints';
import {
  clockMovesToString,
  clockStateFromAlg,
  parseClockMoves,
  solveClock,
} from '@cuberoot/puzzle-solvers/clock';
import { parseIvyScramble, solveIvy } from '@cuberoot/puzzle-solvers/ivy';
import {
  CFOP_METHOD,
  solveCFOP,
  solveEODR,
  solveMethod,
  solvePetrus,
  solveRoux,
  solveZZ,
} from '@cuberoot/puzzle-solvers/timer-333-step';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit } from '../utils/recon_helpers.js';

export const publicToolsRoutes = new Hono();

const NO_STORE = 'no-store';
const CACHE_24H = 'public, max-age=86400';

// ── 1. GET /v1/scramble/generate ─────────────────────────────────────────────

const SCRAMBLE_EVENT_MAP: Record<string, { canonical: string; timerEvent: EventId; maxCount: number }> = {
  '333': { canonical: '333', timerEvent: '333', maxCount: 20 },
  '222': { canonical: '222', timerEvent: '222', maxCount: 20 },
  '444': { canonical: '444', timerEvent: '444', maxCount: 5 },
  '555': { canonical: '555', timerEvent: '555', maxCount: 20 },
  '666': { canonical: '666', timerEvent: '666', maxCount: 10 },
  '777': { canonical: '777', timerEvent: '777', maxCount: 10 },
  '333bf': { canonical: '333bf', timerEvent: '333bld', maxCount: 20 },
  '333bld': { canonical: '333bf', timerEvent: '333bld', maxCount: 20 },
  '333fm': { canonical: '333fm', timerEvent: '333fm', maxCount: 20 },
  '333oh': { canonical: '333oh', timerEvent: '333oh', maxCount: 20 },
  clock: { canonical: 'clock', timerEvent: 'clock', maxCount: 20 },
  minx: { canonical: 'minx', timerEvent: 'mega', maxCount: 20 },
  mega: { canonical: 'minx', timerEvent: 'mega', maxCount: 20 },
  pyram: { canonical: 'pyram', timerEvent: 'pyra', maxCount: 20 },
  pyra: { canonical: 'pyram', timerEvent: 'pyra', maxCount: 20 },
  skewb: { canonical: 'skewb', timerEvent: 'skewb', maxCount: 20 },
  sq1: { canonical: 'sq1', timerEvent: 'sq1', maxCount: 5 },
  '444bf': { canonical: '444bf', timerEvent: '444bld', maxCount: 5 },
  '444bld': { canonical: '444bf', timerEvent: '444bld', maxCount: 5 },
  '555bf': { canonical: '555bf', timerEvent: '555bld', maxCount: 20 },
  '555bld': { canonical: '555bf', timerEvent: '555bld', maxCount: 20 },
  fto: { canonical: 'fto', timerEvent: 'fto', maxCount: 5 },
  baby_fto: { canonical: 'baby_fto', timerEvent: 'baby_fto', maxCount: 20 },
  kilominx: { canonical: 'kilominx', timerEvent: 'kilominx', maxCount: 20 },
  gear: { canonical: 'gear', timerEvent: 'gear', maxCount: 20 },
  ivy: { canonical: 'ivy', timerEvent: 'ivy', maxCount: 20 },
  redi: { canonical: 'redi', timerEvent: 'redi', maxCount: 20 },
  redi_cube: { canonical: 'redi', timerEvent: 'redi', maxCount: 20 },
  pyraminx_duo: { canonical: 'pyraminx_duo', timerEvent: 'pyraminx_duo', maxCount: 20 },
};

export const SUPPORTED_SCRAMBLE_EVENTS = [
  '333', '222', '444', '555', '666', '777',
  '333bf', '333fm', '333oh', 'clock', 'minx', 'pyram', 'skewb', 'sq1',
  '444bf', '555bf',
  'fto', 'baby_fto', 'kilominx', 'gear', 'ivy', 'redi', 'pyraminx_duo',
] as const;

publicToolsRoutes.get('/scramble/generate', async (c) => {
  c.header('Cache-Control', NO_STORE);
  checkRateLimit(getIp(c), { bucket: 'public-scramble-gen', max: 60 });

  const rawEvent = (c.req.query('event') ?? '333').trim().toLowerCase();
  const spec = SCRAMBLE_EVENT_MAP[rawEvent];
  if (!spec) {
    return c.json({
      error: `Unsupported event "${rawEvent}"`,
      supportedEvents: SUPPORTED_SCRAMBLE_EVENTS,
    }, 400);
  }

  const rawCount = c.req.query('count');
  const parsedCount = rawCount == null ? 1 : Number(rawCount);
  if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > spec.maxCount) {
    return c.json({
      error: `count must be an integer between 1 and ${spec.maxCount} for event "${spec.canonical}"`,
    }, 400);
  }

  const scrambles: string[] = [];
  for (let i = 0; i < parsedCount; i++) {
    const result = await generateTimerScramble({ event: spec.timerEvent });
    if (!result.ok || result.kind !== 'generated' || !result.scramble.trim()) {
      return c.json({ error: `Failed to generate scramble for ${spec.canonical}` }, 503);
    }
    scrambles.push(result.scramble.trim());
  }

  return c.json({
    event: spec.canonical,
    count: scrambles.length,
    scrambles,
  });
});

// ── 2. GET / POST /v1/alg/analyze ────────────────────────────────────────────

const MAX_ALG_CHARS = 2000;
const MAX_ALG_TOKENS = 400;

function analyzeAlgorithmPayload(rawAlg: unknown) {
  if (typeof rawAlg !== 'string') {
    return { error: 'alg must be a non-empty string', status: 400 as const };
  }
  const input = rawAlg.trim();
  if (!input) return { error: 'alg is required', status: 400 as const };
  if (input.length > MAX_ALG_CHARS) {
    return { error: `alg exceeds ${MAX_ALG_CHARS} characters`, status: 400 as const };
  }

  const cleaned = stripComments(input).trim();
  const flattened = flattenAlg(cleaned).trim();
  const { moves, junk } = tokenizeMoves(flattened);
  if (junk.length > 0) {
    return { error: `Unrecognized move notation: ${junk.slice(0, 8).join(' ')}`, junk, status: 400 as const };
  }
  if (moves.length === 0) {
    return { error: 'No valid moves found in alg', status: 400 as const };
  }
  if (moves.length > MAX_ALG_TOKENS) {
    return { error: `Too many moves (max ${MAX_ALG_TOKENS})`, status: 400 as const };
  }

  const flatMoveStr = moves.map(m => m.raw).join(' ');
  const simplified = mergeAdjacentMoves(flatMoveStr);
  const canonical3x3 = canonicalize3x3WideMoves(flatMoveStr);
  const withoutLeadingAuf = deleteAuf(flatMoveStr);
  const inverse = invertAlg(flatMoveStr);

  const safeTransform = (fn: () => string): string => {
    try { return fn(); } catch { return ''; }
  };

  return {
    status: 200 as const,
    body: {
      input,
      flattened: flatMoveStr,
      canonical3x3,
      simplified,
      withoutLeadingAuf,
      inverse,
      mirrors: {
        lr: safeTransform(() => applyMirrorGen(flatMoveStr, 'lr')),
        fb: safeTransform(() => applyMirrorGen(flatMoveStr, 'fb')),
        y2: safeTransform(() => applyMirrorGen(flatMoveStr, 'y2')),
      },
      rotatedY: {
        y: safeTransform(() => relabelYMoveString(flatMoveStr, 1)),
        y2: safeTransform(() => relabelYMoveString(flatMoveStr, 2)),
        yPrime: safeTransform(() => relabelYMoveString(flatMoveStr, 3)),
      },
      gen: gen(flatMoveStr),
      metrics: {
        htm: htm(flatMoveStr),
        qtm: qtm(flatMoveStr),
        stm: stm(flatMoveStr),
        sqtm: sqtm(flatMoveStr),
        etm: etm(flatMoveStr),
      },
      moveCount: moves.length,
      tokens: moves.map(m => ({
        raw: m.raw,
        family: m.family,
        ...(m.layer ? { layer: m.layer } : {}),
        amount: m.amount,
        kind: m.kind,
      })),
    },
  };
}

publicToolsRoutes.get('/alg/analyze', (c) => {
  checkRateLimit(getIp(c), { bucket: 'public-alg-analyze', max: 120 });
  const res = analyzeAlgorithmPayload(c.req.query('alg'));
  if (res.status !== 200) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: res.error, ...(res.junk ? { junk: res.junk } : {}) }, res.status);
  }
  c.header('Cache-Control', CACHE_24H);
  return c.json(res.body);
});

publicToolsRoutes.post('/alg/analyze', async (c) => {
  c.header('Cache-Control', NO_STORE);
  checkRateLimit(getIp(c), { bucket: 'public-alg-analyze', max: 120 });
  const body = await c.req.json<{ alg?: unknown }>().catch(() => null);
  const res = analyzeAlgorithmPayload(body?.alg);
  if (res.status !== 200) {
    return c.json({ error: res.error, ...(res.junk ? { junk: res.junk } : {}) }, res.status);
  }
  return c.json(res.body);
});

// ── 3. POST /v1/recon/analyze ────────────────────────────────────────────────

const MAX_RECON_SCRAMBLE_CHARS = 500;
const MAX_RECON_SOLUTION_CHARS = 4000;
const MAX_RECON_MOVES = 500;
const RECON_METHODS = new Set(['cfop', 'roux', 'zz']);

publicToolsRoutes.post('/recon/analyze', async (c) => {
  c.header('Cache-Control', NO_STORE);
  checkRateLimit(getIp(c), { bucket: 'public-recon-analyze', max: 60 });

  const body = await c.req.json<{
    scramble?: unknown;
    solution?: unknown;
    method?: unknown;
    timeMs?: unknown;
  }>().catch(() => null);

  if (!body || typeof body.scramble !== 'string' || typeof body.solution !== 'string') {
    return c.json({ error: 'scramble and solution strings are required' }, 400);
  }
  const scrambleRaw = stripComments(body.scramble).trim();
  const solutionRaw = stripComments(body.solution).trim();
  if (!scrambleRaw || !solutionRaw) {
    return c.json({ error: 'scramble and solution must be non-empty' }, 400);
  }
  if (scrambleRaw.length > MAX_RECON_SCRAMBLE_CHARS || solutionRaw.length > MAX_RECON_SOLUTION_CHARS) {
    return c.json({ error: 'scramble or solution exceeds maximum length' }, 400);
  }

  const method = typeof body.method === 'string' ? body.method.trim().toLowerCase() : 'cfop';
  if (!RECON_METHODS.has(method)) {
    return c.json({ error: 'method must be one of: cfop, roux, zz' }, 400);
  }

  let timeMs: number | null = null;
  if (body.timeMs !== undefined && body.timeMs !== null) {
    if (typeof body.timeMs !== 'number' || !Number.isFinite(body.timeMs) || body.timeMs <= 0 || body.timeMs > 3_600_000) {
      return c.json({ error: 'timeMs must be a positive number up to 3600000' }, 400);
    }
    timeMs = Math.round(body.timeMs);
  }

  const scrambleFlat = flattenAlg(scrambleRaw).trim();
  const scrambleParsed = tokenizeMoves(scrambleFlat);
  if (scrambleParsed.junk.length > 0 || scrambleParsed.moves.length === 0) {
    return c.json({ error: 'Invalid scramble notation', junk: scrambleParsed.junk }, 400);
  }

  const solutionFlat = flattenAlg(solutionRaw).trim();
  const solutionParsed = tokenizeMoves(solutionFlat);
  if (solutionParsed.junk.length > 0 || solutionParsed.moves.length === 0) {
    return c.json({ error: 'Invalid solution notation', junk: solutionParsed.junk }, 400);
  }
  if (solutionParsed.moves.length > MAX_RECON_MOVES) {
    return c.json({ error: `Solution exceeds ${MAX_RECON_MOVES} moves` }, 400);
  }

  const scrambleNormalized = scrambleParsed.moves.map(m => m.raw).join(' ');
  const solutionMoves = solutionParsed.moves.map(m => m.raw);
  const solutionNormalized = solutionMoves.join(' ');

  let state = applyScramble(3, scrambleNormalized);
  for (const token of solutionMoves) {
    state = applyOneToken(state, token);
  }
  const solved = isSolved(state);

  const syntheticMoves = solutionMoves.map((m, idx) => ({ m, ts: (idx + 1) * 100 }));
  const totalSyntheticMs = timeMs ?? (solutionMoves.length + 1) * 100;
  const walk = walkMethod(method, scrambleNormalized, syntheticMoves, totalSyntheticMs);

  let prevEnd = -1;
  const stages = (walk?.stages ?? []).map(stage => {
    const reached = stage.endIdx !== null;
    const moves = reached && stage.endIdx! >= 0 && !stage.skipped
      ? solutionMoves.slice(prevEnd + 1, stage.endIdx! + 1)
      : [];
    if (reached && stage.endIdx! > prevEnd) prevEnd = stage.endIdx!;
    const alg = moves.join(' ');
    return {
      key: stage.key,
      en: stage.en,
      zh: stage.zh,
      reached,
      skipped: stage.skipped,
      moves,
      alg,
      htm: stage.turns ?? (alg ? htm(alg) : 0),
    };
  });

  const rotations = solutionParsed.moves.filter(m => m.kind === 'rotation').length;
  const htmCount = htm(solutionNormalized);
  const qtmCount = qtm(solutionNormalized);
  const stmCount = stm(solutionNormalized);
  const sqtmCount = sqtm(solutionNormalized);
  const etmCount = etm(solutionNormalized);

  return c.json({
    method,
    solved,
    metrics: {
      htm: htmCount,
      qtm: qtmCount,
      stm: stmCount,
      sqtm: sqtmCount,
      etm: etmCount,
      rotations,
      tps: timeMs ? Number((htmCount / (timeMs / 1000)).toFixed(2)) : null,
      etps: timeMs ? Number((etmCount / (timeMs / 1000)).toFixed(2)) : null,
    },
    stages,
  });
});

// ── 4. GET /v1/solve/substep ─────────────────────────────────────────────────

export const SUPPORTED_SOLVE_PUZZLES = [
  '222', 'pyram', 'skewb', 'clock', 'ivy',
  '333-cross', '333-cfop', '333-roux', '333-petrus', '333-zz', '333-eodr',
] as const;

const SOLVE_PUZZLE_ALIASES: Record<string, (typeof SUPPORTED_SOLVE_PUZZLES)[number]> = {
  '222': '222',
  pyram: 'pyram',
  pyra: 'pyram',
  skewb: 'skewb',
  clock: 'clock',
  ivy: 'ivy',
  '333-cross': '333-cross',
  cross: '333-cross',
  '333-cfop': '333-cfop',
  cfop: '333-cfop',
  '333-roux': '333-roux',
  roux: '333-roux',
  '333-petrus': '333-petrus',
  petrus: '333-petrus',
  '333-zz': '333-zz',
  zz: '333-zz',
  '333-eodr': '333-eodr',
  eodr: '333-eodr',
};

const MAX_SOLVE_SCRAMBLE_CHARS = 400;

function validateSimpleMoves(scramble: string, tokenRe: RegExp): string[] | null {
  const toks = scramble.trim().split(/\s+/).filter(Boolean);
  if (toks.length === 0 || toks.length > 80) return null;
  for (const tok of toks) {
    if (!tokenRe.test(tok)) return null;
  }
  return toks;
}

publicToolsRoutes.get('/solve/substep', (c) => {
  checkRateLimit(getIp(c), { bucket: 'public-solve-substep', max: 30 });

  const rawPuzzle = (c.req.query('puzzle') ?? '').trim().toLowerCase();
  const puzzle = SOLVE_PUZZLE_ALIASES[rawPuzzle];
  if (!puzzle) {
    c.header('Cache-Control', NO_STORE);
    return c.json({
      error: `Unsupported puzzle "${rawPuzzle}"`,
      supportedPuzzles: SUPPORTED_SOLVE_PUZZLES,
    }, 400);
  }

  const scramble = (c.req.query('scramble') ?? '').trim();
  if (!scramble || scramble.length > MAX_SOLVE_SCRAMBLE_CHARS) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: `scramble is required (1 to ${MAX_SOLVE_SCRAMBLE_CHARS} characters)` }, 400);
  }

  try {
    if (puzzle === '222') {
      const toks = validateSimpleMoves(scramble, /^[URFDLB][2']?$/);
      if (!toks) {
        c.header('Cache-Control', NO_STORE);
        return c.json({ error: 'Invalid 2x2 scramble notation (expected U R F D L B moves)' }, 400);
      }
      const res = solveTimerSmallHints('222', toks.join(' '));
      c.header('Cache-Control', CACHE_24H);
      return c.json({
        puzzle,
        scramble: toks.join(' '),
        solution: res.full.moves.join(' '),
        length: res.full.length,
        faces: res.faces.map(f => ({ face: f.face, solution: f.moves.join(' '), length: f.moves.length })),
      });
    }

    if (puzzle === 'pyram') {
      const toks = validateSimpleMoves(scramble, /^[ULRBulrb]'?$/);
      if (!toks) {
        c.header('Cache-Control', NO_STORE);
        return c.json({ error: 'Invalid Pyraminx scramble notation (expected U L R B and tip u l r b moves)' }, 400);
      }
      const res = solveTimerSmallHints('pyra', toks.join(' '));
      c.header('Cache-Control', CACHE_24H);
      return c.json({
        puzzle,
        scramble: toks.join(' '),
        solution: res.full.moves.join(' '),
        length: res.full.length,
        vFirst: res.faces.map(f => ({ face: f.face, solution: f.moves.join(' '), length: f.moves.length })),
      });
    }

    if (puzzle === 'skewb') {
      const toks = validateSimpleMoves(scramble, /^[RULB][2']?$/);
      if (!toks) {
        c.header('Cache-Control', NO_STORE);
        return c.json({ error: 'Invalid Skewb scramble notation (expected R U L B moves)' }, 400);
      }
      const res = solveTimerSmallHints('skewb', toks.join(' '));
      c.header('Cache-Control', CACHE_24H);
      return c.json({
        puzzle,
        scramble: toks.join(' '),
        solution: res.full.moves.join(' '),
        length: res.full.length,
        faces: res.faces.map(f => ({ face: f.face, solution: f.moves.join(' '), length: f.moves.length })),
      });
    }

    if (puzzle === 'clock') {
      const parsed = parseClockMoves(scramble);
      if (parsed.length === 0) {
        c.header('Cache-Control', NO_STORE);
        return c.json({ error: 'Invalid Clock scramble notation' }, 400);
      }
      const state = clockStateFromAlg(scramble);
      const sol = solveClock(state);
      const formatted = clockMovesToString(sol.moves);
      c.header('Cache-Control', CACHE_24H);
      return c.json({
        puzzle,
        scramble,
        solution: formatted,
        length: sol.moves.length,
      });
    }

    if (puzzle === 'ivy') {
      const parsed = parseIvyScramble(scramble);
      if (parsed.length === 0) {
        c.header('Cache-Control', NO_STORE);
        return c.json({ error: 'Invalid Ivy Cube scramble notation (expected R L D B moves)' }, 400);
      }
      const sol = solveIvy(scramble);
      c.header('Cache-Control', CACHE_24H);
      return c.json({
        puzzle,
        scramble,
        solution: sol.solution,
        length: sol.length,
      });
    }

    // 3x3 step-by-step solvers
    const toks = validateSimpleMoves(scramble, /^[URFDLB][2']?$/);
    if (!toks) {
      c.header('Cache-Control', NO_STORE);
      return c.json({ error: 'Invalid 3x3 scramble notation (expected U R F D L B face turns)' }, 400);
    }
    const norm = toks.join(' ');
    const result = puzzle === '333-cross'
      ? solveMethod(norm, [CFOP_METHOD[0]])
      : puzzle === '333-cfop'
        ? solveCFOP(norm)
        : puzzle === '333-roux'
          ? solveRoux(norm)
          : puzzle === '333-petrus'
            ? solvePetrus(norm)
            : puzzle === '333-zz'
              ? solveZZ(norm)
              : solveEODR(norm);

    const stages = result.stages.map(st => ({
      name: st.head,
      moves: st.moves,
      solution: st.moves.join(' '),
      length: st.moves.length,
      ...(st.failed ? { failed: true } : {}),
    }));
    const fullMoves = stages.flatMap(st => st.moves);
    c.header('Cache-Control', CACHE_24H);
    return c.json({
      puzzle,
      scramble: norm,
      totalMoves: fullMoves.length,
      solution: fullMoves.join(' '),
      stages,
    });
  } catch (err) {
    c.header('Cache-Control', NO_STORE);
    const msg = err instanceof Error ? err.message : String(err);
    return c.json({ error: `Solve failed: ${msg}` }, 400);
  }
});
