'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { T, tr } from '@/i18n/tr';
import { groupPhaseMoves, MoveGroups, Playback, stageColorName, SupplementButton } from './CourseSections';
import PuzzlePlayback from './PuzzlePlayback';
import { observationPausesAt } from './lesson';
import { previewDemo, type StudioCourse, type StudioSection } from './studio/studio-model';
import { tutorialCubeConfig } from './tutorial-cube-config';

export type StageNavigation = {
  before: ReactNode;
  after: ReactNode;
  initialMove?: number;
  advance?: () => void;
};

export default function IndependentPlayback({ section, course = 'template', from, to }: {
  section: StudioSection; course?: StudioCourse; from: number; to: number;
}) {
  const [selection, select] = useState<{ start: number; move?: number }>({ start: from });
  // A stage can include multiple scenes. Without any stage headings, each scene stands alone.
  const scenes = section.scenes.slice(from, to);
  const titled = scenes.some(scene => scene.stageTitle);
  const starts = scenes.flatMap((scene, i) => !i || !titled || scene.stageTitle ? [from + i] : []);
  const index = Math.max(0, starts.indexOf(selection.start));
  const start = starts[index];
  const next = starts[index + 1];
  const advance = useCallback(() => select({ start: next }), [next]);
  const demo = previewDemo(section, start, next ?? to, tutorialCubeConfig(course).markers?.relocateFocus);
  const steps = section.captionMode === 'steps';
  const first = demo.phases[0];
  if (!steps && !first.stageTitle) {
    demo.phases = [{ ...first, stageTitle: { label: first.title, showOnCube: false } }, ...demo.phases.slice(1)];
  }

  const row = (offset: number) => {
    const scene = section.scenes[offset];
    const { label = scene.title, summary, colors } = scene.stageTitle ?? {};
    const color = colors && stageColorName(colors);
    const moves = groupPhaseMoves(scene.moves, 0);
    const pauses = course === 'fto-beginner' ? [] : observationPausesAt(scene.observationPauses, moves.end);
    return <li key={scene.id} data-stage-summary={summary ? true : undefined}>
      <h2 className="four-reduction-stage-heading">
        <button type="button" className="four-reduction-button four-reduction-phase-jump" onClick={() => select({ start: offset })}>
          <T {...(color ? { zh: label.zh + '：' + color.zh, en: label.en + ': ' + color.en } : label)} />
        </button>
      </h2>
      {moves.end > 0 && (steps || scene.showAlg) && <MoveGroups {...moves} renderMove={(move, i) =>
        <button type="button" key={i} className="four-reduction-button"
          aria-label={tr({ zh: `播放动作 ${move}`, en: `Play move ${move}` })}
          onClick={() => select({ start: offset, move: i + pauses.filter(p => p.beforeMove <= i).length })}>
          <code>{move}</code>
        </button>} />}
      {tr(summary ?? scene.note) && <p><T {...(summary ?? scene.note)} /></p>}
      <SupplementButton scene={scene} />
    </li>;
  };
  const navigation = {
    before: starts.slice(0, index).map(row),
    after: starts.slice(index + 1).map(row),
    initialMove: selection.move,
    advance: next === undefined ? undefined : advance,
  };
  const props = { demo, navigation, captionMode: section.captionMode, showPhaseMarkers: section.showPhaseMarkers };
  return course === 'fto-beginner'
    ? <PuzzlePlayback puzzle="fto" section={section} key={first.id} {...props} links={section.links} />
    : <Playback key={first.id} section={section} {...props} />;
}
