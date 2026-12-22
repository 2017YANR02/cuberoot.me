import {
  SQ1_TOKEN_RE,
  applySq1Scramble,
  canonicalSq1Alg,
  parseSq1Tokens,
  type Sq1State,
  type Sq1Token,
} from '@cuberoot/shared/sq1-notation';
export interface Sq1TraceStep {
  index: number;
  move: string;
  algorithm: string;
  state: Sq1State;
}

export type Sq1TraceResult =
  | { ok: true; steps: Sq1TraceStep[]; tokens: Sq1Token[] }
  | { ok: false; reason: 'invalid-notation' | 'unsliceable'; step?: number };

function tokenText(token: Sq1Token): string {
  return token.kind === 'slice' ? '/' : token.kind === 'rotation' ? `${token.axis}2` : `(${token.top}, ${token.bot})`;
}

function parseStrict(text: string): Sq1Token[] | null {
  const withoutComments = text.replace(/\/\/[^\n]*/g, ' ');
  const leftovers = withoutComments.replace(new RegExp(SQ1_TOKEN_RE.source, 'g'), '').trim();
  const tokens = parseSq1Tokens(text);
  if (leftovers || (withoutComments.trim() && tokens.length === 0)) return null;
  return tokens;
}

export function isSq1LayerSliceable(pieces: readonly number[]): boolean {
  return pieces.length === 12
    && pieces[11] !== pieces[0]
    && pieces[5] !== pieces[6];
}

export function isSq1Sliceable(state: Sq1State): boolean {
  return state.pieces.length === 24
    && isSq1LayerSliceable(state.pieces.slice(0, 12))
    && isSq1LayerSliceable(state.pieces.slice(12, 24));
}

/** Strict parser plus slice-boundary validation, using the shared state engine for every step. */
export function traceSq1Algorithm(algorithm: string, setup = ''): Sq1TraceResult {
  const setupTokens = parseStrict(setup);
  const tokens = parseStrict(algorithm);
  if (!setupTokens || !tokens) return { ok: false, reason: 'invalid-notation' };

  const setupParts: string[] = [];
  for (let index = 0; index < setupTokens.length; index++) {
    const token = setupTokens[index];
    const state = applySq1Scramble(setupParts.join(' '));
    if (token.kind === 'slice' && !isSq1Sliceable(state)) {
      return { ok: false, reason: 'unsliceable', step: index + 1 };
    }
    setupParts.push(tokenText(token));
  }

  const canonicalSetup = setupParts.join(' ');
  const parts: string[] = [];
  const steps: Sq1TraceStep[] = [{
    index: 0,
    move: '',
    algorithm: '',
    state: applySq1Scramble(canonicalSetup),
  }];

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const before = applySq1Scramble([canonicalSetup, parts.join(' ')].filter(Boolean).join(' '));
    if (token.kind === 'slice' && !isSq1Sliceable(before)) {
      return { ok: false, reason: 'unsliceable', step: index + 1 };
    }
    const move = tokenText(token);
    parts.push(move);
    const canonical = parts.join(' ');
    steps.push({
      index: index + 1,
      move,
      algorithm: canonicalSq1Alg(canonical),
      state: applySq1Scramble([canonicalSetup, canonical].filter(Boolean).join(' ')),
    });
  }

  return { ok: true, steps, tokens };
}
