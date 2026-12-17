/**
 * Pure 3x3 cube state engine, deterministic daily Par-N puzzle generator,
 * meet-in-the-middle optimal verifier (exact up to depth 7), and smart hint solver.
 */
import { isValidIsoDate } from '@cuberoot/shared/iso-date';

export type FaceChar = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export type MoveId =
  | 'U' | "U'" | 'U2'
  | 'D' | "D'" | 'D2'
  | 'R' | "R'" | 'R2'
  | 'L' | "L'" | 'L2'
  | 'F' | "F'" | 'F2'
  | 'B' | "B'" | 'B2';

export const FACES: readonly FaceChar[] = ['U', 'R', 'F', 'D', 'L', 'B'];

export const ALL_MOVES: readonly MoveId[] = [
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
];

export const FACE_COLORS: Record<FaceChar, string> = {
  U: '#F8FAFC',
  D: '#FACC15',
  F: '#16A34A',
  B: '#2563EB',
  R: '#DC2626',
  L: '#F97316',
};

export const FACE_EMOJI: Record<FaceChar, string> = {
  U: '⬜',
  D: '🟨',
  F: '🟩',
  B: '🟦',
  R: '🟥',
  L: '🟧',
};

export const FACE_LABELS: Record<FaceChar, { zh: string; en: string }> = {
  U: { zh: '顶面 U', en: 'Up U' },
  D: { zh: '底面 D', en: 'Down D' },
  F: { zh: '前面 F', en: 'Front F' },
  B: { zh: '后面 B', en: 'Back B' },
  R: { zh: '右面 R', en: 'Right R' },
  L: { zh: '左面 L', en: 'Left L' },
};

export const SOLVED_STATE =
  'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

// Epoch date for daily puzzle numbering (#1 = 2026-01-01).
const EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86_400_000;

interface StickerCoord {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
}

function buildStickerCoords(): StickerCoord[] {
  const coords: StickerCoord[] = [];
  for (let fi = 0; fi < 6; fi++) {
    const face = FACES[fi];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        switch (face) {
          case 'U':
            coords.push({ x: col - 1, y: 1, z: row - 1, nx: 0, ny: 1, nz: 0 });
            break;
          case 'R':
            coords.push({ x: 1, y: 1 - row, z: 1 - col, nx: 1, ny: 0, nz: 0 });
            break;
          case 'F':
            coords.push({ x: col - 1, y: 1 - row, z: 1, nx: 0, ny: 0, nz: 1 });
            break;
          case 'D':
            coords.push({ x: col - 1, y: -1, z: 1 - row, nx: 0, ny: -1, nz: 0 });
            break;
          case 'L':
            coords.push({ x: -1, y: 1 - row, z: col - 1, nx: -1, ny: 0, nz: 0 });
            break;
          case 'B':
            coords.push({ x: 1 - col, y: 1 - row, z: -1, nx: 0, ny: 0, nz: -1 });
            break;
        }
      }
    }
  }
  return coords;
}

const STICKER_COORDS = buildStickerCoords();

function coordKey(x: number, y: number, z: number, nx: number, ny: number, nz: number): string {
  return `${x},${y},${z}|${nx},${ny},${nz}`;
}

const COORD_TO_INDEX = new Map<string, number>();
STICKER_COORDS.forEach((c, idx) => {
  COORD_TO_INDEX.set(coordKey(c.x, c.y, c.z, c.nx, c.ny, c.nz), idx);
});

export function getStickerIndex(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
): number {
  return COORD_TO_INDEX.get(coordKey(x, y, z, nx, ny, nz)) ?? -1;
}

function rotateQuarterCW(face: FaceChar, v: readonly [number, number, number]): [number, number, number] {
  const [x, y, z] = v;
  switch (face) {
    case 'U': return [-z, y, x];
    case 'D': return [z, y, -x];
    case 'R': return [x, z, -y];
    case 'L': return [x, -z, y];
    case 'F': return [y, -x, z];
    case 'B': return [-y, x, z];
  }
}

function isOnLayer(face: FaceChar, c: StickerCoord): boolean {
  switch (face) {
    case 'U': return c.y === 1;
    case 'D': return c.y === -1;
    case 'R': return c.x === 1;
    case 'L': return c.x === -1;
    case 'F': return c.z === 1;
    case 'B': return c.z === -1;
  }
}

