'use client';

import MoreToggle from '@/components/MoreToggle';
import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Box, Camera, CircleDot, Plus, Trash2 } from '@app-foundation/icons/lucide';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import BoolToggle from '@/components/BoolToggle';
import { tr } from '@/i18n/tr';
import { Tooltip } from '@/components/Tooltip';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import type { CubeFace } from '@/lib/cube-colors';
import { algOf, type Demo, type Phase, type PieceFocus, type Supplement, type Text } from '../lesson';
import { allPieces, bilingual as t, dialogParent, makeScene, moveItem, newDiagram, sectionOptions, type ComparisonDiagram, normalizeFtoMoves, normalizeMoves, sectionNavigationTitle, validSectionHref, ftoStickerPattern, type CubeSnapshot, type OverviewCard, type Scene, type StudioChapter, type StudioSection } from './studio-model';

type Language = 'zh' | 'en';
type Level = 'chapter' | 'section' | 'scene';

export function InlineCopy({ label, value, language, onChange, multiline, title }: {
  label: Text; value: Text; language: Language; onChange: (text: Text) => void; multiline?: boolean; title?: boolean;
}) {
  const props = {
    'aria-label': tr(label),
    className: title ? 'studio-inline studio-inline-title' : 'studio-inline',
    key: language,
    value: value[language],
    lang: language === 'zh' ? 'zh-Hans' : 'en',
    placeholder: tr(label),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (value[language] !== event.target.value) onChange({ ...value, [language]: event.target.value });
    },
  };
  const { key, ...field } = props;
  return multiline ? <textarea key={key} {...field} rows={2} /> : <input key={key} {...field} type="text" />;
}

function Field({ label, children }: { label: Text; children: ReactNode }) {
  return <label className="studio-field"><span>{tr(label)}</span>{children}</label>;
}
function TextField({ label, value, language, onChange, multiline }: {
  label: Text; value: Text; language: Language; onChange: (text: Text) => void; multiline?: boolean;
}) {
  return <Field label={label}><InlineCopy label={label} value={value} language={language} onChange={onChange} multiline={multiline} /></Field>;
}
function Toggle({ label, checked, onChange }: { label: Text; checked: boolean; onChange: (checked: boolean) => void }) {
  return <BoolToggle className="studio-check" label={tr(label)} value={checked} onChange={onChange} />;
}

export function AlgField({ label, value, grouped, normalize = normalizeMoves, onChange, autoFocus, onFocus }: {
  autoFocus?: boolean; onFocus?: () => void;
  label: Text; value: string; grouped?: boolean; normalize?: typeof normalizeMoves; onChange: (value: string | string[]) => void;
}) {
  const id = useId();
  const input = useRef<AlgInputHandle>(null);
  const [invalid, setInvalid] = useState(false);
  // Do not remount the input on every keystroke. The author may be in the
  // middle of a prime or a new group while the timeline already has valid moves.
  const focused = useRef(false);
  const focusOnMount = useRef(autoFocus);
  useLayoutEffect(() => { if (focusOnMount.current) input.current?.focus(); }, []);
  useLayoutEffect(() => {
    if (focused.current) return;
    if (input.current?.getText() !== value) input.current?.setText(value);
    setInvalid(false);
  }, [value]);
  function update(text: string) {
    const moves = grouped ? text.split(/\r?\n/).filter(line => line.trim()).map(normalize) : [normalize(text)];
    const invalid = moves.some(move => move === undefined);
    setInvalid(invalid);
    if (invalid || moves.join('\n') === value) return;
    onChange(grouped ? moves as string[] : moves[0] ?? '');
  }
  function revert() {
    input.current?.setText(value);
    setInvalid(false);
    input.current?.focus();
  }
  return <div className="studio-field studio-alg-field" onKeyDown={event => {
    if (invalid && event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      revert();
    }
  }}>
    <label htmlFor={id}>{tr(label)}</label>
    <AlgInput id={id} ref={input} className="studio-input" initialText={value} rows={grouped ? 3 : 2}
      autoResize={false} autoSpace={false} inputMode="text" ariaInvalid={invalid}
      onFocus={() => { focused.current = true; onFocus?.(); }}
      onChange={update}
      onBlur={() => {
        focused.current = false;
        if (!invalid && input.current?.getText() !== value) input.current?.setText(value);
      }} />
    {invalid && <small role="alert">
      {tr(t('公式未应用。请检查动作，用空格隔开，如 R U2。', 'Changes not applied. Check the moves and separate them with spaces, e.g. R U2.'))}
      <button type="button" className="studio-revert-alg" onClick={revert}>{tr(t('恢复有效公式', 'Restore last valid moves'))}</button>
    </small>}
  </div>;
}

function ListField({ label, values, pattern, onChange }: {
  label: Text; values: readonly string[] | undefined; pattern: RegExp; onChange: (values: string[]) => void;
}) {
  const [invalid, setInvalid] = useState(false);
  const joined = values?.join(' ') ?? '';
  return <Field label={label}>
    <input key={joined} className="studio-input" defaultValue={joined} aria-invalid={invalid || undefined} onBlur={event => {
      const next = event.target.value.trim().split(/[\s,]+/).filter(Boolean);
      const valid = next.every(value => pattern.test(value));
      setInvalid(!valid);
      if (valid && next.join(' ') !== joined) onChange(next);
    }} />
    {invalid && <small role="alert">{tr(t('请检查输入格式', 'Check the input format'))}</small>}
  </Field>;
}
function FtoFocusField({ value, onChange }: {
  value: CubeSnapshot['ftoFocusStickers'];
  onChange: (value: CubeSnapshot['ftoFocusStickers']) => void;
}) {
  return <ListField label={t('保留原色的块（按复原状态下的格号选取，如 b3、i2）', 'Pieces kept in color (solved sticker IDs, e.g. b3 i2)')}
    values={value} pattern={ftoStickerPattern}
    onChange={values => onChange(values.length ? values as CubeSnapshot['ftoFocusStickers'] : undefined)} />;
}

