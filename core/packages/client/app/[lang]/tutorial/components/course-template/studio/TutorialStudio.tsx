'use client';

import { memo, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowLeft, ChevronDown, Copy, Download, Eye, FileDiff, FilePlus, FolderOpen, MessageSquarePlus, Play, Plus, Redo2, Save, Scan, SkipBack, SkipForward, Undo2, Upload } from '@app-foundation/icons/lucide';
import { createPortal } from 'react-dom';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import StudioCallout, { positionWithTail } from './StudioCallout';
import { removeHint, removeSegment } from './studio-deletion';
import StudioSetupDialog from './StudioSetupDialog';
import { initialCheckpoint, reorderStage } from './studio-reorder';
import StudioTimeline, { cueLabel, type CueDragPreview, type TimelineCue } from './StudioTimeline';
import { VisualCube } from '@/components/VisualCube';
import { tr } from '@/i18n/tr';
import { Axis } from '@cuberoot/visualcube';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import { CourseCubeProvider, DiagramGallery, FtoDiagram, FtoStatePreview, SceneAlg } from '../CourseSections';
import { courseDocumentChapters } from '../course-document-view';
import InteractiveTutorial from '../../InteractiveTutorial';
import { paintOverrides } from '../piece-focus';
import { cueRange, observationPausesAt, teachingCuesAt, type CalloutPosition, type CalloutTail, type CueTiming, type StickerPaint, type Demo, type TeachingCue, type Text } from '../lesson';
import { allPieces, bilingual as t, blankDocument, editObservationPause, makeScene, moveItem, newSection, readStudioDocument,
  dialogParent, sceneCheckpoint, sectionNavigationTitle, withStartingState, type StudioCourse, type CubeSnapshot, type Scene, type StudioChapter, type StudioDocument, type StudioSection, type StudioSelection } from './studio-model';
import { InlineCopy, StudioIconButton, StudioProperties } from './StudioProperties';
import { exportStudioChanges } from './studio-changes';
import { copyClipboardText } from '@/lib/clipboard';
import { persistItem } from '@/lib/safe-storage';
import { diagramCubeConfig, tutorialCubeConfig } from '../tutorial-cube-config';
import { buildStageTimeline, cueAnchorAt, resolveCueTiming, segmentAtTime, stageRange, timeAtStep, type CueRange } from './studio-stage-timeline';
import './studio.css';

const legacyFourDraftKey = 'cuberoot:tutorial-template:studio:v1';
const turns = ['U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'D', "D'", 'D2', 'B', "B'", 'B2',
  'Uw', "Uw'", 'Dw', "Dw'", 'Fw', "Fw'", 'Bw', "Bw'", 'Rw', "Rw'", 'Lw', "Lw'", 'x', "x'", 'y', "y'", 'z', "z'"];
const fourByFourTurns = [...turns.slice(0, -6), '2R', "2R'", ...turns.slice(-6)];
type Level = 'chapter' | 'section' | 'scene';
type Capture = { key: string; start: string; rotation: Demo['sceneRot'] };
type History = { present: StudioDocument; past: StudioDocument[]; future: StudioDocument[]; editGroup?: symbol };
const startHistory = (present: StudioDocument): History => ({ present, past: [], future: [] });
const degrees = 180 / Math.PI;
const timelineKey = (sceneId: string | undefined, key: string) => JSON.stringify([sceneId, key]);

const Thumb = memo(function Thumb({ course, snapshot, rotation }: { course: StudioCourse; snapshot: CubeSnapshot & { focusSetup?: string }; rotation?: Demo['sceneRot'] }) {
  const { order, scheme, markers } = tutorialCubeConfig(course);
  if (order === null || !markers) return <FtoDiagram setup={snapshot.setup} alt="" size={96} />;
  return <VisualCube puzzleSize={order} view={markers.focusXray ? 'trans' : 'iso'} scheme={scheme} setup={snapshot.setup}
    viewportRotations={rotation ? [[Axis.Y, -rotation.y * degrees], [Axis.X, -rotation.x * degrees], [Axis.Z, -rotation.z * degrees]] : undefined}
    stickerColors={markers.lessonStickerColors(snapshot.focusSetup ?? snapshot.setup, snapshot.focus, snapshot.stickerPaint)} local size={96} alt="" />;
}, (previous, next) => previous.course === next.course && previous.snapshot.setup === next.snapshot.setup && previous.snapshot.focusSetup === next.snapshot.focusSetup && previous.snapshot.focus === next.snapshot.focus && previous.snapshot.stickerPaint === next.snapshot.stickerPaint && previous.rotation === next.rotation);

type PreviewRange = { fromScene: number; toScene?: number };

function LearnerPreview({ document, selection, range, course, close }: {
  document: StudioDocument; selection: StudioSelection; range: PreviewRange; course: StudioCourse; close: () => void;
}) {
  const { context, puzzle, orientation } = tutorialCubeConfig(course);
  const [size, setSize] = useState<'desktop' | 'portrait' | 'landscape'>('desktop');
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const chapters = useMemo(() => courseDocumentChapters(document, { ...selection, ...range }, course), [document, selection, range, course]);
  const chapterIndex = Math.max(0, chapters.findIndex(chapter => chapter.id === selection.chapterId));
  const sourceChapter = document.chapters.find(item => item.id === selection.chapterId);
  const selected = sourceChapter?.sections.find(item => item.id === selection.sectionId);
  const parent = selected && sourceChapter && dialogParent(selected, sourceChapter);
  const initial = chapters[chapterIndex].sections.find(section => section.id === (parent?.id ?? selection.sectionId));
  const [location, setLocation] = useState({ chapterIndex, sectionId: initial?.id ?? chapters[chapterIndex].sections[0].id });
  function prepareFrame() {
    const viewport = frame.current?.contentDocument;
    if (!viewport || viewport.body.dataset.studioReady) return;
    viewport.body.dataset.studioReady = 'true';
    viewport.body.style.margin = '0';
    viewport.documentElement.lang = window.document.documentElement.lang;
    for (const { name, value } of [...window.document.documentElement.attributes]) {
      if (name === 'class' || name.startsWith('data-')) viewport.documentElement.setAttribute(name, value);
    }
    for (const node of window.document.head.querySelectorAll('style, link[rel="stylesheet"]')) viewport.head.append(node.cloneNode(true));
    setMount(viewport.body);
  }
  return <main className="studio-preview">
    <header className="studio-preview-toolbar">
      <button className="studio-button" onClick={close}><ArrowLeft size={16} />{tr(t('返回编辑', 'Back to editor'))}</button>
      <div className="studio-switch">
        {([['desktop', '电脑', 'Desktop'], ['portrait', '手机竖屏', 'Portrait'], ['landscape', '手机横屏', 'Landscape']] as const)
          .map(([value, zh, en]) => <button className="studio-button" key={value} aria-pressed={size === value}
            onClick={() => setSize(value)}>{tr(t(zh, en))}</button>)}
      </div>
    </header>
    <div className="studio-preview-frame" data-preview-size={size}>
      <iframe ref={frame} title={tr(t('学员端预览', 'Learner preview'))} className="studio-preview-screen" onLoad={prepareFrame} srcDoc="<!doctype html><html><head></head><body></body></html>" />
      {mount && createPortal(<CourseCubeProvider value={context}>
        <InteractiveTutorial title={document.title} puzzle={puzzle} orientation={orientation} chapters={chapters}
          location={location} onNavigate={setLocation} catalogHref={`/tutorial/${course}`} practiceEnabled={false} compactLandscapeHeader />
      </CourseCubeProvider>, mount)}
    </div>
  </main>;
}

