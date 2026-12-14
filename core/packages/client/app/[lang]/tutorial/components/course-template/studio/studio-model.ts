import { canonicalFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';
import { algOf, cueRange, observationPausesAt, type Demo, type Phase, type PieceFocus, type StickerPaint, type Text } from '../lesson';

export type StudioCourse = '3x3-cross' | '4x4-beginner' | '4x4-84' | 'fto-beginner' | 'template';
export type CubeSnapshot = Pick<Demo, 'setup' | 'focus' | 'stickerPaint' | 'ftoFocusStickers' | 'sceneRot'>;
export type Scene = Phase & { id: string; name?: Text };
export type SectionKind = 'animation' | 'observation' | 'comparison' | 'cards' | 'reading' | 'gallery';
export type DiagramGroup = { title: Text; tone: 'neutral' | 'positive' | 'negative' };
export type ComparisonDiagram = Pick<CubeSnapshot, 'setup' | 'focus' | 'stickerPaint'> & {
  groupStart?: DiagramGroup;
  id: string; title: Text; note: Text; order: 3 | 4; opacity: number; hideUnselected: boolean;
};
export type SectionLink = { label: Text; href: string };
export type OverviewCard = CubeSnapshot & { id: string; chapterId: string; sectionId?: string; title: Text; note: Text };
export type StudioSection = {
  id: string;
  kind: SectionKind;
  /** Open this section from another standalone section in the same chapter. */
  dialogParentId?: string;
  demo: Omit<Demo, 'phases'>;
  navTitle?: Text;
  links?: SectionLink[];
  scenes: Scene[];
  after: CubeSnapshot;
  cards: OverviewCard[];
  diagrams?: ComparisonDiagram[];
  interactiveDiagrams?: boolean;
  captionMode: 'steps' | 'narration';
  showPhaseMarkers: boolean;
  independentStages?: boolean;
};
export type StudioChapter = { id: string; title: Text; sections: StudioSection[] };
export type StudioDocument = { version: 1; title: Text; chapters: StudioChapter[] };
export type StudioSelection = { chapterId?: string; sectionId?: string; sceneId?: string };

export const bilingual = (zh: string, en: string): Text => ({ zh, en });

export function dialogParent(section: StudioSection, chapter: StudioChapter) {
  return section.dialogParentId
    ? chapter.sections.find(item => item.id === section.dialogParentId && !item.dialogParentId)
    : undefined;
}

export function sectionNavigationTitle(section: StudioSection): Text {
  const fallback = section.kind === 'comparison' ? bilingual('概览', 'Overview') : section.demo.title;
  return {
    zh: section.navTitle?.zh.trim() || fallback.zh,
    en: section.navTitle?.en.trim() || fallback.en,
  };
}
export const allPieces: PieceFocus = { centers: 'all', wings: 'all', corners: 'all' };
export const makeScene = (): Scene => ({
  id: crypto.randomUUID(), title: bilingual('新镜头', 'New scene'), note: bilingual('', ''), moves: '',
});
export const blankDocument = (): StudioDocument => ({
  version: 1, title: bilingual('未命名教程', 'Untitled tutorial'), chapters: [],
});
export const newSection = (): StudioSection => ({
  id: crypto.randomUUID(),
  kind: 'animation',
  demo: { title: bilingual('新小节', 'New section'), intro: bilingual('', ''), setup: '', focus: allPieces },
  scenes: [makeScene()],
  after: { setup: '', focus: allPieces },
  cards: [],
  captionMode: 'narration',
  showPhaseMarkers: false,
});

export function sectionFromDemo(id: string, demo: Demo, extras: Partial<Omit<StudioSection, 'id' | 'demo' | 'scenes'>> = {}): StudioSection {
  const { phases, ...base } = demo;
  return {
    id, kind: 'animation', demo: base, scenes: phases.map((phase, index) => ({ ...phase, id: id + '-scene-' + (index + 1) })),
    after: { setup: '', focus: allPieces }, cards: [], captionMode: 'narration', showPhaseMarkers: false, ...extras,
  };
}

export const appendSetup = (setup: string, moves: readonly string[]) => [setup, ...moves].filter(Boolean).join(' ');

export function sceneCheckpoint(section: StudioSection, index: number) {
  let setup = section.demo.setup, focus = section.demo.focus, rotation = section.demo.sceneRot;
  let stickerPaint = section.demo.stickerPaint;
  let focusSetup = setup;
  for (const [i, scene] of section.scenes.entries()) {
    stickerPaint = scene.stickerPaint ?? (scene.setup === undefined ? stickerPaint : undefined);
    setup = scene.setup ?? setup;
    // Slot-based focus identifies physical pieces at the point where it was authored.
    if (scene.focus) {
      focus = scene.focus;
      focusSetup = setup;
    }
    rotation = scene.sceneRotBeforeTurn ?? rotation;
    if (i === index) return { setup, focus, focusSetup, rotation, stickerPaint };
    setup = appendSetup(setup, [algOf(scene.moves)]);
    rotation = scene.sceneRotAfterTurn ?? rotation;
  }
  return { setup, focus, focusSetup, rotation, stickerPaint };
}

export function withStartingState(section: StudioSection, sceneId: string | undefined, setup: string, stickerPaint: StickerPaint | undefined, focus: PieceFocus) {
  const index = sceneId ? section.scenes.findIndex(scene => scene.id === sceneId) : -1;
  if (index < 0) return { ...section, demo: { ...section.demo, setup, focus, stickerPaint } };
  const previous = sceneCheckpoint(section, index);
  const first = index === 0 && section.scenes[0].setup === undefined;
  const scenes = section.scenes.map(scene => scene.id === sceneId ? {
    ...scene,
    setup: first || setup === previous.setup ? scene.setup : setup,
    focus: focus === previous.focus ? scene.focus : focus,
    stickerPaint,
  } : scene);
  return { ...section, demo: first ? { ...section.demo, setup } : section.demo, scenes };
}

export function previewDemo(section: StudioSection, sceneIndex: number, toScene?: number,
  relocateFocus?: (focus: PieceFocus, fromSetup: string, toSetup: string) => PieceFocus): Demo {
  const start = sceneCheckpoint(section, sceneIndex);
  const phases = section.scenes.slice(sceneIndex, toScene).map((scene, index) => index === 0 ? { ...scene, setup: undefined } : scene);
  const focus = relocateFocus?.(start.focus, start.focusSetup, start.setup) ?? start.focus;
  return { ...section.demo, setup: start.setup, focus, stickerPaint: start.stickerPaint, sceneRot: start.rotation, phases, previewSource: { phases: section.scenes, setup: section.demo.setup } };
}

export function editObservationPause(scene: Scene, moveCount: number, beforeMove: number, durationMs?: number): Scene {
  const pauses = observationPausesAt(scene.observationPauses, moveCount);
  const existing = pauses.find(pause => pause.beforeMove === beforeMove);
  if (!existing && durationMs === undefined) return scene;
  const observationPauses = pauses.filter(pause => pause.beforeMove !== beforeMove);
  if (durationMs !== undefined) observationPauses.push({ beforeMove, durationMs });
  const delta = existing ? (durationMs === undefined ? -1 : 0) : 1;
  const boundary = beforeMove + pauses.filter(pause => pause.beforeMove < beforeMove).length;
  const shift = (step: number) => step > boundary ? step + delta : step;
  return {
    ...scene,
    observationPauses: observationPauses.length ? observationPauses.sort((a, b) => a.beforeMove - b.beforeMove) : undefined,
    teachingCues: delta === 0 ? scene.teachingCues : scene.teachingCues?.map(cue => {
      const { start, end } = cueRange(cue, moveCount + pauses.length);
      return { ...cue, start: shift(start), end: shift(end) };
    }),
  };
}

export function moveItem<T extends { id: string }>(items: T[], id: string, to: number): T[] {
  const from = items.findIndex(item => item.id === id);
  if (from < 0 || to < 0 || to >= items.length || from === to) return items;
  const next = items.slice();
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

const moveToken = /^(?:[URFDLBurfdlbMESxyz]|[234][URFDLB]|[234]?[URFDLB]w)(?:2?'?)$/;
export function normalizeMoves(value: string): string | undefined {
  const normalized = value.trim().replace(/[’′]/g, "'").replace(/\s+/g, ' ');
  return !normalized || normalized.split(' ').every(move => moveToken.test(move)) ? normalized : undefined;
}

export function normalizeFtoMoves(value: string): string | undefined {
  return canonicalFtoEifAlgorithm(value.replace(/[’′]/g, "'")) ?? undefined;
}

export function validSectionHref(value: string) {
  return /^https?:\/\/[^\s/\\]+[^\s\\]*$/i.test(value) || /^\/(?![\/\\])[^\s\\]*$/.test(value);
}

type Obj = Record<string, unknown>;
const object = (value: unknown): value is Obj => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const string = (value: unknown): value is string => typeof value === 'string';
const text = (value: unknown) => object(value) && string(value.zh) && string(value.en);
const list = (value: unknown, check: (item: unknown) => boolean) => Array.isArray(value) && value.every(check);
const optional = (value: unknown, check: (item: unknown) => boolean) => value === undefined || check(value);
const alg = (value: unknown) => string(value) && normalizeMoves(value) !== undefined;
const faces = (value: unknown) => string(value) && /^[URFDLB](?:[0-9]|1[0-5])$/.test(value);
const colors = (value: unknown) => string(value) && /^[wygrbo]{1,3}$/.test(value);
const rotation = (value: unknown) => object(value) && [value.x, value.y, value.z].every(n => typeof n === 'number' && Number.isFinite(n));
const focus = (value: unknown) => object(value)
  && ['centers', 'wings', 'corners'].every(key => optional(value[key], field => field === 'all' || list(field, colors)))
  && optional(value.at, field => list(field, faces)) && optional(value.pairedWingsFrom, alg);
const unit = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1;
const cueStep = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const cueAnchor = (value: unknown) => object(value) && string(value.sceneId)
  && ['opening', 'move', 'pause', 'scene'].includes(String(value.kind)) && cueStep(value.move) && unit(value.fraction);
const cueTiming = (value: unknown) => object(value) && cueAnchor(value.start) && cueAnchor(value.end);
const cue = (value: unknown) => object(value) && text(value.message)
  && optional(value.timing, cueTiming)
  && optional(value.position, point => object(point) && unit(point.x) && unit(point.y)
    && optional(point.tail, tail => tail === 'top' || tail === 'bottom' || tail === 'left' || tail === 'right'))
  && (value.targetStickers !== undefined ? list(value.targetStickers, faces) : list(value.targetPieceSlots, faces));
const teachingCue = (value: unknown) => object(value) && string(value.id)
  && optional(value.timing, cueTiming)
  && cueStep(value.start) && cueStep(value.end) && value.start <= value.end && list(value.targetStickers, faces)
  && (value.kind === 'highlight' || (value.kind === 'callout' && cue(value)
    && optional(value.holdMs, ms => typeof ms === 'number' && Number.isFinite(ms) && ms >= 0 && ms <= 10000)));
const stickerPaint = (value: unknown) => object(value) && Object.entries(value).every(([id, color]) =>
  faces(id) && string(color) && /^(?:[URFDLB]|gray)$/.test(color));
export const ftoStickerPattern = /^[ufrldeib][1-9]$/;
const ftoFocusStickers = (input: unknown) => list(input, item => string(item) && ftoStickerPattern.test(item));
const snap = (value: unknown, alg: (input: unknown) => boolean) => object(value) && alg(value.setup) && focus(value.focus) && optional(value.stickerPaint, stickerPaint) && optional(value.ftoFocusStickers, ftoFocusStickers) && optional(value.sceneRot, rotation);
const scene = (value: unknown, alg: (input: unknown) => boolean) => object(value) && string(value.id) && text(value.title) && text(value.note)
  && (alg(value.moves) || list(value.moves, alg)) && optional(value.setup, alg)
  && optional(value.supplement, item => object(item) && text(item.label) && text(item.note) && alg(item.moves)
    && optional(item.pause, pause => object(pause) && cueStep(pause.afterMove) && pause.afterMove > 0
      && typeof pause.durationMs === 'number' && Number.isSafeInteger(pause.durationMs)
      && pause.durationMs >= 100 && pause.durationMs <= 60000 && text(pause.message) && list(pause.targetStickers, faces)))
  && optional(value.ftoFocusStickers, ftoFocusStickers)
  && optional(value.ftoPieceFocus, focus => focus === 'corners' || focus === 'edges' || focus === 'centers')
  && optional(value.stickerPaint, stickerPaint) && optional(value.name, text) && optional(value.focus, focus)
  && optional(value.sceneRotBeforeTurn, rotation) && optional(value.sceneRotAfterTurn, rotation)
  && optional(value.callout, item => object(item) && item.targetStickers !== undefined && cue(item))
  && optional(value.beforeTurnCallouts, item => list(item, cue))
  && optional(value.openingCalloutMs, ms => typeof ms === 'number' && Number.isFinite(ms) && (ms === 0 || ms >= 100 && ms <= 60000))
  && optional(value.teachingCues, items => list(items, teachingCue))
  && optional(value.observationPauses, items => list(items, pause => object(pause) && cueStep(pause.beforeMove)
    && typeof pause.durationMs === 'number' && Number.isSafeInteger(pause.durationMs) && pause.durationMs >= 100 && pause.durationMs <= 60000))
  && optional(value.inspection, item => object(item) && rotation(item.from) && text(item.note))
  && optional(value.stageTitle, item => object(item) && text(item.label) && optional(item.summary, text)
    && optional(item.showOnCube, value => typeof value === 'boolean')
    && optional(item.colors, pair => Array.isArray(pair) && pair.length === 2 && pair.every(face => string(face) && /^[URFDLB]$/.test(face)))
    && optional(item.revealCenters, keys => list(keys, colors)))
  && optional(value.centerPreview, item => object(item) && colors(item.from) && colors(item.to) && optional(item.result,
    result => object(result) && result.targetStickers !== undefined && cue(result)));
const section = (value: unknown, alg: (input: unknown) => boolean) => object(value) && string(value.id)
  && ['animation', 'observation', 'comparison', 'cards', 'reading', 'gallery'].includes(String(value.kind))
  && (value.kind !== 'gallery' || (Array.isArray(value.diagrams) && value.diagrams.length >= 2))
  && optional(value.interactiveDiagrams, enabled => typeof enabled === 'boolean')
  && optional(value.diagrams, diagrams => unique(diagrams, item => object(item) && string(item.id)
    && text(item.title) && text(item.note) && snap(item, alg) && (item.order === 3 || item.order === 4)
    && optional(item.groupStart, group => object(group) && text(group.title)
      && ['neutral', 'positive', 'negative'].includes(String(group.tone)))
    && typeof item.hideUnselected === 'boolean' && unit(item.opacity)))
  && ['steps', 'narration'].includes(String(value.captionMode)) && typeof value.showPhaseMarkers === 'boolean'
  && optional(value.independentStages, item => typeof item === 'boolean')
  && object(value.demo) && snap(value.demo, alg) && text(value.demo.title) && text(value.demo.intro)
  && optional(value.dialogParentId, string)
  && optional(value.navTitle, text)
  && optional(value.links, links => list(links, link => object(link) && text(link.label)
    && string(link.href) && (link.href === '' || validSectionHref(link.href))))
  && optional(value.demo.result, text) && optional(value.demo.sceneRot, rotation) && optional(value.demo.setupCutFadeFocus, focus)
  && snap(value.after, alg) && unique(value.scenes, item => scene(item, alg))
  && unique(value.cards, card => object(card) && string(card.id) && string(card.chapterId) && optional(card.sectionId, string)
    && text(card.title) && text(card.note) && snap(card, alg));
function unique(values: unknown, validate: (item: unknown) => boolean) {
  return list(values, validate) && Array.isArray(values) && new Set(values.map(item => item.id)).size === values.length;
}

export function readStudioDocument(value: unknown, course?: StudioCourse): StudioDocument | null {
  const validateAlg = course === 'fto-beginner'
    ? (value: unknown) => string(value) && normalizeFtoMoves(value) !== undefined
    : alg;
  return object(value) && value.version === 1 && text(value.title) && unique(value.chapters, chapter => object(chapter)
    && string(chapter.id) && text(chapter.title) && unique(chapter.sections, item => section(item, validateAlg))) ? value as StudioDocument : null;
}