const slotPattern = /^[URFDLB](?:[0-9]|1[0-5])$/;
const colorPattern = /^[wygrbo]{1,3}$/;
function FocusFields({ focus, update }: { focus: PieceFocus; update: (focus: PieceFocus) => void }) {
  return <>
    {([['centers', '中心块', 'Centers'], ['wings', '棱块', 'Wings'], ['corners', '角块', 'Corners']] as const)
      .map(([key, zh, en]) => <div key={key}>
        <Toggle label={t('全部' + zh + '着色', 'Color all ' + en.toLowerCase())} checked={focus[key] === 'all'}
          onChange={checked => update({ ...focus, [key]: checked ? 'all' : [] })} />
        {focus[key] !== 'all' && <ListField label={t(zh + '颜色', en + ' colors')} values={focus[key]} pattern={colorPattern}
          onChange={next => update({ ...focus, [key]: next })} />}
      </div>)}
    <ListField label={t('按当前位置着色（如 U5 F10）', 'Color current positions (e.g. U5 F10)')}
      values={focus.at} pattern={slotPattern} onChange={at => update({ ...focus, at })} />
    <Toggle label={t('保留已配对棱的颜色', 'Keep paired wings colored')} checked={focus.pairedWingsFrom !== undefined}
      onChange={checked => update({ ...focus, pairedWingsFrom: checked ? '' : undefined })} />
    {focus.pairedWingsFrom !== undefined && <AlgField label={t('已配棱的检查状态', 'Paired-wing checkpoint')}
      value={focus.pairedWingsFrom} onChange={value => update({ ...focus, pairedWingsFrom: String(value) })} />}
  </>;
}

function ViewFields({ value, update }: { value: NonNullable<Demo['sceneRot']>; update: (view: NonNullable<Demo['sceneRot']>) => void }) {
  return <div className="studio-axis">
    {(['x', 'y', 'z'] as const).map(axis => <Field key={axis} label={t(axis.toUpperCase() + ' 角度', axis.toUpperCase() + ' angle')}>
      <input type="number" className="studio-input" key={value[axis]} step={1} defaultValue={Math.round(value[axis] * 180 / Math.PI)}
        onBlur={event => {
          const next = Number(event.target.value) * Math.PI / 180;
          if (event.target.value !== '' && Number.isFinite(next) && Number(event.target.value) !== Math.round(value[axis] * 180 / Math.PI)) update({ ...value, [axis]: next });
        }} />
    </Field>)}
  </div>;
}

type Cue = NonNullable<Phase['beforeTurnCallouts']>[number];
const newCue = () => ({ message: t('新气泡', 'New callout'), targetStickers: [] });
function CueFields({ cue, language, update, slots }: { cue: Cue; language: Language; update: (cue: Cue) => void; slots?: boolean }) {
  const currentSlots = 'targetPieceSlots' in cue;
  return <>
    <TextField label={t('气泡文案', 'Callout copy')} value={cue.message} language={language}
      multiline onChange={message => update({ ...cue, message })} />
    {slots && <Toggle label={t('按当前格子定位', 'Anchor to current slots')} checked={currentSlots}
      onChange={checked => update(checked ? { message: cue.message, position: cue.position, targetPieceSlots: [] } : { message: cue.message, position: cue.position, targetStickers: [] })} />}
    {cue.position && <button type="button" className="studio-button" onClick={() => update({ ...cue, position: undefined })}>
      {tr(t('恢复自动定位', 'Restore automatic placement'))}
    </button>}
    <ListField label={currentSlots ? t('当前格子（如 F10）', 'Current slots (e.g. F10)') : t('复原状态下的格号（如 D9，留空则居中）', 'Sticker IDs (e.g. D9, empty for center)')}
      values={currentSlots ? cue.targetPieceSlots : cue.targetStickers} pattern={slotPattern}
      onChange={positions => update(currentSlots ? { ...cue, targetPieceSlots: positions } : { ...cue, targetStickers: positions })} />
  </>;
}

