// @vitest-environment jsdom
import { act, createElement, useImperativeHandle, useLayoutEffect, type ReactNode, type Ref } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { buildStageTimeline, cueAnchorAt, followingCallout, snapCueRange, packCueRows, playbackCues, resolveCueTiming, shiftCueRange, stageRange } from '@/app/[lang]/tutorial/components/course-template/studio/studio-stage-timeline';
import StudioSetupDialog from '@/app/[lang]/tutorial/components/course-template/studio/StudioSetupDialog';
import { blankDocument, dialogParent, editObservationPause, newSection, previewDemo, readStudioDocument, sceneCheckpoint, sectionFromDemo, withStartingState } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { createPieceFocus, paintFill } from '@/app/[lang]/tutorial/components/course-template/piece-focus';
import { lessonTimeline, teachingCuesAt, visibleTeachingCues, type StickerPaint, type TeachingCue } from '@/app/[lang]/tutorial/components/course-template/lesson';
import { tr } from '@/i18n/tr';
import { pairRemainingEdges } from '@/app/[lang]/tutorial/4x4-beginner/lesson-data';

vi.mock('@/components/SettingsDialog', () => ({
  default: ({ children, onClose }: { children: (close: () => void) => ReactNode; onClose: () => void }) =>
    createElement('div', { role: 'dialog' }, children(onClose)),
}));

vi.mock('@/components/AlgPlayer/AlgPlayer', () => ({
  default: ({ ref, onReady, onUserMove, onCubeletTap, stickerColorOverrides }: {
    ref?: Ref<{ applyUserMove(move: string): void }>; onReady?: () => void; onUserMove?: (move: string) => void;
    onCubeletTap?: (selection: { stickerId: string }) => void; stickerColorOverrides?: Record<string, string>;
  }) => {
    useImperativeHandle(ref, () => ({ applyUserMove: move => onUserMove?.(move) }), [onUserMove]);
    useLayoutEffect(() => { onReady?.(); }, [onReady]);
    return createElement('button', {
      type: 'button', 'data-test-sticker': true, 'data-color': stickerColorOverrides?.F5,
      onClick: () => onCubeletTap?.({ stickerId: 'F5' }),
    }, 'F5');
  },
}));

it('keeps the original screen type when a section opens as a dialog and falls back if its parent disappears', () => {
  const parent = newSection();
  const child = { ...newSection(), kind: 'comparison' as const, dialogParentId: parent.id };
  const chapter = { id: 'chapter', title: parent.demo.title, sections: [child, parent] };
  const saved = readStudioDocument(JSON.parse(JSON.stringify({ ...blankDocument(), chapters: [chapter] })))!;
  const [restored] = saved.chapters[0].sections;
  expect(restored.kind).toBe('comparison');
  expect(dialogParent(restored, saved.chapters[0])?.id).toBe(parent.id);
  expect(dialogParent(restored, { ...chapter, sections: [child] })).toBeUndefined();
  expect(dialogParent(restored, { ...chapter, sections: [child, { ...parent, dialogParentId: child.id }] })).toBeUndefined();
});

it('commits the starting layout and color, leaving the move sequence in the lesson intact', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onClose = vi.fn();
  const section = newSection();
  section.demo.setup = 'R';
  section.scenes[0].moves = "Rw U2";
  const markers = createPieceFocus(4, 'ygrwbo');
  const starting = sceneCheckpoint(section, 0);
  const onApply = vi.fn((setup: string, paint: StickerPaint | undefined) =>
    withStartingState(section, section.scenes[0].id, setup, paint, starting.focus));
  const tap = async (text: string) => {
    const button = [...host.querySelectorAll('button')].find(node => node.textContent === text);
    expect(button).toBeDefined();
    await act(async () => button!.click());
  };

  try {
    await act(async () => root.render(createElement(StudioSetupDialog, {
      setup: starting.setup, focus: starting.focus, rotation: starting.rotation, orientation: "z2 y'",
      moves: ['U'], getStickering: markers.lessonStickering, relocateFocus: markers.relocateFocus, onApply, onClose,
    })));
    await tap('U');
    await tap(tr({ zh: '涂色', en: 'Paint' }));
    await tap('F5');
    expect(host.querySelector<HTMLButtonElement>('[data-test-sticker]')?.dataset.color).toBe(paintFill('U'));
    expect(onApply).not.toHaveBeenCalled();
    await tap(tr({ zh: '应用起始状态', en: 'Apply starting state' }));
    expect(onApply).toHaveBeenCalledWith('R U', { F5: 'U' });
    expect(onClose).toHaveBeenCalledOnce();
    const edited = onApply.mock.results[0].value;
    const course = { ...blankDocument(), chapters: [{ id: 'chapter', title: section.demo.title, sections: [edited] }] };
    const saved = readStudioDocument(JSON.parse(JSON.stringify(course)))!;
    const demo = previewDemo(saved.chapters[0].sections[0], 0);
    expect(demo.setup).toBe('R U');
    expect(demo.stickerPaint).toEqual({ F5: 'U' });
    expect(demo.phases[0].moves).toBe('Rw U2');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});


