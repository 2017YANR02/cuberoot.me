import { describe, expect, it } from 'vitest';
import { AllFaces, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { seesaw, vShape } from '@/app/[lang]/tutorial/3x3-cross/pair-demos';
import { galleryGroups } from '@/app/[lang]/tutorial/components/course-template/studio/gallery-demo';
import { algOf } from '@/app/[lang]/tutorial/components/course-template/lesson';
import { blankDocument, readStudioDocument } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';

// Check the two target edges after any bottom-layer offset, ignoring the other pieces.
function bottomRing(alg: string) {
  const cube = new CubeData(3, Object.fromEntries(AllFaces.map(i => [i, Array(9).fill('wrgyob'[i])])));
  for (const turn of parseAlgorithm(alg)) cube.turn(turn);
  const [ , right, front, bottom, left, back] = AllFaces.map(face => cube.faces[face]);
  return [front, right, back, left].map((face, i) => bottom[[1, 5, 7, 3][i]] === 'w' ? face[7] : '');
}

function solvedPair(alg: string, opposite: boolean) {
  const ring = bottomRing(alg);
  const first = ring.indexOf(opposite ? 'b' : 'r');
  return first >= 0 && ring[(first + (opposite ? 2 : 1)) % 4] === 'g';
}

describe('cross pair cases', () => {
  it('keeps the playable diagrams in a studio round trip', () => {
    const doc = { ...blankDocument(), chapters: [{ id: 'pairs', title: seesaw.demo.title, sections: [seesaw, vShape] }] };
    expect(readStudioDocument(JSON.parse(JSON.stringify(doc)), '3x3-cross')).toEqual(doc);
  });

  it('keeps all 19 cases in their intended groups', () => {
    for (const [section, sizes] of [[seesaw, [2, 4, 1]], [vShape, [2, 7, 3]]] as const) {
      const groups: number[] = [];
      for (const diagram of section.diagrams!) {
        if (diagram.groupStart) groups.push(0);
        groups[groups.length - 1]++;
        expect(diagram.explanation?.moves).toBeTruthy();
      }
      expect(groups).toEqual(sizes);
    }
  });

  it('plays the simple V cases directly and guides the other cases in both languages', () => {
    const simple = ['v-shape-1', 'v-shape-2', 'v-shape-6'];
    for (const item of vShape.diagrams!) {
      const demo = item.explanation!;
      if (simple.includes(item.id)) {
        expect(item.note).toEqual({ zh: '', en: '' });
        expect(demo.pause).toBeUndefined();
        expect(demo.supplement).toBeUndefined();
      } else {
        expect(item.note.zh && item.note.en).toBeTruthy();
        expect(demo.pause?.message.zh && demo.pause.message.en).toBeTruthy();
      }
    }
  });

  it('explains every turn that moves both target edges and pauses before the next move', () => {
    for (const section of [seesaw, vShape]) {
      const targets = [section === seesaw ? 'U1' : 'U5', 'U7'];
      for (const diagram of section.diagrams!) {
        const main = diagram.explanation!;
        for (const demo of [main, main.supplement]) {
          if (!demo) continue;
          const cube = new CubeData(3, Object.fromEntries(AllFaces.map((face, i) =>
            [face, Array.from({ length: 9 }, (_, j) => 'URFDLB'[i] + j)])));
          for (const turn of parseAlgorithm(diagram.setup)) cube.turn(turn);
          const positions = () => {
            const stickers = AllFaces.flatMap(face => cube.faces[face]);
            return targets.map(id => stickers.indexOf(id));
          };
          const steps: number[] = [];
          parseAlgorithm(demo.moves).forEach((turn, index) => {
            const before = positions();
            cube.turn(turn);
            if (positions().every((slot, i) => slot !== before[i])) steps.push(index + 1);
          });
          const { pause } = demo;
          if (steps.length) expect(steps, diagram.id + ' ' + demo.moves).toEqual([pause?.afterMove]);
          if (pause) {
            expect(pause.afterMove).toBeGreaterThan(0);
            expect(pause.afterMove).toBeLessThan(parseAlgorithm(demo.moves).length);
            expect(targets).toContain(pause.targetStickers[0]);
            expect(pause.message.zh).toMatch(/[^。]$/);
            expect(pause.message.en).toMatch(/[^.]$/);
          }
        }
      }
    }
  });

  it('offers a reversed order for the fifth two-move V but not the fourth', () => {
    const twoMoves = galleryGroups(vShape)[1];
    expect(twoMoves[3].id).toBe('v-shape-9');
    expect(twoMoves[3].explanation!.supplement).toBeUndefined();
    expect(twoMoves[4].explanation!.supplement).toBeDefined();
  });

  it('shows both white stickers down in reverse order when green goes first', () => {
    const diagram = vShape.diagrams!.find(item => item.id === 'v-shape-7')!;
    const ring = bottomRing(diagram.setup + ' ' + diagram.explanation!.supplement!.moves);
    expect(ring.slice(1, 3)).toEqual(['g', 'r']);
  });

  for (const section of [seesaw, vShape]) {
    section.diagrams!.forEach(scene => {
      it(scene.id + ' starts from the illustrated case and solves the pair', () => {
        const { setup, explanation } = scene;
        const solved = (moves: string) => solvedPair(setup + ' ' + moves, section === seesaw);
        expect(solved('')).toBe(false);
        expect(solved(algOf(explanation!.moves))).toBe(true);
        const extra = explanation!.supplement;
        if (extra) expect(solved(extra.moves)).toBe(extra.label.zh !== '如果交换顺序呢？');
      });
    });
  }
});