function SupplementFields({ value, language, update }: {
  value?: Supplement; language: Language; update: (value?: Supplement) => void;
}) {
  const count = value?.moves.trim().split(/\s+/).filter(Boolean).length ?? 0;
  const pause = value?.pause;
  return <details className="studio-details studio-inspector-group">
    <MoreToggle as="summary">{tr(t('补充演示', 'Supplementary demo'))}</MoreToggle>
    <Toggle label={t('在说明下方显示演示按钮', 'Show a demo button below the caption')} checked={!!value}
      onChange={checked => update(checked ? { label: t('查看补充演示', 'Watch supplementary demo'), moves: '', note: t('', '') } : undefined)} />
    {value && <>
      <TextField label={t('按钮文字', 'Button label')} value={value.label} language={language}
        onChange={label => update({ ...value, label })} />
      <AlgField label={t('从本镜头起始状态播放', 'Moves from the start of this scene')} value={value.moves}
        onChange={input => {
          const moves = algOf(input);
          const last = moves.trim().split(/\s+/).filter(Boolean).length - 1;
          update({ ...value, moves, pause: pause && last > 0 ? { ...pause, afterMove: Math.min(last, pause.afterMove) } : undefined });
        }} />
      <TextField label={t('演示说明', 'Demo caption')} value={value.note} language={language} multiline
        onChange={note => update({ ...value, note })} />
      {count > 1 && <Toggle label={t('中途停顿并显示气泡', 'Pause for a callout')} checked={!!pause}
        onChange={checked => update({ ...value, pause: checked ? { afterMove: count - 1, durationMs: 4000, ...newCue() } : undefined })} />}
      {pause && <>
        <Field label={t('第几步后停顿', 'Pause after move')}>
          <input className="studio-input" type="number" min={1} max={count - 1} value={pause.afterMove}
            onChange={event => update({ ...value, pause: { ...pause, afterMove: Math.max(1, Math.min(count - 1, Math.round(Number(event.target.value)))) } })} />
        </Field>
        <Field label={t('停顿时长（秒）', 'Pause duration (seconds)')}>
          <input className="studio-input" type="number" min={0.1} max={60} step={0.1} key={pause.durationMs} defaultValue={pause.durationMs / 1000}
            onBlur={event => {
              const durationMs = Math.round(Number(event.target.value) * 1000);
              if (durationMs >= 100 && durationMs <= 60000) update({ ...value, pause: { ...pause, durationMs } });
              else event.target.value = String(pause.durationMs / 1000);
            }} />
        </Field>
        <TextField label={t('气泡文案', 'Callout copy')} value={pause.message} language={language} multiline
          onChange={message => update({ ...value, pause: { ...pause, message } })} />
        <ListField label={t('气泡指向的格号（复原状态）', 'Callout targets (solved sticker IDs)')} values={pause.targetStickers} pattern={slotPattern}
          onChange={targetStickers => update({ ...value, pause: { ...pause, targetStickers } })} />
      </>}
    </>}
  </details>;
}

export function StudioIconButton({ label, className = 'studio-icon-button', disabled, onClick, children, ...events }: {
  label: Text; className?: string; disabled?: boolean; children: ReactNode;
} & Pick<ComponentProps<'button'>, 'onClick' | 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onLostPointerCapture' | 'onKeyDown'>) {
  const text = tr(label);
  return <Tooltip content={text}>{trigger =>
    <button {...trigger} {...events} type="button" className={className} aria-label={text} aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}>{children}</button>
  }</Tooltip>;
}

function OrderActions({ level, arrange, remove }: {
  level: Level; arrange: (level: Level, direction: number) => void; remove: (level: Level) => void;
}) {
  const subject = { chapter: t('章节', 'chapter'), section: t('小节', 'section'), scene: t('镜头', 'scene') }[level];
  return <div className="studio-switch">
    <StudioIconButton className="studio-icon-button" label={t('上移' + subject.zh, 'Move ' + subject.en + ' up')}
      onClick={() => arrange(level, -1)}><ArrowUp size={16} /></StudioIconButton>
    <StudioIconButton className="studio-icon-button" label={t('下移' + subject.zh, 'Move ' + subject.en + ' down')}
      onClick={() => arrange(level, 1)}><ArrowDown size={16} /></StudioIconButton>
    <StudioIconButton className="studio-icon-button studio-delete" label={t('删除' + subject.zh, 'Delete ' + subject.en)}
      onClick={() => remove(level)}><Trash2 size={15} /></StudioIconButton>
  </div>;
}

