import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState, isFtoEifSolved, type FtoEifStickerKey as Key,
  type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';
import { speedChapter } from '../../app/[lang]/tutorial/fto-beginner/speed';
import { sceneCheckpoint } from '../../app/[lang]/tutorial/components/course-template/studio/studio-model';
import { algOf } from '../../app/[lang]/tutorial/components/course-template/lesson';
import { lbtFixed, matchesLbtGoal } from '../../lib/fto-lbt-goal';
import { geometryCheck } from './geometry';
import { reaches } from './verify';
import { strict, toEif } from './common';
import type { CatalogRow } from './catalog';

const pairs: Record<string, readonly [Key, Key]> = {
  'LBT-12': ['f4', 'e2'], 'LBT-16': ['d7', 'e2'],
  'LBT-32': ['d7', 'f2'], 'LBT-40': ['f4', 'f2'],
};

export function verifyLessons(data: CatalogRow[]) {
  const engine = geometryCheck();
  const checked: string[] = [];
  const selected = new Set<string>();
  const byId = new Map(data.map(row => [row.set + '/' + row.evidence.id, row]));
  const shared = byId.get('lbt/LBT-12')!.item.setup;
  const next = ftoEifStickerState(byId.get('tcp/Ts0')!.item.setup);
  try {
    for (const section of speedChapter.sections) {
      if (section.kind === 'comparison') {
        assert.equal(section.demo.setup, byId.get('1l3t/Oc+')!.item.setup);
        assert(isFtoEifSolved(section.after.setup));
        continue;
      }
      if (section.kind !== 'animation') continue;
      for (const [i, scene] of section.scenes.entries()) {
        const code = scene.title.zh.split(' ')[0];
        assert.equal(code, scene.title.en.split(' ')[0]);
        const key = section.demo.ftoSet + '/' + code;
        const row = byId.get(key);
        assert(row, key);
        const setup = strict(sceneCheckpoint(section, i).setup);
        const alg = strict(algOf(scene.moves));
        const end = setup + ' ' + alg;
        assert(row.item.algs.flat().some(entry => entry.alg === alg), 'Unknown lesson solution ' + key);
        engine.verify(setup, key);
        engine.verify(end, key);

        const state = ftoEifStickerState(setup);
        if (section.id === 'lbt') {
          // All four branches start from one real position. Unlike a stored
          // case, each branch selects different physical copies of red/blue.
          assert.equal(setup, shared, key);
          const expected = ftoEifStickerState(row.item.setup);
          const known: Partial<FtoEifStickerState> = {};
          const mask = row.evidence.mask as Key[];
          for (const k of [...lbtFixed, ...mask]) {
            assert.equal(state[k], expected[k], key + ' diagram ' + k);
            known[k] = state[k];
          }
          const [red, blue] = pairs[code];
          assert(mask.includes(red) && mask.includes(blue));
          assert.equal(state[red] + state[blue], 'de');
          const home = ftoEifStickerPermutation(setup);
          assert.deepEqual(scene.ftoFocusStickers, ['f3', 'f6', 'f8', home.f1, home[red], home[blue]], key);
          assert(matchesLbtGoal(known, alg, false), key);
          for (const k of [red, blue]) {
            const remaining = { ...known };
            delete remaining[k];
            assert(!matchesLbtGoal(remaining, alg, false), key + ' must use ' + k);
          }
          selected.add(red + '/' + blue);
        } else {
          assert.deepEqual(state, ftoEifStickerState(row.item.setup), key + ' initial state');
          assert(reaches(row.evidence, setup, alg), key);
          if (row.set === '1lp') assert.deepEqual(ftoEifStickerState(end), next, key + ' must lead to Ts0');
        }
        checked.push(key);
      }
    }
    assert.equal(checked.length, 16);
    assert.equal(selected.size, 4);
    for (const macro of ['S', "S'", 'H', "H'"]) {
      assert.deepEqual(ftoEifStickerPermutation(toEif(macro)), ftoEifStickerPermutation(macro), macro);
    }
    return checked;
  } finally { engine.dispose(); }
}