it('preserves teaching cue timing in a saved draft and clamps it after the algorithm is shortened', () => {
  const section = newSection();
  const [scene] = section.scenes;
  scene.moves = "Uw' R U";
  const cues: TeachingCue[] = [
    { id: 'callout', kind: 'callout', start: 0, end: 0, holdMs: 1500, message: { zh: '转上面两层', en: 'Turn both top layers' }, targetStickers: [] },
    { id: 'highlight', kind: 'highlight', start: 1, end: 2, targetStickers: ['F2', 'F3'] },
  ];
  scene.teachingCues = cues;
  const draft = { ...blankDocument(), chapters: [{ id: 'chapter', title: section.demo.title, sections: [section] }] };
  const loaded = readStudioDocument(JSON.parse(JSON.stringify(draft)))!;
  const [shot] = previewDemo(loaded.chapters[0].sections[0], 0).phases;

  expect(teachingCuesAt(shot.teachingCues, 0, 3)).toEqual([cues[0]]);
  expect(teachingCuesAt(shot.teachingCues, 1, 3)).toEqual([cues[1]]);
  expect(teachingCuesAt(shot.teachingCues, 2, 3)).toEqual([]);
  expect(teachingCuesAt(shot.teachingCues, 3, 3)).toEqual([]);
  expect(teachingCuesAt(shot.teachingCues, 1, 1)).toEqual([cues[1]]);
});


it('keeps an active cue through intermediate turns and hides only cues whose range has ended', () => {
  const highlight: TeachingCue = { id: 'highlight', kind: 'highlight', start: 2, end: 5, targetStickers: ['F2'] };
  const bubble: TeachingCue = {
    id: 'bubble', kind: 'callout', start: 3, end: 6, targetStickers: [],
    message: { zh: '观察翼棱', en: 'Observe the wings' },
  };
  const cues = [highlight, bubble];

  expect(visibleTeachingCues(cues, 2, 1)).toEqual([]);
  expect(visibleTeachingCues(cues, 3, 2)).toEqual([highlight]);
  expect(visibleTeachingCues(cues, 3, 3)).toEqual(cues);
  expect(visibleTeachingCues(cues, 5, 4)).toEqual(cues);
  expect(visibleTeachingCues(cues, 5, 5)).toEqual([bubble]);
  expect(visibleTeachingCues(cues, 6, 5)).toEqual([bubble]);
  expect(visibleTeachingCues(cues, 6, 6)).toEqual([]);
});


it('inserts a pause between moves and preserves cue anchors when editing or removing it', () => {
  const section = newSection();
  const moves = ['U', "R'", "U'"];
  const scene = { ...section.scenes[0], moves, teachingCues: [
    { kind: 'highlight', id: 'highlight', start: 2, end: 3, targetStickers: ['F2'] } satisfies TeachingCue,
  ] };
  const paused = editObservationPause(scene, moves.length, 1, 2000);
  expect(lessonTimeline(moves, paused.observationPauses).map(item => item.kind === 'move' ? item.move : item.pause.durationMs))
    .toEqual(['U', 2000, "R'", "U'"]);
  expect(paused.teachingCues?.[0]).toMatchObject({ start: 3, end: 4 });

  const updated = editObservationPause(paused, moves.length, 1, 3000);
  const draft = { ...blankDocument(), chapters: [{ id: 'chapter', title: section.demo.title, sections: [{ ...section, scenes: [updated] }] }] };
  const loaded = readStudioDocument(JSON.parse(JSON.stringify(draft)))!;
  const [shot] = loaded.chapters[0].sections[0].scenes;
  expect(shot.observationPauses).toEqual([{ beforeMove: 1, durationMs: 3000 }]);
  expect(shot.teachingCues).toEqual(paused.teachingCues);
  expect(editObservationPause(shot, moves.length, 1).teachingCues).toEqual(scene.teachingCues);
});