export function StudioProperties({ chapter, section, scene, language, editChapter, editSection, editScene, arrange, remove,
  diagramOrder, onEditDiagram, onEditCase, chapterChoices, effectiveSetup, onCapture, onSaveView, captureActive, isFto }: {
  isFto: boolean;
  diagramOrder: 3 | 4;
  onEditDiagram: (id: string) => void;
  onEditCase: (id: string) => void;
  chapter?: StudioChapter;
  section?: StudioSection;
  scene?: Scene;
  language: Language;
  editChapter: (update: (item: StudioChapter) => StudioChapter) => void;
  editSection: (update: (item: StudioSection) => StudioSection) => void;
  editScene: (update: (item: Scene) => Scene) => void;
  arrange: (level: Level, direction: number) => void;
  remove: (level: Level) => void;
  chapterChoices: StudioChapter[];
  effectiveSetup: string;
  onCapture: (mode: 'setup' | 'moves') => void;
  onSaveView: (use: 'opening' | 'inspection' | 'ending') => void;
  captureActive: boolean;
}) {
  const [diagramId, selectDiagram] = useState<string>();
  const activeDiagram = section?.diagrams?.find(item => item.id === diagramId) ?? section?.diagrams?.[0];
  const action = { arrange, remove };
  const normalize = isFto ? normalizeFtoMoves : normalizeMoves;
  const setDemo = (delta: Partial<StudioSection['demo']>) => editSection(item => ({ ...item, demo: { ...item.demo, ...delta } }));
  const setScene = (delta: Partial<Scene>) => editScene(item => ({ ...item, ...delta }));
  const setStage = (delta: Partial<NonNullable<Scene['stageTitle']>>) => editScene(item => item.stageTitle
    ? { ...item, stageTitle: { ...item.stageTitle, ...delta } } : item);
  const changeCard = (id: string, data: Partial<OverviewCard>) => editSection(item => ({ ...item, cards: item.cards.map(card => card.id === id ? { ...card, ...data } : card) }));
  const setCue = (index: number, cue: Cue) => editScene(item => ({ ...item, beforeTurnCallouts: item.beforeTurnCallouts?.map((value, i) => i === index ? cue : value) }));
  const updateDiagrams = (update: (items: ComparisonDiagram[]) => ComparisonDiagram[]) =>
    editSection(item => ({ ...item, diagrams: update(item.diagrams ?? []) }));
  const moveDiagram = (id: string, to: number) => updateDiagrams(list =>
    moveItem(list, id, to).map((entry, i) => ({ ...entry, groupStart: list[i].groupStart })));
  const cubeOnCanvas = Boolean(section && (section.kind === 'animation' || section.kind === 'observation'));
  return <>
    <h2>{tr(scene ? t('镜头属性', 'Scene properties') : t('小节属性', 'Section properties'))}</h2>
    {scene && <div className="studio-selected-field">
      <InlineCopy label={t('镜头名称', 'Scene name')} value={scene.name ?? scene.title} language={language} onChange={name => setScene({ name })} />
    </div>}
    {scene && <Field label={t('镜头起点', 'Scene start')}>
      <select className="studio-input" value={scene.setup === undefined ? 'continue' : 'cut'}
        onChange={event => setScene({ setup: event.target.value === 'cut' ? effectiveSetup : undefined })}>
        <option value="continue">{tr(t('接上一镜', 'Continue from previous scene'))}</option>
        <option value="cut">{tr(t('独立状态', 'Independent state'))}</option>
      </select>
    </Field>}
    {cubeOnCanvas && <section className="studio-inspector-group">
      <h3>{tr(t('魔方状态', 'Cube state'))}</h3>
      {!isFto && <button className="studio-button studio-block-button" disabled={captureActive} onClick={() => onCapture('setup')}>
        <Box size={16} />{tr(t('编辑起始状态', 'Edit starting state'))}</button>}
      {scene && !isFto && <button className="studio-button studio-block-button" disabled={captureActive} onClick={() => onCapture('moves')}>
        <CircleDot size={16} />{tr(t('录制动作', 'Record moves'))}</button>}
      <details className="studio-details">
        <MoreToggle as="summary">{tr(t('状态记号与动作', 'State notation and moves'))}</MoreToggle>
        {(isFto || !scene || scene.setup !== undefined) && <AlgField normalize={normalize} label={t('起始状态', 'Opening state')}
          value={scene?.setup ?? section?.demo.setup ?? ''}
          onChange={value => scene && (!isFto || scene.setup !== undefined) ? setScene({ setup: String(value) }) : setDemo({ setup: String(value) })} />}
        {scene && isFto && <Field label={t('突出显示的块', 'Highlighted pieces')}>
          <select className="studio-input" value={scene.ftoPieceFocus ?? ''}
            onChange={event => setScene({ ftoPieceFocus: (event.target.value || undefined) as Scene['ftoPieceFocus'] })}>
            <option value="">{tr(t('全部', 'All pieces'))}</option>
            <option value="corners">{tr(t('角块', 'Corners'))}</option>
            <option value="edges">{tr(t('棱块', 'Edges'))}</option>
            <option value="centers">{tr(t('三角块', 'Triangles'))}</option>
          </select>
        </Field>}
        {isFto && !scene?.ftoPieceFocus && <FtoFocusField value={scene ? scene.ftoFocusStickers : section?.demo.ftoFocusStickers}
          onChange={ftoFocusStickers => scene ? setScene({ ftoFocusStickers }) : setDemo({ ftoFocusStickers })} />}
        {scene && <>
          <Toggle label={t('显示公式', 'Show algorithm')} checked={!!scene.showAlg} onChange={showAlg => setScene({ showAlg })} />
          <Toggle label={t('分组显示（每行一组）', 'Group moves (one group per line)')} checked={typeof scene.moves !== 'string'}
            onChange={checked => setScene({ moves: checked ? [algOf(scene.moves)] : algOf(scene.moves) })} />
          <AlgField normalize={normalize} label={t('动作', 'Moves')} grouped={typeof scene.moves !== 'string'}
            value={typeof scene.moves === 'string' ? scene.moves : scene.moves.join('\n')} onChange={moves => setScene({ moves })} />
        </>}
      </details>
    </section>}
    {cubeOnCanvas && <section className="studio-inspector-group">
      <h3>{tr(t('观察视角', 'Camera view'))}</h3>
      <button className="studio-button studio-block-button" onClick={() => onSaveView(scene?.inspection ? 'inspection' : 'opening')}>
        <Camera size={16} />{tr(t('保存当前视角', 'Save current view'))}</button>
      <details className="studio-details">
        <MoreToggle as="summary">{tr(t('视角与转场', 'Camera and transition'))}</MoreToggle>
        <ViewFields value={(isFto ? section?.demo.sceneRot : scene?.sceneRotBeforeTurn ?? section?.demo.sceneRot) ?? HOME_SCENE_ROT} update={sceneRot => scene && !isFto ? setScene({ sceneRotBeforeTurn: sceneRot }) : setDemo({ sceneRot })} />
        {scene && !isFto && <>
          <Toggle label={t('先转体观察再播放', 'Inspect before playing')} checked={!!scene.inspection}
            onChange={checked => setScene({ inspection: checked ? { from: { ...HOME_SCENE_ROT, x: -Math.PI / 5 }, note: t('', '') } : undefined })} />
          {scene.inspection && <>
            <ViewFields value={scene.inspection.from} update={from => setScene({ inspection: { ...scene.inspection!, from } })} />
            <TextField label={t('观察说明', 'Inspection note')} value={scene.inspection.note} language={language}
              onChange={note => setScene({ inspection: { ...scene.inspection!, note } })} />
          </>}
          <Toggle label={t('动作结束时切换视角', 'Change the view after the moves')} checked={!!scene.sceneRotAfterTurn}
            onChange={checked => setScene({ sceneRotAfterTurn: checked ? HOME_SCENE_ROT : undefined })} />
          {scene.sceneRotAfterTurn && <>
            <ViewFields value={scene.sceneRotAfterTurn} update={sceneRotAfterTurn => setScene({ sceneRotAfterTurn })} />
            <button className="studio-button" onClick={() => onSaveView('ending')}>{tr(t('用当前视角作为结束视角', 'Use current view at the end'))}</button>
          </>}
        </>}
      </details>
    </section>}
    {scene && !isFto && <SupplementFields value={scene.supplement} language={language} update={supplement => setScene({ supplement })} />}
    {scene && <details className="studio-details studio-inspector-group">
      <MoreToggle as="summary">{tr(t('说明、阶段标题与气泡', 'Copy, stage titles, and callouts'))}</MoreToggle>
      <TextField label={t('镜头说明', 'Scene copy')} value={scene.note} language={language} multiline onChange={note => setScene({ note })} />
      <Toggle label={t('用此镜头开始新阶段', 'Start a new stage here')} checked={!!scene.stageTitle}
        onChange={checked => setScene({ stageTitle: checked ? { label: scene.title } : undefined })} />
      {scene.stageTitle && <>
        <TextField label={t('阶段标题', 'Stage title')} value={scene.stageTitle.label} language={language} onChange={label => setStage({ label })} />
        <Toggle label={t('在魔方画面显示阶段标题', 'Show the stage title on the cube canvas')}
          checked={scene.stageTitle.showOnCube !== false}
          onChange={checked => setStage({ showOnCube: checked ? undefined : false })} />
        <Toggle label={t('使用固定阶段说明', 'Use a fixed stage summary')} checked={!!scene.stageTitle.summary}
          onChange={checked => setStage({ summary: checked ? scene.note : undefined })} />
        {scene.stageTitle.summary && <TextField label={t('固定阶段说明', 'Fixed stage summary')}
          value={scene.stageTitle.summary} language={language} multiline onChange={summary => setStage({ summary })} />}
        {!isFto && <><ListField label={t('标题色块（填两个面字母，如 U B）', 'Title swatches (two face letters, e.g. U B)')}
          values={scene.stageTitle.colors} pattern={/^[URFDLB]$/}
          onChange={values => setStage({ colors: values.length === 2 ? values as [CubeFace, CubeFace] : undefined })} />
        <ListField label={t('标题消失后淡入的中心颜色', 'Center colors revealed after the title')}
          values={scene.stageTitle.revealCenters} pattern={colorPattern} onChange={revealCenters => setStage({ revealCenters })} /></>}
      </>}
      {!isFto && <>{scene.beforeTurnCallouts?.map((cue, index) => <div className="studio-cue" key={index}>
        <h4>{tr(t('开场气泡', 'Opening callout'))} {index + 1}</h4>
        <CueFields cue={cue} slots language={language} update={value => setCue(index, value)} />
        <button className="studio-button" onClick={() => setScene({ beforeTurnCallouts: scene.beforeTurnCallouts?.filter((_, i) => i !== index) })}>
          {tr(t('删除气泡', 'Remove callout'))}</button>
      </div>)}
      <button className="studio-button" onClick={() => setScene({ beforeTurnCallouts: [...scene.beforeTurnCallouts ?? [], newCue()] })}>
        <Plus size={15} />{tr(t('新增开场气泡', 'Add opening callout'))}</button>
      <Toggle label={t('添加动作提示气泡', 'Add a move callout')} checked={!!scene.callout}
        onChange={checked => setScene({ callout: checked ? newCue() : undefined })} />
      {scene.callout && <>
        <CueFields cue={scene.callout} language={language} update={value => { if ('targetStickers' in value) setScene({ callout: { ...scene.callout, ...value } }); }} />
        <Toggle label={t('转动停稳后才出现', 'Show only after the turn settles')} checked={!!scene.callout.afterTurn}
          onChange={afterTurn => setScene({ callout: { ...scene.callout!, afterTurn } })} />
      </>}
      <Toggle label={t('演示切换观察的中心颜色', 'Demonstrate a center-color comparison')} checked={!!scene.centerPreview}
        onChange={checked => setScene({ centerPreview: checked ? { from: 'o', to: 'g', result: newCue() } : undefined })} />
      {scene.centerPreview && <div className="studio-cue">
        {(['from', 'to'] as const).map(key => <Field key={key} label={key === 'from' ? t('切换前颜色', 'Color before') : t('切换后颜色', 'Color after')}>
          <select className="studio-input" value={scene.centerPreview![key]} onChange={event => setScene({ centerPreview: { ...scene.centerPreview!, [key]: event.target.value } })}>
            {'wygrbo'.split('').map(color => <option key={color} value={color}>{color}</option>)}
          </select>
        </Field>)}
        {scene.centerPreview.result ? <CueFields cue={scene.centerPreview.result} language={language}
          update={result => { if ('targetStickers' in result) setScene({ centerPreview: { ...scene.centerPreview!, result } }); }} />
          : <button type="button" className="studio-button" onClick={() => setScene({ centerPreview: { ...scene.centerPreview!, result: newCue() } })}>
            {tr(t('添加切换后的气泡', 'Add a callout after the change'))}</button>}
      </div>}</>}
      <OrderActions level="scene" {...action} />
    </details>}
    {scene && !isFto && <details className="studio-details studio-inspector-group">
      <MoreToggle as="summary">{tr(t('镜头着色', 'Scene coloring'))}</MoreToggle>
      <Toggle label={t('覆盖前一镜头的着色', 'Override previous coloring')} checked={!!scene.focus}
        onChange={checked => setScene({ focus: checked ? allPieces : undefined })} />
      {scene.focus && <FocusFields focus={scene.focus} update={focus => setScene({ focus })} />}
      <Toggle label={t('淡入本镜头的色块', 'Fade in selected stickers')} checked={!!scene.revealFocus}
        onChange={revealFocus => setScene({ revealFocus })} />
    </details>}
    {section && <details className="studio-details studio-inspector-group" open={!scene || undefined}>
      <MoreToggle as="summary">{tr(t('小节设置', 'Section settings'))}</MoreToggle>
      <Field label={t('画面类型', 'Screen type')}>
        <select className="studio-input" value={section.kind} onChange={event => {
          const kind = event.target.value as StudioSection['kind'];
          const initial = kind === 'gallery' && !section.diagrams?.length ? [newDiagram(diagramOrder), newDiagram(diagramOrder)] : undefined;
          editSection(item => ({ ...item, kind, diagrams: initial ?? item.diagrams,
            scenes: kind === 'animation' && !item.scenes.length ? [makeScene()] : item.scenes }));
        }}>
          {sectionOptions.map(([value, zh, en]) => <option value={value} key={value}>{tr(t(zh, en))}</option>)}
        </select>
      </Field>
      {chapter && <Field label={t('展示方式', 'Display as')}>
        <select className="studio-input" value={dialogParent(section, chapter)?.id ?? ''}
          onChange={event => {
            const dialogParentId = event.target.value || undefined;
            editSection(item => ({ ...item, dialogParentId }));
          }}>
          <option value="">{tr(t('独立小节', 'Standalone section'))}</option>
          {!chapter.sections.some(item => item.dialogParentId === section.id) &&
            chapter.sections.filter(item => item.id !== section.id && !item.dialogParentId).map(item =>
              <option key={item.id} value={item.id}>{tr(t(`弹窗（入口在「${sectionNavigationTitle(item).zh}」）`, `Dialog in “${sectionNavigationTitle(item).en}”`))}</option>)}
        </select>
      </Field>}
      <TextField label={t('小节标题', 'Section title')} value={section.demo.title} language={language} onChange={title => setDemo({ title })} />
      <TextField label={t('目录名称', 'Navigation label')} value={section.navTitle ?? t('', '')} language={language}
        onChange={navTitle => editSection(item => ({
          ...item,
          navTitle: navTitle.zh.trim() || navTitle.en.trim() ? navTitle : undefined,
        }))} />
      {section.kind === 'animation' && <>
        {isFto && <FtoFocusField value={section.demo.ftoFocusStickers} onChange={ftoFocusStickers => setDemo({ ftoFocusStickers })} />}
        <Toggle label={t('按步骤列出公式和说明', 'List algorithms and copy by step')} checked={section.captionMode === 'steps'}
          onChange={checked => editSection(item => ({ ...item, captionMode: checked ? 'steps' : 'narration' }))} />
        <Toggle label={t('每个阶段使用独立进度条', 'Separate progress bar for each stage')} checked={!!section.independentStages}
          onChange={independentStages => editSection(item => ({ ...item, independentStages }))} />
        <Toggle label={t('每个镜头都在进度条打点', 'Mark every scene on the progress bar')} checked={section.showPhaseMarkers}
          onChange={showPhaseMarkers => editSection(item => ({ ...item, showPhaseMarkers }))} />
        <Toggle label={t('添加结束说明', 'Add a closing note')} checked={!!section.demo.result}
          onChange={checked => setDemo({ result: checked ? t('', '') : undefined })} />
        {section.demo.result && <TextField label={t('结束说明', 'Closing note')} value={section.demo.result} language={language}
          onChange={result => setDemo({ result })} />}
      </>}
      {section.kind === 'comparison' && <>
        <AlgField normalize={normalize} label={t('起始状态', 'Opening state')} value={section.demo.setup} onChange={setup => setDemo({ setup: String(setup) })} />
        <AlgField normalize={normalize} label={t('目标状态', 'Goal state')} value={section.after.setup}
          onChange={setup => editSection(item => ({ ...item, after: { ...item.after, setup: String(setup) } }))} />
        {isFto && <>
          <FtoFocusField value={section.demo.ftoFocusStickers} onChange={ftoFocusStickers => setDemo({ ftoFocusStickers })} />
          <details className="studio-details"><MoreToggle as="summary">{tr(t('目标状态着色', 'Goal state coloring'))}</MoreToggle>
            <FtoFocusField value={section.after.ftoFocusStickers}
              onChange={ftoFocusStickers => editSection(item => ({ ...item, after: { ...item.after, ftoFocusStickers } }))} />
          </details>
        </>}
        {!isFto && <details className="studio-details"><MoreToggle as="summary">{tr(t('目标状态着色', 'Goal state coloring'))}</MoreToggle>
          <FocusFields focus={section.after.focus} update={focus => editSection(item => ({ ...item, after: { ...item.after, focus } }))} /></details>}
      </>}
      {section.kind === 'gallery' && <>
        <Toggle label={t('允许旋转和放大图片', 'Allow rotating and enlarging diagrams')} checked={section.interactiveDiagrams ?? false}
          onChange={interactiveDiagrams => editSection(item => ({ ...item, interactiveDiagrams }))} />
        <Field label={t('选择图片', 'Select diagram')}>
          <select className="studio-input" value={activeDiagram?.id ?? ''} onChange={event => selectDiagram(event.target.value)}>
            {section.diagrams?.map((item, index) => <option key={item.id} value={item.id}>
              {index + 1} {item.groupStart?.title[language] ?? item.title[language]}
            </option>)}
          </select>
        </Field>
        {section.diagrams?.map((diagram, index, items) => {
          if (diagram !== activeDiagram) return null;
          const patch = (delta: Partial<ComparisonDiagram>) => updateDiagrams(list =>
            list.map(entry => entry.id === diagram.id ? { ...entry, ...delta } : entry));
          return <div key={diagram.id} className="studio-cue">
            <div className="studio-gallery-actions">
              <strong>{tr(t('图 ' + (index + 1), 'Diagram ' + (index + 1)))}</strong>
              <StudioIconButton label={t('上移图片', 'Move diagram up')} disabled={!index}
                onClick={() => moveDiagram(diagram.id, index - 1)}><ArrowUp size={16} /></StudioIconButton>
              <StudioIconButton label={t('下移图片', 'Move diagram down')} disabled={index === items.length - 1}
                onClick={() => moveDiagram(diagram.id, index + 1)}><ArrowDown size={16} /></StudioIconButton>
              <StudioIconButton label={t('删除图片', 'Remove diagram')} disabled={items.length <= 2}
                onClick={() => updateDiagrams(list => {
                  const remaining = list.filter(entry => entry.id !== diagram.id);
                  if (diagram.groupStart && remaining[index] && !remaining[index].groupStart) {
                    remaining[index] = { ...remaining[index], groupStart: diagram.groupStart };
                  }
                  return remaining;
                })}><Trash2 size={16} /></StudioIconButton>
            </div>
            <Toggle label={t('从此图开始新分组', 'Start a group here')} checked={!!diagram.groupStart}
              onChange={enabled => patch({ groupStart: enabled ? { title: t('新分组', 'New group'), tone: 'neutral' } : undefined })} />
            {diagram.groupStart && <>
              <TextField language={language} label={t('分组标题', 'Group title')} value={diagram.groupStart.title}
                onChange={title => patch({ groupStart: { ...diagram.groupStart!, title } })} />
              <Field label={t('分组样式', 'Group style')}>
                <select className="studio-input" value={diagram.groupStart.tone} onChange={event => {
                  const tone = event.target.value;
                  if (tone === 'neutral' || tone === 'positive' || tone === 'negative') {
                    patch({ groupStart: { ...diagram.groupStart!, tone } });
                  }
                }}>
                  <option value="neutral">{tr(t('普通', 'Neutral'))}</option>
                  <option value="positive">{tr(t('正确', 'Correct'))}</option>
                  <option value="negative">{tr(t('错误', 'Incorrect'))}</option>
                </select>
              </Field>
            </>}
            {!diagram.explanation && <>
              <TextField language={language} label={t('图标题', 'Diagram title')} value={diagram.title} onChange={title => patch({ title })} />
              <TextField language={language} label={t('图注', 'Caption')} value={diagram.note} multiline onChange={note => patch({ note })} />
            </>}
            <Toggle label={t('点击图片播放讲解', 'Play explanation on click')} checked={!!diagram.explanation}
              onChange={enabled => patch({ explanation: enabled ? { moves: '' } : undefined })} />
            {diagram.explanation && <button type="button" className="studio-button" onClick={() => onEditCase(diagram.id)}>
              {tr(t('编辑弹窗讲解', 'Edit case presentation'))}
            </button>}
            <Field label={t('魔方阶数', 'Cube size')}>
              <select className="studio-input" value={diagram.order} onChange={event => {
                const order = event.target.value === '3' ? 3 : 4;
                if ((diagram.setup || diagram.stickerPaint || diagram.focus.at || diagram.focus.pairedWingsFrom) && !window.confirm(tr(t(
                  '切换阶数会重置这张图的魔方状态和涂色。继续吗？', 'Changing size resets this diagram’s position and coloring. Continue?')))) return;
                patch({ order, setup: '', focus: { ...diagram.focus, at: undefined, pairedWingsFrom: undefined }, stickerPaint: undefined });
              }}><option value="3">3×3</option><option value="4">4×4</option></select>
            </Field>
            <button className="studio-button" onClick={() => onEditDiagram(diagram.id)}><Box size={16} />{tr(t('摆放与涂色', 'Set up and paint'))}</button>
            <Field label={t('外壳不透明度', 'Body opacity')}>
              <input type="range" min={0} max={100} value={Math.round(diagram.opacity * 100)}
                onChange={event => patch({ opacity: Number(event.target.value) / 100 })} />
              <output>{Math.round(diagram.opacity * 100)}%</output>
            </Field>
            <Toggle label={t('隐藏未选中的贴纸', 'Hide unselected stickers')} checked={diagram.hideUnselected}
              onChange={hideUnselected => patch({ hideUnselected })} />
            <button className="studio-button" onClick={() => patch({
              focus: {}, hideUnselected: true, opacity: diagram.opacity === 1 ? .5 : diagram.opacity,
            })}>{tr(t('只显示手涂贴纸', 'Show only painted stickers'))}</button>
            <details className="studio-details"><MoreToggle as="summary">{tr(t('选择保留原色的块', 'Pieces to keep in color'))}</MoreToggle>
              <FocusFields focus={diagram.focus} update={focus => patch({ focus })} />
            </details>
          </div>;
        })}
        <button className="studio-button" onClick={() => {
          const diagram = newDiagram(diagramOrder);
          selectDiagram(diagram.id);
          updateDiagrams(items => [...items, diagram]);
        }}><Plus size={16} />{tr(t('新增图片', 'Add diagram'))}</button>
      </>}
      {section.kind === 'cards' && <>
        {section.cards.map(card => <div className="studio-cue" key={card.id}>
          <TextField label={t('卡片标题', 'Card title')} value={card.title} language={language} onChange={title => changeCard(card.id, { title })} />
          <TextField label={t('卡片说明', 'Card copy')} value={card.note} language={language} onChange={note => changeCard(card.id, { note })} />
          <Field label={t('跳转章节', 'Destination chapter')}><select className="studio-input" value={card.chapterId}
            onChange={event => changeCard(card.id, { chapterId: event.target.value, sectionId: undefined })}>
            <option value="">{tr(t('选择章节', 'Select a chapter'))}</option>
            {chapterChoices.map(item => <option key={item.id} value={item.id}>{tr(item.title)}</option>)}
          </select></Field>
          {card.chapterId && <Field label={t('跳转小节', 'Destination section')}>
            <select className="studio-input" value={card.sectionId ?? ''}
              onChange={event => changeCard(card.id, { sectionId: event.target.value || undefined })}>
              <option value="">{tr(t('本章第一节', 'First section in this chapter'))}</option>
              {chapterChoices.find(item => item.id === card.chapterId)?.sections.filter(item => !item.dialogParentId).map(item =>
                <option key={item.id} value={item.id}>{tr(sectionNavigationTitle(item))}</option>)}
            </select>
          </Field>}
          <AlgField normalize={normalize} label={t('卡片魔方状态', 'Card cube state')} value={card.setup} onChange={setup => changeCard(card.id, { setup: String(setup) })} />
          {!isFto && <details className="studio-details"><MoreToggle as="summary">{tr(t('卡片着色', 'Card coloring'))}</MoreToggle>
            <FocusFields focus={card.focus} update={focus => changeCard(card.id, { focus })} /></details>}
          <button className="studio-button" onClick={() => editSection(item => ({ ...item, cards: item.cards.filter(value => value.id !== card.id) }))}>
            {tr(t('删除卡片', 'Remove card'))}</button>
        </div>)}
        <button className="studio-button" onClick={() => editSection(item => ({ ...item, cards: [...item.cards, {
          id: crypto.randomUUID(), chapterId: '', title: t('新卡片', 'New card'), note: t('', ''), focus: allPieces, setup: '',
        }] }))}><Plus size={15} />{tr(t('新增卡片', 'Add card'))}</button>
      </>}
      {!isFto && section.kind !== 'gallery' && section.kind !== 'cards' && section.kind !== 'reading' && <details className="studio-details">
        <MoreToggle as="summary">{tr(t('默认着色与案例切换', 'Default coloring and case transitions'))}</MoreToggle>
        <FocusFields focus={section.demo.focus} update={focus => setDemo({ focus })} />
        {section.kind === 'animation' && <>
          <Toggle label={t('指定切换时淡出淡入的色块', 'Choose which stickers fade during a cut')} checked={!!section.demo.setupCutFadeFocus}
            onChange={checked => setDemo({ setupCutFadeFocus: checked ? {} : undefined })} />
          {section.demo.setupCutFadeFocus && <FocusFields focus={section.demo.setupCutFadeFocus} update={setupCutFadeFocus => setDemo({ setupCutFadeFocus })} />}
        </>}
      </details>}
      {(section.kind === 'reading' || (isFto && section.kind === 'animation')) && <details className="studio-details">
        <MoreToggle as="summary">{tr(t('小节链接', 'Section links'))}</MoreToggle>
        {section.links?.map((link, index) => <div className="studio-cue" key={index}>
          <TextField label={t('链接文字', 'Link text')} value={link.label} language={language}
            onChange={label => editSection(item => ({ ...item, links: item.links?.map((entry, i) => i === index ? { ...entry, label } : entry) }))} />
          <Field label={t('链接地址', 'Link URL')}><input key={link.href} className="studio-input" defaultValue={link.href}
            onBlur={event => {
              const href = event.target.value.trim();
              if (href && !validSectionHref(href)) {
                event.target.value = link.href;
                return;
              }
              if (href !== link.href) editSection(item => ({ ...item, links: item.links?.map((entry, i) => i === index ? { ...entry, href } : entry) }));
            }} /></Field>
          <button type="button" className="studio-button" onClick={() => editSection(item => ({ ...item, links: item.links?.filter((_, i) => i !== index) }))}>
            {tr(t('删除链接', 'Remove link'))}
          </button>
        </div>)}
        <button type="button" className="studio-button" onClick={() => editSection(item => ({ ...item, links: [...item.links ?? [], { href: '', label: t('', '') }] }))}>
          <Plus size={15} />{tr(t('新增链接', 'Add link'))}
        </button>
      </details>}
      <OrderActions level="section" {...action} />
    </details>}
    {chapter && <details className="studio-details studio-inspector-group" open={!section || undefined}>
      <MoreToggle as="summary">{tr(t('章节设置', 'Chapter settings'))}</MoreToggle>
      <TextField label={t('章节标题', 'Chapter title')} value={chapter.title} language={language}
        onChange={title => editChapter(item => ({ ...item, title }))} />
      <OrderActions level="chapter" {...action} />
    </details>}
  </>;
}
