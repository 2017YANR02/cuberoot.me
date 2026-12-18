import type { PieceFocus, Supplement, Text } from '../components/course-template/lesson';
import { singlePhaseDemo } from '../components/course-template/studio/gallery-demo';
import { sectionFromDemo } from '../components/course-template/studio/studio-model';

type Example = Supplement & { setup: string; focus?: PieceFocus; showAlg?: boolean };

// Use the same pause-to-timeline conversion as the editor's playable cards.
export function stages(id: string, title: Text, intro: Text, focus: PieceFocus, examples: [Example, ...Example[]], dialogParentId?: string) {
  return sectionFromDemo(id, {
    title, intro, focus, setup: examples[0].setup,
    sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
    phases: examples.map(({ setup, focus: pieces = focus, showAlg = true, ...script }) => ({
      ...singlePhaseDemo({ setup, focus: pieces }, script).phases[0],
      setup, focus: pieces, showAlg, stageTitle: { label: script.label, showOnCube: false },
    })),
  }, { independentStages: true, dialogParentId });
}
