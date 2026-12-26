'use client';
import MoreToggle from '@/components/MoreToggle';
import { ClearButton } from '@/components/ClearButton';

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowLeft, ChevronDown, Copy, Download, Eye, FileDiff, FilePlus, FolderOpen, MessageSquarePlus, Pause, Play, Plus, Redo2, Save, Scan, SkipBack, SkipForward, Undo2, Upload } from '@app-foundation/icons/lucide';
import { createPortal } from 'react-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/i18n/i18n-client';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { Tooltip } from '@/components/Tooltip';
import SettingsDialog from '@/components/SettingsDialog';
import { caseSection, editCase, galleryGroups } from './gallery-demo';
import StudioMenu from './StudioMenu';
import CourseExtras from '../CourseExtras';
import { adjustMarks } from '../CalloutText';
import StudioCallout, { positionWithTail } from './StudioCallout';
import { removeHint, removeSegment } from './studio-deletion';
import StudioSetupDialog from './StudioSetupDialog';
import { initialCheckpoint, reorderStage } from './studio-reorder';
import type { MoveRange } from './useMoveSelection';
import StudioTimeline, { cueLabel, type CueDragPreview, type TimelineCue } from './StudioTimeline';
import { VisualCube } from '@/components/VisualCube';
import { tr, useLang } from '@/i18n/tr';
import { Axis } from '@cuberoot/visualcube';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import { CourseCubeProvider, DiagramGallery, GalleryPlayer, FtoDiagram, FtoStatePreview, SceneAlg } from '../CourseSections';
import { courseDocumentChapters } from '../course-document-view';
import InteractiveTutorial from '../../InteractiveTutorial';
import { paintOverrides } from '../piece-focus';
import { tutorialTurnMs, cueRange, observationPausesAt, teachingCuesAt, type CalloutCopy, type CalloutTail, type StickerPaint, type Demo, type TeachingCue, type Text } from '../lesson';
import { normalizeFtoMoves, normalizeMoves, allPieces, bilingual as t, blankDocument, editObservationPause, duplicateScene, makeScene, moveItem, newSection, renameOutlineItem, sectionOptions,
  dialogParent, sceneCheckpoint, sectionNavigationTitle, withStartingState, type StudioCourse, type CubeSnapshot, type Scene, type StudioChapter, type StudioDocument, type StudioSection, type StudioSelection } from './studio-model';
import StudioOutlineButton from './StudioOutlineButton';
import { AlgField, InlineCopy, StudioIconButton, StudioProperties } from './StudioProperties';
import { prepareStudioChanges, restoreDraft, savedDraft, type StudioSnapshot } from './studio-changes';
import { copyClipboardText } from '@/lib/clipboard';
import { useStagePlayback } from './useStagePlayback';
import { useStudioRecovery } from './useStudioRecovery';
import { persistItem } from '@/lib/safe-storage';
import { diagramCubeConfig, tutorialCubeConfig } from '../tutorial-cube-config';
import { buildStageTimeline, cueAnchorAt, explanationPause, followingCallout, resolveCueTiming, segmentAtTime, stageRange, timeAtStep, type CueRange } from './studio-stage-timeline';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import './studio.css';

const legacyFourDraftKey = 'cuberoot:tutorial-template:studio:v1';
const turns = ['U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'D', "D'", 'D2', 'B', "B'", 'B2',
  'Uw', "Uw'", 'Dw', "Dw'", 'Fw', "Fw'", 'Bw', "Bw'", 'Rw', "Rw'", 'Lw', "Lw'", 'x', "x'", 'y', "y'", 'z', "z'"];
const fourByFourTurns = [...turns.slice(0, -6), '2R', "2R'", ...turns.slice(-6)];
type Level = 'chapter' | 'section' | 'scene';
type Capture = { key: string; start: string; rotation: Demo['sceneRot'] };
type History = { present: StudioSnapshot; past: StudioSnapshot[]; future: StudioSnapshot[]; editGroup?: symbol };
const startHistory = (present: StudioDocument): History => ({ present: { document: present, base: present }, past: [], future: [] });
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

