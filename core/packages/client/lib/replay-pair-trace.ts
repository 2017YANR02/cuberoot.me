import { isCross } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { f2lSlotFingerprint, isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { facesEqual, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';
import type { LibraryCase } from './replay-breakdown';
import { outer } from './replay-outer-turns';

// Opposite faces commute. A change of axis is a hard boundary until all
// intervening turns have cancelled. Preserve the observed order within a block.
export function compactPairTurns(raw: string[]) {
  const blocks: { axis: string; turns: Map<string, number> }[] = [];
  for (const m of raw) {
    if (!/^[URFDLB](?:2'?|'?)$/.test(m)) return;
    const face = m[0];
    const axis = ['UD', 'RL', 'FB'].find(a => a.includes(face))!;
    let block = blocks.at(-1);
    if (block?.axis !== axis) {
      block = { axis, turns: new Map() };
      blocks.push(block);
    }
    const n = ((block.turns.get(face) ?? 0) + (m.includes('2') ? 2 : m.endsWith("'") ? 3 : 1)) % 4;
    if (n) block.turns.set(face, n);
    else block.turns.delete(face);
    if (!block.turns.size) blocks.pop();
  }
  const moves = blocks.flatMap(b => [...b.turns].map(([f,n]) => f + ['', '', '2', "'"][n]));
  const key = blocks.flatMap(b => [...b.turns].sort().map(([f,n]) => f + n)).join('');
  return { moves, key };
}

const run = (start:CubeFaces, moves:string[]) => moves.reduce((s,m) => applyOneToken(s,m),start);

function matchingLine(start:CubeFaces, target:CubeFaces, raw:string[], lines:string[]) {
  const trace = compactPairTurns(raw);
  if (!trace || trace.moves.length < 3 || !facesEqual(run(start,trace.moves),target)) return;
  for (const alg of lines) {
    const moves = outer(alg);
    if (!moves) continue;
    for (const auf of ['', 'U', "U'", 'U2']) {
      const candidate = auf ? [auf,...moves] : moves;
      if (compactPairTurns(candidate)?.key === trace.key && facesEqual(run(start,candidate),target))
        return trace.moves;
    }
  }
}

export type PairCorrection = { offset:number; count:number; replacement:string };

export type PairTrace =
  | { kind:'reduced'; moves:string[]; correction:PairCorrection }
  | { kind:'mirror'; name:string }
  | { kind:'transition'; name:string; after:number; adjusted:boolean; matched:boolean; reference?:string };

// Ordinary U U is a half turn. A correction is reported separately from a
// literal match, even if the device encoded three quarter turns as a reversal.
function corrected(moves:string[]) {
  let count=0;
  for(let i=0;i<moves.length;i++){
    count++;
    if(!moves[i].includes('2') && moves[i]===moves[i+1])i++;
  }
  return (compactPairTurns(moves)?.moves.length ?? count)<count;
}

// Smallest local edit within the first affected axis, in raw record indices.
// Do not highlight an ordinary pair of quarter turns as an error.
export function firstCorrection(raw:string[]):PairCorrection|undefined {
  for(let end=2;end<=raw.length;end++){
    const axis=['UD','RL','FB'].find(a=>a.includes(raw[end-1][0]))!;
    for(let start=end-2;start>=0 && axis.includes(raw[start][0]);start--){
      const part=raw.slice(start,end);
      if(corrected(part))return {offset:start,count:part.length,replacement:compactPairTurns(part)!.moves.join(' ')};
    }
  }
}

export function inspectPairTrace(start:CubeFaces, target:CubeFaces, raw:string[], library:LibraryCase):PairTrace|undefined {
  if (raw.length > 96 || !isCross(target) || !isSlotSolved(target,'FR')) return;
  const preserved = (['FL','BR','BL'] as const).filter(id=>isSlotSolved(start,id));
  const valid = (s:CubeFaces) => isCross(s) && preserved.every(id=>isSlotSolved(s,id));
  if (!valid(target)) return;
  const reduced = matchingLine(start,target,raw,library.lines);
  if (reduced && corrected(raw)) {
    const correction=firstCorrection(raw);
    if(correction)return {kind:'reduced', moves:reduced, correction};
  }
  if (!corrected(raw)) {
    const mirrors = library.mirrors?.filter(c=>matchingLine(start,target,raw,c.lines));
    if (mirrors?.length===1) return {kind:'mirror', name:mirrors[0].name};
  }
  // Look for the earliest verified entry into a standard case. The entire
  // remaining trace must agree, not just the familiar last three moves.
  if (!library.afterSetup) return;
  let state=start;
  let first:Extract<PairTrace,{kind:'transition'}>|undefined;
  for (let after=1; after<=raw.length-3; after++) {
    state=applyOneToken(state,raw[after-1]);
    if (!valid(state)) continue;
    const fp=f2lSlotFingerprint(state,'FR');
    const next=fp && library.afterSetup(fp);
    if (!next) continue;
    if(!first){
      first={kind:'transition',name:next.name,after,adjusted:false,matched:false};
      // When only the position agrees, offer a verified continuation without
      // claiming that the cuber used it or that the next case will be identical.
      let best=raw.length-after;
      for(const alg of next.lines){
        const tokens=outer(alg);
        if(!tokens)continue;
        for(const auf of ['', 'U', "U'", 'U2']){
          const candidate=compactPairTurns(auf?[auf,...tokens]:tokens)?.moves;
          if(!candidate?.length || candidate.length>=best)continue;
          const end=run(state,candidate);
          if(!valid(end) || !isSlotSolved(end,'FR'))continue;
          first.reference=candidate.join(' ');
          best=candidate.length;
        }
      }
    }
    const suffix=raw.slice(after);
    if (matchingLine(state,target,suffix,next.lines))
      return {kind:'transition',name:next.name,after,adjusted:corrected(suffix),matched:true};
  }
  return first;
}