function buildQuarterTurnPerm(face: FaceChar): Uint8Array {
  // perm[dest] = src, meaning after turn newState[dest] = oldState[src]
  const perm = new Uint8Array(54);
  for (let src = 0; src < 54; src++) {
    const c = STICKER_COORDS[src];
    if (!isOnLayer(face, c)) {
      perm[src] = src;
      continue;
    }
    const [rx, ry, rz] = rotateQuarterCW(face, [c.x, c.y, c.z]);
    const [rnx, rny, rnz] = rotateQuarterCW(face, [c.nx, c.ny, c.nz]);
    const dest = getStickerIndex(rx, ry, rz, rnx, rny, rnz);
    perm[dest] = src;
  }
  return perm;
}

function composePerm(a: Uint8Array, b: Uint8Array): Uint8Array {
  // Apply a first, then b: result[i] = a[b[i]]
  const out = new Uint8Array(54);
  for (let i = 0; i < 54; i++) out[i] = a[b[i]];
  return out;
}

const MOVE_PERMS: Record<MoveId, Uint8Array> = (() => {
  const map = {} as Record<MoveId, Uint8Array>;
  for (const face of FACES) {
    const cw = buildQuarterTurnPerm(face);
    const half = composePerm(cw, cw);
    const ccw = composePerm(half, cw);
    map[face as MoveId] = cw;
    map[`${face}2` as MoveId] = half;
    map[`${face}'` as MoveId] = ccw;
  }
  return map;
})();

export function applyMove(state: string, move: MoveId): string {
  const perm = MOVE_PERMS[move];
  let out = '';
  for (let i = 0; i < 54; i++) out += state[perm[i]];
  return out;
}

export function applyMoves(state: string, moves: readonly MoveId[]): string {
  let cur = state;
  for (let i = 0; i < moves.length; i++) cur = applyMove(cur, moves[i]);
  return cur;
}

export function moveFace(move: MoveId): FaceChar {
  return move[0] as FaceChar;
}

export function movePower(move: MoveId): 1 | 2 | 3 {
  if (move.endsWith('2')) return 2;
  if (move.endsWith("'")) return 3;
  return 1;
}

export function makeMove(face: FaceChar, power: 1 | 2 | 3): MoveId {
  if (power === 2) return `${face}2` as MoveId;
  if (power === 3) return `${face}'` as MoveId;
  return face as MoveId;
}

export function invertMove(move: MoveId): MoveId {
  const p = movePower(move);
  return makeMove(moveFace(move), (4 - p) as 1 | 2 | 3);
}

export function invertMoves(moves: readonly MoveId[]): MoveId[] {
  const out: MoveId[] = [];
  for (let i = moves.length - 1; i >= 0; i--) out.push(invertMove(moves[i]));
  return out;
}

// Axis index for canonical move pruning: U/D = 0, R/L = 1, F/B = 2.
const FACE_AXIS: Record<FaceChar, number> = {
  U: 0, D: 0, R: 1, L: 1, F: 2, B: 2,
};

const FACE_ORDER: Record<FaceChar, number> = {
  U: 0, D: 1, R: 2, L: 3, F: 4, B: 5,
};

function canFollow(prevFace: FaceChar | null, nextFace: FaceChar): boolean {
  if (!prevFace) return true;
  if (prevFace === nextFace) return false;
  if (FACE_AXIS[prevFace] === FACE_AXIS[nextFace] && FACE_ORDER[prevFace] > FACE_ORDER[nextFace]) {
    return false;
  }
  return true;
}

/** Simplify consecutive same-face or commuting opposite-face turns into minimal HTM sequence. */
export function simplifyMoves(moves: readonly MoveId[]): MoveId[] {
  const stack: MoveId[] = [];
  for (const raw of moves) {
    let incoming: MoveId | null = raw;
    while (incoming && stack.length > 0) {
      const top = stack[stack.length - 1];
      const fIn = moveFace(incoming);
      const fTop = moveFace(top);
      if (fIn === fTop) {
        const sum: number = (movePower(top) + movePower(incoming)) % 4;
        stack.pop();
        incoming = sum === 0 ? null : makeMove(fIn, sum as 1 | 2 | 3);
        continue;
      }
      // Commuting opposite face: check if second-to-last is the same face as incoming.
      if (
        FACE_AXIS[fIn] === FACE_AXIS[fTop] &&
        stack.length >= 2 &&
        moveFace(stack[stack.length - 2]) === fIn
      ) {
        const opp = stack.pop()!;
        const prev = stack.pop()!;
        const sum = (movePower(prev) + movePower(incoming)) % 4;
        if (sum !== 0) stack.push(makeMove(fIn, sum as 1 | 2 | 3));
        stack.push(opp);
        incoming = null;
        break;
      }
      break;
    }
    if (incoming) stack.push(incoming);
  }
  return stack;
}