function LearnerPreview({ document, selection, range, course, close, language }: {
  language: keyof Text;
  document: StudioDocument; selection: StudioSelection; range: PreviewRange; course: StudioCourse; close: () => void;
}) {
  const { context, puzzle, orientation } = tutorialCubeConfig(course);
  const [previewLocale] = useState(() => i18n.cloneInstance({ lng: language }));
  const [size, setSize] = useState<'desktop' | 'tablet' | 'portrait' | 'landscape'>('desktop');
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useLayoutEffect(() => {
    const viewport = frame.current;
    const panel = viewport?.parentElement;
    if (!viewport || !panel) return;
    // Keep the learner's true CSS viewport. Only scale the outer preview.
    const resize = () => {
      const scale = size === 'desktop' ? 1 : Math.min(1, (panel.clientWidth - 16) / viewport.offsetWidth,
        (panel.clientHeight - 16) / viewport.offsetHeight);
      viewport.style.transform = `scale(${Math.max(.1, scale)})`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [size]);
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
    viewport.documentElement.lang = language;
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
        {([['desktop', '电脑', 'Desktop'], ['tablet', '平板', 'Tablet'], ['portrait', '手机竖屏', 'Portrait'], ['landscape', '手机横屏', 'Landscape']] as const)
          .map(([value, zh, en]) => <button className="studio-button" key={value} aria-pressed={size === value}
            onClick={() => setSize(value)}>{tr(t(zh, en))}</button>)}
      </div>
    </header>
    <div className="studio-preview-frame" data-preview-size={size}>
      <iframe ref={frame} title={tr(t('学员端预览', 'Learner preview'))} className="studio-preview-screen" onLoad={prepareFrame} srcDoc="<!doctype html><html><head></head><body></body></html>" />
      {mount && createPortal(<I18nextProvider i18n={previewLocale}><CourseCubeProvider value={context}>
        <InteractiveTutorial title={document.title} puzzle={puzzle} orientation={orientation} chapters={chapters}
          location={location} onNavigate={setLocation} catalogHref={`/tutorial/${course}`} practiceEnabled={false} compactLandscapeHeader />
      </CourseCubeProvider></I18nextProvider>, mount)}
    </div>
  </main>;
}

function StudioShortcuts({ onDelete, onUndo }: { onDelete: () => boolean; onUndo: (redo: boolean) => void }) {
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      const target = event.target;
      const dialog = target instanceof HTMLElement ? target.closest('[role="dialog"]') : null;
      if (event.defaultPrevented || event.isComposing || event.altKey || event.repeat
        || !(target instanceof HTMLElement) || target.isContentEditable
        || target.closest('input, textarea, select, [role="textbox"]')
        || (dialog && !dialog.querySelector('.studio-case-body'))) return;
      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        event.preventDefault();
        onUndo(key === 'y' || event.shiftKey);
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
  const draftKey = `cuberoot:tutorial-studio:${course}:v1`;
  const isTemplate = course === 'template';
  const [history, setHistory] = useState(() => startHistory(source));
  const [selection, select] = useState(initialSelection);
  const [collapsedChapterId, setCollapsedChapterId] = useState<string>();
  const [collapsedSectionId, setCollapsedSectionId] = useState<string>();
  const [moveSelection, setMoveSelection] = useState<MoveRange>();
  const [editingMove, setEditingMove] = useState<number>();
  const moveInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editingMove === undefined) return;
    // The shared dialog sets focus on its container when the portal mounts.
    const frame = requestAnimationFrame(() => {
      moveInput.current?.focus({ preventScroll: true });
      moveInput.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [editingMove]);
  const [selectedItem, setSelectedItem] = useState<number>();
  // -1 denotes the start of a scene's opening hold, before local move 0.
  const [timelineStep, setTimelineStep] = useState(-1);
  const [cueDragPreview, setCueDragPreview] = useState<CueDragPreview | null>(null);
  const [pickingSticker, setPickingSticker] = useState(false);
  const [hoverSticker, setHoverSticker] = useState<string>();
  const [cueCursor, setCueCursor] = useState<number>();
  const [cueOwner, setCueOwner] = useState<string>();
  const [cueId, setCueId] = useState<string>();
  const [newCalloutKey, setNewCalloutKey] = useState<string>();
  const [bubbleKey, setBubbleKey] = useState<string>();
  const typingGroup = useRef<symbol>(undefined);
  const calloutEditGroup = useRef<symbol>(undefined);
  const pageLanguage = useLang();
  const [language, setLanguage] = useState(pageLanguage);
  const [showSetupDialog, setShowSetupDialog] = useState(false);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [captured, setCaptured] = useState<string[]>([]);
  const [preview, setPreview] = useState<PreviewRange | null>(null);
  const [outline, setOutline] = useState(true);
  const [inspector, setInspector] = useState(false);
  const [folded, setFolded] = useState(false);
  const [editingAlg, setEditingAlg] = useState(false);
  const [status, setStatus] = useState<Text>();
  const saveButton = useRef<HTMLButtonElement>(null);
  const openedDraft = useRef<string | null>(null);
  const player = useRef<AlgPlayerHandle>(null);
  const cubePane = useRef<HTMLDivElement>(null);
  const [readyCanvas, setReadyCanvas] = useState<string>();
  const importInput = useRef<HTMLInputElement>(null);
  const drag = useRef<{ level: Level; id: string } | null>(null);
  const { document } = history.present;
  const chapter = document.chapters.find(item => item.id === selection.chapterId) ?? document.chapters[0];
  const gallery = chapter?.sections.find(item => item.id === selection.sectionId) ?? chapter?.sections[0];
  const [caseId, setCaseId] = useState<string>();
  const [alternate, setAlternate] = useState(false);
  const [playingCase, setPlayingCase] = useState(false);
  const currentCase = gallery?.kind === 'gallery' ? gallery.diagrams?.find(item => item.id === caseId && item.explanation) : undefined;
  const extra = currentCase?.explanation?.supplement;
  const useExtra = alternate && !!extra;
  const section = useMemo(() => currentCase && gallery ? caseSection(gallery, currentCase, useExtra) : gallery,
    [gallery, currentCase, useExtra]);
  const { puzzle, orientation, markers } = currentCase ? diagramCubeConfig(currentCase.order) : tutorialCubeConfig(course);
  const moveKeys = puzzle === '4x4' ? fourByFourTurns : turns;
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
  const recovery = useStudioRecovery(course, history.present, {
    ...selected, caseId: currentCase?.id, alternate: useExtra, step: timelineStep, language,
  });
  const [versionList, setVersionList] = useState(false);
  const versionsLabel = t('版本历史', 'Version history');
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
  const opening = stageTimeline.segments[sceneOffset - 1];
  const inOpening = timelineStep < 0 && opening?.kind === 'opening' && opening.sceneId === scene?.id;
  const absoluteStep = sceneOffset + (inOpening ? -1 : step);
  const cursor = cueCursor ?? timeAtStep(stageTimeline.segments, absoluteStep);
  const ownerSpan = stageTimeline.spans.find(span => span.scene.id === (cueOwner ?? scene?.id));
  const timelineCue = ownerSpan?.scene.teachingCues?.find(cue => cue.id === cueId);
  const legacyTimedCues = teachingCuesAt(scene?.teachingCues?.filter(cue => !cue.timing), step, timeline.length);
  const canvasKey = capture?.key ?? [section?.id, scene?.id, cubeSetup, sceneAlg].join('/');
  function locate(index: number, time: number) {
    const part = stageTimeline.segments[index];
    const target = part?.sceneId ?? stageTimeline.spans.at(-1)?.scene.id;
    if (target && target !== scene?.id) select({ ...selected, sceneId: target });
    setTimelineStep(part?.kind === 'opening' ? -1 : part?.localStep ?? stageTimeline.spans.at(-1)?.items.length ?? 0);
    setCueCursor(time);
  }
  const playback = useStagePlayback({
    segments: stageTimeline.segments, cursor, player, localStep: step, sceneId: scene?.id, locate,
    enabled: timelineEnabled && !capture && !preview && !playingCase && !showSetupDialog && !versionList,
    ready: readyCanvas === canvasKey,
  });
  function togglePlayback() {
    if (!playback.running && incompleteFormula()) return;
    if (!playback.active) {
      setPickingSticker(false); setMoveSelection(undefined); setSelectedItem(undefined); setCueId(undefined); setBubbleKey(undefined);
      setInspector(false); setEditingAlg(false);
    }
    playback.toggle();
  }
  useEffect(() => {
    if (!timelineEnabled || capture || preview || playingCase || versionList || showSetupDialog || editingMove !== undefined) return;
    const shortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.metaKey || event.ctrlKey || event.altKey
        || !(event.target instanceof HTMLElement) || event.target.closest('textarea,input,select,[contenteditable=true],[role=separator]')) return;
      if (event.key === ' ' && (!event.target.closest('button') || event.target.closest('.studio-timeline,.studio-play'))) {
        event.preventDefault(); togglePlayback();
      } else if (event.key === 'Escape' && !inspector) clearTimelineSelection();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  const cubeFocus = capture ? allPieces : checkpoint?.focus ?? allPieces;
  const paint = useMemo(() => paintOverrides(checkpoint?.stickerPaint), [checkpoint?.stickerPaint]);
  const focusSetup = capture ? cubeSetup : checkpoint?.focusSetup ?? cubeSetup;
  const stickeringAtStep = useMemo(() => markers?.lessonStickering(focusSetup, cubeFocus), [focusSetup, cubeFocus, markers]);
  const setupDialogFocus = useMemo(() => showSetupDialog && markers && checkpoint
    ? markers.relocateFocus(checkpoint.focus, checkpoint.focusSetup, checkpoint.setup) : checkpoint?.focus,
  [showSetupDialog, markers, checkpoint?.focus, checkpoint?.focusSetup, checkpoint?.setup]);

  function change(update: (current: StudioDocument) => StudioDocument, editGroup?: symbol, base?: StudioDocument) {
    playback.stop();
    editGroup ??= typingGroup.current;
    setHistory(current => {
      const document = update(current.present.document);
      if (document === current.present.document && !base) return current;
      const present = { document, base: base ?? current.present.base };
      const past = editGroup && current.editGroup === editGroup ? current.past : [...current.past.slice(-49), current.present];
      return { present, past, future: [], editGroup };
    });
    setStatus(undefined);
  }
  function editChapter(update: (item: StudioChapter) => StudioChapter, editGroup?: symbol) {
    if (chapter) change(current => ({ ...current, chapters: current.chapters.map(item => item.id === chapter.id ? update(item) : item) }), editGroup);
  }
  function editSection(update: (item: StudioSection) => StudioSection, editGroup?: symbol) {
    if (section) editChapter(current => ({ ...current, sections: current.sections.map(item => item.id !== section.id ? item
      : currentCase ? editCase(item, currentCase.id, useExtra, update) : update(item)) }), editGroup);
  }
  function openCase(id?: string, alternative = false) {
    setInspector(false); setEditingAlg(false);
    clearTimelineSelection();
    setTimelineStep(-1); setCapture(null); setCaptured([]); setReadyCanvas(undefined);
    setCaseId(id); setAlternate(alternative); setPlayingCase(false);
  }
  function changeExtra(supplement?: NonNullable<typeof extra>) {
    if (!currentCase || !gallery) return;
    editChapter(parent => ({ ...parent, sections: parent.sections.map(item => item.id !== gallery.id ? item : {
      ...item, diagrams: item.diagrams?.map(entry => entry.id === currentCase.id && entry.explanation
        ? { ...entry, explanation: { ...entry.explanation, supplement } } : entry),
    }) }));
    openCase(currentCase.id, Boolean(supplement));
  }
  function editScene(update: (item: Scene) => Scene, id = scene?.id, editGroup?: symbol) {
    if (id) editSection(current => ({ ...current, scenes: current.scenes.map(item => item.id === id ? update(item) : item) }), editGroup);
  }
  function clearTimelineSelection() {
    playback.stop();
    setPickingSticker(false); setHoverSticker(undefined); setMoveSelection(undefined); setEditingMove(undefined);
    setSelectedItem(undefined);
    setCueCursor(undefined);
    setCueOwner(undefined);
    setCueDragPreview(null);
    setNewCalloutKey(undefined);
    setCueId(undefined);
    setBubbleKey(undefined);
  }
  function choose(next: StudioSelection) {
    setInspector(false); setEditingAlg(false);
    clearTimelineSelection();
    setTimelineStep(-1); setCapture(null); setCaptured([]); select(next);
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
  function rename(target: StudioSelection) {
    return (value: string) => change(current => renameOutlineItem(current, target, language, value));
  }
  function addSection(kind: StudioSection['kind'] = 'animation') {
    if (!chapter) return;
    const item = newSection(kind, puzzle === '4x4' ? 4 : 3);
    setCollapsedChapterId(undefined);
    setCollapsedSectionId(undefined);
    editChapter(current => ({ ...current, sections: [...current.sections, item] }));
    choose({ chapterId: chapter.id, sectionId: item.id, sceneId: item.scenes[0].id });
    if (kind === 'gallery' || kind === 'cards') setInspector(true);
  }
  function addScene(duplicate = false) {
    if (!section || section.kind !== 'animation') return;
    const item = duplicate && scene ? duplicateScene(scene) : makeScene();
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
  function openDraft(json: string, success: Text) {
    const restored = restoreDraft(course, JSON.parse(json));
    if (!restored) throw new Error('Invalid tutorial draft');
    recovery.checkpoint();
    change(() => restored.document, undefined, restored.base);
    setStatus(restored.legacy ? t('旧草稿缺少起始版本，仅导出本次打开后的改动，完整内容请用“导出草稿”',
      'This older draft has no baseline. Only edits made after opening it will be included. Use Export draft for the full document.') : success);
  }
  function openLocalDraft() {
    try {
      const saved = window.localStorage.getItem(draftKey)
        ?? (course === '4x4-beginner' ? window.localStorage.getItem(legacyFourDraftKey) : null);
      if (saved === null) {
        setStatus(t('此浏览器没有已保存的草稿', 'No draft has been saved in this browser'));
        return;
      }
      openDraft(saved, t('已打开本机草稿', 'Local draft restored'));
      choose(selected);
      openedDraft.current = saved;
    } catch { setStatus(t('无法打开本机草稿', 'Could not open the local draft')); }
  }
  function incompleteFormula() {
    // The active case is rendered in a dialog portal, outside the editor root.
    const invalid = window.document.querySelector<HTMLTextAreaElement>('.studio-alg-field textarea[aria-invalid="true"]');
    if (!invalid) return false;
    invalid.focus();
    invalid.scrollIntoView({ block: 'nearest' });
    return true;
  }
  function showPreview(range: PreviewRange) {
    if (!incompleteFormula()) setPreview(range);
  }
  function save() {
    if (incompleteFormula()) return;
    try {
      const next = JSON.stringify(savedDraft(course, history.present));
      const saved = window.localStorage.getItem(draftKey);
      if (saved !== null && saved !== openedDraft.current && saved !== next
        && !window.confirm(tr(t('要用当前内容替换此浏览器已保存的草稿吗？', 'Replace the draft saved in this browser with your current work?')))) {
        return;
      }
      if (!persistItem(draftKey, next)) throw new Error('Draft storage unavailable');
      openedDraft.current = next;
      recovery.saveVersion(true);
      setStatus(t('草稿已存到此浏览器', 'Draft saved in this browser'));
    } catch { setStatus(t('无法保存本机草稿，请导出草稿', 'Could not save locally. Export the draft instead.')); }
  }
  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 32_000_000) throw new Error();
      openDraft(await file.text(), t('草稿已导入', 'Draft imported'));
      choose({});
    } catch { setStatus(t('无法导入，文件不是有效的教程草稿', 'This file is not a valid tutorial draft')); }
  }
  async function copyChanges() {
    if (incompleteFormula()) return;
    const { output, conflicts } = prepareStudioChanges(course, source, history.present);
    if (conflicts.length) {
      const fields = conflicts.slice(0, 6).map(path => path.map(key => typeof key === 'object' ? key.id : key).join(' / '));
      const message = t('草稿和源码修改了同一处内容，已暂停导出。请先导出草稿备份，再载入教程原始内容核对冲突。',
        'The draft and source have conflicting edits. Export paused. Save a draft copy, then reload the original to review the conflicts.');
      setStatus(message);
      window.alert([tr(message), ...fields].join('\n'));
      return;
    }
    if (!output.changes.length) {
      setStatus(t('没有可导出的新改动', 'There are no new changes to export.'));
      return;
    }
    const copied = await copyClipboardText(JSON.stringify(output, null, 2));
    setStatus(copied
      ? t('改动 JSON 已复制到剪贴板', 'Changes JSON copied to clipboard')
      : t('无法复制到剪贴板', 'Could not copy to clipboard'));
  }
  function exportDraft() {
    if (incompleteFormula()) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(savedDraft(course, history.present), null, 2)], { type: 'application/json' }));
    const link = window.document.createElement('a');
    link.href = url; link.download = `${course}-draft.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function startCapture(mode: 'setup' | 'moves') {
    if (!checkpoint) return;
    clearTimelineSelection();
    if (mode === 'setup') {
      setShowSetupDialog(true);
      return;
    }
    setInspector(false); setCaptured([]);
    setCapture({ key: crypto.randomUUID(), start: checkpoint.setup, rotation: player.current?.getSceneRotation?.() ?? rotation });
  }
  function finishCapture() {
    if (capture && scene) {
      if (scene.moves.length && !window.confirm(tr(t('用录制的动作替换当前镜头的公式？可撤销。', 'Replace the moves in this scene with your recording? You can undo this.')))) return;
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

  function selectMoves(range: MoveRange) {
    seekStage(range.first, segments[range.first]?.sceneId);
    setMoveSelection(range);
  }
  function editMove(index: number) {
    selectMoves({ first: index, last: index });
    setEditingMove(index);
  }
  function replaceMove(value: string) {
    if (editingMove === undefined) return;
    const part = segments[editingMove];
    const move = normalizeMoves(value);
    if (!move || move.includes(' ') || part?.kind !== 'move') return;
    editScene(item => {
      let index = 0;
      const update = (line: string) => line.replace(/\S+/g, token => index++ === part.move ? move : token);
      return { ...item, moves: typeof item.moves === 'string' ? update(item.moves) : item.moves.map(update) };
    }, part.sceneId);
    clearTimelineSelection();
  }
  function addTimelineCue(kind: TeachingCue['kind'], range = moveSelection, side?: 'before' | 'after') {
    const hold = range && side ? explanationPause(segments, side === 'before' ? range.first : range.last, side) : undefined;
    const selectedPart = selectedItem === undefined ? currentPart : segments[selectedItem];
    const next = hold?.part ?? (range && segments[range.first] && segments[range.last]
      ? { start: segments[range.first].start, end: segments[range.last].end }
      : kind === 'callout' && selectedCallout ? followingCallout(selectedCallout, stageTimeline.duration)
      : selectedPart?.kind === 'pause' || selectedPart?.kind === 'opening' ? selectedPart : undefined);
    const index = hold?.index ?? (next ? segmentAtTime(segments, next.start) : -1);
    const part = hold?.part ?? segments[index];
    const owner = part ? stageTimeline.spans.find(span => span.scene.id === part.sceneId) : currentSpan;
    if (!owner) return;
    const start = part?.localStep ?? step;
    const count = owner.items.length + (hold?.insert ? 1 : 0);
    const base = { id: crypto.randomUUID(), start, end: Math.min(start + 1, count), targetStickers: [] };
    const anchor = hold && { sceneId: hold.part.sceneId, kind: hold.part.kind, move: hold.part.move };
    const timing = anchor ? { start: { ...anchor, fraction: 0 }, end: { ...anchor, fraction: 1 } }
      : next ? { start: cueAnchorAt(segments, next.start, 'start')!, end: cueAnchorAt(segments, next.end, 'end')! } : undefined;
    const tone = (owner.scene.teachingCues?.filter(c => c.kind === 'callout').length ?? 0) % 2 ? 'green' : 'blue';
    const cue: TeachingCue = kind === 'highlight' ? { ...base, kind, timing }
      : { ...base, kind, timing, tone, message: t('新气泡', 'New callout') };
    if (part) seekStage(index, owner.scene.id);
    setCueCursor(next?.start);
    selectCallout(cue.id, true, owner.scene.id);
    if (kind === 'callout') setNewCalloutKey(timelineKey(owner.scene.id, cue.id));
    editScene(item => {
      const updated = hold?.insert
        ? editObservationPause(item, owner.moves.length, hold.part.move, hold.part.end - hold.part.start) : item;
      return { ...updated, teachingCues: [...updated.teachingCues ?? [], cue] };
    }, owner.scene.id);
  }

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        if (!saveButton.current) return;
        event.preventDefault();
        const input = window.document.activeElement;
        if (input instanceof HTMLElement && input.closest('.studio-field:not(.studio-alg-field)')) input.blur();
        window.setTimeout(() => saveButton.current?.click(), 0);
      }
      if (event.key === 'Escape' && inspector) {
        event.preventDefault(); setInspector(false);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [inspector]);
  const canPreview = document.chapters.some(item => item.sections.length);
  if (preview !== null && canPreview) return <LearnerPreview language={language} document={document} selection={selected} range={preview} course={course}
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
  const currentPart = segments[segmentAtTime(segments, cursor)];
  const activeMove = currentPart?.sceneId === scene?.id && currentPart?.kind === 'move'
    && (cursor > currentPart.start || playback.active)
    ? currentPart.move : timeline.slice(0, step).filter(item => item.kind === 'move').length - 1;
  const stageCallouts = stageTimeline.spans.flatMap(({ scene, callouts, offset, items }) =>
    callouts.map(entry => {
      const { key, cue, opening } = entry;
      const origin = segments[offset - 1]?.kind === 'opening' ? segments[offset - 1].start : timeAtStep(segments, offset);
      const range = (cue.timing && resolveCueTiming(segments, cue.timing))
        ?? (opening ? { start: origin + opening.startMs, end: origin + opening.endMs }
          : { start: timeAtStep(segments, offset), end: timeAtStep(segments, offset + (key === 'move' ? items.length : 0)) });
      return { ...entry, ...range, key: timelineKey(scene.id, key), sceneId: scene.id, localKey: key, timed: false,
        kind: 'callout' as const, tone: cue.tone, label: cue.message[language].trim() || tr(cueLabel('callout')),
        relativeTo: opening && !cue.timing ? origin : undefined };
    }));
  const stageCues = stageTimeline.spans.flatMap(({ scene, offset, items }) =>
    (scene.teachingCues ?? []).map(cue => {
      const bounds = cueRange(cue, items.length);
      const range = (cue.timing && resolveCueTiming(segments, cue.timing))
        ?? { start: timeAtStep(segments, offset + bounds.start), end: timeAtStep(segments, offset + bounds.end) };
      return { ...range, key: timelineKey(scene.id, cue.id), sceneId: scene.id, localKey: cue.id, timed: true, cue,
        kind: cue.kind, tone: cue.kind === 'callout' ? cue.tone : undefined, label: tr(cue.kind === 'highlight' && !cue.targetStickers.length ? t('待选格子', 'Pick stickers') : cueLabel(cue.kind)),
        ...(cue.kind === 'callout' && cue.message[language].trim() ? { label: cue.message[language].trim() } : {}) };
    }));
  const stageHints = [...stageCallouts, ...stageCues];
  const selectedHint = stageHints.find(hint => hint.sceneId === ownerSpan?.scene.id
    && (hint.timed ? hint.localKey === cueId : hint.localKey === bubbleKey));
  const visible = (hint: TimelineCue) => {
    const { start, end } = cueDragPreview?.id === hint.key ? cueDragPreview.range : hint;
    return start === end ? cursor === start : cursor >= start && cursor < end;
  };
  const visibleTimed = stageCues.filter(hint => inOpening || playback.active || hint.cue.timing || cueDragPreview?.id === hint.key
    ? visible(hint) : hint.sceneId === scene?.id && legacyTimedCues.includes(hint.cue));
  const stickerCount = timelineCue?.targetStickers.length ?? 0;
  const canPickStickers = timelineCue && selectedHint && visibleTimed.some(hint => hint.key === selectedHint.key);
  const selectedCallout = selectedHint?.cue && 'message' in selectedHint.cue ? selectedHint : undefined;
  const selectedMessage = selectedCallout && 'message' in selectedCallout.cue ? selectedCallout.cue.message : undefined;
  const activeBubble = markers && (
    (selectedCallout && (cueCursor !== undefined || visible(selectedCallout)) ? selectedCallout : undefined)
    ?? visibleTimed.findLast(hint => hint.cue.kind === 'callout')
    ?? stageCallouts.find(hint => (inOpening || hint.cue.timing || cueCursor !== undefined) && visible(hint))
    ?? stageCallouts.find(hint => !inOpening && hint.sceneId === scene?.id && !hint.cue.timing
      && (step === 0 && cueCursor === undefined || hint.localKey === 'move' && step < timeline.length && !hint.opening)));
  const bubble = activeBubble && 'message' in activeBubble.cue ? activeBubble : undefined;
  const displayBubbles = stageHints.filter(hint => 'message' in hint.cue && (
    hint.key === bubble?.key || (hint.timed ? visibleTimed.some(other => other.key === hint.key)
      : (hint.cue.timing || cueCursor !== undefined) && visible(hint))));
  function changeMessage(hint: TimelineCue, copy: CalloutCopy, message: string, group?: symbol) {
    const marks = adjustMarks(copy.marks?.[language], copy.message[language], message);
    editCallout(hint.localKey, hint.timed, {
      message: { ...copy.message, [language]: message },
      ...(marks && { marks: { ...copy.marks, [language]: marks } }),
    }, group, hint.sceneId);
  }

  function selectCallout(key: string, timed: boolean, owner = scene?.id) {
    playback.stop();
    setMoveSelection(undefined);
    setSelectedItem(undefined);
    setPickingSticker(false);
    setNewCalloutKey(undefined);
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

  function editCallout(key: string, timed: boolean, delta: Partial<CalloutCopy>, editGroup?: symbol, owner = scene?.id) {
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
    if (!section || segments[from]?.kind === 'move') return;
    const result = reorderStage(section.scenes.slice(stageStart, stageEnd), from, boundary);
    if (!result) return;
    if (currentCase && result.scenes.length !== 1) {
      window.alert(tr(t('此案例不能合并相邻停顿，请拖到其他动作之间。', 'This case cannot merge adjacent pauses. Drop between other moves.')));
      return;
    }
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
    if (moveSelection) return false;
    if (selectedHint) {
      editScene(item => removeHint(item, selectedHint.localKey, selectedHint.timed), selectedHint.sceneId);
      clearTimelineSelection();
      return true;
    }
    return selectedItem !== undefined && deleteItem(selectedItem);
  }

  const selectedPosition = selectedCallout && 'position' in selectedCallout.cue ? selectedCallout.cue.position : undefined;
  const following = selectedCallout && 'followSticker' in selectedCallout.cue ? selectedCallout.cue.followSticker : undefined;
  function pickSticker() {
    setPickingSticker(!pickingSticker);
    setInspector(false);
  }
  const customContent = !currentCase && section?.customContent?.length
    ? <CourseExtras section={section} sceneId={scene?.id} step={step} language={language} editing /> : null;
  const introEditor = !currentCase && section && <div className="studio-intro">
    <InlineCopy multiline label={t('小节开头说明', 'Section introduction')} value={section.demo.intro} language={language}
      onChange={intro => editSection(item => ({ ...item, demo: { ...item.demo, intro } }))} />
  </div>;
  const caption = stage?.summary ?? scene?.note;
  const canvasTitle = stage?.label ?? scene?.title ?? section?.demo.title;
  const propertiesLabel = t('属性', 'Properties');
  const cueProperties = !!(timelineCue || selectedCallout);
  const panelTitle = cueProperties ? timelineCue?.kind === 'highlight'
    ? t('高亮设置', 'Highlight settings') : t('气泡设置', 'Callout settings') : propertiesLabel;
  const panelButton = (!currentCase || cueProperties) && <MoreToggle type="button" className="studio-button"
    expanded={inspector} onClick={() => setInspector(!inspector)}>{tr(propertiesLabel)}</MoreToggle>;
  const workspace = <>
      <section className="studio-workspace" aria-label={tr(t('编辑画布', 'Editing canvas'))}>
        <div className="studio-switch studio-language" aria-label={tr(t('文案语言', 'Copy language'))}>
          {panelButton}
          {bubble && !bubble.timed && bubble.sceneId === scene?.id && step === 0 && bubbles.length > 1 && <select className="studio-button studio-bubble-select" aria-label={tr(t('选择画布上的气泡', 'Choose callout on canvas'))}
            value={bubble.localKey} onChange={event => {
              const hint = stageCallouts.find(item => item.sceneId === scene.id && item.localKey === event.target.value);
              if (hint) selectHint(hint, hint.start);
            }}>
            {bubbles.map(bubble => <option key={bubble.key} value={bubble.key}>{tr(bubble.label)}</option>)}
          </select>}
          <button className="studio-button" aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>中文</button>
          <button className="studio-button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        {!section ? <div className="studio-empty">
          <h2>{tr(chapter ? t('添加第一个小节', 'Add your first section') : t('从一个章节开始', 'Start with a chapter'))}</h2>
          <button className="studio-button studio-primary" onClick={chapter ? () => addSection() : addChapter}><Plus size={16} />
            {tr(chapter ? t('新增小节', 'Add section') : t('新增章节', 'Add chapter'))}</button>
        </div> : section.kind === 'gallery' ? <div className="studio-gallery">
          <DiagramGallery section={section} language={language} introEditor={introEditor} onEditCase={openCase} />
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
          {customContent}
        </div> : <div className="studio-paper">
          <div className="studio-cube" ref={cubePane}>
            <AlgPlayer key={canvasKey}
              focusXray={markers?.focusXray && !capture}
              ref={player} puzzle={puzzle} set="" orientation={orientation} fillPane squareStage
              setup={cubeSetup} startSolved={!cubeSetup.trim()} alg={sceneAlg}
              setupCuts={!capture && timelineEnabled && pauseCuts.length ? pauseCuts : undefined} sceneRot={capture?.rotation ?? (markers ? rotation : checkpoint?.rotation)}
              moveDurationMs={tutorialTurnMs}
              controlMode="none" interactionMode={capture ? 'turn' : 'view'} showHands={false}
              onUserMove={move => { if (capture) setCaptured(current => [...current, move]); }}
              stickeringAtStep={stickeringAtStep} stickerColorOverrides={paint} ftoPieceFocus={scene?.ftoPieceFocus} ftoFocusStickers={scene?.ftoFocusStickers ?? section.demo.ftoFocusStickers}
              onReady={() => setReadyCanvas(canvasKey)}
              highlightedStickers={capture ? undefined : hoverSticker ? [hoverSticker] : visibleTimed.flatMap(({ cue, key }) =>
                cue.kind === 'highlight' || key === selectedHint?.key ? cue.targetStickers : [])}
              onCubeletTap={!capture && (pickingSticker && selectedCallout || timelineCue && canPickStickers) ? ({ stickerId }) => {
                if (!stickerId || readyCanvas !== canvasKey || player.current?.isUserMovePending?.(false)) return;
                if (pickingSticker && selectedCallout) {
                  editCallout(selectedCallout.localKey, selectedCallout.timed, { position: undefined, followSticker: stickerId },
                    undefined, selectedCallout.sceneId);
                  setPickingSticker(false);
                  return;
                }
                if (!timelineCue) return;
                editTimelineCue(timelineCue.id, cue => ({ ...cue, targetStickers: cue.targetStickers.includes(stickerId)
                  ? cue.targetStickers.filter(id => id !== stickerId) : [...cue.targetStickers, stickerId] }), undefined, ownerSpan?.scene.id);
              } : undefined}
              stageOverlay={!capture && readyCanvas === canvasKey && displayBubbles.map(hint => {
                const cue = hint.cue;
                if (!('message' in cue)) return null;
                const targets = 'targetPieceSlots' in cue
                  ? [...(markers?.focusedStickers(cubeSetup, { at: cue.targetPieceSlots }) ?? [])] : cue.targetStickers;
                const update = (delta: Partial<CalloutCopy>) => editCallout(hint.localKey, hint.timed, delta, undefined, hint.sceneId);
                return <StudioCallout key={hint.key} editOnCreate={newCalloutKey === hint.key} player={player} paneRef={cubePane} targetStickers={targets}
                  message={cue.message[language]} tone={cue.tone} position={cue.position} followSticker={cue.followSticker} language={language}
                  marks={cue.marks?.[language]} selected={selectedCallout?.key === hint.key} onHover={setHoverSticker}
                  onMarks={marks => update({ marks: { ...cue.marks, [language]: marks } })}
                  onMore={() => setInspector(true)} picking={pickingSticker} onPick={pickSticker}
                  onSelect={() => selectCallout(hint.localKey, hint.timed, hint.sceneId)}
                  onMessage={(message, group) => changeMessage(hint, cue, message, group)}
                  onPosition={(position, followSticker) => update({ position, followSticker })} />;
              })} />
          </div>
          <div className="studio-caption">
            {introEditor}
            {canvasTitle && <InlineCopy title label={currentCase
              ? useExtra ? t('补充演示按钮文字', 'Alternative button label') : t('图标题（可选）', 'Optional case title')
              : t('画布标题', 'Canvas title')} value={canvasTitle} language={language}
              onChange={title => scene
                ? editScene(shot => shot.stageTitle ? { ...shot, stageTitle: { ...shot.stageTitle, label: title } } : { ...shot, title }, stageScene?.id)
                : editSection(item => ({ ...item, demo: { ...item.demo, title } }))} />}
            {scene && (editingAlg || !scene.moves.length) ? <div className="studio-alg-entry"
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.querySelector('[aria-invalid=true]')) setEditingAlg(false);
              }}
              onKeyDown={event => {
                if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
                event.stopPropagation();
                setEditingAlg(false);
              }}>
              <AlgField key={scene.id} autoFocus={editingAlg} onFocus={() => setEditingAlg(true)} normalize={puzzle === 'fto' ? normalizeFtoMoves : normalizeMoves} label={t('讲解公式', 'Explanation moves')} grouped
                value={typeof scene.moves === 'string' ? scene.moves : scene.moves.join('\n')}
                onChange={moves => { clearTimelineSelection(); editScene(item => ({ ...item, moves: Array.isArray(moves) && moves.length <= 1 ? moves[0] ?? '' : moves })); }} />
              {editingAlg && <button className="studio-button" onClick={() => { if (!incompleteFormula()) setEditingAlg(false); }}>{tr(t('完成', 'Done'))}</button>}</div>
              : scene && <button type="button" className="studio-alg-trigger" aria-label={tr(t('编辑公式', 'Edit algorithm'))}
                onClick={() => setEditingAlg(true)}>
                {section.captionMode !== 'narration' || scene.showAlg ? <SceneAlg moves={scene.moves} activeIndex={timelineEnabled ? activeMove : undefined} />
                  : <small>{tr(t('编辑公式（学员端隐藏）', 'Edit moves (hidden from learners)'))}</small>}
              </button>}
            {scene && caption && <InlineCopy multiline label={t('画布说明', 'Canvas copy')} value={caption} language={language}
              onChange={note => editScene(shot => shot.stageTitle?.summary ? { ...shot, stageTitle: { ...shot.stageTitle, summary: note } } : { ...shot, note }, stage?.summary ? stageScene?.id : scene.id)} />}
            {customContent}
            {currentCase && !useExtra && <button className="studio-button" type="button" onClick={() => extra
              ? openCase(currentCase.id, true)
              : changeExtra({ label: t('另一种解法', 'Another solution'), moves: '', note: t('', '') })}>
              {extra ? extra.label[language] || tr(t('编辑补充演示', 'Edit alternative')) : tr(t('添加补充演示', 'Add alternative'))}
            </button>}
            {currentCase && useExtra && <div className="studio-switch">
              <button className="studio-button" type="button" onClick={() => openCase(currentCase.id)}>{tr(t('返回原解法', 'Back to original'))}</button>
              <button className="studio-button" type="button" onClick={() => {
                if (window.confirm(tr(t('删除这段补充演示？', 'Remove this alternative?')))) changeExtra();
              }}>{tr(t('删除补充演示', 'Remove alternative'))}</button>
            </div>}
          </div>
        </div>}
      </section>
      {section && (capture || scene) && <div className="studio-dock" data-folded={folded && !capture || undefined}>
        {timelineEnabled && !capture && !folded && <ResizeDivider className="studio-time-resize" orientation="horizontal" direction={-1}
          label={tr(t('调整时间轴高度', 'Resize timeline'))}
          getSize={handle => handle.parentElement!.getBoundingClientRect().height}
          onResize={(handle, size) => {
            const dock = handle.parentElement!;
            const value = Math.max(174, Math.min(size, dock.parentElement!.clientHeight * .56));
            dock.style.setProperty('--dock-size', value + 'px');
            return value;
          }} />}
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
            <div className="studio-transport">
              <StudioIconButton label={t('上一步', 'Previous step')} disabled={absoluteStep <= 0}
                onClick={() => seekStage(absoluteStep - 1)}><SkipBack size={15} /></StudioIconButton>
              <Tooltip content={tr(t('空格播放或暂停', 'Space to play or pause'))}>{tip =>
                <button {...tip} type="button" className="studio-button studio-primary studio-play" disabled={!stageTimeline.duration}
                aria-label={tr(playback.running ? t('暂停', 'Pause') : t('播放', 'Play'))}
                onClick={togglePlayback}>{playback.running ? <Pause size={16} /> : <Play size={16} />}</button>
              }</Tooltip>
              <StudioIconButton label={t('下一步', 'Next step')} disabled={absoluteStep >= segments.length}
                onClick={() => seekStage(absoluteStep + 1)}><SkipForward size={15} /></StudioIconButton>
              <select className="studio-button" aria-label={tr(t('播放速度', 'Playback speed'))} value={playback.speed}
                onChange={event => playback.setSpeed(Number(event.target.value))}>
                {[.5, 1, 1.5, 2].map(value => <option key={value} value={value}>{value}×</option>)}
              </select>
            </div>
            <MoreToggle chevronFirst type="button" className="studio-button studio-fold" expanded={!folded} onClick={() => setFolded(!folded)}>
              {tr(t('时间轴', 'Timeline'))}</MoreToggle>
            <button className="studio-button" onClick={() => startCapture('setup')}>{tr(t('设置状态', 'Set up cube'))}</button>
            <button className="studio-button" onClick={() => startCapture('moves')}>{tr(t('录制动作', 'Record moves'))}</button>
            <button className="studio-button" onClick={() => saveView('opening')}>{tr(t('设为开场视角', 'Set opening view'))}</button>
            {currentCase && <button className="studio-button" onClick={() => {
              const index = scene.beforeTurnCallouts?.length ?? 0;
              editScene(item => ({ ...item, openingCalloutMs: index ? item.openingCalloutMs : 3000,
                beforeTurnCallouts: [...item.beforeTurnCallouts ?? [], { message: t('新气泡', 'New callout'), targetStickers: [] }] }));
              seekStage(0);
              setCueCursor(index * (scene.openingCalloutMs || 3000));
              selectCallout(String(index), false);
              setNewCalloutKey(timelineKey(scene.id, String(index)));
            }}><Plus size={16} />{tr(t('开场气泡', 'Opening callout'))}</button>}
            <button className="studio-button" onClick={() => addTimelineCue('highlight')}><Scan size={16} />{tr(t('高亮块', 'Highlight stickers'))}</button>
            <button className="studio-button" onClick={() => addTimelineCue('callout')}><MessageSquarePlus size={16} />{tr(t('添加气泡', 'Add callout'))}</button>
            {timelineCue?.kind === 'highlight' && (canPickStickers
            ? <div className="studio-status" role="status">{tr(stickerCount
              ? t(`已高亮 ${stickerCount} 格，再点可取消`, stickerCount === 1
                ? '1 sticker highlighted. Click to toggle.'
                : `${stickerCount} stickers highlighted. Click to toggle.`)
              : t('点选要高亮的格子', 'Click cube stickers to highlight them.'))}</div>
            : <button className="studio-button" onClick={() => { if (selectedHint) selectHint(selectedHint, selectedHint.start); }}>
              {tr(t('跳到高亮起点选格', 'Jump to the highlight start to pick stickers'))}
            </button>)}
          </div>
          <StudioTimeline key={stageTimeline.spans[0]?.scene.id}
            startLabel={initialCheckpoint(stageTimeline.spans[0]?.scene)}
            onScrub={time => {
              clearTimelineSelection();
              const at = segmentAtTime(segments, time);
              locate(at < 0 ? segments.length : at, time);
            }}
            selection={moveSelection} onSelection={selectMoves} onEditMove={editMove} onAdd={addTimelineCue}
            items={stageTimeline.items} segments={segments} cues={stageHints} onReorder={reorderItem}
            step={absoluteStep} cursor={cursor} playing={playback.running} selected={selectedHint?.key} preview={cueDragPreview}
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
              const insertAt = !existing && moveSelection ? moveSelection.last + 1 : at;
              const owner = existing ? segments[at]?.sceneId : moveSelection ? segments[moveSelection.last]?.sceneId : scene.id;
              const span = stageTimeline.spans.find(item => item.scene.id === owner);
              if (!span) return;
              const localStep = Math.max(0, insertAt - span.offset);
              const beforeMove = span.items.slice(0, localStep).filter(item => item.kind === 'move').length;
              editScene(item => editObservationPause(item, span.moves.length, beforeMove, durationMs), span.scene.id);
              if (!existing) seekStage(insertAt, span.scene.id, insertAt);
            }} />

        </>}
        {!currentCase && !capture && scene && !timelineEnabled && <div className="studio-playbar">
          <StudioIconButton className="studio-button studio-add" onClick={() => showPreview({ fromScene: 0 })}
            label={t('从本节起点播放', 'Play from the section start')}><Play size={15} /></StudioIconButton>
          <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex - 1)} disabled={sceneIndex === 0}
            label={t('上一个镜头', 'Previous scene')}><SkipBack size={15} /></StudioIconButton>
          <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex + 1)} disabled={sceneIndex === section.scenes.length - 1}
            label={t('下一个镜头', 'Next scene')}><SkipForward size={15} /></StudioIconButton>
          <input className="studio-scrub" type="range" min={0} max={section.scenes.length - 1}
            value={sceneIndex} disabled={section.scenes.length < 2} aria-label={tr(t('选择镜头', 'Select scene'))}
            onChange={event => selectScene(Number(event.target.value))} />
        </div>}
      </div>}
      {editingMove !== undefined && <SettingsDialog label={tr(t('编辑动作', 'Edit move'))} surface="solid" onClose={() => setEditingMove(undefined)}>
        <form className="studio-move-form" onSubmit={event => { event.preventDefault(); replaceMove(new FormData(event.currentTarget).get('move') as string); }}>
          <label>{tr(t('编辑动作', 'Edit move'))}
            <input name="move" className="studio-input" required ref={moveInput}
              defaultValue={stageTimeline.items[editingMove]?.kind === 'move' ? stageTimeline.items[editingMove].move : ''}
              onChange={e => {
                const move = normalizeMoves(e.target.value);
                e.target.setCustomValidity(move && !move.includes(' ') ? '' : tr(t('请输入一个有效动作', 'Enter one valid move')));
              }} /></label>
          <button className="studio-button studio-primary">{tr(t('应用', 'Apply'))}</button>
        </form>
      </SettingsDialog>}
      {inspector && (!currentCase || cueProperties) && <aside key={selectedHint?.key ?? 'properties'} data-site-surface="popover"
        className="studio-inspector" aria-label={tr(panelTitle)}>
        <div className="studio-inspector-head"><strong>{tr(panelTitle)}</strong>
          <ClearButton variant="standalone" onClick={() => setInspector(false)} ariaLabel={tr(t('关闭属性', 'Close properties'))} />
        </div>
        {cueProperties && scene && <div className="studio-cue-properties">
          {timelineCue?.kind === 'highlight' && <span>
            {tr(t('在魔方上点选要高亮的格子，再点一次可取消。', 'Click stickers on the cube to highlight them. Click again to deselect.'))}
          </span>}
          {selectedCallout && <div className="studio-anchor-actions">
            <button type="button" className="studio-button" onClick={pickSticker}>
              {tr(following ? t('更换跟随色块', 'Change sticker') : t('选择跟随色块', 'Pick a sticker to follow'))}
            </button>
            {following && <button type="button" className="studio-button" onClick={() =>
              editCallout(selectedCallout.localKey, selectedCallout.timed,
                { position: positionWithTail(cubePane.current), followSticker: undefined }, undefined, selectedCallout.sceneId)}>
              {tr(t('固定在此处', 'Pin here'))}
            </button>}
          </div>}
          {selectedCallout && !following && <label className="studio-field">
            {tr(t('尖角方向', 'Tail direction'))}
            <select className="studio-input" value={selectedPosition?.tail ?? ''} onChange={event => {
              const tail = event.target.value as CalloutTail;
              const position = positionWithTail(cubePane.current, tail, selectedPosition);
              editCallout(selectedCallout.localKey, selectedCallout.timed, { position, followSticker: undefined }, undefined, selectedCallout.sceneId);
            }}>
              <option value="" disabled>{tr(t('自动', 'Auto'))}</option>
              <option value="top">{tr(t('↑ 上', '↑ Up'))}</option>
              <option value="bottom">{tr(t('↓ 下', '↓ Down'))}</option>
              <option value="left">{tr(t('← 左', '← Left'))}</option>
              <option value="right">{tr(t('→ 右', '→ Right'))}</option>
            </select>
          </label>}
          {selectedCallout && 'message' in selectedCallout.cue && <label className="studio-field">
            {tr(t('气泡颜色', 'Callout color'))}
            <select className="studio-input" value={selectedCallout.cue.tone ?? ''} onChange={event =>
              editCallout(selectedCallout.localKey, selectedCallout.timed, {
                tone: (event.target.value || undefined) as CalloutCopy['tone'],
              }, undefined, selectedCallout.sceneId)}>
              <option value="">{tr(t('默认', 'Default'))}</option>
              <option value="blue">{tr(t('蓝色', 'Blue'))}</option>
              <option value="green">{tr(t('绿色', 'Green'))}</option>
            </select>
          </label>}
          {selectedCallout && selectedMessage && <textarea className="studio-input studio-callout-editor" rows={4}
            key={JSON.stringify([scene.id, selectedCallout.timed, selectedCallout.key, language])}
            aria-label={tr(t('气泡文字', 'Callout text'))} lang={language === 'zh' ? 'zh-Hans' : 'en'}
            value={selectedMessage[language]}
            onFocus={() => { calloutEditGroup.current = Symbol(); }}
            onChange={event => { if ('message' in selectedCallout.cue) changeMessage(selectedCallout,
              selectedCallout.cue, event.target.value, calloutEditGroup.current); }} />}
          {timelineCue?.kind === 'callout' && !following && !selectedPosition && stickerCount > 0 && <span>{tr(t(
            `气泡已指向 ${stickerCount} 格`, stickerCount === 1 ? '1 anchor sticker selected' : `${stickerCount} anchor stickers selected`))}</span>}
          <div className="studio-anchor-actions">
            {!currentCase && <button type="button" className="studio-button" onClick={clearTimelineSelection}>
              {tr(t('镜头属性', 'Scene properties'))}
            </button>}
            <button type="button" className="studio-button studio-delete" onClick={() => { deleteSelected(); setInspector(false); }}>
              {tr(t('删除提示', 'Delete cue'))}
            </button>
          </div>
        </div>}
        {!currentCase && !cueProperties && <StudioProperties diagramOrder={puzzle === '4x4' ? 4 : 3} onEditDiagram={setEditingDiagram} onEditCase={openCase} isFto={puzzle === 'fto'} chapter={chapter} section={section} scene={scene} language={language}
          editChapter={editChapter} editSection={editSection} editScene={editScene}
          arrange={(level, direction) => {
            if (level === 'chapter' && chapter) order(level, chapter.id, document.chapters.indexOf(chapter) + direction);
            if (level === 'section' && chapter && section) order(level, section.id, chapter.sections.indexOf(section) + direction);
            if (level === 'scene' && scene) order(level, scene.id, sceneIndex + direction);
          }}
          remove={remove} chapterChoices={document.chapters} effectiveSetup={checkpoint?.setup ?? ''}
          onCapture={startCapture} onSaveView={saveView} captureActive={Boolean(capture)} />}
      </aside>}
  </>;
  const caseGroup = currentCase && gallery ? galleryGroups(gallery).find(group => group.includes(currentCase)) : undefined;
  const cases = caseGroup?.filter(item => item.explanation) ?? [];
  const caseIndex = cases.findIndex(item => item.id === caseId);
  const caseLabel = tr(t('案例', 'Case')) + ' ' + (caseIndex + 1) + ' / ' + cases.length;
  return <main className="tutorial-studio"
    onFocusCapture={event => {
      if (event.target.matches('.studio-inline, .studio-alg-field textarea')) typingGroup.current = Symbol();
      // Consume the single autofocus request even if preview remounts this cue later.
      if (event.target.matches('.studio-bubble-input')) setNewCalloutKey(undefined);
    }}
    onBlurCapture={() => { typingGroup.current = undefined; }}>
    {!versionList && !capture && !showSetupDialog && !diagram && !cueDragPreview &&
      <StudioShortcuts onDelete={deleteSelected} onUndo={undo} />}
    <header className="studio-header" aria-label={tr(isTemplate ? t('模板编辑器', 'Template editor') : t('教程编辑器', 'Tutorial editor'))}>
      <StudioIconButton onClick={() => {
        if (recovery.safeToLeave() || window.confirm(tr(t('草稿无法保存，仍要离开吗？', 'The draft could not be saved. Leave anyway?')))) onExit();
      }} label={isTemplate ? t('返回模板', 'Back to template') : t('返回教程', 'Back to tutorial')}><ArrowLeft size={19} /></StudioIconButton>
      <InlineCopy label={t('课程名称', 'Course name')} value={document.title} language={language}
        onChange={title => change(current => ({ ...current, title }))} />
      <StudioMenu label={tr(t('文件', 'File'))}>
        <button className="studio-menu-action" onClick={() => { recovery.checkpoint(); change(blankDocument); choose({}); }}><FilePlus size={16} />{tr(t('新建空白草稿', 'New blank draft'))}</button>
        <button className="studio-menu-action" onClick={openLocalDraft}><FolderOpen size={16} />{tr(t('打开本机草稿', 'Open local draft'))}</button>
        <button className="studio-menu-action" onClick={() => { void recovery.refresh(); setVersionList(true); }}>{tr(versionsLabel)}</button>
        <hr />
        <button className="studio-menu-action" onClick={() => importInput.current?.click()}><Upload size={16} />{tr(t('导入草稿', 'Import draft'))}</button>
        <button className="studio-menu-action" onClick={exportDraft}><Download size={16} />{tr(t('导出草稿', 'Export draft'))}</button>
        <button className="studio-menu-action" onClick={copyChanges}><FileDiff size={16} />{tr(t('导出改动', 'Export changes'))}</button>
      </StudioMenu>
      <input ref={importInput} hidden type="file" accept=".json,application/json" onChange={event => void loadFile(event)} />
      <div className="studio-toolbar" role="toolbar" aria-label={tr(t('编辑工具', 'Editing tools'))}>
        <StudioIconButton onClick={() => undo()} disabled={!history.past.length} label={t('撤销', 'Undo')}><Undo2 size={18} /></StudioIconButton>
        <StudioIconButton onClick={() => undo(true)} disabled={!history.future.length} label={t('重做', 'Redo')}><Redo2 size={18} /></StudioIconButton>
        <span className="studio-divider" />
        <MoreToggle chevronFirst className="studio-button" expanded={outline} onClick={() => setOutline(!outline)}>
          {tr(t('目录', 'Outline'))}</MoreToggle>
        {section?.kind === 'animation' && <>
          <button className="studio-button studio-add" onClick={() => addScene()}><Plus size={17} />{tr(t('新增镜头', 'Add scene'))}</button>
          <StudioIconButton onClick={() => addScene(true)} disabled={!scene} label={t('复制镜头', 'Duplicate scene')}><Copy size={17} /></StudioIconButton>
        </>}
      </div>
      <div className="studio-header-actions">
        {recovery.offer && <button className="studio-button studio-add" onClick={() => { void recovery.refresh(); setVersionList(true); }}>
          {tr(t('恢复上次编辑', 'Resume editing'))}</button>}
        {(status || recovery.message) && <span className="studio-status" role="status">{tr(recovery.failed ? recovery.message! : status ?? recovery.message!)}</span>}
        <div className="studio-preview-choices">
          <button className="studio-button" disabled={!canPreview} onClick={() => showPreview({ fromScene: 0 })}><Eye size={16} />{tr(t('预览', 'Preview'))}</button>
          {scene && !currentCase && <StudioMenu iconOnly label={tr(t('预览选项', 'Preview options'))}>
            {timelineEnabled && <button className="studio-menu-action" onClick={() => showPreview({ fromScene: stageStart, toScene: stageEnd })}>
              <Play size={16} />{tr(t('播放当前阶段', 'Play current stage'))}
            </button>}
            <button className="studio-menu-action" onClick={() => showPreview({ fromScene: sceneIndex, toScene: timelineEnabled ? stageEnd : undefined })}>
              <Eye size={16} />{tr(t('从此镜头预览', 'Preview from here'))}
            </button>
          </StudioMenu>}
        </div>
        <button ref={saveButton} className="studio-button studio-primary" onClick={save}><Save size={16} />{tr(t('保存草稿', 'Save draft'))}</button>
      </div>
    </header>
    <div className="studio-layout" data-outline={outline}>
      {outline && <ResizeDivider className="studio-outline-resize" label={tr(t('调整目录宽度', 'Resize outline'))}
        getSize={handle => handle.nextElementSibling!.getBoundingClientRect().width}
        onResize={(handle, size) => {
          const value = Math.min(Math.max(154, size), handle.parentElement!.clientWidth * .32);
          handle.parentElement!.style.setProperty('--outline-size', value + 'px');
          return value;
        }} />}
      <nav hidden={!outline} className="studio-outline" aria-label={tr(t('章节、小节和镜头', 'Chapters, sections, and scenes'))}>
        {document.chapters.map((item, index) => <div key={item.id} {...layer('chapter', item.id, index)}>
          <StudioOutlineButton className="studio-outline-chapter" aria-expanded={openChapterId === item.id}
            name={tr(item.title, language)} rename={rename({ chapterId: item.id })}
            onClick={() => {
              setCollapsedChapterId(openChapterId === item.id ? item.id : undefined);
              if (chapter?.id !== item.id) {
                setCollapsedSectionId(undefined);
                choose({ chapterId: item.id });
              }
            }}><ChevronDown className="studio-outline-chevron" size={15} aria-hidden="true" />{tr(item.title, language)}</StudioOutlineButton>
          {openChapterId === item.id && item.sections.map((part, partIndex) => <div key={part.id} {...layer('section', part.id, partIndex)}>
            <StudioOutlineButton className="studio-outline-section" aria-current={gallery?.id === part.id || undefined}
              name={tr(sectionNavigationTitle(part), language)} rename={rename({ chapterId: item.id, sectionId: part.id })}
              aria-expanded={part.kind === 'animation' ? openSectionId === part.id : undefined}
              onClick={() => {
                if (part.kind === 'animation') {
                  setCollapsedSectionId(openSectionId === part.id ? part.id : undefined);
                  if (section?.id === part.id) return;
                }
                choose({ chapterId: item.id, sectionId: part.id });
              }}>
              {part.kind === 'animation' && <ChevronDown className="studio-outline-chevron" size={15} aria-hidden="true" />}{tr(sectionNavigationTitle(part), language)}{dialogParent(part, item) && tr(t('（弹窗）', ' (dialog)'))}</StudioOutlineButton>
            {openSectionId === part.id && part.kind === 'animation' && part.scenes.map((shot, index) => {
              const renderShot = (entry: Scene, sceneIndex: number) => {
                const state = sceneCheckpoint(part, sceneIndex);
                return <StudioOutlineButton key={entry.id} className="studio-scene" aria-current={scene?.id === entry.id || undefined}
                  name={tr(entry.name ?? entry.title, language)} rename={rename({ chapterId: item.id, sectionId: part.id, sceneId: entry.id })}
                  {...layer('scene', entry.id, sceneIndex)} onClick={() => selectScene(sceneIndex)}>
                  <span className="studio-thumb"><Thumb course={course} snapshot={state} rotation={entry.inspection?.from ?? state.rotation} /></span>
                  <span>{tr(entry.name ?? entry.title, language)}</span>
                </StudioOutlineButton>;
              };
              const label = shot.stageTitle?.label ?? (index === 0 && part.scenes.some(candidate => candidate.stageTitle) ? t('开场', 'Opening') : undefined);
              if (!timelineEnabled) {
                const group = part.scenes.slice(0, index + 1).findLast(candidate => candidate.stageTitle);
                const showScene = group?.id === stageScene?.id;
                return <div key={shot.id}>
                  {label && <button className="studio-stage-label" aria-expanded={showScene}
                    onClick={() => selectScene(index)}>{tr(label, language)}</button>}
                  {showScene && renderShot(shot, index)}
                </div>;
              }
              if (index > 0 && !shot.stageTitle) return null;
              const active = stageStart === index;
              const sceneEnd = stageRange(part.scenes, index).end;
              const repeated = active && sceneEnd - index === 1 && label
                && tr(label, language) === tr(shot.name ?? shot.title, language);
              return <div key={shot.id}>
                {label && !repeated && <button className="studio-stage-label" aria-current={active || undefined}
                  onClick={() => selectScene(index)}>{tr(label, language)}</button>}
                {active && (sceneEnd - index === 1 ? renderShot(shot, index)
                  : <details className="studio-stage-shots">
                    <MoreToggle as="summary" chevronFirst>{tr(t('阶段内镜头', 'Scenes in this stage'))}</MoreToggle>
                    {part.scenes.slice(index, sceneEnd).map((entry, offset) => renderShot(entry, index + offset))}
                  </details>)}
              </div>;
            })}

          </div>)}
          {openChapterId === item.id && <div className="studio-section-add">
            <button className="studio-outline-add" onClick={() => addSection()}><Plus size={15} />{tr(t('新增小节', 'Add section'))}</button>
            <StudioMenu iconOnly label={tr(t('按版式新增小节', 'Add section by layout'))}>
              {sectionOptions.map(([kind, zh, en]) => <button key={kind} onClick={() => addSection(kind)}>{tr(t(zh, en))}</button>)}
            </StudioMenu>
          </div>}
        </div>)}
        <button className="studio-outline-add" onClick={addChapter}><Plus size={15} />{tr(t('新增章节', 'Add chapter'))}</button>
        <button className="studio-outline-add" onClick={() => { recovery.checkpoint(); change(() => source, undefined, source); choose(initialSelection); }}>{tr(isTemplate ? t('载入模板原始内容', 'Load original template') : t('载入教程原始内容', 'Load original tutorial'))}</button>
      </nav>
      {currentCase && gallery ? <>
        <div className="studio-workspace"><div className="studio-gallery"><DiagramGallery section={gallery} language={language} /></div></div>
        <SettingsDialog label={caseLabel} surface="solid" panelClassName="studio-case-dialog"
          dismissDisabled={showSetupDialog || editingMove !== undefined || versionList} onClose={() => openCase()}>
          <div className="studio-case-bar">
            <strong>{(caseGroup?.[0].groupStart?.title ?? gallery.demo.title)[language]}</strong>
            <StudioIconButton label={t('上一个案例', 'Previous case')} disabled={caseIndex < 1} onClick={() => openCase(cases[caseIndex - 1].id)}><SkipBack size={16} /></StudioIconButton>
            <span>{caseLabel}</span>
            <StudioIconButton label={t('下一个案例', 'Next case')} disabled={caseIndex + 1 >= cases.length} onClick={() => openCase(cases[caseIndex + 1].id)}><SkipForward size={16} /></StudioIconButton>
            {!playingCase && <>
              <StudioIconButton label={t('撤销', 'Undo')} disabled={!history.past.length} onClick={() => undo()}><Undo2 size={16} /></StudioIconButton>
              <StudioIconButton label={t('重做', 'Redo')} disabled={!history.future.length} onClick={() => undo(true)}><Redo2 size={16} /></StudioIconButton>
            </>}
            <button type="button" className="studio-button studio-primary" disabled={!!capture}
              onClick={() => {
                if (incompleteFormula()) return;
                setReadyCanvas(undefined); setPlayingCase(!playingCase);
              }}>
              {playingCase ? <><ArrowLeft size={16} />{tr(t('返回编辑', 'Back to editor'))}</> : <><Play size={16} />{tr(t('预览讲解', 'Preview case'))}</>}
            </button>
          </div>
          {playingCase ? <div className="course-supplement-dialog studio-case-preview">
            <GalleryPlayer key={currentCase.id} diagram={currentCase} sceneRot={gallery.demo.sceneRot}
              language={language} initialAlternate={useExtra} />
          </div> : <div className="studio-case-body">{workspace}</div>}
        </SettingsDialog>
      </> : workspace}
    </div>
    {versionList && <SettingsDialog label={tr(versionsLabel)} surface="solid" onClose={() => { recovery.dismiss(); setVersionList(false); }}>
      <div className="studio-versions">
        <strong>{tr(versionsLabel)}</strong>
        <span>{tr(t('此浏览器保留最近 20 个版本。恢复后可撤销。', 'This browser keeps the last 20 versions. You can undo a restore.'))}</span>
        {recovery.versions.map(row => {
          const date = new Date(row.time);
          const stamp = new Date(row.time - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' ');
          const title = row.title[language] || row.title.zh || row.title.en || tr(t('未命名教程', 'Untitled tutorial'));
          return <button key={row.id} type="button" className="studio-button studio-version-action" onClick={async () => {
            try {
              const version = await recovery.read(row);
              if (!version || version.course !== course) throw new Error('Missing tutorial version');
              openDraft(version.json, t('已恢复本机版本', 'Local version restored'));
              const { chapterId, sectionId, sceneId, caseId, alternate, step, language } = version.selection ?? {};
              choose({ chapterId, sectionId, sceneId });
              openCase(caseId, alternate === true);
              if (step !== undefined && Number.isSafeInteger(step) && step >= -1) setTimelineStep(step);
              if (language === 'zh' || language === 'en') setLanguage(language);
              recovery.dismiss(); setVersionList(false);
            } catch { window.alert(tr(t('无法读取此版本', 'Unable to read this version'))); }
          }}>
            <strong>{title}</strong><time>{stamp}</time>
            {tr(row.manual ? t('手动保存', 'Manual') : t('自动保存', 'Auto'))}
          </button>;
        })}
        <button className="studio-button" onClick={() => { openLocalDraft(); setVersionList(false); }}>{tr(t('打开手动保存的草稿', 'Open manually saved draft'))}</button>
      </div>
    </SettingsDialog>}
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
