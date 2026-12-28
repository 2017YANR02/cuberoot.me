'use client';

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Box, Boxes, ChevronLeft, ChevronRight, DoorClosed, DoorOpen, Eye, EyeOff,
  Focus, Moon, PanelsTopLeft, Pause, Play, RotateCcw, Sun,
} from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { GlassButton, GlassSlider } from '@cuberoot/app-ui/appearance';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { Tooltip } from '@/components/Tooltip';
import { useDialogMotion, useModalBackdrop } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import type { vesselInspection, VesselView } from './vessel-inspection';
import styles from './VesselInspector.module.css';

type Stage = ReturnType<typeof vesselInspection>;
type Catalogue = ReturnType<Stage['load']>;
type InspectorProps = {
  kind: VesselKind;
  onKindChange?: (kind: VesselKind) => void;
  onClose: () => void;
  standalone?: boolean;
};

const kinds = Object.keys(vesselSpecs) as VesselKind[];
function initialView(section: VesselView['section'] = ''): VesselView {
  return {
    section, selected: null, removed: new Set(), spread: section === 'machinery' ? .72 : 0,
    running: false, open: section === 'cargo', night: false,
  };
}

// The separation slider changes every frame. Keep the parts and their
// keyboard focus independent from camera, lighting and mechanism updates.
const PartList = memo(function PartList({ parts, grouped, selected, removed, inspect, togglePart }: {
  parts: Catalogue['parts'];
  grouped: boolean;
  selected: string | null;
  removed: ReadonlySet<string>;
  inspect: (id: string) => void;
  togglePart: (id: string) => void;
}) {
  const t = useT();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const parent = list.current;
    if (!parent) return;
    parent.scrollTop = 0;
    if (parent.parentElement) parent.parentElement.scrollTop = 0;
  }, [parts]);
  useEffect(() => {
    if (selected) list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return <div className={styles.list} ref={list}>
    {parts.map((part, i) => {
      const off = removed.has(part.id);
      const name = tr(part.label);
      const toggle = off ? t(`装回${name}`, `Install ${name}`) : t(`拆下${name}`, `Remove ${name}`);
      return <div key={part.id}>
        {grouped && part.sectionKey !== parts[i - 1]?.sectionKey && <h3>{tr(part.section)}</h3>}
        <div className={styles.row} data-removed={off || undefined}>
          <button type="button" className="space-shortcut" aria-pressed={selected === part.id} onClick={() => inspect(part.id)}>
            <small aria-hidden="true">{String(i + 1).padStart(2, '0')}</small>{name}
          </button>
          <Tooltip content={toggle}>{tip => <button {...tip} type="button" className="space-icon" aria-label={toggle}
            disabled={!off && parts.length - removed.size <= 1} onClick={() => togglePart(part.id)}>
            {off ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>}</Tooltip>
        </div>
      </div>;
    })}
  </div>;
});

export function VesselInspector({ kind, onKindChange, onClose, standalone = false }: InspectorProps) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(() => initialView());
  const { motionRef, close } = useDialogMotion(onClose, { surface: true });
  const backdrop = useModalBackdrop(close);
  const ready = catalogue?.kind === kind && !failed;
  const spec = vesselSpecs[kind];
  const { selected, section, removed, spread, open, night } = view;
  const parts = ready ? catalogue.parts : null;
  const groups = useMemo(() => new Map(parts?.map(part => [part.sectionKey, part.section])), [parts]);
  const scope = useMemo(() => section && parts ? parts.filter(part => part.sectionKey === section) : parts ?? [], [parts, section]);
  const index = scope.findIndex(part => part.id === selected);
  const current = scope[index];
  const visible = current ? [current] : scope.filter(part => !removed.has(part.id));
  const canOpen = visible.some(part => part.motions.includes('open'));
  const canRun = visible.some(part => part.instruments || part.motions.includes('shaft') || part.motions.includes('rudder'));
  const running = canRun && view.running;

  const inspect = useCallback((part: string) => {
    setView(old => ({ ...old, selected: old.selected === part ? null : part }));
  }, []);
  const togglePart = useCallback((part: string) => {
    setView(old => {
      const next = new Set(old.removed);
      if (!next.delete(part)) next.add(part);
      return { ...old, selected: null, removed: next };
    });
  }, []);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  // Keep one WebGL context while switching vessels. A retry gets a new canvas
  // so it can also recover after the browser evicts a graphics context.
  useEffect(() => {
    const element = canvas.current!;
    const lost = () => setFailed(true);
    element.addEventListener('webglcontextlost', lost);
    return () => {
      element.removeEventListener('webglcontextlost', lost);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [attempt]);
  useEffect(() => {
    let active = true;
    import('./vessel-inspection').then(({ vesselInspection }) => {
      if (!active) return;
      stage.current ??= vesselInspection(canvas.current!, inspect);
      const next = stage.current.load(kind);
      setCatalogue(next);
      setView(initialView());
      setFailed(false);
    }).catch(error => {
      if (!active) return;
      console.error('Vessel inspector', error);
      setFailed(true);
    });
    return () => { active = false; };
  }, [kind, attempt, inspect]);
  useEffect(() => {
    if (ready) stage.current?.update({ ...view, running });
  }, [ready, view, running]);
  function reset() {
    const next = initialView();
    stage.current?.update(next, true);
    setView(next);
  }
  function step(delta: number) {
    inspect(scope[(index + delta + scope.length) % scope.length].id);
  }

  const title = t('船舶拆解', 'Ship explorer');
  const back = standalone ? t('进入魔方空间', 'Open Cube Space') : t('返回上海', 'Back to Shanghai');
  const lighting = night ? t('切换到白天', 'Daylight') : t('切换到夜间', 'Night lighting');
  const resetLabel = t('还原整船', 'Reset ship');
  const center = t('复位视角', 'Reset view');
  const instructions = t('拖动或按方向键旋转，滚轮、双指或加减键缩放。点船上或列表里的部件单独查看，点眼睛图标拆下或装回。',
    'Drag or use the arrow keys to orbit. Scroll, pinch or use plus and minus to zoom. Pick a part on the ship or in the list to inspect it. Use the eye to remove or reinstall it.');
  const motion = running ? t('暂停', 'Pause') : t('运转', 'Run');
  const doors = kind === 'star'
    ? open ? t('关舱门', 'Close doors') : t('开舱门', 'Open doors')
    : open ? t('关舱盖', 'Close hatches') : t('开舱盖', 'Open hatches');
  const activeSection = section && groups.get(section);

  return <dialog ref={dialog} className={styles.dialog} role="dialog" aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }} {...backdrop}>
    <div ref={motionRef} className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <GlassButton size="lg" className="touch-target" icon={<ArrowLeft />} aria-label={back} onClick={close} />
          <h1>{title}</h1>
        </div>
        <div className={styles.picker}>
          {onKindChange ? <LiquidGlassChips items={kinds} getLabel={key => tr(vesselSpecs[key].name)}
            value={kind} onChange={onKindChange} ariaLabel={t('切换船舶', 'Choose a ship')} />
            : <strong>{tr(spec.name)}</strong>}
        </div>
        <div className={styles.actions}>
          <Tooltip content={lighting}>{tip => <button {...tip} type="button" className="space-icon"
            aria-label={lighting} onClick={() => setView({ ...view, night: !night })} disabled={!ready}>
            {night ? <Sun size={19} /> : <Moon size={19} />}
          </button>}</Tooltip>
          <Tooltip content={resetLabel}>{tip => <button {...tip} type="button" className={`space-control ${styles.action}`}
            aria-label={resetLabel} onClick={reset} disabled={!ready}>
            <RotateCcw size={17} /><span>{resetLabel}</span>
          </button>}</Tooltip>
        </div>
      </header>
      <div ref={workspace} className={styles.workspace}>
        <div className={styles.studio}>
          <div className={styles.sections}>
            {ready && <LiquidGlassChips<VesselView['section']> ariaLabel={t('查看结构', 'Assembly')} value={section}
              items={[{ value: '', label: t('整船', 'Ship') }, ...Array.from(groups, ([value, label]) => ({ value, label: tr(label) }))]}
              onChange={value => setView({ ...initialView(value), night })} />}
          </div>
          <div className={styles.viewport} data-night={night || undefined}>
            <canvas key={attempt} ref={canvas} tabIndex={0} data-glisse-backdrop=""
              aria-label={current ? tr(current.label) : activeSection ? tr(activeSection) : tr(spec.name)}
              aria-description={instructions} />
            {!ready && <div className={styles.status}>
              {failed ? <div role="alert">
                {t('无法显示船舶模型', 'Unable to display the ship')}
                <button type="button" className="btn-primary" onClick={() => {
                  setCatalogue(null);
                  setFailed(false);
                  setAttempt(n => n + 1);
                }}>{t('重试', 'Retry')}</button>
              </div> : <LoadingIndicator>{t('正在装配船舶…', 'Assembling ship…')}</LoadingIndicator>}
            </div>}
            {ready && <Tooltip content={center}>{tip => <button {...tip} type="button"
              className={`space-icon ${styles.center}`} aria-label={center} onClick={() => stage.current?.recenter()}>
              <Focus size={19} />
            </button>}</Tooltip>}
          </div>
          <div className={styles.tools}>
            {ready && <>
              {current ? <div className={styles.isolate}>
                <button type="button" className={`btn-primary ${styles.primary}`} onClick={() => inspect(current.id)}>
                  <ArrowLeft size={16} />{t('返回总成', 'Assembly')}
                </button>
                {scope.length > 1 && <>
                  <button type="button" className="space-icon" aria-label={t('上一部件', 'Previous part')}
                    onClick={() => step(-1)}><ChevronLeft size={19} /></button>
                  <button type="button" className="space-icon" aria-label={t('下一部件', 'Next part')}
                    onClick={() => step(1)}><ChevronRight size={19} /></button>
                </>}
              </div> : <div className={styles.explode}>
                <button className={`btn-primary ${styles.primary}`} type="button"
                  onClick={() => setView({ ...view, spread: spread ? 0 : 1 })}>
                  {spread ? <Box size={17} /> : <Boxes size={17} />}
                  {spread ? t('装回', 'Assemble') : t('拆解', 'Explode')}
                </button>
                <GlassSlider min={0} max={100} step={1} value={Math.round(spread * 100)}
                  aria-label={t('拆解程度', 'Separation')} onValueChange={value => setView(old => ({ ...old, spread: value / 100 }))} />
                <span aria-hidden="true">{Math.round(spread * 100)}%</span>
              </div>}
              {(canOpen || canRun) && <div className={styles.mechanisms}>
                {canOpen && <Tooltip content={doors}>{tip => <button {...tip} type="button" aria-pressed={open}
                  className={`space-control ${styles.action} ${styles.doors}`} aria-label={doors} onClick={() => setView({ ...view, open: !open })}>
                  {kind === 'antonis' ? <PanelsTopLeft size={17} /> : open ? <DoorOpen size={17} /> : <DoorClosed size={17} />}
                  <span>{doors}</span>
                </button>}</Tooltip>}
                {canRun && <Tooltip content={motion}>{tip => <button {...tip} type="button" aria-pressed={running}
                  className={`space-control ${styles.action}`} aria-label={motion} onClick={() => setView({ ...view, running: !running })}>
                  {running ? <Pause size={17} /> : <Play size={17} />}<span>{motion}</span>
                </button>}</Tooltip>}
              </div>}
            </>}
          </div>
        </div>
        <ResizeDivider className={styles.divider} direction={-1} aria-controls={id}
          label={t('调整部件栏宽度', 'Resize parts list')} getSize={() => sidebar.current?.getBoundingClientRect().width ?? 0}
          onResize={(_, width) => {
            const layout = workspace.current, panel = sidebar.current;
            if (!layout || !panel) return;
            layout.style.setProperty('--parts-width', width + 'px');
            const applied = panel.getBoundingClientRect().width;
            if (applied !== width) layout.style.setProperty('--parts-width', applied + 'px');
            return applied;
          }} />
        <aside ref={sidebar} id={id} className={styles.sidebar} data-site-surface="panel">
          <div className={styles.heading}>
            <h2 aria-live="polite">{current ? tr(current.label) : t('部件', 'Parts')}</h2>
            {!current && <InfoTooltip content={instructions} iconSize={16} ariaLabel={t('操作说明', 'Controls')} />}
            {ready && <span className={styles.count}>{current ? index + 1 : visible.length} / {scope.length}</span>}
          </div>
          <div className={styles.contents}>
            <PartList parts={scope} grouped={!section} selected={selected} removed={removed}
              inspect={inspect} togglePart={togglePart} />
            <div className={styles.details}>
              {(current?.sectionKey ?? section) === 'machinery' && <p className={styles.note}>
                {kind === 'star' ? t(`两台发动机各带动一只螺旋桨。曲轴转 ${spec.reduction} 圈，减速齿轮带动桨轴转 1 圈。`,
                  `Each engine drives one propeller. Reduction gears turn the propeller shaft once for every ${spec.reduction} crankshaft turns.`)
                  : t('五组活塞通过连杆推动曲轴。曲轴直接带动桨轴，两者转速相同。',
                    'Five pistons drive the crankshaft through connecting rods. The propeller shaft turns at the same speed as the crankshaft.')}
              </p>}
              {(current?.sectionKey ?? section) === 'cargo' && <p className={styles.note}>
                {t('每个货舱上方各有两扇舱盖，沿横向轨道向两舷滑开。',
                  'Two covers over each hold roll out along tracks toward opposite sides of the ship.')}
              </p>}
              <dl>
                <div><dt>{t('船长', 'Length')}</dt><dd>{spec.length} m</dd></div>
                <div><dt>{t('船宽', 'Beam')}</dt><dd>{spec.beam} m</dd></div>
                <div><dt>{t('吃水', 'Draft')}</dt><dd>{spec.draft} m</dd></div>
              </dl>
              <p>{t('吃水、内部结构与运转为示意。', 'Draft, internals and motion are illustrative.')}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </dialog>;
}