it('joins scenes in one stage and keeps observation positions and later stages distinct', () => {
  const section = newSection();
  const [base] = section.scenes;
  const stageTitle = { label: { zh: '阶段', en: 'Stage' } };
  const cue = { message: { zh: '观察', en: 'Observe' }, targetStickers: [] };
  section.scenes = [
    { ...base, id: 'first', moves: "F'", stageTitle },
    { ...base, id: 'observe', moves: '', beforeTurnCallouts: [cue] },
    { ...base, id: 'continue', moves: 'U F', observationPauses: [{ beforeMove: 2, durationMs: 2000 }] },
    { ...base, id: 'new-stage', moves: 'R', stageTitle, setup: 'R2' },
  ];
  const { start, end } = stageRange(section.scenes, 2);
  const timeline = buildStageTimeline(section.scenes.slice(start, end));

  expect({ start, end }).toEqual({ start: 0, end: 3 });
  expect(timeline.items.map(item => item.kind === 'move' ? item.move : item.kind)).toEqual(["F'", 'opening-pause', 'U', 'F', 'pause']);
  expect(timeline.items[1]).toMatchObject({ durationMs: 4500, sceneId: 'observe' });
  expect(timeline.positions).toEqual([
    { sceneId: 'first', step: 0 },
    { sceneId: 'first', step: 1 },
    { sceneId: 'observe', step: 0 },
    { sceneId: 'continue', step: 1 },
    { sceneId: 'continue', step: 2 },
    { sceneId: 'continue', step: 3 },
  ]);
  expect(timeline.spans[1].callouts[0].opening).toEqual({ startMs: 0, endMs: 4500 });
  expect(previewDemo(section, start, end).phases.map(phase => phase.moves)).toEqual(["F'", '', 'U F']);
  expect(stageRange(section.scenes, 3)).toEqual({ start: 3, end: 4 });
  expect(previewDemo(section, 3, 4).setup).toBe('R2');
});

it('keeps opening callouts in order after changing their shared pause length', () => {
  const [base] = newSection().scenes;
  const cue = { message: { zh: '观察', en: 'Observe' }, targetStickers: [] };
  const timeline = buildStageTimeline([{
    ...base, moves: 'U', openingCalloutMs: 3000,
    stageTitle: { label: { zh: '阶段', en: 'Stage' } },
    beforeTurnCallouts: [cue, cue],
    observationPauses: [{ beforeMove: 0, durationMs: 2000 }],
  }]);

  expect(timeline.items[0]).toMatchObject({ kind: 'opening-pause', durationMs: 7300 });
  expect(timeline.items[1]).toMatchObject({ kind: 'pause', pause: { durationMs: 2000 } });
  expect(timeline.spans[0].callouts.map(callout => callout.opening)).toEqual([
    { startMs: 1300, endMs: 4300 }, { startMs: 4300, endMs: 7300 },
  ]);
  expect(timeline.positions.map(position => position.step)).toEqual([0, 0, 1, 2]);
});

it('keeps a next-stage pause cue off the previous final frame without losing spanning cues', () => {
  const [base] = newSection().scenes;
  const { segments } = buildStageTimeline([
    { ...base, id: 'first', moves: "R' u' L D' R'" },
    { ...base, id: 'second', setup: "B'", moves: 'B', observationPauses: [{ beforeMove: 0, durationMs: 15000 }] },
  ]);
  const first = segments.filter(s => s.sceneId === 'first');
  const second = segments.filter(s => s.sceneId === 'second');
  const boundary = first.at(-1)!.end;
  expect(second.find(s => s.kind === 'pause')!.start).toBe(boundary);
  const previous = { start: 0, end: boundary };
  const spanning = { start: boundary - 100, end: boundary + 100 };
  const next = { start: boundary, end: boundary + 5000 };
  const cues = [previous, spanning, next];
  expect(playbackCues(cues, first)).toEqual([previous, spanning]);
  expect(playbackCues(cues, second)).toEqual([spanning, next]);
  expect(playbackCues(cues, segments)).toEqual(cues);
});