function StudioShortcuts({ onDelete, onUndo }: { onDelete: () => boolean; onUndo: (redo: boolean) => void }) {
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target;
      if (event.defaultPrevented || event.isComposing || event.altKey || event.repeat
        || !(target instanceof HTMLElement) || target.isContentEditable
        || target.closest('input, textarea, select, [role="textbox"], [role="dialog"]')) return;
      if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() !== 'z') return;
        event.preventDefault();
        onUndo(event.shiftKey);
      } else if (!event.shiftKey && (event.key === 'Delete' || event.key === 'Backspace') && onDelete()) {
        event.preventDefault();
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [onDelete, onUndo]);
  return null;
}

export default function TutorialStudio({ course, source, initialSelection, onExit }: {
  course: StudioCourse; source: StudioDocument; initialSelection: StudioSelection; onExit: () => void;
}) {
  const { puzzle, orientation, markers } = tutorialCubeConfig(course);
  const moveKeys = puzzle === '4x4' ? fourByFourTurns : turns;
  const draftKey = `cuberoot:tutorial-studio:${course}:v1`;
  const isTemplate = course === 'template';
  const [history, setHistory] = useState(() => startHistory(source));
  const [selection, select] = useState(initialSelection);
  const [collapsedChapterId, setCollapsedChapterId] = useState<string>();
  const [collapsedSectionId, setCollapsedSectionId] = useState<string>();
  const [selectedItem, setSelectedItem] = useState<number>();
  const [timelineStep, setTimelineStep] = useState(0);
  const [cueDragPreview, setCueDragPreview] = useState<CueDragPreview | null>(null);
  const [cueCursor, setCueCursor] = useState<number>();
  const [cueOwner, setCueOwner] = useState<string>();
  const [cueId, setCueId] = useState<string>();
  const [bubbleKey, setBubbleKey] = useState<string>();
  const calloutEditGroup = useRef<symbol>(undefined);
  const [language, setLanguage] = useState<'zh' | 'en'>('zh');
  const [showSetupDialog, setShowSetupDialog] = useState(false);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [captured, setCaptured] = useState<string[]>([]);
  const [preview, setPreview] = useState<PreviewRange | null>(null);
  const [status, setStatus] = useState<Text>();
  const openedDraft = useRef<string | null>(null);
  const player = useRef<AlgPlayerHandle>(null);
  const cubePane = useRef<HTMLDivElement>(null);
  const [readyCanvas, setReadyCanvas] = useState<string>();
  const importInput = useRef<HTMLInputElement>(null);
  const drag = useRef<{ level: Level; id: string } | null>(null);
  const document = history.present;
  const chapter = document.chapters.find(item => item.id === selection.chapterId) ?? document.chapters[0];
  const section = chapter?.sections.find(item => item.id === selection.sectionId) ?? chapter?.sections[0];
  const [editingDiagram, setEditingDiagram] = useState<string>();
  const diagram = section?.kind === 'gallery' ? section.diagrams?.find(item => item.id === editingDiagram) : undefined;
  const diagramConfig = diagram && diagramCubeConfig(diagram.order);
  const openChapterId = chapter?.id === collapsedChapterId ? undefined : chapter?.id;
  const openSectionId = section?.id === collapsedSectionId ? undefined : section?.id;
  const scene = section?.kind === 'animation' ? section.scenes.find(item => item.id === selection.sceneId) ?? section.scenes[0] : undefined;
  const sceneIndex = scene && section ? section.scenes.indexOf(scene) : 0;
  const stageScene = scene && section?.scenes.slice(0, sceneIndex + 1).findLast(item => item.stageTitle);
  const stage = stageScene?.stageTitle;
  const checkpoint = !section ? undefined : section.kind === 'animation' ? sceneCheckpoint(section, sceneIndex)
    : { ...section.demo, focusSetup: section.demo.setup, rotation: section.demo.sceneRot };
  const rotation = scene?.inspection?.from ?? checkpoint?.rotation ?? HOME_SCENE_ROT;
  const selected = { chapterId: chapter?.id, sectionId: section?.id, sceneId: scene?.id };
  const cubeSetup = capture?.start ?? checkpoint?.setup ?? '';
  const timelineEnabled = Boolean(markers && scene);
  const { start: stageStart, end: stageEnd } = stageRange(section?.scenes ?? [], sceneIndex);
  const stageTimeline = useMemo(() => buildStageTimeline(section?.scenes.slice(stageStart, stageEnd) ?? []),
    [section?.scenes, stageStart, stageEnd]);
  const currentSpan = stageTimeline.spans[sceneIndex - stageStart];
  const timeline = currentSpan?.items ?? [];
  const sceneMoves = currentSpan?.moves ?? [];
  const sceneAlg = timelineEnabled && !capture ? sceneMoves.join(' ') : '';
  const pauseCuts = useMemo(() => observationPausesAt(scene?.observationPauses, sceneMoves.length)
    .map(pause => ({ beforeMove: pause.beforeMove, pauseMs: pause.durationMs })), [scene?.observationPauses, sceneMoves.length]);
  const step = Math.max(0, Math.min(timelineStep, timeline.length));
  const sceneOffset = currentSpan?.offset ?? 0;
  const absoluteStep = sceneOffset + Math.min(timelineStep, timeline.length);
  const cursor = cueCursor ?? timeAtStep(stageTimeline.segments, absoluteStep);
  const ownerSpan = stageTimeline.spans.find(span => span.scene.id === (cueOwner ?? scene?.id));
  const timelineCue = ownerSpan?.scene.teachingCues?.find(cue => cue.id === cueId);
  const legacyTimedCues = teachingCuesAt(scene?.teachingCues?.filter(cue => !cue.timing), step, timeline.length);
  const canvasKey = capture?.key ?? [section?.id, scene?.id, cubeSetup, sceneAlg].join('/');
  useEffect(() => {
    if (timelineEnabled && !capture && readyCanvas === canvasKey) player.current?.seekStep?.(step);
  }, [canvasKey, step, timelineEnabled, capture, readyCanvas, pauseCuts]);
  const cubeFocus = capture ? allPieces : checkpoint?.focus ?? allPieces;
  const paint = useMemo(() => paintOverrides(checkpoint?.stickerPaint), [checkpoint?.stickerPaint]);
  const focusSetup = capture ? cubeSetup : checkpoint?.focusSetup ?? cubeSetup;
  const stickeringAtStep = useMemo(() => markers?.lessonStickering(focusSetup, cubeFocus), [focusSetup, cubeFocus, markers]);
  const setupDialogFocus = useMemo(() => showSetupDialog && markers && checkpoint
    ? markers.relocateFocus(checkpoint.focus, checkpoint.focusSetup, checkpoint.setup) : checkpoint?.focus,
  [showSetupDialog, markers, checkpoint?.focus, checkpoint?.focusSetup, checkpoint?.setup]);

  function change(update: (current: StudioDocument) => StudioDocument, editGroup?: symbol) {
    setHistory(current => {
      const present = update(current.present);
      if (present === current.present) return current;
      const past = editGroup && current.editGroup === editGroup ? current.past : [...current.past.slice(-49), current.present];
      return { present, past, future: [], editGroup };
    });
    setStatus(undefined);
  }
  function editChapter(update: (item: StudioChapter) => StudioChapter, editGroup?: symbol) {
    if (chapter) change(current => ({ ...current, chapters: current.chapters.map(item => item.id === chapter.id ? update(item) : item) }), editGroup);
  }
  function editSection(update: (item: StudioSection) => StudioSection, editGroup?: symbol) {
    if (section) editChapter(current => ({ ...current, sections: current.sections.map(item => item.id === section.id ? update(item) : item) }), editGroup);
  }
  function editScene(update: (item: Scene) => Scene, id = scene?.id, editGroup?: symbol) {
    if (id) editSection(current => ({ ...current, scenes: current.scenes.map(item => item.id === id ? update(item) : item) }), editGroup);
  }
  function clearTimelineSelection() {
    setSelectedItem(undefined);
    setCueCursor(undefined);
    setCueOwner(undefined);
    setCueDragPreview(null);
    setCueId(undefined);
    setBubbleKey(undefined);
  }
  function choose(next: StudioSelection) {
    clearTimelineSelection();
    setTimelineStep(0); setCapture(null); setCaptured([]); select(next);
  }
  function seekStage(at: number, sceneId?: string, item?: number) {
    clearTimelineSelection();
    setSelectedItem(item);
    const position = stageTimeline.positions[at];
    const target = sceneId ?? position?.sceneId;
    const span = stageTimeline.spans.find(({ scene }) => scene.id === target);
    if (!span) return;
    if (target !== scene?.id) {
      select({ ...selected, sceneId: target });
    }
    setTimelineStep(at - span.offset);
  }
  function selectScene(index: number) {
    const next = section?.scenes[index];
    if (next) choose({ ...selected, sceneId: next.id });
  }
  function addChapter() {
    const item = { id: crypto.randomUUID(), title: t('新章节', 'New chapter'), sections: [] };
    change(current => ({ ...current, chapters: [...current.chapters, item] }));
    choose({ chapterId: item.id });
  }
  function addSection() {
    if (!chapter) return;
    const item = newSection();
    editChapter(current => ({ ...current, sections: [...current.sections, item] }));
    choose({ chapterId: chapter.id, sectionId: item.id, sceneId: item.scenes[0].id });
  }
  function addScene(duplicate = false) {
    if (!section || section.kind !== 'animation') return;
    const item = duplicate && scene ? { ...structuredClone(scene), id: crypto.randomUUID() } : makeScene();
    const index = scene ? sceneIndex + 1 : 0;
    editSection(current => ({ ...current, scenes: [...current.scenes.slice(0, index), item, ...current.scenes.slice(index)] }));
    choose({ ...selected, sceneId: item.id });
  }
  function undo(redo = false) {
    clearTimelineSelection();
    setCapture(null); setCaptured([]);
    setHistory(current => {
      const item = redo ? current.future[0] : current.past.at(-1);
      if (!item) return current;
      return redo ? { present: item, past: [...current.past, current.present], future: current.future.slice(1) }
        : { present: item, past: current.past.slice(0, -1), future: [current.present, ...current.future] };
    });
    setStatus(undefined);
  }
  function order(level: Level, id: string, to: number) {
    if (level === 'chapter') change(current => ({ ...current, chapters: moveItem(current.chapters, id, to) }));
    if (level === 'section') editChapter(current => ({ ...current, sections: moveItem(current.sections, id, to) }));
    if (level === 'scene') editSection(current => ({ ...current, scenes: moveItem(current.scenes, id, to) }));
  }
  function remove(level: Level) {
    if (level === 'chapter') change(current => ({ ...current, chapters: current.chapters.filter(item => item.id !== chapter?.id) }));
    if (level === 'section') editChapter(current => ({ ...current, sections: current.sections.filter(item => item.id !== section?.id)
      .map(item => item.dialogParentId === section?.id ? { ...item, dialogParentId: undefined } : item) }));
    if (level === 'scene') editSection(current => ({ ...current, scenes: current.scenes.filter(item => item.id !== scene?.id) }));
    choose({ chapterId: level === 'chapter' ? undefined : chapter?.id, sectionId: level === 'scene' ? section?.id : undefined });
  }
  function openLocalDraft() {
    try {
      const saved = window.localStorage.getItem(draftKey)
        ?? (course === '4x4-beginner' ? window.localStorage.getItem(legacyFourDraftKey) : null);
      if (saved === null) {
        setStatus(t('此浏览器没有已保存的草稿', 'No draft has been saved in this browser'));
        return;
      }
      const restored = readStudioDocument(JSON.parse(saved), course);
      if (!restored) throw new Error('Invalid local draft');
      change(() => restored);
      choose(selected);
      openedDraft.current = saved;
      setStatus(t('已打开本机草稿', 'Local draft restored'));
    } catch { setStatus(t('无法打开本机草稿', 'Could not open the local draft')); }
  }
  function save() {
    try {
      const next = JSON.stringify(document);
      const saved = window.localStorage.getItem(draftKey);
      if (saved !== null && saved !== openedDraft.current && saved !== next
        && !window.confirm(tr(t('要用当前内容替换此浏览器已保存的草稿吗？', 'Replace the draft saved in this browser with your current work?')))) {
        return;
      }
      if (!persistItem(draftKey, next)) throw new Error('Draft storage unavailable');
      openedDraft.current = next;
      setStatus(t('草稿已存到此浏览器', 'Draft saved in this browser'));
    } catch { setStatus(t('无法保存本机草稿，请导出草稿', 'Could not save locally. Export the draft instead.')); }
  }
  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error();
      const imported = readStudioDocument(JSON.parse(await file.text()), course);
      if (!imported) throw new Error();
      change(() => imported); choose({});
      setStatus(t('草稿已导入', 'Draft imported'));
    } catch { setStatus(t('无法导入，文件不是有效的教程草稿', 'This file is not a valid tutorial draft')); }
  }
  async function copyChanges() {
    const output = exportStudioChanges(course, source, document);
    if (!output.changes.length) {
      setStatus(t('当前草稿和源码一致，没有可导出的改动', 'The draft matches the source. There are no changes to export.'));
      return;
    }
    const copied = await copyClipboardText(JSON.stringify(output, null, 2));
    setStatus(copied
      ? t('改动 JSON 已复制到剪贴板', 'Changes JSON copied to clipboard')
      : t('无法复制到剪贴板', 'Could not copy to clipboard'));
  }
  function exportDraft() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2)], { type: 'application/json' }));
    const link = window.document.createElement('a');
    link.href = url; link.download = `${course}-draft.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function startCapture(mode: 'setup' | 'moves') {
    if (!checkpoint) return;
    if (mode === 'setup') {
      setShowSetupDialog(true);
      return;
    }
    setCaptured([]);
    setCapture({ key: crypto.randomUUID(), start: checkpoint.setup, rotation: player.current?.getSceneRotation?.() ?? rotation });
  }
  function finishCapture() {
    if (capture && scene) {
      editScene(item => ({ ...item, moves: captured.join(' '), showAlg: true }));
      setTimelineStep(0);
    }
    setCapture(null); setCaptured([]);
  }
  function applyStartingState(setup: string, stickerPaint: StickerPaint | undefined) {
    if (!checkpoint || !markers) return;
    const focus = setup === checkpoint.setup ? checkpoint.focus : markers.relocateFocus(checkpoint.focus, checkpoint.focusSetup, setup);
    editSection(item => withStartingState(item, scene?.id, setup, stickerPaint, focus));
  }
  function saveView(use: 'opening' | 'inspection' | 'ending') {
    const view = player.current?.getSceneRotation?.();
    if (!view) return;
    if (use === 'inspection') editScene(item => ({ ...item, inspection: { from: view, note: item.inspection?.note ?? t('', '') } }));
    else if (use === 'ending') editScene(item => ({ ...item, sceneRotAfterTurn: view }));
    else if (scene && markers) editScene(item => ({ ...item, sceneRotBeforeTurn: view }));
    else editSection(item => ({ ...item, demo: { ...item.demo, sceneRot: view } }));
  }

  function editTimelineCue(id: string, update: (cue: TeachingCue) => TeachingCue, editGroup?: symbol, sceneId = scene?.id) {
    editScene(item => ({ ...item, teachingCues: item.teachingCues?.map(cue => cue.id === id ? update(cue) : cue) }), sceneId, editGroup);
  }

  function addTimelineCue(kind: TeachingCue['kind']) {
    const base = { id: crypto.randomUUID(), start: step, end: Math.min(step + 1, timeline.length), targetStickers: [] };
    const cue: TeachingCue = kind === 'highlight' ? { ...base, kind } : {
      ...base, kind, message: t('新气泡', 'New callout'),
    };
    setCueCursor(undefined);
    setCueOwner(scene?.id);
    setSelectedItem(undefined);
    setCueId(cue.id);
    setBubbleKey(undefined);
    editScene(item => ({ ...item, teachingCues: [...item.teachingCues ?? [], cue] }));
  }

  const canPreview = document.chapters.some(item => item.sections.length);
  if (preview !== null && canPreview) return <LearnerPreview document={document} selection={selected} range={preview} course={course}
    close={() => { setReadyCanvas(undefined); setPreview(null); }} />;
  const layer = (level: Level, id: string, index: number) => ({
    draggable: true,
    onDragStart: (event: DragEvent) => { event.stopPropagation(); drag.current = { level, id }; event.dataTransfer.setData('text/plain', id); },
    onDragEnd: () => { drag.current = null; },
    onDragOver: (event: DragEvent) => { if (drag.current?.level === level) event.preventDefault(); },
    onDrop: (event: DragEvent) => {
      if (drag.current?.level !== level) return;
      event.preventDefault(); order(level, drag.current.id, index); drag.current = null;
    },
  });
  const bubbles = currentSpan?.callouts ?? [];
  const segments = stageTimeline.segments;
  const stageCallouts = stageTimeline.spans.flatMap(({ scene, callouts, offset, items }) =>
    callouts.map(entry => {
      const { key, cue, opening } = entry;
      const origin = segments[offset - 1]?.kind === 'opening' ? segments[offset - 1].start : timeAtStep(segments, offset);
      const range = (cue.timing && resolveCueTiming(segments, cue.timing))
        ?? (opening ? { start: origin + opening.startMs, end: origin + opening.endMs }
          : { start: timeAtStep(segments, offset), end: timeAtStep(segments, offset + (key === 'move' ? items.length : 0)) });
      return { ...entry, ...range, key: timelineKey(scene.id, key), sceneId: scene.id, localKey: key, timed: false,
        kind: 'callout' as const, label: cue.message[language].trim() || tr(cueLabel('callout')),
        relativeTo: opening && !cue.timing ? origin : undefined };
    }));
  const stageCues = stageTimeline.spans.flatMap(({ scene, offset, items }) =>
    (scene.teachingCues ?? []).map(cue => {
      const bounds = cueRange(cue, items.length);
      const range = (cue.timing && resolveCueTiming(segments, cue.timing))
        ?? { start: timeAtStep(segments, offset + bounds.start), end: timeAtStep(segments, offset + bounds.end) };
      return { ...range, key: timelineKey(scene.id, cue.id), sceneId: scene.id, localKey: cue.id, timed: true, cue,
        kind: cue.kind, label: tr(cue.kind === 'highlight' && !cue.targetStickers.length ? t('待选格子', 'Pick stickers') : cueLabel(cue.kind)),
        ...(cue.kind === 'callout' && cue.message[language].trim() ? { label: cue.message[language].trim() } : {}) };
    }));
  const stageHints = [...stageCallouts, ...stageCues];
  const selectedHint = stageHints.find(hint => hint.sceneId === ownerSpan?.scene.id
    && (hint.timed ? hint.localKey === cueId : hint.localKey === bubbleKey));
  const visible = (hint: TimelineCue) => {
    const { start, end } = cueDragPreview?.id === hint.key ? cueDragPreview.range : hint;
    return start === end ? cursor === start : cursor >= start && cursor < end;
  };
  const visibleTimed = stageCues.filter(hint => hint.cue.timing || cueDragPreview?.id === hint.key
    ? visible(hint) : hint.sceneId === scene?.id && legacyTimedCues.includes(hint.cue));
  const canPickStickers = timelineCue && selectedHint && visibleTimed.some(hint => hint.key === selectedHint.key);
  const selectedCallout = selectedHint?.cue && 'message' in selectedHint.cue ? selectedHint : undefined;
  const selectedMessage = selectedCallout && 'message' in selectedCallout.cue ? selectedCallout.cue.message : undefined;
  const activeBubble = markers && (
    (selectedCallout && (cueCursor !== undefined || visible(selectedCallout)) ? selectedCallout : undefined)
    ?? visibleTimed.findLast(hint => hint.cue.kind === 'callout')
    ?? stageCallouts.find(hint => (hint.cue.timing || cueCursor !== undefined) && visible(hint))
    ?? stageCallouts.find(hint => hint.sceneId === scene?.id && !hint.cue.timing
      && (step === 0 && cueCursor === undefined || hint.localKey === 'move' && step < timeline.length && !hint.opening)));
  const bubble = activeBubble && 'message' in activeBubble.cue ? activeBubble : undefined;
  const bubbleMessage = bubble && 'message' in bubble.cue ? bubble.cue.message : undefined;
  const targetStickers = bubble && ('targetPieceSlots' in bubble.cue
    ? [...(markers?.focusedStickers(cubeSetup, { at: bubble.cue.targetPieceSlots }) ?? [])] : bubble.cue.targetStickers);

  function selectCallout(key: string, timed: boolean, owner = scene?.id) {
    setSelectedItem(undefined);
    setCueOwner(owner);
    setCueId(timed ? key : undefined);
    setBubbleKey(timed ? undefined : key);
  }

  function selectHint(hint: TimelineCue, time: number) {
    const index = segmentAtTime(segments, time);
    const part = segments[index < 0 ? segments.length - 1 : index];
    const sourceSpan = stageTimeline.spans.find(span => span.scene.id === hint.sceneId);
    const atSourceEnd = hint.start === hint.end && sourceSpan && timeAtStep(segments, sourceSpan.offset + sourceSpan.items.length) === time;
    if (atSourceEnd) seekStage(sourceSpan.offset + sourceSpan.items.length, hint.sceneId);
    else if (part) seekStage(index < 0 ? segments.length : index, part.sceneId);
    setCueCursor(time);
    selectCallout(hint.localKey, hint.timed, hint.sceneId);
  }

  function editCallout(key: string, timed: boolean, delta: { message?: Text; position?: CalloutPosition; timing?: CueTiming }, editGroup?: symbol, owner = scene?.id) {
    if (timed) {
      editTimelineCue(key, cue => cue.kind === 'callout' ? { ...cue, ...delta } : cue, editGroup, owner);
      return;
    }
    editScene(shot => {
      if (key === 'move' && shot.callout) return { ...shot, callout: { ...shot.callout, ...delta } };
      if (key === 'result' && shot.centerPreview?.result) {
        return { ...shot, centerPreview: { ...shot.centerPreview, result: { ...shot.centerPreview.result, ...delta } } };
      }
      return { ...shot, beforeTurnCallouts: shot.beforeTurnCallouts?.map((cue, index) => String(index) === key ? { ...cue, ...delta } : cue) };
    }, owner, editGroup);
  }

  function editHintRange(hint: TimelineCue, range: CueRange) {
    const start = cueAnchorAt(segments, range.start, 'start');
    const end = cueAnchorAt(segments, range.end, 'end');
    if (!start || !end) return;
    const timing = { start, end };
    if (hint.timed) editTimelineCue(hint.localKey, cue => ({ ...cue, timing }), undefined, hint.sceneId);
    else editCallout(hint.localKey, false, { timing }, undefined, hint.sceneId);
  }

  function reorderItem(from: number, boundary: number) {
    if (!section) return;
    const result = reorderStage(section.scenes.slice(stageStart, stageEnd), from, boundary);
    if (!result) return;
    editSection(item => ({ ...item, scenes: [
      ...item.scenes.slice(0, stageStart), ...result.scenes, ...item.scenes.slice(stageEnd),
    ] }));
    choose({ ...selected, sceneId: result.sceneId });
    setTimelineStep(result.step);
    setSelectedItem(result.index >= 0 ? result.index : undefined);
  }

  function deleteItem(index: number) {
    const part = segments[index];
    if (!part || part.kind === 'scene') return false;
    editSection(item => removeSegment(item, part));
    clearTimelineSelection();
    if (part.sceneId === scene?.id && part.kind !== 'opening' && step > part.localStep) setTimelineStep(step - 1);
    return true;
  }

  function deleteSelected() {
    if (selectedHint) {
      editScene(item => removeHint(item, selectedHint.localKey, selectedHint.timed), selectedHint.sceneId);
      clearTimelineSelection();
      return true;
    }
    return selectedItem !== undefined && deleteItem(selectedItem);
  }

  const selectedPosition = selectedCallout && 'position' in selectedCallout.cue ? selectedCallout.cue.position : undefined;
  const introEditor = section && <div className="studio-intro">
    <InlineCopy multiline label={t('小节开头说明', 'Section introduction')} value={section.demo.intro} language={language}
      onChange={intro => editSection(item => ({ ...item, demo: { ...item.demo, intro } }))} />
  </div>;
  const caption = stage?.summary ?? scene?.note;
  const canvasTitle = stage?.label ?? scene?.title ?? section?.demo.title;
  return <main className="tutorial-studio">
    {!capture && !showSetupDialog && !diagram && !cueDragPreview &&
      <StudioShortcuts onDelete={deleteSelected} onUndo={undo} />}
    <header className="studio-header">
      <StudioIconButton onClick={onExit} label={isTemplate ? t('返回模板', 'Back to template') : t('返回教程', 'Back to tutorial')}><ArrowLeft size={19} /></StudioIconButton>
      <strong className="studio-brand">{tr(isTemplate ? t('模板编辑器', 'Template editor') : t('教程编辑器', 'Tutorial editor'))}</strong>
      <InlineCopy label={t('课程名称', 'Course name')} value={document.title} language={language}
        onChange={title => change(current => ({ ...current, title }))} />
      <div className="studio-header-actions">
        {status && <span className="studio-status" role="status">{tr(status)}</span>}
        <button className="studio-button" disabled={!canPreview} onClick={() => setPreview({ fromScene: 0 })}><Eye size={16} />{tr(t('预览', 'Preview'))}</button>
        <button className="studio-button studio-primary" onClick={save}><Save size={16} />{tr(t('保存草稿', 'Save draft'))}</button>
      </div>
    </header>
    <div className="studio-toolbar" role="toolbar" aria-label={tr(t('编辑工具', 'Editing tools'))}>
      <button className="studio-button studio-add" onClick={() => addScene()} disabled={section?.kind !== 'animation'}><Plus size={17} />{tr(t('新增镜头', 'Add scene'))}</button>
      <StudioIconButton onClick={() => addScene(true)} disabled={!scene} label={t('复制镜头', 'Duplicate scene')}><Copy size={17} /></StudioIconButton>
      <span className="studio-divider" />
      <StudioIconButton onClick={() => undo()} disabled={!history.past.length} label={t('撤销', 'Undo')}><Undo2 size={18} /></StudioIconButton>
      <StudioIconButton onClick={() => undo(true)} disabled={!history.future.length} label={t('重做', 'Redo')}><Redo2 size={18} /></StudioIconButton>
      <span className="studio-divider" />
      <span className="studio-breadcrumb">{[section?.demo.title ?? chapter?.title, stage?.label].flatMap(value => value ? [tr(value)] : []).join(' / ')}</span>
      <div className="studio-draft-actions">
        <StudioIconButton onClick={openLocalDraft} label={t('打开本机草稿', 'Open local draft')}><FolderOpen size={18} /></StudioIconButton>
        <StudioIconButton onClick={() => { change(blankDocument); choose({}); }} label={t('新建空白草稿', 'New blank draft')}><FilePlus size={18} /></StudioIconButton>
        <StudioIconButton onClick={exportDraft} label={t('导出草稿', 'Export draft')}><Download size={18} /></StudioIconButton>
        <StudioIconButton onClick={copyChanges} label={t('导出改动', 'Export changes')}><FileDiff size={18} /></StudioIconButton>
        <StudioIconButton onClick={() => importInput.current?.click()} label={t('导入草稿', 'Import draft')}><Upload size={18} /></StudioIconButton>
        <input ref={importInput} hidden type="file" accept=".json,application/json" onChange={event => void loadFile(event)} />
      </div>
    </div>
    <div className="studio-layout">
      <nav className="studio-outline" aria-label={tr(t('章节、小节和镜头', 'Chapters, sections, and scenes'))}>
        {document.chapters.map((item, index) => <div key={item.id} {...layer('chapter', item.id, index)}>
          <button className="studio-outline-chapter" aria-expanded={openChapterId === item.id}
            onClick={() => {
              setCollapsedChapterId(openChapterId === item.id ? item.id : undefined);
              if (chapter?.id !== item.id) {
                setCollapsedSectionId(undefined);
                choose({ chapterId: item.id });
              }
            }}><ChevronDown className="studio-outline-chevron" size={15} aria-hidden="true" />{tr(item.title)}</button>
          {openChapterId === item.id && item.sections.map((part, partIndex) => <div key={part.id} {...layer('section', part.id, partIndex)}>
            <button className="studio-outline-section" aria-expanded={part.kind === 'animation' ? openSectionId === part.id : undefined}
              onClick={() => {
                if (part.kind === 'animation') {
                  setCollapsedSectionId(openSectionId === part.id ? part.id : undefined);
                  if (section?.id === part.id) return;
                }
                choose({ chapterId: item.id, sectionId: part.id });
              }}>
              {part.kind === 'animation' && <ChevronDown className="studio-outline-chevron" size={15} aria-hidden="true" />}{tr(sectionNavigationTitle(part))}{dialogParent(part, item) && tr(t('（弹窗）', ' (dialog)'))}</button>
            {openSectionId === part.id && part.kind === 'animation' && part.scenes.map((shot, index) => {
              const renderShot = (entry: Scene, sceneIndex: number) => {
                const state = sceneCheckpoint(part, sceneIndex);
                return <button key={entry.id} className="studio-scene" aria-current={scene?.id === entry.id || undefined}
                  {...layer('scene', entry.id, sceneIndex)} onClick={() => selectScene(sceneIndex)}>
                  <span className="studio-thumb"><Thumb course={course} snapshot={state} rotation={entry.inspection?.from ?? state.rotation} /></span>
                  <span>{tr(entry.name ?? entry.title)}</span>
                </button>;
              };
              const label = shot.stageTitle?.label ?? (index === 0 && part.scenes.some(candidate => candidate.stageTitle) ? t('开场', 'Opening') : undefined);
              if (!timelineEnabled) {
                const group = part.scenes.slice(0, index + 1).findLast(candidate => candidate.stageTitle);
                const showScene = group?.id === stageScene?.id;
                return <div key={shot.id}>
                  {label && <button className="studio-stage-label" aria-expanded={showScene}
                    onClick={() => selectScene(index)}>{tr(label)}</button>}
                  {showScene && renderShot(shot, index)}
                </div>;
              }
              if (index > 0 && !shot.stageTitle) return null;
              const active = stageStart === index;
              const sceneEnd = stageRange(part.scenes, index).end;
              return <div key={shot.id}>
                {label && <button className="studio-stage-label" aria-current={active || undefined}
                  onClick={() => selectScene(index)}>{tr(label)}</button>}
                {active && (sceneEnd - index === 1 ? renderShot(shot, index)
                  : <details className="studio-stage-shots">
                    <summary><ChevronDown className="studio-outline-chevron" size={15} aria-hidden="true" />{tr(t('阶段内镜头', 'Scenes in this stage'))}</summary>
                    {part.scenes.slice(index, sceneEnd).map((entry, offset) => renderShot(entry, index + offset))}
                  </details>)}
              </div>;
            })}

          </div>)}
          {openChapterId === item.id && <button className="studio-outline-add" onClick={addSection}><Plus size={15} />{tr(t('新增小节', 'Add section'))}</button>}
        </div>)}
        <button className="studio-outline-add" onClick={addChapter}><Plus size={15} />{tr(t('新增章节', 'Add chapter'))}</button>
        <button className="studio-outline-add" onClick={() => { change(() => source); choose(initialSelection); }}>{tr(isTemplate ? t('载入模板原始内容', 'Load original template') : t('载入教程原始内容', 'Load original tutorial'))}</button>
      </nav>
      <section className="studio-workspace" aria-label={tr(t('编辑画布', 'Editing canvas'))}>
        <div className="studio-switch studio-language" aria-label={tr(t('文案语言', 'Copy language'))}>
          {bubble && !bubble.timed && bubble.sceneId === scene?.id && step === 0 && bubbles.length > 1 && <select className="studio-button studio-bubble-select" aria-label={tr(t('选择画布上的气泡', 'Choose callout on canvas'))}
            value={bubble.localKey} onChange={event => selectCallout(event.target.value, false)}>
            {bubbles.map(bubble => <option key={bubble.key} value={bubble.key}>{tr(bubble.label)}</option>)}
          </select>}
          <button className="studio-button" aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>中文</button>
          <button className="studio-button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        {!section ? <div className="studio-empty">
          <h2>{tr(chapter ? t('添加第一个小节', 'Add your first section') : t('从一个章节开始', 'Start with a chapter'))}</h2>
          <button className="studio-button studio-primary" onClick={chapter ? addSection : addChapter}><Plus size={16} />
            {tr(chapter ? t('新增小节', 'Add section') : t('新增章节', 'Add chapter'))}</button>
        </div> : section.kind === 'gallery' ? <div className="studio-gallery">
          <DiagramGallery section={section} language={language} introEditor={introEditor} />
        </div> : section.kind === 'comparison' || section.kind === 'cards' || section.kind === 'reading' ? <div className="studio-paper studio-overview-paper">
          <InlineCopy title label={t('小节标题', 'Section title')} value={section.demo.title} language={language}
            onChange={title => editSection(item => ({ ...item, demo: { ...item.demo, title } }))} />
          {section.kind !== 'reading' && <div className="studio-overview-states">
            {section.kind === 'comparison' ? puzzle === 'fto'
              ? <><FtoStatePreview snapshot={section.demo} /><FtoStatePreview snapshot={section.after} /></>
              : <><Thumb course={course} snapshot={section.demo} /><Thumb course={course} snapshot={section.after} /></>
              : section.cards.map(card => <div className="studio-overview-card" key={card.id}><Thumb course={course} snapshot={card} /><span>{tr(card.title)}</span></div>)}
          </div>}
          {introEditor}
        </div> : <div className="studio-paper">
          <div className="studio-cube" ref={cubePane}>
            <AlgPlayer key={canvasKey}
              focusXray={markers?.focusXray && !capture}
              ref={player} puzzle={puzzle} set="" orientation={orientation} fillPane squareStage
              setup={cubeSetup} startSolved={!cubeSetup.trim()} alg={sceneAlg}
              setupCuts={!capture && timelineEnabled && pauseCuts.length ? pauseCuts : undefined} sceneRot={capture?.rotation ?? (markers ? rotation : checkpoint?.rotation)}
              controlMode="none" interactionMode={capture ? 'turn' : 'view'} showHands={false}
              onUserMove={move => { if (capture) setCaptured(current => [...current, move]); }}
              stickeringAtStep={stickeringAtStep} stickerColorOverrides={paint} ftoPieceFocus={scene?.ftoPieceFocus} ftoFocusStickers={scene?.ftoFocusStickers ?? section.demo.ftoFocusStickers}
              onReady={() => setReadyCanvas(canvasKey)}
              highlightedStickers={capture ? undefined : visibleTimed.flatMap(({ cue, key }) =>
                cue.kind === 'highlight' || key === selectedHint?.key ? cue.targetStickers : [])}
              onCubeletTap={timelineCue && canPickStickers && !capture ? ({ stickerId }) => {
                if (!stickerId || readyCanvas !== canvasKey || player.current?.isUserMovePending?.(false)) return;
                editTimelineCue(timelineCue.id, cue => ({ ...cue, targetStickers: cue.targetStickers.includes(stickerId)
                  ? cue.targetStickers.filter(id => id !== stickerId) : [...cue.targetStickers, stickerId] }), undefined, ownerSpan?.scene.id);
              } : undefined}
              stageOverlay={!capture && readyCanvas === canvasKey && bubble && bubbleMessage && targetStickers && 'message' in bubble.cue && <StudioCallout key={bubble.key}
                player={player} paneRef={cubePane} targetStickers={targetStickers} message={bubbleMessage[language]}
                position={bubble.cue.position} language={language}
                selected={selectedCallout?.key === bubble.key}
                onSelect={() => selectCallout(bubble.localKey, bubble.timed, bubble.sceneId)}
                onMessage={(message, editGroup) => editCallout(bubble.localKey, bubble.timed, {
                  message: { ...bubbleMessage, [language]: message },
                }, editGroup, bubble.sceneId)}
                onPosition={position => editCallout(bubble.localKey, bubble.timed, { position }, undefined, bubble.sceneId)} />} />
          </div>
          <div className="studio-caption">
            {introEditor}
            {canvasTitle && <InlineCopy title label={t('画布标题', 'Canvas title')} value={canvasTitle} language={language}
              onChange={title => scene
                ? editScene(shot => shot.stageTitle ? { ...shot, stageTitle: { ...shot.stageTitle, label: title } } : { ...shot, title }, stageScene?.id)
                : editSection(item => ({ ...item, demo: { ...item.demo, title } }))} />}
            {scene && (section.captionMode !== 'narration' || scene.showAlg) && <SceneAlg moves={scene.moves} />}
            {scene && caption && <InlineCopy multiline label={t('画布说明', 'Canvas copy')} value={caption} language={language}
              onChange={note => editScene(shot => shot.stageTitle?.summary ? { ...shot, stageTitle: { ...shot.stageTitle, summary: note } } : { ...shot, note }, stage?.summary ? stageScene?.id : scene.id)} />}
          </div>
        </div>}
        {capture && <div className="studio-capture">
          <div><strong>{tr(t('录制动作', 'Record moves'))}</strong><code>{captured.join(' ') || '–'}</code></div>
          <div className="studio-move-keys">{moveKeys.map(move => <button className="studio-button" key={move} onClick={() => player.current?.applyUserMove?.(move)}>{move}</button>)}</div>
          <div className="studio-switch">
            <button className="studio-button" onClick={() => { setCapture(null); setCaptured([]); }}>{tr(t('取消', 'Cancel'))}</button>
            <button className="studio-button studio-primary" onClick={finishCapture}>{tr(t('应用', 'Apply'))}</button>
          </div>
        </div>}
        {timelineEnabled && !capture && scene && <>
          <div className="studio-canvas-tools">
            <button className="studio-button" onClick={() => startCapture('setup')}>{tr(t('设置状态', 'Set up cube'))}</button>
            <button className="studio-button" onClick={() => startCapture('moves')}>{tr(t('录制动作', 'Record moves'))}</button>
            <button className="studio-button" onClick={() => saveView('opening')}>{tr(t('设为开场视角', 'Set opening view'))}</button>
            <button className="studio-button" onClick={() => addTimelineCue('highlight')}><Scan size={16} />{tr(t('高亮块', 'Highlight stickers'))}</button>
            <button className="studio-button" onClick={() => addTimelineCue('callout')}><MessageSquarePlus size={16} />{tr(t('添加气泡', 'Add callout'))}</button>
          </div>
          {timelineCue?.kind === 'highlight' && (canPickStickers
            ? <div className="studio-status" role="status">{tr(timelineCue.targetStickers.length
              ? t(`已高亮 ${timelineCue.targetStickers.length} 格，再点可取消`, `${timelineCue.targetStickers.length} stickers highlighted. Click to toggle.`)
              : t('点选要高亮的格子', 'Click cube stickers to highlight them.'))}</div>
            : <button className="studio-button" onClick={() => { if (selectedHint) selectHint(selectedHint, selectedHint.start); }}>
              {tr(t('跳到高亮起点选格', 'Jump to the highlight start to pick stickers'))}
            </button>)}
          <StudioTimeline key={stageTimeline.spans[0]?.scene.id}
            startLabel={initialCheckpoint(stageTimeline.spans[0]?.scene)}
            items={stageTimeline.items} segments={segments} cues={stageHints} onReorder={reorderItem}
            step={absoluteStep} cursor={cursor} selected={selectedHint?.key} preview={cueDragPreview}
            selectedItem={selectedItem} onSeek={at => seekStage(at, undefined, at ? at - 1 : undefined)} onSelect={selectHint} onDragPreview={setCueDragPreview} onRange={editHintRange}
            onPauseSeek={(at, index) => seekStage(at, stageTimeline.positions[index + 1]?.sceneId, index)}
            onPause={(at, existing, durationMs) => {
              if (existing && durationMs === undefined) { deleteItem(at); return; }
              const pause = stageTimeline.items[at];
              if (existing && pause?.kind === 'opening-pause') {
                if (durationMs !== undefined) editScene(item => ({
                  ...item, openingCalloutMs: Math.round((durationMs - pause.fixedMs) / pause.readings),
                }), pause.sceneId);
                return;
              }
              const span = existing ? stageTimeline.spans.find(({ scene }) => scene.id === stageTimeline.positions[at + 1]?.sceneId) : currentSpan;
              if (!span) return;
              const localStep = existing ? at - span.offset : step;
              const beforeMove = span.items.slice(0, localStep).filter(item => item.kind === 'move').length;
              editScene(item => editObservationPause(item, span.moves.length, beforeMove, durationMs), span.scene.id);
              if (!existing) { clearTimelineSelection(); setSelectedItem(at); }
            }} />

        </>}
        {section && <div className="studio-playbar">
          {scene && <div className="studio-switch">
            <StudioIconButton className="studio-button studio-add"
              onClick={() => setPreview(timelineEnabled ? { fromScene: stageStart, toScene: stageEnd } : { fromScene: 0 })}
              label={timelineEnabled ? t('播放当前阶段', 'Play current stage') : t('从本节起点播放', 'Play from the section start')}><Play size={15} /></StudioIconButton>
            {!timelineEnabled && <>
              <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex - 1)} disabled={sceneIndex === 0}
                label={t('上一个镜头', 'Previous scene')}><SkipBack size={15} /></StudioIconButton>
              <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex + 1)} disabled={sceneIndex === section.scenes.length - 1}
                label={t('下一个镜头', 'Next scene')}><SkipForward size={15} /></StudioIconButton>
            </>}
          </div>}
          {scene && !timelineEnabled && <input className="studio-scrub" type="range" min={0} max={section.scenes.length - 1}
            value={sceneIndex} disabled={section.scenes.length < 2} aria-label={tr(t('选择镜头', 'Select scene'))}
            onChange={event => selectScene(Number(event.target.value))} />}
          <button className="studio-button" onClick={() => setPreview({ fromScene: sceneIndex, toScene: timelineEnabled ? stageEnd : undefined })}><Eye size={16} />{tr(t('从此镜头预览', 'Preview from here'))}</button>
        </div>}
      </section>
      <aside className="studio-inspector" aria-label={tr(t('镜头属性', 'Scene properties'))}>
        {(timelineCue || selectedCallout) && scene && <div className="studio-cue-properties">
          <strong>{tr(cueLabel(timelineCue?.kind ?? 'callout'))}</strong>
          {selectedCallout && <label className="studio-field">
            {tr(t('尖角方向', 'Tail direction'))}
            <select className="studio-input" value={selectedPosition?.tail ?? ''} onChange={event => {
              const tail = event.target.value as CalloutTail;
              const position = positionWithTail(cubePane.current, tail, selectedPosition);
              editCallout(selectedCallout.localKey, selectedCallout.timed, { position }, undefined, selectedCallout.sceneId);
            }}>
              <option value="" disabled>{tr(t('自动', 'Auto'))}</option>
              <option value="top">{tr(t('↑ 上', '↑ Up'))}</option>
              <option value="bottom">{tr(t('↓ 下', '↓ Down'))}</option>
              <option value="left">{tr(t('← 左', '← Left'))}</option>
              <option value="right">{tr(t('→ 右', '→ Right'))}</option>
            </select>
          </label>}
          {selectedCallout && selectedMessage && <textarea className="studio-input studio-callout-editor" rows={4}
            key={JSON.stringify([scene.id, selectedCallout.timed, selectedCallout.key, language])}
            aria-label={tr(t('气泡文字', 'Callout text'))} lang={language === 'zh' ? 'zh-Hans' : 'en'}
            value={selectedMessage[language]}
            onFocus={() => { calloutEditGroup.current = Symbol(); }}
            onChange={event => editCallout(selectedCallout.localKey, selectedCallout.timed,
              { message: { ...selectedMessage, [language]: event.target.value } }, calloutEditGroup.current, selectedCallout.sceneId)} />}
          {timelineCue?.kind === 'callout' && <span>{tr(t(
            `气泡已指向 ${timelineCue.targetStickers.length} 格`, `${timelineCue.targetStickers.length} anchor stickers selected`))}</span>}
          <button type="button" className="studio-button" onClick={deleteSelected}>{tr(t('删除提示', 'Delete cue'))}</button>
        </div>}
        <StudioProperties diagramOrder={puzzle === '4x4' ? 4 : 3} onEditDiagram={setEditingDiagram} isFto={puzzle === 'fto'} chapter={chapter} section={section} scene={scene} language={language}
          editChapter={editChapter} editSection={editSection} editScene={editScene}
          arrange={(level, direction) => {
            if (level === 'chapter' && chapter) order(level, chapter.id, document.chapters.indexOf(chapter) + direction);
            if (level === 'section' && chapter && section) order(level, section.id, chapter.sections.indexOf(section) + direction);
            if (level === 'scene' && scene) order(level, scene.id, sceneIndex + direction);
          }}
          remove={remove} chapterChoices={document.chapters} effectiveSetup={checkpoint?.setup ?? ''}
          onCapture={startCapture} onSaveView={saveView} captureActive={Boolean(capture)} />
      </aside>
    </div>
    {diagram && diagramConfig && <StudioSetupDialog key={diagram.id} setup={diagram.setup} focus={diagram.focus}
      paint={diagram.stickerPaint} rotation={HOME_SCENE_ROT} orientation={diagramConfig.orientation}
      puzzle={diagramConfig.puzzle} moves={diagram.order === 4 ? fourByFourTurns : turns}
      getStickering={diagramConfig.markers.lessonStickering} relocateFocus={diagramConfig.markers.relocateFocus}
      onApply={(setup, stickerPaint) => editSection(item => ({
        ...item, diagrams: item.diagrams?.map(entry => entry.id === diagram.id ? {
          ...entry, setup, stickerPaint,
          focus: diagramConfig.markers.relocateFocus(entry.focus, entry.setup, setup),
        } : entry),
      }))}
      onClose={() => setEditingDiagram(undefined)} />}
    {showSetupDialog && checkpoint && markers && <StudioSetupDialog setup={checkpoint.setup} focus={setupDialogFocus ?? checkpoint.focus} paint={checkpoint.stickerPaint}
      rotation={rotation} orientation={orientation} puzzle={puzzle} moves={moveKeys} getStickering={markers.lessonStickering} relocateFocus={markers.relocateFocus}
      onApply={applyStartingState} onClose={() => setShowSetupDialog(false)} />}
  </main>;
}