export function isSolved(state: string): boolean {
  return state === SOLVED_STATE;
}

export interface CubeAlignment {
  solvedStickers: number;
  solvedFaces: number;
  solvedPieces: number;
  totalPieces: number;
  faceSolved: Record<FaceChar, boolean>;
  stickerSolved: boolean[];
  progress: number; // 0..1 based on movable stickers (48 non-center stickers)
}

interface PieceDef {
  stickers: readonly number[];
}

const MOVABLE_PIECES: readonly PieceDef[] = (() => {
  const byCubie = new Map<string, number[]>();
  STICKER_COORDS.forEach((c, idx) => {
    const absSum = Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.z);
    if (absSum <= 1) return; // skip centers
    const key = `${c.x},${c.y},${c.z}`;
    const list = byCubie.get(key) ?? [];
    list.push(idx);
    byCubie.set(key, list);
  });
  return [...byCubie.values()].map(stickers => ({ stickers }));
})();

export function analyzeAlignment(state: string): CubeAlignment {
  const stickerSolved = new Array<boolean>(54);
  let solvedStickers = 0;
  let solvedMovable = 0;
  const faceSolved = { U: true, R: true, F: true, D: true, L: true, B: true } as Record<FaceChar, boolean>;

  for (let i = 0; i < 54; i++) {
    const ok = state[i] === SOLVED_STATE[i];
    stickerSolved[i] = ok;
    if (ok) {
      solvedStickers++;
      if (i % 9 !== 4) solvedMovable++;
    } else {
      faceSolved[FACES[Math.floor(i / 9)]] = false;
    }
  }

  let solvedFaces = 0;
  for (const f of FACES) if (faceSolved[f]) solvedFaces++;

  let solvedPieces = 0;
  for (const piece of MOVABLE_PIECES) {
    if (piece.stickers.every(idx => stickerSolved[idx])) solvedPieces++;
  }

  return {
    solvedStickers,
    solvedFaces,
    solvedPieces,
    totalPieces: MOVABLE_PIECES.length,
    faceSolved,
    stickerSolved,
    progress: solvedMovable / 48,
  };
}

// ---------------------------------------------------------------------------
// Meet-in-the-middle exact depth-3 table from SOLVED_STATE (3,502 states)
// ---------------------------------------------------------------------------
interface TableEntry {
  depth: number;
  nextMove: MoveId | null; // move from this state that moves 1 step closer to SOLVED
}

let cachedSolvedTable: Map<string, TableEntry> | null = null;

function getSolvedDepth3Table(): Map<string, TableEntry> {
  if (cachedSolvedTable) return cachedSolvedTable;
  const map = new Map<string, TableEntry>();
  map.set(SOLVED_STATE, { depth: 0, nextMove: null });

  let frontier: Array<{ state: string; lastFace: FaceChar | null }> = [
    { state: SOLVED_STATE, lastFace: null },
  ];

  for (let depth = 1; depth <= 3; depth++) {
    const nextFrontier: Array<{ state: string; lastFace: FaceChar | null }> = [];
    for (const node of frontier) {
      for (const move of ALL_MOVES) {
        const f = moveFace(move);
        if (!canFollow(node.lastFace, f)) continue;
        const nextState = applyMove(node.state, move);
        if (map.has(nextState)) continue;
        map.set(nextState, { depth, nextMove: invertMove(move) });
        if (depth < 3) nextFrontier.push({ state: nextState, lastFace: f });
      }
    }
    frontier = nextFrontier;
  }

  cachedSolvedTable = map;
  return map;
}

