import { expect, it } from 'vitest';
import { f2lSlotFingerprint } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { applyScramble, facesEqual } from '@cuberoot/shared/timer/reconstruct/state';
import { compactPairTurns, inspectPairTrace } from '@/lib/replay-pair-trace';
import type { LibraryCase } from '@/lib/replay-breakdown';

function inspect(line: string, library: LibraryCase, end = '') {
  const raw = line.split(' ');
  const inverse = raw.slice().reverse().map(m => m.endsWith("'") ? m[0] : m.endsWith('2') ? m : m+"'").join(' ');
  const start = applyScramble(3, inverse);
  return inspectPairTrace(start, applyScramble(3, end), raw, library);
}

it('compacts only within commuting axes and preserves the full endpoint', () => {
  for (const axis of ['UD','FB','RL']) {
    const moves = [...axis].flatMap(f => [f, f+"'", f+'2']);
    for (const a of moves) for (const b of moves) for (const c of moves) {
      const seq = [a,b,c];
      const result = compactPairTurns(seq)!;
      expect(facesEqual(applyScramble(3,seq.join(' ')),applyScramble(3,result.moves.join(' ')))).toBe(true);
    }
  }
  expect(compactPairTurns(['R','U',"R'"])?.moves).toEqual(['R','U',"R'"]);
  expect(compactPairTurns(['R','?',"R'"])).toBeUndefined();
});

it('isolates an inverse pair, a triple turn and an opposite-face interleave in raw coordinates', () => {
  const lines=["U R U R'"];
  expect(inspect("U F F' R U R'",{lines})).toMatchObject({
    kind:'reduced', correction:{offset:1,count:2,replacement:''},
  });
  expect(inspect("U' U' U' R U R'",{lines})).toMatchObject({
    kind:'reduced', correction:{offset:0,count:3,replacement:'U'},
  });
  expect(inspect("U L U' R' L' R R U' R'",{lines:["U L U' L' R U' R'"]})).toMatchObject({
    kind:'reduced', correction:{offset:3,count:3,replacement:"L'"},
  });
  expect(inspect("U U R U R'",{lines})).toBeUndefined();
  expect(inspect("U F F' R U R'",{lines},'U')).toBeUndefined();
});

it('does not credit a different library line just because the last trigger is the same', () => {
  const afterSetup=()=>({name:'B+',lines:["R U R'"]});
  expect(inspect("U F U F' U L' R U L R'",{lines:[],afterSetup})).toMatchObject({kind:'transition',matched:false});
  expect(inspect("L' U' L U' F' U F",{lines:[],afterSetup:()=>({name:'A-',lines:["F' U F"]})}))
    .toMatchObject({kind:'transition',matched:true,after:3,adjusted:false});
});

it('offers a checked alternative for a known position without labeling it as the recorded formula', () => {
  const alg="U F U F' U L' R U L R'";
  const afterSetup=(fp:string)=>fp===atFourth?{name:'B+',lines:["R U R'"]}:undefined;
  // Use the inverse of the written trace so the test has no dependency on a user recording.
  const scramble="R L' U' R' L U' F U' F' U'";
  const atFourth=f2lSlotFingerprint(applyScramble(3,scramble+" U F U F'"),'FR');
  const trace=inspectPairTrace(applyScramble(3,scramble),applyScramble(3,scramble+' '+alg),
    alg.split(' '),{lines:[],afterSetup});
  expect(trace).toMatchObject({kind:'transition',after:4,matched:false,reference:"U R U R'"});
});

it('requires unique mirror evidence, and excludes traces with cancellations from literal mirror credit', () => {
  const alg="L' U' L U' F' U F";
  const mirror={name:'AF2L 27',lines:[alg]};
  expect(inspect(alg,{lines:[],mirrors:[mirror]})).toEqual({kind:'mirror',name:'AF2L 27'});
  expect(inspect(alg,{lines:[],mirrors:[mirror,{...mirror,name:'Other'}]})).toBeUndefined();
  expect(inspect("U U' "+alg,{lines:[],mirrors:[mirror]})).toBeUndefined();
});
