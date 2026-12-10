'use client';

import { memo, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowLeft, ChevronDown, Copy, Download, Eye, FileDiff, FilePlus, FolderOpen, MessageSquarePlus, Play, Plus, Redo2, Save, SkipBack, SkipForward, Undo2, Upload } from '@app-foundation/icons/lucide';
import { createPortal } from 'react-dom';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import StudioCallout from './StudioCallout';
import StudioSetupDialog from './StudioSetupDialog';
import { VisualCube } from '@/components/VisualCube';
import { tr } from '@/i18n/tr';
import { Axis } from '@cuberoot/visualcube';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import { CourseCubeProvider, FtoDiagram, FtoStatePreview, SceneAlg } from '../CourseSections';
import { courseDocumentChapters } from '../course-document-view';
import InteractiveTutorial from '../../InteractiveTutorial';
import { paintOverrides } from '../piece-focus';
import { type CalloutPosition, type StickerPaint, type Demo, type Text } from '../lesson';
import { allPieces, bilingual as t, blankDocument, makeScene, moveItem, newSection, readStudioDocument,
  sceneCheckpoint, sectionNavigationTitle, withStartingState, type StudioCourse, type CubeSnapshot, type Scene, type StudioChapter, type StudioDocument, type StudioSection, type StudioSelection } from './studio-model';
import { InlineCopy, StudioIconButton, StudioProperties } from './StudioProperties';
import { exportStudioChanges } from './studio-changes';
import { copyClipboardText } from '@/lib/clipboard';
import { persistItem } from '@/lib/safe-storage';
import { tutorialCubeConfig } from '../tutorial-cube-config';
import './studio.css';

const legacyFourDraftKey = 'cuberoot:tutorial-template:studio:v1';
const turns = ['U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'L', "L'", 'L2', 'D', "D'", 'D2', 'B', "B'", 'B2',
  'Uw', "Uw'", 'Dw', "Dw'", 'Fw', "Fw'", 'Bw', "Bw'", 'Rw', "Rw'", 'Lw', "Lw'", 'x', "x'", 'y', "y'", 'z', "z'"];
const fourByFourTurns = [...turns.slice(0, -6), '2R', "2R'", ...turns.slice(-6)];
type Level = 'chapter' | 'section' | 'scene';
type Capture = { key: string; start: string; rotation: Demo['sceneRot'] };
type History = { present: StudioDocument; past: StudioDocument[]; future: StudioDocument[] };
const startHistory = (present: StudioDocument): History => ({ present, past: [], future: [] });
const degrees = 180 / Math.PI;

const Thumb = memo(function Thumb({ course, snapshot, rotation }: { course: StudioCourse; snapshot: CubeSnapshot; rotation?: Demo['sceneRot'] }) {
  const { order, scheme, markers } = tutorialCubeConfig(course);
  if (order === null || !markers) return <FtoDiagram setup={snapshot.setup} alt="" size={96} />;
  return <VisualCube puzzleSize={order} view="iso" scheme={scheme} setup={snapshot.setup}
    viewportRotations={rotation ? [[Axis.Y, -rotation.y * degrees], [Axis.X, -rotation.x * degrees], [Axis.Z, -rotation.z * degrees]] : undefined}
    stickerColors={markers.lessonStickerColors(snapshot.setup, snapshot.focus, snapshot.stickerPaint)} local size={96} alt="" />;
}, (previous, next) => previous.course === next.course && previous.snapshot.setup === next.snapshot.setup && previous.snapshot.focus === next.snapshot.focus && previous.snapshot.stickerPaint === next.snapshot.stickerPaint && previous.rotation === next.rotation);