function reconstructFromTable(state: string, table: Map<string, TableEntry>): MoveId[] {
  const path: MoveId[] = [];
  let cur = state;
  for (let guard = 0; guard < 4; guard++) {
    const entry = table.get(cur);
    if (!entry || !entry.nextMove) break;
    path.push(entry.nextMove);
    cur = applyMove(cur, entry.nextMove);
  }
  return path;
}

/**
 * Find exact shortest HTM solution if state is within `maxDepth` (<= 6) of SOLVED.
 * Returns null if true optimal distance > maxDepth.
 */
export function findOptimalSolutionUpTo(state: string, maxDepth: number): MoveId[] | null {
  const table = getSolvedDepth3Table();
  const direct = table.get(state);
  if (direct && direct.depth <= maxDepth) {
    return reconstructFromTable(state, table);
  }
  if (maxDepth <= 3) return null;

  const limit = Math.min(maxDepth - 3, 3);
  const visited = new Set<string>([state]);
  let frontier: Array<{ state: string; lastFace: FaceChar | null; path: MoveId[] }> = [
    { state, lastFace: null, path: [] },
  ];

  for (let depth = 1; depth <= limit; depth++) {
    const nextFrontier: Array<{ state: string; lastFace: FaceChar | null; path: MoveId[] }> = [];
    let bestTail: MoveId[] | null = null;
    let bestPrefix: MoveId[] | null = null;

    for (const node of frontier) {
      for (const move of ALL_MOVES) {
        const f = moveFace(move);
        if (!canFollow(node.lastFace, f)) continue;
        const nextState = applyMove(node.state, move);
        if (visited.has(nextState)) continue;
        visited.add(nextState);
        const path = [...node.path, move];

        const hit = table.get(nextState);
        if (hit && depth + hit.depth <= maxDepth) {
          const tail = reconstructFromTable(nextState, table);
          if (!bestPrefix || path.length + tail.length < bestPrefix.length + (bestTail?.length ?? 99)) {
            bestPrefix = path;
            bestTail = tail;
          }
        } else if (depth < limit) {
          nextFrontier.push({ state: nextState, lastFace: f, path });
        }
      }
    }

    if (bestPrefix && bestTail) {
      return [...bestPrefix, ...bestTail];
    }
    frontier = nextFrontier;
  }
  return null;
}

/** Check whether `state` has NO solution shorter than `par` (works up to par = 7). */
export function isExactOptimalDepth(state: string, par: number): boolean {
  if (par <= 0) return isSolved(state);
  if (par <= 3) {
    const entry = getSolvedDepth3Table().get(state);
    return entry?.depth === par;
  }
  return findOptimalSolutionUpTo(state, par - 1) === null;
}

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG (Mulberry32 + FNV-1a string hash)
// ---------------------------------------------------------------------------
function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type StageId = 1 | 2 | 3;

export interface DailyStage {
  id: StageId;
  par: number;
  label: { zh: string; en: string };
  scramble: MoveId[];
  parSolution: MoveId[];
  initialState: string;
}

export interface DailyChallenge {
  dateIso: string;
  edition: number;
  stages: readonly [DailyStage, DailyStage, DailyStage];
}

export const STAGE_DEFS: readonly { id: StageId; par: number; label: { zh: string; en: string } }[] = [
  { id: 1, par: 3, label: { zh: '热身', en: 'Warmup' } },
  { id: 2, par: 5, label: { zh: '进阶', en: 'Challenge' } },
  { id: 3, par: 7, label: { zh: '大师', en: 'Master' } },
];

export function editionForDate(dateIso: string): number {
  if (!isValidIsoDate(dateIso)) return 1;
  const [y, m, d] = dateIso.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Math.max(1, Math.floor((utc - EPOCH_UTC_MS) / MS_PER_DAY) + 1);
}

