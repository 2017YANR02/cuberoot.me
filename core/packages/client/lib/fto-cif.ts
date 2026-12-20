import {
  invertFtoEifAlgorithm, parseFtoEifAlgorithm,
  type FtoEifFaceKey as Face,
} from '@cuberoot/shared/fto-notation';

import { ftoOrientations as rotations } from './fto-orientations';

// The centre triangle of the site's flat projection is EIF F. The vertex below it points towards CIF F.
const cif: Record<string, Face> = { U: 'f', F: 'd', R: 'r', L: 'l', BL: 'e', BR: 'i', D: 'b', B: 'u' };
const eif: Record<string, Face> = { U: 'u', F: 'f', R: 'r', L: 'l', BL: 'e', BR: 'i', D: 'd', B: 'b' };
const roots: Record<Face, string> = { u: 'U', f: 'F', r: 'R', l: 'L', e: 'Bl', i: 'Br', b: 'B', d: 'D' };
const opposite: Partial<Record<Face, Face>> = { b: 'f', d: 'u', e: 'r', i: 'l' };
const macros: Record<string, string> = {
  S: "R' L R L'", H: "R B' R' B", tS: "R' D R D'", tH: "R L' R' L",
};
export function strict(alg: string) {
  const { tokens, invalid } = parseFtoEifAlgorithm(alg);
  if (invalid.length) throw Error('Unknown EIF moves: ' + invalid.join(' '));
  return tokens.join(' ');
}

/** Compile the source grip to the site's EIF player. Braces may change between corner and edge in front. */
export function toEif(alg: string): string {
  if (alg.length > 2048) throw Error('FTO sequence too long');
  let frame = cif;
  const result: string[] = [];
  function turn(face: Face, layer: string, suffix: string) {
    const flip = (layer === 's' || layer === 'o') && opposite[face];
    const reverse = (suffix === "'" || suffix === '2') !== !!flip;
    result.push(roots[flip || face] + layer + (reverse ? "'" : ''));
  }
  function read(text: string) {
    while (text.trim()) {
      const match = /^\s*(?:\{\s*(B[LR]|[UDLRFB])\s*,\s*(B[LR]|[UDLRFB])\s*\}|(t?[SH]|T|B[LR]|[UDLRFB]|bl|br|[udlrfb])([wso]?)(2'?|'?))/.exec(text);
      if (!match) throw Error('Unknown CIF notation in ' + alg + ' at ' + text);
      const [, top, front, move, layer, suffix] = match;
      text = text.slice(match[0].length);
      if (top) {
        const up = frame[top], ahead = frame[front];
        const rotation = Array.from(rotations).find(([, state]) =>
          (state.f1 === up && state.d1 === ahead) || (state.u1 === up && state.f1 === ahead));
        if (!rotation) throw Error('Invalid grip: ' + match[0]);
        frame = rotation[1].f1 === up && rotation[1].d1 === ahead ? cif : eif;
        if (rotation[0]) result.push(rotation[0]);
      } else if (move === 'T') {
        if (layer || suffix.includes('2')) throw Error('Invalid T rotation');
        read(suffix ? '{R,L}' : '{L,R}');
      } else if (macros[move]) {
        if (layer || suffix.includes('2')) throw Error('Invalid macro: ' + move);
        read(suffix ? invertFtoEifAlgorithm(macros[move]) : macros[move]);
      } else {
        if (move === move.toLowerCase() && layer) throw Error('Ambiguous wide turn: ' + move + layer);
        turn(frame[move.toUpperCase()], move === move.toLowerCase() ? 'w' : layer, suffix);
      }
    }
  }
  let expanded = alg.trim();
  for (let i = 0; i < 8 && /[([]/.test(expanded); i++) {
    expanded = expanded.replace(/\(([^()[\]]+)\)([2-9]?)|\[([^()[\]]+)\]/g,
      (_, group, count, setup) => ((group || setup) + ' ').repeat(Number(count || 1)));
    if (expanded.length > 8192) throw Error('FTO sequence too long');
  }
  read(expanded);
  return strict(result.join(' '));
}
