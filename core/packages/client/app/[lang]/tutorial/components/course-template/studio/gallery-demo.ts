import type { Demo, Phase, Text } from '../lesson';
import type { ComparisonDiagram, StudioSection } from './studio-model';

export function singlePhaseDemo({ setup, focus, sceneRot, stickerPaint }: Pick<Demo, 'setup' | 'focus' | 'sceneRot' | 'stickerPaint'>, extra: NonNullable<Phase['supplement']>, openingCalloutMs = 1400, id?: string): Demo {
  const { label, moves, note, beforeTurnCallouts } = extra;
  const count = moves.trim().split(/\s+/).filter(Boolean).length;
  const stops = (extra.pauses ?? (extra.pause ? [extra.pause] : []))
    .filter(pause => pause.afterMove > 0 && pause.afterMove < count)
    .sort((a, b) => a.afterMove - b.afterMove);
  const groups = moves.split(/\r?\n/).filter(line => line.trim());
  return {
    title: label, intro: note, setup, focus, sceneRot, stickerPaint,
    phases: [{
      id, sceneRotBeforeTurn: extra.sceneRotBeforeTurn, title: label, note, moves: groups.length > 1 ? groups : moves, showAlg: true,
      beforeTurnCallouts, openingCalloutMs: extra.openingCalloutMs ?? (beforeTurnCallouts?.length ? 3000 : openingCalloutMs),
      observationPauses: extra.observationPauses ?? stops.map(({ afterMove, durationMs }) => ({ beforeMove: afterMove, durationMs })),
      teachingCues: extra.teachingCues ?? stops.map(({ afterMove, message, targetStickers }, index) => {
        // Earlier pauses occupy their own steps on the playback timeline.
        const start = afterMove + index;
        return { kind: 'callout', id: 'demo-pause-' + afterMove, start, end: start + 1, message, targetStickers };
      }),
    }],
  };
}

export function galleryGroups(section: StudioSection) {
  const groups: ComparisonDiagram[][] = [];
  for (const diagram of section.diagrams ?? []) {
    if (!groups.length || diagram.groupStart) groups.push([]);
    groups[groups.length - 1].push(diagram);
  }
  return groups;
}

export function galleryDemo(diagram: ComparisonDiagram, sceneRot: Demo['sceneRot'], alternate: boolean, language?: keyof Text): Demo {
  const { id, setup, focus, stickerPaint, note, title } = diagram;
  const start = { setup, focus, stickerPaint, sceneRot };
  const main = diagram.explanation!;
  const delay = note.zh || note.en || main.pause || main.pauses?.length ? 1800 : 0;
  const demo = alternate && main.supplement
    ? singlePhaseDemo(start, main.supplement, 1400, id + '-alternate')
    : singlePhaseDemo(start, { ...main, label: title, note }, delay, id + '-main');
  if (!language) return demo;
  // Preview the selected copy language without changing the surrounding editor locale.
  const localizedMarks = (marks: import('../lesson').CalloutCopy['marks']) => marks && ({ zh: marks[language], en: marks[language] });
  const copy = (text: Text) => ({ zh: text[language], en: text[language] });
  return { ...demo, title: copy(demo.title), intro: copy(demo.intro), phases: demo.phases.map(phase => ({
    ...phase, title: copy(phase.title), note: copy(phase.note),
    beforeTurnCallouts: phase.beforeTurnCallouts?.map(cue => ({ ...cue, message: copy(cue.message), marks: localizedMarks(cue.marks) })),
    teachingCues: phase.teachingCues?.map(cue => cue.kind === 'callout' ? { ...cue, message: copy(cue.message), marks: localizedMarks(cue.marks) } : cue),
  })) };
}

// The canvas and the learner player use the same phase, including cue anchor IDs.
export function caseSection(gallery: StudioSection, diagram: ComparisonDiagram, alternate: boolean): StudioSection {
  const { phases, ...demo } = galleryDemo(diagram, gallery.demo.sceneRot, alternate);
  const [phase] = phases;
  return { ...gallery, kind: 'animation', demo, scenes: [{ ...phase, id: phase.id! }], captionMode: 'narration' };
}

export function editCase(gallery: StudioSection, id: string, alternate: boolean,
  update: (section: StudioSection) => StudioSection): StudioSection {
  return { ...gallery, diagrams: gallery.diagrams?.map(diagram => {
    const main = diagram.explanation;
    if (diagram.id !== id || !main || (alternate && !main.supplement)) return diagram;
    const source = caseSection(gallery, diagram, alternate);
    const next = update(source);
    const [scene] = next.scenes;
    const { title, note, beforeTurnCallouts, openingCalloutMs, teachingCues, observationPauses, sceneRotBeforeTurn } = scene;
    const moves = typeof scene.moves === 'string' ? scene.moves : scene.moves.join('\n');
    const original = alternate ? main.supplement! : main;
    const previous = source.scenes[0];
    const sameTimeline = teachingCues === previous.teachingCues && observationPauses === previous.observationPauses;
    const playback = {
      ...original,
      moves, beforeTurnCallouts, sceneRotBeforeTurn,
      openingCalloutMs: openingCalloutMs === previous.openingCalloutMs ? original.openingCalloutMs : openingCalloutMs,
      ...(sameTimeline
        ? { pause: original.pause, pauses: original.pauses, teachingCues: original.teachingCues, observationPauses: original.observationPauses }
        : { pause: undefined, pauses: undefined, teachingCues, observationPauses }),
    };
    const shared = { ...diagram, setup: next.demo.setup, focus: scene.focus ?? next.demo.focus,
      stickerPaint: Object.hasOwn(scene, 'stickerPaint') ? scene.stickerPaint : next.demo.stickerPaint };
    return alternate
      ? { ...shared, explanation: { ...main, supplement: { ...playback, label: title, note } } }
      : { ...shared, title, note, explanation: { ...playback, supplement: main.supplement } };
  }) };
}