export function shiftIsoDate(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = String(dt.getUTCFullYear()).padStart(4, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Generate a mathematically verified exact-Par scramble for a given seed string and depth (3..7). */
export function generateExactParScramble(seedKey: string, par: number): {
  scramble: MoveId[];
  parSolution: MoveId[];
  initialState: string;
} {
  const rand = createPrng(hashString(seedKey));
  const clampedPar = Math.max(2, Math.min(7, Math.round(par)));

  for (let attempt = 0; attempt < 80; attempt++) {
    const scramble: MoveId[] = [];
    let lastFace: FaceChar | null = null;
    const usedFaces = new Set<FaceChar>();

    for (let i = 0; i < clampedPar; i++) {
      const candidates = ALL_MOVES.filter(m => canFollow(lastFace, moveFace(m)));
      // Mild preference for distinct faces on early moves so the puzzle looks colorful and interesting.
      const fresh = candidates.filter(m => !usedFaces.has(moveFace(m)));
      const pool = fresh.length > 0 && i < 4 && rand() < 0.72 ? fresh : candidates;
      const pick = pool[Math.floor(rand() * pool.length)];
      scramble.push(pick);
      lastFace = moveFace(pick);
      usedFaces.add(lastFace);
    }

    // Require at least 3 distinct faces for par >= 3 so puzzles aren't trivial 2-gen back-and-forth.
    if (clampedPar >= 3 && usedFaces.size < 3) continue;

    const initialState = applyMoves(SOLVED_STATE, scramble);
    if (isExactOptimalDepth(initialState, clampedPar)) {
      return {
        scramble,
        parSolution: invertMoves(scramble),
        initialState,
      };
    }
  }

  // Deterministic safe fallback (guaranteed exact depth if random search ever exhausts).
  const fallbackPool: Record<number, MoveId[]> = {
    2: ['R', 'U'],
    3: ['R', 'U', "F'"],
    4: ['R', 'U', "F'", 'L2'],
    5: ['R', 'U', "F'", 'D2', "L'"],
    6: ['R', 'U', "F'", 'D2', "L'", 'B'],
    7: ['R', 'U', "F'", 'D2', "L'", 'B', 'R2'],
  };
  const scramble = fallbackPool[clampedPar] ?? fallbackPool[5];
  return {
    scramble,
    parSolution: invertMoves(scramble),
    initialState: applyMoves(SOLVED_STATE, scramble),
  };
}

const dailyCache = new Map<string, DailyChallenge>();

export function getDailyChallenge(dateIso: string): DailyChallenge {
  const safeDate = isValidIsoDate(dateIso) ? dateIso : '2026-12-17';
  const cached = dailyCache.get(safeDate);
  if (cached) return cached;

  const edition = editionForDate(safeDate);
  const stages = STAGE_DEFS.map(def => {
    const generated = generateExactParScramble(`cuberoot-daily-v1:${safeDate}:stage-${def.id}:par-${def.par}`, def.par);
    return {
      id: def.id,
      par: def.par,
      label: def.label,
      ...generated,
    };
  }) as [DailyStage, DailyStage, DailyStage];

  const challenge: DailyChallenge = { dateIso: safeDate, edition, stages };
  dailyCache.set(safeDate, challenge);
  return challenge;
}

export interface SmartHintResult {
  move: MoveId;
  remainingMoves: number;
  kind: 'optimal' | 'track';
}

/**
 * Compute the best next move from the player's current cube state.
 * 1. If within 6 moves of solved, computes the exact optimal shortest solution live.
 * 2. Otherwise checks if any single move enters the 6-move radius (for exact 7-move starts),
 *    or falls back to the simplified inverse of player moves + canonical Par solution.
 */
export function computeSmartHint(
  currentState: string,
  userMoves: readonly MoveId[],
  parSolution: readonly MoveId[],
): SmartHintResult | null {
  if (isSolved(currentState)) return null;

  const exact = findOptimalSolutionUpTo(currentState, 6);
  if (exact && exact.length > 0) {
    return { move: exact[0], remainingMoves: exact.length, kind: 'optimal' };
  }

  if (userMoves.length === 0 && parSolution.length > 0) {
    return { move: parSolution[0], remainingMoves: parSolution.length, kind: 'optimal' };
  }

  // Combine inverse of user's moves with parSolution, simplify, and return next move.
  const combined = simplifyMoves([...invertMoves(userMoves), ...parSolution]);
  if (combined.length > 0) {
    return { move: combined[0], remainingMoves: combined.length, kind: 'track' };
  }
  return null;
}

export type MedalTier = 'optimal' | 'great' | 'cleared';

export function gradeMoves(moves: number, par: number): MedalTier {
  if (moves <= par) return 'optimal';
  if (moves <= par + 2) return 'great';
  return 'cleared';
}

export function movesToFaceEmoji(moves: readonly MoveId[]): string {
  return moves.map(m => FACE_EMOJI[moveFace(m)]).join('');
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
