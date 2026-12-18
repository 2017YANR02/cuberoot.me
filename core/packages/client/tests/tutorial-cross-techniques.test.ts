import { describe, expect, it } from 'vitest';
import { AllFaces, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { replacement, down, independentEdges, hideMoveUndo, relocation } from '@/app/[lang]/tutorial/3x3-cross/technique-demos';
import { prepareStudioChanges, restoreDraft, savedDraft } from '@/app/[lang]/tutorial/components/course-template/studio/studio-changes';
import { caseSection, editCase, galleryDemo, galleryGroups } from '@/app/[lang]/tutorial/components/course-template/studio/gallery-demo';
import { blankDocument, readStudioDocument } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';

const sections = [independentEdges, down, hideMoveUndo, relocation, replacement];
// White sticker face followed by side sticker face, in red, green, orange, blue order.
// Transcribed from the original illustrations, independent of the solution algorithms.
const illustrations: Record<string, string> = {
  205: 'DF RU FR DB',
  207: 'DF RU DR DB',
  209: 'FR DR DB DL',
  211: 'RB RF DB DL',
  213: 'DL FD DR DB',
  215: 'UF DR FD DL',
  217: 'DL FU DR DB',
  219: 'RF BR DR LF',
  221: 'RU RF DL FD',
  223: 'RU DR DB DL',
  225: 'LU DR DB DL',
  227: 'DF DR RU DL',
  229: 'DF DR LU DL',
  231: 'RU BR DB DL',
  233: 'DF FR RU DL',
  235: 'LU DR DB BL',
  237: 'DF DR LU FL',
  239: 'DL FR DR FD',
  241: 'DB FR RU DR',
  243: 'DB UF RU DR',
  245: 'DR LF UF RU',
  247: 'RB UR DB DL',
  249: 'UF UR DB BR',
  251: 'RF BR UF DL',
  253: 'UB FR RU DL',
  263: 'RU UF DB DL',
  265: 'DF FU DB DL',
};

function crossState() {
  const cube = new CubeData(3, Object.fromEntries(AllFaces.map((face, i) =>
    [face, Array.from({ length: 9 }, (_, j) => 'URFDLB'[i] + j)])));
  const face = (sticker: string) => 'URFDLB'[AllFaces.findIndex(side => cube.faces[side].includes(sticker))];
  const positions = () => [['U5', 'R1'], ['U7', 'F1'], ['U3', 'L1'], ['U1', 'B1']]
    .map(pair => pair.map(face).join(''));
  return { cube, positions };
}

describe('Cross techniques', () => {
  it('shows each counterexample cue at the intended edge positions in both languages', () => {
    // White face then side face, in red, green, orange, blue order after each turn.
    const stops = [
      ['RB UF DB DL', 'RB UR DB DL', 'RF DR DB DL'],
      ['DF DR FU DL', 'DF DR RU DL', 'DF FR RB DL', 'DF FR DB DL'],
      ['RF BR DR LD', 'RF BR DB FD', 'DF BR DB FL', 'DF BR DB DL'],
      ['RF RD DL FD', 'LF RD DL FU', 'LF FD DB FU', 'DF FR DB FL', 'DF DR DB FL'],
    ];
    galleryGroups(down)[1].forEach((card, index) => {
      const { cube, positions } = crossState();
      for (const turn of parseAlgorithm(card.setup)) cube.turn(turn);
      const turns = parseAlgorithm(card.explanation!.moves);
      const phase = galleryDemo(card, down.demo.sceneRot, false).phases[0];
      expect(phase.observationPauses).toHaveLength(stops[index].length);
      expect(phase.teachingCues).toHaveLength(stops[index].length);
      stops[index].forEach((state, i) => {
        cube.turn(turns[i]);
        expect(positions().join(' ')).toBe(state);
        expect(phase.observationPauses![i].beforeMove).toBe(i + 1);
        expect(phase.teachingCues![i]).toMatchObject({ kind: 'callout', start: 2 * i + 1, end: 2 * i + 2 });
      });
      for (const cue of [...phase.beforeTurnCallouts ?? [], ...phase.teachingCues ?? []]) {
        if (!('message' in cue)) continue;
        expect(cue.message.zh).toMatch(/[^。]$/);
        expect(cue.message.en).toMatch(/[^.]$/);
      }
    });
  });

  it('times hide, move and return separately and shows centers for the final alignment', () => {
    const [basic, variants, combined] = galleryGroups(hideMoveUndo);
    for (const card of [...basic, ...variants]) {
      const script = card.explanation!;
      const cues = [...script.beforeTurnCallouts!, ...script.pauses!];
      expect(cues.map(cue => cue.message.zh[0])).toEqual(['藏', '移', '回']);
      expect(script.pauses!.map(cue => cue.afterMove)).toEqual([1, 2]);
    }
    for (const card of combined.slice(2)) {
      expect(card.focus.centers).toBe('all');
      expect(card.explanation!.moves.trim().endsWith(' D')).toBe(true);
    }
    const card = combined[0];
    const { cube, positions } = crossState();
    for (const move of parseAlgorithm(card.setup + ' ' + card.explanation!.moves.split(' ').slice(0, 3).join(' '))) cube.turn(move);
    expect(positions()).toEqual(['DL', 'FR', 'DR', 'FL']);
  });

  it('keeps all cases and their explanations in the editor', () => {
    expect(sections.map(section => section.diagrams!.length)).toEqual([5, 7, 13, 5, 3]);
    const doc = { ...blankDocument(), chapters: [{ id: 'techniques', title: down.demo.title, sections }] };
    expect(readStudioDocument(JSON.parse(JSON.stringify(doc)), '3x3-cross')).toEqual(doc);
    const ids = sections.flatMap(section => section.diagrams!.map(item => item.id));
    for (const id of Object.keys(illustrations)) expect(ids).toContain('technique-' + id);
  });

  it('exports only case two when a draft predates new callouts and pauses in case one', () => {
    const latest = { ...blankDocument(), chapters: [{ id: 'techniques', title: down.demo.title, sections: [replacement] }] };
    const base = structuredClone(latest);
    const old = base.chapters[0].sections[0].diagrams![0].explanation!;
    old.beforeTurnCallouts = [{ targetStickers: [], message: { zh: '旧气泡', en: 'New callout' } }];
    old.pauses = [{ afterMove: 3, durationMs: 3000, targetStickers: [], message: { zh: '旧停顿', en: 'Old pause' } }];
    delete old.teachingCues;
    delete old.observationPauses;
    const document = structuredClone(base);
    document.chapters[0].sections[0].diagrams![1].note.zh = '修改第二例';
    const draft = restoreDraft('3x3-cross', JSON.parse(JSON.stringify(savedDraft('3x3-cross', { base, document }))))!;
    const { output, conflicts } = prepareStudioChanges('3x3-cross', latest, draft);
    expect(conflicts).toEqual([]);
    expect(output.changes).toEqual([expect.objectContaining({
      path: ['chapters', { id: 'techniques' }, 'sections', { id: 'replace' }, 'diagrams', { id: 'technique-207' }, 'note', 'zh'],
      value: '修改第二例',
    })]);
  });

  it('keeps the replacement cases together and maps each stop to its own turn', () => {
    expect(sections.map(section => galleryGroups(section).map(group => group.length))).toEqual([
      [5], [3, 4], [5, 4, 4], [5], [3],
    ]);
    expect(galleryGroups(down).map(group => group.map(card => card.id))).toEqual([
      ['technique-209', 'technique-213', 'technique-217'],
      ['technique-211', 'technique-215', 'technique-219', 'technique-221'],
    ]);
    expect(galleryGroups(hideMoveUndo)[0].map(card => card.id)).toContain('technique-265');
    expect(relocation.diagrams!.find(card => card.id === 'technique-263')?.explanation?.supplement?.moves).toBe("R' U' F R2");
    const first = replacement.diagrams![0];
    const phase = galleryDemo(first, replacement.demo.sceneRot, false).phases[0];
    expect(phase.beforeTurnCallouts).toHaveLength(4);
    expect(phase.beforeTurnCallouts?.[0].message.zh).toBe('白红棱和白蓝棱都是底面块');
    expect(first.note.zh).toBe('选蓝作参考块，用绿替换红。');
    expect(phase.openingCalloutMs).toBe(3000);
    expect(phase.observationPauses).toEqual([
      { beforeMove: 1, durationMs: 3000 },
      { beforeMove: 2, durationMs: 3000 },
    ]);
    expect(phase.teachingCues?.map(cue => [cue.start, cue.end])).toEqual([[1, 2], [3, 4]]);
    expect(caseSection(replacement, first, false).scenes[0]).toEqual(phase);
    const second = galleryDemo(replacement.diagrams![1], replacement.demo.sceneRot, false).phases[0];
    expect(second.beforeTurnCallouts).toHaveLength(2);
    expect(second.observationPauses).toEqual([...phase.observationPauses!, { beforeMove: 3, durationMs: 3000 }]);
    expect(second.teachingCues?.map(cue => [cue.start, cue.end])).toEqual([[1, 2], [3, 4], [5, 6]]);
  });

  it('persists canvas changes and preview timing through a draft round trip', () => {
    const first = replacement.diagrams![0];
    const updated = editCase(replacement, first.id, false, section => ({
      ...section, scenes: section.scenes.map(scene => ({
        ...scene, note: { ...scene.note, zh: '新的说明' }, openingCalloutMs: 2200,
        teachingCues: scene.teachingCues?.map(cue => cue.kind === 'callout' ? {
          ...cue, position: { x: .2, y: .3 }, message: { ...cue.message, en: 'Updated callout' },
        } : cue),
      })),
    }));
    const doc = { ...blankDocument(), chapters: [{ id: 'demo', title: updated.demo.title, sections: [updated] }] };
    const saved = readStudioDocument(JSON.parse(JSON.stringify(doc)), '3x3-cross')!;
    const item = saved.chapters[0].sections[0].diagrams![0];
    expect(item.note.zh).toBe('新的说明');
    expect(item.note.en).toBe(first.note.en);
    const phase = galleryDemo(item, updated.demo.sceneRot, false, 'en').phases[0];
    expect(phase.openingCalloutMs).toBe(2200);
    expect(phase.teachingCues?.[1]).toMatchObject({ start: 3, end: 4, position: { x: .2, y: .3 },
      message: { zh: 'Updated callout', en: 'Updated callout' } });
    expect(updated.diagrams![1]).toBe(replacement.diagrams![1]);
  });

  it('shares the starting cube but isolates alternative moves and notes', () => {
    const original = down.diagrams![0];
    const edited = editCase(down, original.id, true, section => ({
      ...section, demo: { ...section.demo, setup: 'R' },
      scenes: section.scenes.map(scene => ({ ...scene, moves: ['R', 'R2'], note: { zh: '新解法', en: 'New' } })),
    })).diagrams![0];
    expect(edited.setup).toBe('R');
    expect(edited.note).toEqual(original.note);
    expect(edited.explanation?.moves).toEqual(original.explanation?.moves);
    expect(edited.explanation?.supplement?.moves).toBe('R\nR2');
    expect(edited.explanation?.supplement?.note.zh).toBe('新解法');
  });

  for (const section of sections) {
    for (const card of section.diagrams!) {
      it(card.id + ' starts in the intended position and forms the cross', () => {
        const main = card.explanation!;
        for (const demo of [main, main.supplement]) {
          if (!demo) continue;
          const { cube, positions } = crossState();
          for (const turn of parseAlgorithm(card.setup)) cube.turn(turn);
          const original = illustrations[card.id.slice('technique-'.length)];
          if (original) expect(positions().join(' ')).toEqual(original);
          const turns = parseAlgorithm(demo.moves);
          for (const pause of demo.pauses ?? (demo.pause ? [demo.pause] : [])) {
            expect(pause.afterMove).toBeGreaterThan(0);
            expect(pause.afterMove).toBeLessThan(turns.length);
            expect(pause.message.zh).toMatch(/[^。]$/);
            expect(pause.message.en).toMatch(/[^.]$/);
          }
          for (const turn of turns) {
            const before = positions();
            cube.turn(turn);
            if (section === independentEdges) {
              expect(positions().filter((value, index) => value !== before[index])).toHaveLength(1);
            }
          }
          // The cross may still need a final D adjustment.
          expect(['DF DR DB DL', 'DR DB DL DF', 'DB DL DF DR', 'DL DF DR DB']).toContain(positions().join(' '));
        }
      });
    }
  }
});
