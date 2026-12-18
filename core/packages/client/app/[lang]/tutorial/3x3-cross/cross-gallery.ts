import type { Supplement, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type ComparisonDiagram } from '../components/course-template/studio/studio-model';

export const blank = t('', '');
export const stickers = { red: 'U5', green: 'U7', orange: 'U3', blue: 'U1' };

export function cue(afterMove: number, color: keyof typeof stickers, zh: string, en: string) {
  return { afterMove, durationMs: 3000, message: t(zh, en), targetStickers: [stickers[color]] };
}

// Numeric IDs match the illustrations in the legacy CFOP lesson.
export function card(id: number | string, setup: string, moves: string, note = blank,
  pause?: Supplement['pause'], supplement?: Supplement): ComparisonDiagram {
  return {
    id: 'technique-' + id, setup: 'x2 y ' + setup, order: 3, title: blank, note,
    focus: { centers: ['w'], wings: ['w'] }, opacity: .26, hideUnselected: true,
    explanation: { moves, pause, supplement },
  };
}

export function group(title: Text, first: ComparisonDiagram, ...rest: ComparisonDiagram[]): ComparisonDiagram[] {
  return [{ ...first, groupStart: { title, tone: 'neutral' } }, ...rest];
}

export function gallery(id: string, title: Text, intro: Text, diagrams: ComparisonDiagram[], introAccent?: Text) {
  return sectionFromDemo(id, {
    title, intro, setup: '', focus: {}, phases: [],
    sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
  }, { kind: 'gallery', diagrams, introAccent });
}

export function observe(targetStickers: string[], zh: string, en: string) {
  return { targetStickers, message: t(zh, en) };
}

export function guidedCard(id: number | string, setup: string, moves: string, note: Text,
  beforeTurnCallouts: Supplement['beforeTurnCallouts'],
  timing: Pick<Supplement, 'pauses' | 'teachingCues' | 'observationPauses' | 'openingCalloutMs'> & { supplement?: Supplement }): ComparisonDiagram {
  return { ...card(id, setup, moves, note), explanation: { moves, beforeTurnCallouts, ...timing } };
}
