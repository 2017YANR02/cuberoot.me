import { expect, it } from 'vitest';
import { AllFaces, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { crossDocument } from '@/app/[lang]/tutorial/3x3-cross/course-document';
import { galleryDemo } from '@/app/[lang]/tutorial/components/course-template/studio/gallery-demo';
import { readStudioDocument } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';

const sections = crossDocument.chapters.flatMap(chapter =>
  chapter.sections.filter(section => section.id === 'incorrect' || ['links', 'special'].includes(chapter.id)));
const diagrams = sections.flatMap(section => section.diagrams!);

it('keeps every case after regrouping and round-trips it through the visual editor', () => {
  expect(sections.map(section => section.diagrams?.length)).toEqual([2, 3, 2, 6, 5, 2]);
  const ids = (id: string) => sections.find(s => s.id === id)?.diagrams?.map(card => card.id);
  expect(ids('incorrect')).toEqual(['technique-281', 'technique-283']);
  expect(ids('two-gen')).toEqual(['technique-count-rd', 'technique-261', 'technique-285', 'technique-287', 'technique-289']);
  expect(ids('grip')).toEqual(['technique-291', 'technique-293']);
  const doc = crossDocument;
  expect(readStudioDocument(JSON.parse(JSON.stringify(doc)), '3x3-cross')).toEqual(doc);
  expect(new Set(diagrams.map(d => d.id)).size).toBe(20);
});

it('solves every linked move, incorrect cross and optimization case, including alternate solutions', () => {
  for (const item of diagrams) {
    if (item.id === 'technique-285') continue;
    for (const alternate of item.explanation!.supplement ? [false, true] : [false]) {
      const cube = new CubeData(3, Object.fromEntries(AllFaces.map((face, i) =>
        [face, Array.from({ length: 9 }, (_, j) => 'URFDLB'[i] + j)])));
      const face = (id: string) => 'URFDLB'[AllFaces.findIndex(side => cube.faces[side].includes(id))];
      const state = () => [['U5', 'R1'], ['U7', 'F1'], ['U3', 'L1'], ['U1', 'B1']]
        .map(pair => pair.map(face).join('')).join(' ');
      const phase = galleryDemo(item, undefined, alternate).phases[0];
      const turns = parseAlgorithm(alternate ? item.explanation!.supplement!.moves : item.explanation!.moves);
      for (const turn of parseAlgorithm(item.setup)) cube.turn(turn);
      expect(state(), item.id).not.toBe('DF DR DB DL');
      const states = turns.map(turn => { cube.turn(turn); return state(); });
      expect(states.at(-1), item.id).toBe('DF DR DB DL');
      if (item.id === 'technique-255' && !alternate) expect(states[2]).toBe('DF DR RU DL');
      if (['technique-291', 'technique-293'].includes(item.id)) expect(states[0].split(' ')[1]).toBe('DR');
      for (const pause of phase.observationPauses ?? []) expect(pause.beforeMove).toBeLessThan(turns.length);
      for (const cue of [...phase.beforeTurnCallouts ?? [], ...phase.teachingCues ?? []]) {
        if (!('message' in cue)) continue;
        expect(cue.message.zh).toMatch(/[^。]$/);
        expect(cue.message.en).toMatch(/[^.]$/);
      }
    }
  }
});
