import { invertFtoEifAlgorithm, type FtoEifStickerKey } from '@cuberoot/shared/fto-notation';
import { sectionFromDemo, bilingual as t } from '../components/course-template/studio/studio-model';
import type { Text } from '../components/course-template/lesson';
import { lessonEnd } from './chapter-overviews';
import { phase, type Chapter, type Lesson } from './lesson-model';

type Example = Pick<Lesson, 'setup' | 'phases'>;
const frontWhite = { x: 1.06, y: 0.22, z: 0 };

function whiteCenterStep(
  id: string, title: Text, intro: Text, focus: readonly FtoEifStickerKey[], examples: readonly Example[],
) {
  return sectionFromDemo(id, {
    title, intro, setup: examples[0].setup, sceneRot: frontWhite, focus: {}, ftoFocusStickers: focus,
    phases: examples.flatMap((example, index) => example.phases.map(({ title, note, alg }, scene) => ({
      title, note, moves: alg, showAlg: true,
      setup: index > 0 && scene === 0 ? example.setup : undefined,
      stageTitle: {
        label: scene === 0 ? t(`例 ${index + 1} · ${title.zh}`, `Example ${index + 1} · ${title.en}`) : title,
        showOnCube: false,
      },
    }))),
  });
}

export function whiteCenterSteps(chapter: Chapter) {
  const [large, small, merge, offset] = chapter.lessons;
  const pairSetup = [large.setup, large.phases[0].alg].join(' ');
  const largeEnd = lessonEnd(large);
  return [
    whiteCenterStep('demo', t('配一条白棱', 'Pair one white edge'), t(
      '任选一条白棱和一块白色三角块。把它们接到同一面上，让两个白色三角格共用一条边。先认准这对，后面会带着它一起走。',
      'Choose any white edge and any white triangle. Join them on one face so their white stickers share a side. Identify the pair so you can move it together in the next step.',
    ), ['b4', 'b8'], [
      { setup: large.setup, phases: [large.phases[0]] },
      { setup: [pairSetup, large.phases[0].alg].join(' '), phases: [
        phase(invertFtoEifAlgorithm(large.phases[0].alg), '从另一边把三角块接过来', 'Bring the triangle in from the other side',
          '白红棱还在原位，白色三角块换到了另一边。先找它能从哪一层转到白棱旁，这次转动方向与例 1 相反。',
          'The white–red edge is in the same place, but the triangle starts on the other side. Find the turn that brings it beside the edge. The direction is reversed from Example 1.'),
      ] },
    ]),
    whiteCenterStep('large-trapezoid', t('拼大梯形', 'Build the large trapezoid'), t(
      '大梯形是两条白棱夹一块三角块。白面朝自己时，本站配色的白棱侧色按逆时针是红、蓝、紫。先按色序选第二条白棱，再把上一节配好的两块一起送过去。第二条棱要接在同一块三角块的另一侧。',
      'The large trapezoid has two white edges around one triangle. With white facing you, this course’s side colors run red, blue, purple counterclockwise. Pick the second edge by that order, then bring your pair to it so the two edges flank the same triangle.',
    ), ['b3', 'b4', 'b8'], [
      { setup: pairSetup, phases: [large.phases[1]] },
      { setup: [largeEnd, large.phases[1].alg].join(' '), phases: [
        phase(invertFtoEifAlgorithm(large.phases[1].alg), '白蓝棱在原位，已配的两块从另一侧过来', 'Bring the pair to white–blue from the other side',
          '照样选白蓝棱。先确认哪一层能同时带动已经配好的两块，再往另一方向转，把它们一起送到白蓝棱旁。',
          'Use the same white–blue edge. Find the layer that carries both pieces in the pair, then turn in the other direction to bring them beside the edge.'),
      ] },
    ]),
    whiteCenterStep('build-small-trapezoid', t('拼小梯形', 'Build the small trapezoid'), t(
      '小梯形是一条白棱夹两块三角块。先护住大梯形，用剩下的白棱配一块，再让这两块一起换位，把最后一块接到另一侧。完成后，三个块要能随同一个外层一起转。',
      'The small trapezoid has one white edge between two triangles. Keep the large trapezoid intact. Pair the remaining edge with one triangle, reposition that pair together, and attach the last triangle on the other side. All three should move together with one outer layer.',
    ), ['b2', 'b3', 'b4', 'b6', 'b7', 'b8'], [
      small,
      { setup: lessonEnd(small) + " F' U'", phases: [
        phase('U', '把已配的两块转向另一边', 'Position the pair from the other direction',
          '第三块白色三角块在另一侧。用工作层把已配好的两块一起转过去，让白紫棱的空边朝向那块三角块。',
          'The loose triangle starts on the other side. Move the edge and its attached triangle together until the open side faces the loose triangle.'),
        phase('F', '接入最后一块', 'Attach the last triangle',
          '转动带着最后一块三角块的层，补齐小梯形。核对大梯形仍在原位。',
          'Turn the layer that carries the last triangle to finish the small trapezoid. Check that the large trapezoid stayed in place.'),
      ] },
    ]),
    whiteCenterStep('small-trapezoid', t('合并两个梯形', 'Join the trapezoids'), t(
      '先看两个梯形的接合边。如果可以直接对接，就把小梯形整组送入空着的半边。接合边错开时，先转小梯形所在的外层把它摆正，再合并。最后检查六块全白、白棱侧色顺序正确。白角留到下一章。',
      'Look at the seam between the two trapezoids. If it lines up, move the small trapezoid as a unit into the open half. Otherwise align it by turning its outer layer first. Check all six white stickers and the edge side-color order. Leave the white corners for the next chapter.',
    ), ['b2', 'b3', 'b4', 'b6', 'b7', 'b8'], [merge, offset]),
  ];
}
