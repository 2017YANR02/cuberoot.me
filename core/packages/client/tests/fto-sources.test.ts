import assert from 'node:assert/strict';
import { it, expect } from 'vitest';
import { scanCases } from '@/lib/alg_validation_scan';
import { verifiedFtoFiles, verifiedFtoMethodSets } from './fixtures/fto-verified';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { invertFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';
import { alignAlgFile, caseAlgIssue, casePreviewSetup, commonCaseSetup } from '@/lib/alg_case_alignment';
import { buildCaseSlugMap, resolveCaseSlug } from '@/lib/alg_case_link';
import { displayCaseAlg, playbackCaseAlg } from '@/lib/alg_display';
import { validateStoredAlgCase } from '@/lib/alg_validation';
import { algSheetFromCases } from '@/lib/alg_pdf/from_cases';
import { caseThumbPlan } from '@/lib/alg_thumb_plan';
import { strict, toEif } from '@/lib/fto-cif';

// Test the actual migration payload through the UI path. The source audit
// separately checks the migration against the print diagrams and the 3D model.
it('keeps every FTO case reachable, credited and correct through the website, player and sheet exporter', async () => {
  expect(verifiedFtoMethodSets).toBe(319);
  expect(verifiedFtoFiles.map(f => f.set)).toEqual(['l2c', 'lbt', '1lp', 'tcp', '1l3t']);
  let count = 0;
  for (const input of verifiedFtoFiles) {
    const { set } = input;
    const { cases } = await alignAlgFile(input);
    expect(await scanCases('fto', set, cases)).toEqual([]);
    const { byId } = buildCaseSlugMap(cases, set);
    const groups = new Set(cases.map(c => c.subgroup?.toLowerCase()));
    const sheet = algSheetFromCases({ puzzle: 'fto', set, title: set, filename: set, cases, maxAlgs: Infinity });
    for (const [i, item] of cases.entries()) {
      const label = primaryCaseName('fto', set, item);
      const slug = byId.get(item.id!)!;
      assert(slug && !groups.has(slug), 'Group masks ' + set + '/' + slug);
      assert.equal(resolveCaseSlug(cases, slug, 'fto', set), item);
      assert.equal(resolveCaseSlug(cases, label, 'fto', set), item, label);
      const setup = commonCaseSetup('fto', set, item);
      const printed = sheet.cases[i];
      const original = input.cases[i];
      assert.equal(printed.name, label);
      assert.equal(setup, original.setup, label);
      assert.equal(casePreviewSetup('fto', set, item, 0), setup, label);
      assert.equal(printed.setup, setup, label);
      assert(printed.thumb);
      const plan = caseThumbPlan(printed.thumb);
      assert(plan.renderer === 'inline-svg', label);
      assert.deepEqual(plan, caseThumbPlan({
        puzzle: 'fto', set, sticker: original.sticker, alg: original.algs[0][0].alg, setup: original.setup,
      }), label);
      assert.equal(printed.algs.length, original.algs[0].length);
      for (const [j, entry] of item.algs[0].entries()) {
        assert.equal(caseAlgIssue(entry), undefined, label);
        assert.deepEqual(entry.ftoSources, original.algs[0][j].ftoSources, label);
        assert(entry.ftoSources?.length);
        const shown = displayCaseAlg('fto', set, entry.alg);
        assert.equal(shown, original.algs[0][j].alg, label);
        assert.equal(shown, playbackCaseAlg('fto', entry.alg), label);
        assert.equal(shown, printed.algs[j], label);
        const check = async (alg: string) => (await validateStoredAlgCase(setup, alg, item.sticker, 'fto', set)).ok;
        assert(await check(shown), label + ' ' + shown);
        const moves = shown.split(' ');
        const index = moves.findIndex(move => !/[ot]/.test(move));
        moves[index] = invertFtoEifAlgorithm(moves[index]);
        assert(!(await check(moves.join(' '))), label + ' accepted a reversed move');
        count++;
      }
    }
  }
  expect(verifiedFtoFiles.flatMap(f => f.cases)).toHaveLength(337);
  expect(count).toBe(475);
}, 30000);

it('distinguishes CIF from EIF and rejects malformed input', () => {
  expect(toEif("r Rw Uo H")).toEqual("Rw Rw Fo R U' R' U");
  expect(strict("Uo")).toEqual('Uo');
  expect(toEif("(R U R' U')2")).toEqual("R F R' F' R F R' F'");
  for (const bad of ['(R', 'R ?', 'H2', '{U,U}', 'rw']) expect(() => toEif(bad)).toThrow();
  expect(() => strict("R' missing")).toThrow();
});