it('chains three callouts inside a nine-second pause and snaps either edge without changing duration', () => {
  const first = { start: 8720, end: 11720 };
  const second = followingCallout(first, 17720)!;
  const third = followingCallout(second, 17720)!;
  expect(second).toEqual({ start: 11720, end: 14720 });
  expect(third).toEqual({ start: 14720, end: 17720 });
  expect(followingCallout(third, 17720)).toBeUndefined();
  expect(followingCallout(second, 16000)).toEqual({ start: 14720, end: 16000 });
  const pixel = (time: number) => time / 50;
  const moved = { start: 11767, end: 14767 };
  expect(snapCueRange(moved, 'move', 20000, [first.end], pixel)).toEqual({ range: second, guide: first.end });
  expect(snapCueRange(moved, 'move', 20000, [third.start], pixel)).toEqual({ range: second, guide: third.start });
  expect(snapCueRange(moved, 'end', 20000, [third.start], pixel).range).toEqual({ ...moved, end: third.start });
  expect(snapCueRange(moved, 'start', 20000, [first.end], pixel).range).toEqual({ ...moved, start: first.end });
  expect(snapCueRange(moved, 'move', 20000, [], pixel).range).toEqual(moved);
  expect(snapCueRange(moved, 'move', 20000, [first.end], time => time / 5).guide).toBeUndefined();
});

it('round trips fractional cue endpoints across scenes and follows the same turn after removing a pause', () => {
  const section = newSection();
  const [base] = section.scenes;
  const first = { ...base, id: 'first', moves: 'R', observationPauses: [{ beforeMove: 1, durationMs: 2000 }] };
  const second = { ...base, id: 'second', moves: 'U' };
  const timeline = buildStageTimeline([first, second]);
  const moved = shiftCueRange({ start: 720, end: 2720 }, 360, 'move', timeline.duration);
  const timing = {
    start: cueAnchorAt(timeline.segments, moved.start, 'start')!,
    end: cueAnchorAt(timeline.segments, moved.end, 'end')!,
  };
  expect(timing.start).toMatchObject({ sceneId: 'first', kind: 'pause', fraction: 0.18 });
  expect(timing.end).toMatchObject({ sceneId: 'second', kind: 'move', fraction: 0.5 });
  expect(resolveCueTiming(timeline.segments, timing)).toEqual({ start: 1080, end: 3080 });
  expect(shiftCueRange(moved, 10000, 'move', timeline.duration)).toEqual({ start: 1440, end: 3440 });

  section.scenes = [{ ...first, teachingCues: [{ id: 'hint', kind: 'highlight', start: 1, end: 2, targetStickers: [], timing }] }, second];
  const draft = { ...blankDocument(), chapters: [{ id: 'chapter', title: section.demo.title, sections: [section] }] };
  const saved = readStudioDocument(JSON.parse(JSON.stringify(draft)))!;
  expect(saved.chapters[0].sections[0].scenes[0].teachingCues?.[0].timing).toEqual(timing);
  const shortened = buildStageTimeline([{ ...first, observationPauses: [] }, second]);
  expect(resolveCueTiming(shortened.segments, timing)).toEqual({ start: 720, end: 1080 });
});

it('reuses a teaching cue row at shared boundaries and adds rows only for overlapping ranges', () => {
  const { rowCount, rowsByKey } = packCueRows([
    { key: 'result', start: 4, end: 5 },
    { key: 'second opening', start: 0.5, end: 1 },
    { key: 'bubble', start: 2, end: 4 },
    { key: 'first opening', start: 0.25, end: 0.5 },
    { key: 'highlight', start: 3, end: 4 },
    { key: 'later highlight', start: 5, end: 6 },
  ]);
  expect(rowCount).toBe(2);
  expect(Object.fromEntries(rowsByKey)).toEqual({
    'first opening': 1, 'second opening': 1, bubble: 1, highlight: 2, result: 1, 'later highlight': 1,
  });
});

it('keeps the same visible pieces between U and the following observation in four-layer edge pairing', () => {
  const section = sectionFromDemo('pair-edges', pairRemainingEdges);
  const markers = createPieceFocus(4, 'ygrwbo');
  const turn = sceneCheckpoint(section, 1);
  const observation = sceneCheckpoint(section, 2);
  expect(observation.setup).toBe(turn.setup + ' U');

  const visibleAfterTurn = markers.focusedStickers(turn.focusSetup, turn.focus);
  expect(markers.focusedStickers(observation.focusSetup, observation.focus)).toEqual(visibleAfterTurn);
  expect(markers.focusedStickers(observation.setup, observation.focus)).not.toEqual(visibleAfterTurn);

  const preview = previewDemo(section, 2, 6, markers.relocateFocus);
  expect(markers.focusedStickers(preview.setup, preview.focus)).toEqual(visibleAfterTurn);
  const wrongExample = sceneCheckpoint(section, 6);
  expect(wrongExample.focusSetup).toBe(wrongExample.setup);
});