function LearnerPreview({ document, selection, start, course, close }: {
  document: StudioDocument; selection: StudioSelection; start: number; course: StudioCourse; close: () => void;
}) {
  const { order, puzzle, scheme, orientation } = tutorialCubeConfig(course);
  const [size, setSize] = useState<'desktop' | 'portrait' | 'landscape'>('desktop');
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const chapters = useMemo(() => courseDocumentChapters(document, { ...selection, fromScene: start }, course), [document, selection, start, course]);
  const chapterIndex = Math.max(0, chapters.findIndex(chapter => chapter.id === selection.chapterId));
  const initial = chapters[chapterIndex].sections.find(section => section.id === selection.sectionId);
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
      {mount && createPortal(<CourseCubeProvider order={order} scheme={scheme} orientation={orientation}>
        <InteractiveTutorial title={document.title} puzzle={puzzle} orientation={orientation} chapters={chapters}
          location={location} onNavigate={setLocation} catalogHref={`/tutorial/${course}`} practiceEnabled={false} compactLandscapeHeader />
      </CourseCubeProvider>, mount)}
    </div>
  </main>;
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
  const [bubbleKey, setBubbleKey] = useState('0');
  const [language, setLanguage] = useState<'zh' | 'en'>('zh');
  const [showSetupDialog, setShowSetupDialog] = useState(false);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [captured, setCaptured] = useState<string[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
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
  const scene = section?.kind === 'animation' ? section.scenes.find(item => item.id === selection.sceneId) ?? section.scenes[0] : undefined;
  const sceneIndex = scene && section ? section.scenes.indexOf(scene) : 0;
  const stageScene = scene && section?.scenes.slice(0, sceneIndex + 1).findLast(item => item.stageTitle);
  const stage = stageScene?.stageTitle;
  const checkpoint = !section ? undefined : section.kind === 'animation' ? sceneCheckpoint(section, sceneIndex)
    : { ...section.demo, rotation: section.demo.sceneRot };
  const rotation = scene?.inspection?.from ?? checkpoint?.rotation ?? HOME_SCENE_ROT;
  const selected = { chapterId: chapter?.id, sectionId: section?.id, sceneId: scene?.id };
  const cubeSetup = capture?.start ?? checkpoint?.setup ?? '';
  const canvasKey = capture?.key ?? [section?.id, scene?.id, cubeSetup].join('/');
  const cubeFocus = capture ? allPieces : checkpoint?.focus ?? allPieces;
  const paint = useMemo(() => paintOverrides(checkpoint?.stickerPaint), [checkpoint?.stickerPaint]);
  const stickeringAtStep = useMemo(() => markers?.lessonStickering(cubeSetup, cubeFocus), [cubeSetup, cubeFocus, markers]);

  function change(update: (current: StudioDocument) => StudioDocument) {
    setHistory(current => {
      const present = update(current.present);
      return present === current.present ? current : { present, past: [...current.past.slice(-49), current.present], future: [] };
    });
    setStatus(undefined);
  }
  function editChapter(update: (item: StudioChapter) => StudioChapter) {
    if (chapter) change(current => ({ ...current, chapters: current.chapters.map(item => item.id === chapter.id ? update(item) : item) }));
  }
  function editSection(update: (item: StudioSection) => StudioSection) {
    if (section) editChapter(current => ({ ...current, sections: current.sections.map(item => item.id === section.id ? update(item) : item) }));
  }
  function editScene(update: (item: Scene) => Scene, id = scene?.id) {
    if (id) editSection(current => ({ ...current, scenes: current.scenes.map(item => item.id === id ? update(item) : item) }));
  }
  function choose(next: StudioSelection) { setBubbleKey('0'); setCapture(null); setCaptured([]); select(next); }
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
    if (level === 'section') editChapter(current => ({ ...current, sections: current.sections.filter(item => item.id !== section?.id) }));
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
    if (capture && scene) editScene(item => ({ ...item, moves: captured.join(' ') }));
    setCapture(null); setCaptured([]);
  }
  function applyStartingState(setup: string, stickerPaint: StickerPaint | undefined) {
    if (!checkpoint || !markers) return;
    const focus = markers.relocateFocus(checkpoint.focus, checkpoint.setup, setup);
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

  const canPreview = document.chapters.some(item => item.sections.length);
  if (preview !== null && canPreview) return <LearnerPreview document={document} selection={selected} start={preview} course={course} close={() => setPreview(null)} />;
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
  const bubbles = [
    ...(scene?.beforeTurnCallouts ?? []).map((cue, index) => ({
      key: String(index), cue, label: tr(t('开场气泡', 'Opening callout')) + ' ' + (index + 1),
    })),
    ...(scene?.callout ? [{ key: 'move', cue: scene.callout, label: tr(t('动作提示气泡', 'Move callout')) }] : []),
    ...(scene?.centerPreview ? [{ key: 'result', cue: scene.centerPreview.result, label: tr(t('切换后的气泡', 'Callout after the change')) }] : []),
  ];
  const activeBubble = markers && (bubbles.find(bubble => bubble.key === bubbleKey) ?? bubbles[0]);
  const targetStickers = activeBubble && ('targetPieceSlots' in activeBubble.cue
    ? [...(markers?.focusedStickers(cubeSetup, { at: activeBubble.cue.targetPieceSlots }) ?? [])] : activeBubble.cue.targetStickers);
  function editCallout(delta: { message?: Text; position?: CalloutPosition }) {
    if (!activeBubble) return;
    const key = activeBubble.key;
    editScene(shot => {
      if (key === 'move' && shot.callout) return { ...shot, callout: { ...shot.callout, ...delta } };
      if (key === 'result' && shot.centerPreview) {
        return { ...shot, centerPreview: { ...shot.centerPreview, result: { ...shot.centerPreview.result, ...delta } } };
      }
      return { ...shot, beforeTurnCallouts: shot.beforeTurnCallouts?.map((cue, index) => String(index) === key ? { ...cue, ...delta } : cue) };
    });
  }
  const caption = stage?.summary ?? scene?.note ?? section?.demo.intro;
  const canvasTitle = stage?.label ?? scene?.title ?? section?.demo.title;
  return <main className="tutorial-studio">
    <header className="studio-header">
      <StudioIconButton onClick={onExit} label={isTemplate ? t('返回模板', 'Back to template') : t('返回教程', 'Back to tutorial')}><ArrowLeft size={19} /></StudioIconButton>
      <strong className="studio-brand">{tr(isTemplate ? t('模板编辑器', 'Template editor') : t('教程编辑器', 'Tutorial editor'))}</strong>
      <InlineCopy label={t('课程名称', 'Course name')} value={document.title} language={language}
        onChange={title => change(current => ({ ...current, title }))} />
      <div className="studio-header-actions">
        {status && <span className="studio-status" role="status">{tr(status)}</span>}
        <button className="studio-button" disabled={!canPreview} onClick={() => setPreview(0)}><Eye size={16} />{tr(t('预览', 'Preview'))}</button>
        <button className="studio-button studio-primary" onClick={save}><Save size={16} />{tr(t('保存草稿', 'Save draft'))}</button>
      </div>
    </header>
    <div className="studio-toolbar" role="toolbar" aria-label={tr(t('编辑工具', 'Editing tools'))}>
      <button className="studio-button studio-add" onClick={() => addScene()} disabled={section?.kind !== 'animation'}><Plus size={17} />{tr(t('新增镜头', 'Add scene'))}</button>
      <StudioIconButton onClick={() => addScene(true)} disabled={!scene} label={t('复制镜头', 'Duplicate scene')}><Copy size={17} /></StudioIconButton>
      <StudioIconButton label={t('新增气泡', 'Add callout')} disabled={!scene || !markers}
        onClick={() => {
          setBubbleKey(String(scene?.beforeTurnCallouts?.length ?? 0));
          editScene(item => ({ ...item, beforeTurnCallouts: [...item.beforeTurnCallouts ?? [], { message: t('新气泡', 'New callout'), targetStickers: [] }] }));
        }}>
        <MessageSquarePlus size={17} /></StudioIconButton>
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
          <button className="studio-outline-chapter" aria-expanded={chapter?.id === item.id}
            onClick={() => choose({ chapterId: item.id })}><ChevronDown size={15} />{tr(item.title)}</button>
          {chapter?.id === item.id && item.sections.map((part, partIndex) => <div key={part.id} {...layer('section', part.id, partIndex)}>
            <button className="studio-outline-section" aria-expanded={part.kind === 'animation' ? section?.id === part.id : undefined}
              onClick={() => choose({ chapterId: item.id, sectionId: part.id })}>
              {part.kind === 'animation' && <ChevronDown size={14} />}{tr(sectionNavigationTitle(part))}</button>
            {section?.id === part.id && part.kind === 'animation' && part.scenes.map((shot, index) => {
              const group = part.scenes.slice(0, index + 1).findLast(candidate => candidate.stageTitle);
              const showScene = group?.id === stageScene?.id;
              const showOpening = !group && index === 0 && part.scenes.some(candidate => candidate.stageTitle);
              const stageLabel = shot.stageTitle?.label ?? (showOpening ? t('开场', 'Opening') : undefined);
              if (!showScene && !stageLabel) return null;
              const state = sceneCheckpoint(part, index);
              return <div key={shot.id}>
                {stageLabel && <button className="studio-stage-label" aria-expanded={showScene}
                  onClick={() => selectScene(index)}>{tr(stageLabel)}</button>}
                {showScene && <button className="studio-scene" aria-current={scene?.id === shot.id || undefined}
                {...layer('scene', shot.id, index)} onClick={() => choose({ chapterId: item.id, sectionId: part.id, sceneId: shot.id })}>
                  <span className="studio-thumb"><Thumb course={course} snapshot={state} rotation={shot.inspection?.from ?? state.rotation} /></span>
                  <span>{tr(shot.name ?? shot.title)}</span>
                </button>}
              </div>;
            })}
          </div>)}
          {chapter?.id === item.id && <button className="studio-outline-add" onClick={addSection}><Plus size={15} />{tr(t('新增小节', 'Add section'))}</button>}
        </div>)}
        <button className="studio-outline-add" onClick={addChapter}><Plus size={15} />{tr(t('新增章节', 'Add chapter'))}</button>
        <button className="studio-outline-add" onClick={() => { change(() => source); choose(initialSelection); }}>{tr(isTemplate ? t('载入模板原始内容', 'Load original template') : t('载入教程原始内容', 'Load original tutorial'))}</button>
      </nav>
      <section className="studio-workspace" aria-label={tr(t('编辑画布', 'Editing canvas'))}>
        <div className="studio-switch studio-language" aria-label={tr(t('文案语言', 'Copy language'))}>
          {activeBubble && bubbles.length > 1 && <select className="studio-button studio-bubble-select" aria-label={tr(t('选择画布上的气泡', 'Choose callout on canvas'))}
            value={activeBubble.key} onChange={event => setBubbleKey(event.target.value)}>
            {bubbles.map(bubble => <option key={bubble.key} value={bubble.key}>{bubble.label}</option>)}
          </select>}
          <button className="studio-button" aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>中文</button>
          <button className="studio-button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        {!section ? <div className="studio-empty">
          <h2>{tr(chapter ? t('添加第一个小节', 'Add your first section') : t('从一个章节开始', 'Start with a chapter'))}</h2>
          <button className="studio-button studio-primary" onClick={chapter ? addSection : addChapter}><Plus size={16} />
            {tr(chapter ? t('新增小节', 'Add section') : t('新增章节', 'Add chapter'))}</button>
        </div> : section.kind === 'comparison' || section.kind === 'cards' || section.kind === 'reading' ? <div className="studio-paper studio-overview-paper">
          <InlineCopy title label={t('小节标题', 'Section title')} value={section.demo.title} language={language}
            onChange={title => editSection(item => ({ ...item, demo: { ...item.demo, title } }))} />
          {section.kind !== 'reading' && <div className="studio-overview-states">
            {section.kind === 'comparison' ? puzzle === 'fto'
              ? <><FtoStatePreview snapshot={section.demo} /><FtoStatePreview snapshot={section.after} /></>
              : <><Thumb course={course} snapshot={section.demo} /><Thumb course={course} snapshot={section.after} /></>
              : section.cards.map(card => <div className="studio-overview-card" key={card.id}><Thumb course={course} snapshot={card} /><span>{tr(card.title)}</span></div>)}
          </div>}
          <InlineCopy multiline label={t('概览说明', 'Overview copy')} value={section.demo.intro} language={language}
            onChange={intro => editSection(item => ({ ...item, demo: { ...item.demo, intro } }))} />
        </div> : <div className="studio-paper">
          <div className="studio-cube" ref={cubePane}>
            <AlgPlayer key={canvasKey}
              ref={player} puzzle={puzzle} set="" orientation={orientation} fillPane
              setup={cubeSetup} alg="" sceneRot={capture?.rotation ?? (markers ? rotation : checkpoint?.rotation)}
              controlMode="none" interactionMode={capture ? 'turn' : 'view'} showHands={false}
              onUserMove={move => { if (capture) setCaptured(current => [...current, move]); }}
              stickeringAtStep={stickeringAtStep} stickerColorOverrides={paint} ftoPieceFocus={scene?.ftoPieceFocus} ftoFocusStickers={scene?.ftoFocusStickers ?? section.demo.ftoFocusStickers}
              onReady={() => setReadyCanvas(canvasKey)}
              stageOverlay={!capture && readyCanvas === canvasKey && activeBubble && targetStickers && <StudioCallout key={scene?.id + ':' + activeBubble.key}
                player={player} paneRef={cubePane} targetStickers={targetStickers} message={activeBubble.cue.message} position={activeBubble.cue.position} language={language}
                onMessage={message => editCallout({ message })} onPosition={position => editCallout({ position })} />} />
          </div>
          <div className="studio-caption">
            {canvasTitle && <InlineCopy title label={t('画布标题', 'Canvas title')} value={canvasTitle} language={language}
              onChange={title => scene
                ? editScene(shot => shot.stageTitle ? { ...shot, stageTitle: { ...shot.stageTitle, label: title } } : { ...shot, title }, stageScene?.id)
                : editSection(item => ({ ...item, demo: { ...item.demo, title } }))} />}
            {scene && (section.captionMode !== 'narration' || scene.showAlg) && <SceneAlg moves={scene.moves} />}
            {caption && <InlineCopy multiline label={t('画布说明', 'Canvas copy')} value={caption} language={language}
              onChange={note => scene
                ? editScene(shot => shot.stageTitle?.summary ? { ...shot, stageTitle: { ...shot.stageTitle, summary: note } } : { ...shot, note }, stage?.summary ? stageScene?.id : scene.id)
                : editSection(item => ({ ...item, demo: { ...item.demo, intro: note } }))} />}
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
        {section && <div className="studio-playbar">
          {scene && <><div className="studio-switch">
            <StudioIconButton className="studio-button studio-add" onClick={() => setPreview(0)} label={t('从本节起点播放', 'Play from the section start')}><Play size={15} /></StudioIconButton>
            <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex - 1)} disabled={sceneIndex === 0}
              label={t('上一个镜头', 'Previous scene')}><SkipBack size={15} /></StudioIconButton>
            <StudioIconButton className="studio-button" onClick={() => selectScene(sceneIndex + 1)} disabled={sceneIndex === section.scenes.length - 1}
              label={t('下一个镜头', 'Next scene')}><SkipForward size={15} /></StudioIconButton>
          </div>
          <input className="studio-scrub" type="range" min={0} max={Math.max(0, section.scenes.length - 1)}
            value={sceneIndex} disabled={section.scenes.length < 2} aria-label={tr(t('选择镜头', 'Select scene'))}
            onChange={event => selectScene(Number(event.target.value))} /></>}
          <button className="studio-button" onClick={() => setPreview(sceneIndex)}><Eye size={16} />{tr(t('从此镜头预览', 'Preview from here'))}</button>
        </div>}
      </section>
      <aside className="studio-inspector" aria-label={tr(t('镜头属性', 'Scene properties'))}>
        <StudioProperties isFto={puzzle === 'fto'} chapter={chapter} section={section} scene={scene} language={language}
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
    {showSetupDialog && checkpoint && markers && <StudioSetupDialog setup={checkpoint.setup} focus={checkpoint.focus} paint={checkpoint.stickerPaint}
      rotation={rotation} orientation={orientation} puzzle={puzzle} moves={moveKeys} getStickering={markers.lessonStickering} relocateFocus={markers.relocateFocus}
      onApply={applyStartingState} onClose={() => setShowSetupDialog(false)} />}
  </main>;
}
