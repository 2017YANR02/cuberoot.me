'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { parseAsStringEnum, useQueryStates } from 'nuqs';
import {
  ArrowLeftRight, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, LayoutGrid, Lightbulb, LightbulbOff,
  PanelsTopLeft, RotateCcw, RotateCw, Rotate3D, Star, Undo2, X, ZoomIn, ZoomOut,
} from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import HeaderToggles from '@/components/HeaderToggles';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { localized, simulatorHref } from '@/lib/wca-hardware/events';
import { eventTitle } from '@/lib/wca-hardware/EventPicker';
import { useArrangement, canTip, type Arrangement } from './arrangement';
import { collection, type Entry } from './collection';
import type { mountGallery } from './gallery';
import type { mountExhibit } from './exhibit';
import styles from './archive.module.css';

const filters = ['all', 'main', 'practice', 'kept'] as const;
const firstYear = Math.min(...collection.map(item => Number(item.acquired.slice(0, 4))));
type Filter = typeof filters[number];
const query = {
  view: parseAsStringEnum(['cabinet', 'journal']).withDefault('cabinet'),
  group: parseAsStringEnum<Filter>([...filters]).withDefault('all'),
  cube: parseAsStringEnum(collection.map(item => item.serial)),
};

function Exhibit({ entry }: { entry: Entry }) {
  const t = useT();
  const host = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<ReturnType<typeof mountExhibit>>();
  const [shown, setShown] = useState<string>();
  useEffect(() => {
    let closed = false;
    let mounted: ReturnType<typeof mountExhibit> | undefined;
    import('./exhibit').then(({ mountExhibit }) => {
      if (!closed && host.current) {
        mounted = mountExhibit(host.current);
        setViewer(mounted);
      }
    }).catch(() => { /* The still is also the non-WebGL view. */ });
    return () => { closed = true; mounted?.dispose(); };
  }, []);
  useEffect(() => {
    if (!viewer) return;
    try {
      viewer.show(entry);
      setShown(entry.serial);
    } catch {
      setShown(undefined);
    }
  }, [viewer, entry]);
  const live = shown === entry.serial;
  return <div className={styles.exhibit}>
    <div className={styles.model}>
      {!live && <img src={entry.poster} alt={tr(localized(entry.product.name))} />}
      <div ref={host} hidden={!live} aria-label={tr(localized(entry.product.name))} role="img" />
    </div>
    {live && <div className={styles.tools}>
      <span><Rotate3D size={17} />{t('拖动旋转', 'Drag to rotate')}</span>
      <button className={styles.control} type="button" onClick={() => viewer?.reset()}><RotateCcw size={15} />{t('复位', 'Reset')}</button>
    </div>}
  </div>;
}

function useLabels() {
  const t = useT();
  return { all: t('全部', 'All'), main: t('主力', 'Mains'), practice: t('练习', 'Practice'), kept: t('珍藏', 'Special') };
}

type Gallery = ReturnType<typeof mountGallery>;
type Navigation = { step: (delta: number) => void; dismiss: () => void };

function ArchiveCard({ entry, step, dismiss, gallery, leaving, onReturn, onMove }: Navigation & {
  entry: Entry; gallery?: Gallery; leaving?: boolean; onReturn?: (moving: boolean) => void; onMove?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const labels = useLabels();
  const { product, edition } = entry;
  const name = tr(localized(product.name));
  const dialog = useRef<HTMLDialogElement>(null);
  const focus = useRef<HTMLDivElement>(null);
  const moving = useRef(false);
  const held = useRef<ReturnType<Gallery['inspect']> | null>(null);
  const { motionRef, close: fade } = useDialogMotion(() => { dialog.current?.close(); dismiss(); }, { surface: true });
  const close = gallery ? dismiss : fade;
  const backdrop = useModalDismiss(close, leaving);
  useLayoutEffect(() => {
    dialog.current?.showModal();
    if (gallery && dialog.current && focus.current) {
      held.current = gallery.inspect(entry, dialog.current, focus.current);
      return () => { held.current?.restore(); held.current = null; };
    }
  }, [gallery, entry]);
  useEffect(() => {
    if (leaving && onReturn) held.current?.leave(() => onReturn(moving.current), moving.current);
  }, [leaving, onReturn]);
  return <dialog data-held={!!gallery} className={styles.lightbox} ref={dialog} aria-labelledby="archive-name" {...backdrop}
    onCancel={e => { e.preventDefault(); if (!leaving) close(); }}
    onKeyDown={e => {
      if (leaving) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <div className={styles.folio} ref={gallery ? undefined : motionRef}>
      <button type="button" className={styles.close} disabled={leaving} onClick={close} aria-label={t('放回柜中', 'Return to collection')}>
        {gallery && t('放回柜中', 'Put back')}<X size={20} />
      </button>
      {gallery ? <div className={styles.exhibit}>
        <div ref={focus} className={styles.model} role="img" aria-label={name} />
        <div className={styles.tools}>
          <span><Rotate3D size={17} />{t('拖动旋转', 'Drag to rotate')}</span>
          <button className={styles.control} type="button" onClick={() => held.current?.reset()}><RotateCcw size={15} />{t('复位', 'Reset')}</button>
          {onMove && <button className={styles.control} type="button" disabled={leaving} onClick={() => { moving.current = true; onMove(); }}>
            <ArrowLeftRight size={16} />{t('换个位置', 'Move')}
          </button>}
        </div>
      </div> : <Exhibit entry={entry} />}
      <article className={styles.record} aria-live="polite">
        <header>
          <span>{t('藏品编号', 'Accession')} <b>Nº {entry.serial}</b></span>
          <span className={styles.stamp}>{labels[entry.status]}</span>
        </header>
        <h2 id="archive-name">{name}</h2>
        <div className={styles.specs}>
          {!name.startsWith(product.brand) && <span>{product.brand}</span>}
          <span>{eventTitle(product.event, lang === 'zh')}</span>
          <span>{tr(localized(edition.name))}</span>
        </div>
        <dl>
          <div><dt>{t('入手日期', 'Acquired')}</dt><dd><time>{entry.acquired}</time></dd></div>
          <div><dt>{t('还原次数', 'Solves')}</dt><dd>{entry.solves.toLocaleString('en-US')}</dd></div>
          <div><dt>{t('个人最好', 'Best time')}</dt><dd>{entry.best}</dd></div>
        </dl>
        <section className={styles.memo} key={entry.serial}>
          <h3>{tr(localized(entry.memory))}</h3>
          <p>{tr(localized(entry.story))}</p>
        </section>
        <footer>
          <AppLink className={`btn-primary ${styles.open}`} href={simulatorHref(product.event, product, edition)} prefetch={false}>
            {t('在模拟器中打开', 'Open in simulator')}<ArrowUpRight size={16} />
          </AppLink>
          <div className={styles.arrows}>
            <button className={styles.control} type="button" aria-label={t('上一颗', 'Previous puzzle')} onClick={() => step(-1)}><ChevronLeft /></button>
            <button className={styles.control} type="button" aria-label={t('下一颗', 'Next puzzle')} onClick={() => step(1)}><ChevronRight /></button>
          </div>
        </footer>
      </article>
    </div>
  </dialog>;
}

function StillCabinet({ items, open, lit }: { items: Entry[]; open: (item: Entry) => void; lit: boolean }) {
  const labels = useLabels();
  return <div className={styles.cabinet} data-lit={lit}>
    {items.map(item => <button type="button" key={item.serial} className={styles.niche} onClick={() => open(item)} aria-haspopup="dialog">
      <span className={styles.number}>Nº {item.serial}</span>
      {item.status === 'kept' && <span className={styles.ribbon}><Star fill="currentColor" /><span className="sr-only">{labels.kept}</span></span>}
      <span className={styles.shadow} />
      <img src={item.display} alt="" width={480} height={480} draggable={false} />
      <span className={styles.plate}>
        <span>{tr(localized(item.shortName ?? item.product.name))}</span>
        {item.status === 'kept' && <span className={styles.note}>{tr(localized(item.memory))}</span>}
      </span>
    </button>)}
  </div>;
}

function Cabinet({ items, entry, lit, open, editor, ...navigation }: Navigation & {
  items: Entry[]; editor: Arrangement; entry?: Entry; lit: boolean; open: (item: Entry) => void;
}) {
  const t = useT();
  const { draft, saved } = editor;
  const host = useRef<HTMLDivElement>(null);
  const [gallery, setGallery] = useState<Gallery>();
  const [active, setActive] = useState<Entry>();
  const [failed, setFailed] = useState(false);
  const [focus, setFocus] = useState<Entry>();
  const latestOpen = useRef(open);
  latestOpen.current = open;
  useEffect(() => {
    if (failed) return;
    let cancelled = false;
    let mounted: Gallery | undefined;
    import('./gallery').then(({ mountGallery }) => {
      if (cancelled || !host.current) return;
      mounted = mountGallery(host.current, item => latestOpen.current(item), setFocus, () => setFailed(true));
      mounted.prepare(collection, () => { if (!cancelled) setGallery(mounted); });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; mounted?.dispose(); };
  }, [failed]);
  const [standalone, setStandalone] = useState(!!entry);
  useLayoutEffect(() => {
    if (!entry) setStandalone(false);
    else if (!gallery) setStandalone(true);
  }, [entry, gallery]);
  const live = gallery && !failed && !standalone;
  const illuminated = lit || !!draft;
  useLayoutEffect(() => {
    if (!live || !gallery) return;
    try { gallery.setItems(items); } catch { setFailed(true); }
  }, [gallery, items, live]);
  useLayoutEffect(() => {
    if (live) gallery.layout(draft?.positions ?? saved, draft?.selected, draft ? editor : undefined, draft?.swapping);
  }, [live, gallery, items, editor, saved, draft]);
  useLayoutEffect(() => { if (!failed) gallery?.light(illuminated); }, [gallery, failed, illuminated]);
  useEffect(() => {
    if (!active && entry && live) setActive(entry);
  }, [entry, active, live]);
  return <>
    <div className={styles.stage} hidden={!live} ref={host} data-count={items.length}>
      {live && (draft ? draft.positions.map(p => p.item) : items).map(item => <button key={item.serial} type="button" className="sr-only"
        aria-haspopup={draft ? undefined : 'dialog'} aria-pressed={draft ? item === draft.selected : undefined} onFocus={() => setFocus(item)} onBlur={() => setFocus(undefined)}
        onClick={() => draft ? editor.pick(item) : open(item)}>{tr(localized(item.product.name))}</button>)}
    </div>
    {live ? <>
      {draft ? <div className={styles.editStatus} role="status">
        {draft.error ? t('保存失败，请检查浏览器存储空间后重试', 'Could not save. Check browser storage and try again.')
          : focus ? tr(localized(focus.product.name)) : t('点完成后保存在当前浏览器', 'Choose Done to save in this browser')}
      </div> : <div className={styles.cameraTools}>
        <span><Rotate3D size={17} />{focus ? tr(localized(focus.product.name)) : t('拖动环顾，点击取出', 'Drag to orbit, click to pick up')}</span>
        <button className={styles.control} type="button" aria-label={t('缩小', 'Zoom out')} onClick={() => gallery.zoom(1.24)}><ZoomOut size={18} /></button>
        <button className={styles.control} type="button" aria-label={t('放大', 'Zoom in')} onClick={() => gallery.zoom(1 / 1.24)}><ZoomIn size={18} /></button>
        <button className={styles.control} type="button" onClick={gallery.fit}><RotateCcw size={16} />{t('视角复位', 'Reset view')}</button>
        <button type="button" className={`btn-secondary ${styles.control} ${styles.arrange}`} onClick={() => { setFocus(undefined); editor.begin(items[0]); }}>
          <LayoutGrid size={16} />{t('布置展柜', 'Arrange')}
        </button>
      </div>}
      {active && <ArchiveCard {...navigation} gallery={gallery} entry={active}
        leaving={entry !== active} onMove={navigation.dismiss} onReturn={moving => {
          setActive(undefined);
          if (moving && !entry) { setFocus(undefined); editor.begin(active, true); }
        }} />}
    </> : <>
      <StillCabinet items={items} open={open} lit={lit} />
      {!failed && <div role="status" className={styles.loading}>{t('正在布置 3D 展柜', 'Preparing the 3D cabinet')}</div>}
      {entry && <ArchiveCard {...navigation} entry={entry} />}
    </>}
  </>;
}

function Journal({ items, open }: { items: Entry[]; open: (item: Entry) => void }) {
  const t = useT();
  return <div className={styles.journal}>
    {items.map((item, i) => {
      const year = item.acquired.slice(0, 4);
      return <section key={item.serial}>
        {year !== items[i - 1]?.acquired.slice(0, 4) && <h2>{year}</h2>}
        <button className={styles.control} type="button" onClick={() => open(item)} aria-haspopup="dialog">
          <span className={styles.print}>
            <img src={item.poster} alt="" width={200} height={200} />
            <time>{item.acquired}</time>
          </span>
          <span className={styles.writing}>
            <strong>{tr(localized(item.memory))}</strong>
            <span>{tr(localized(item.story))}</span>
            <small>{tr(localized(item.product.name))}<ChevronRight size={16} /><span className="sr-only">{t('查看档案', 'View record')}</span></small>
          </span>
        </button>
      </section>;
    })}
  </div>;
}

function Orientation({ editor }: { editor: Arrangement }) {
  const t = useT();
  const sliding = useRef(false);
  const draft = editor.draft!;
  const { selected, positions, swapping } = draft;
  const { angle, top } = positions.find(p => p.item === selected)!;
  const rotate = (step: number) => editor.turn({ angle: (angle + step + 540) % 360 - 180 });
  return <div className={styles.editorTools}>
    <button className={styles.control} type="button" onClick={editor.chooseTarget} aria-pressed={swapping}>
      <ArrowLeftRight size={17} />{swapping ? t('取消换位', 'Stop swap') : t('换位', 'Swap')}
    </button>
    {canTip(selected) && <button className={styles.control} type="button" onClick={() => editor.turn({ top: (top + 1) % 6 })}>
      <Rotate3D size={17} />{t('换顶面', 'Top face')}
    </button>}
    <div className={styles.angle}>
      <button className={styles.control} type="button" onClick={() => rotate(-15)} aria-label={t('左转 15 度', 'Rotate left 15 degrees')}><RotateCcw size={17} /></button>
      <input className={styles.angleSlider} type="range" min={-180} max={180} step={1} value={angle} aria-label={t('陈列朝向', 'Display angle')}
        onPointerDown={() => { sliding.current = false; }}
        onPointerUp={() => { sliding.current = false; }}
        onPointerCancel={() => { sliding.current = false; }}
        onKeyDown={() => { sliding.current = false; }}
        onChange={e => {
          editor.turn({ angle: e.currentTarget.valueAsNumber }, !sliding.current);
          sliding.current = true;
        }} />
      <button className={styles.control} type="button" onClick={() => rotate(15)} aria-label={t('右转 15 度', 'Rotate right 15 degrees')}><RotateCw size={17} /></button>
      <output>{angle}°</output>
    </div>
  </div>;
}

export default function CubeArchive() {
  const t = useT();
  const labels = useLabels();
  const [{ group, cube, view }, setQuery] = useQueryStates(query);
  const [lit, setLit] = useState(true);
  const openedFromShelf = useRef(false);
  const editor = useArrangement();
  const { saved, draft } = editor;
  const visibleGroup = draft ? 'all' : group;
  const journal = view === 'journal';
  const items = useMemo(() => {
    const source = journal ? collection : saved.map(p => p.item);
    const filtered = source.filter(item => visibleGroup === 'all' || item.status === visibleGroup);
    return journal ? filtered.sort((a, b) => a.acquired.localeCompare(b.acquired)) : filtered;
  }, [visibleGroup, journal, saved]);
  const index = items.findIndex(item => item.serial === cube);
  const entry = items[index];
  function open(item: Entry) {
    openedFromShelf.current = true;
    void setQuery({ cube: item.serial }, { history: 'push' });
  }
  function dismiss() {
    if (openedFromShelf.current && window.history.length > 1) window.history.back();
    else void setQuery({ cube: null });
    openedFromShelf.current = false;
  }
  function step(delta: number) {
    if (entry) void setQuery({ cube: items[(index + items.length + delta) % items.length].serial });
  }
  return <main className={styles.archive}>
    <div className={styles.inside}>
      {draft ? <>
        <header className={styles.editHeader}>
          <button className={styles.control} type="button" onClick={editor.cancel}>{t('取消', 'Cancel')}</button>
          <button className={styles.control} type="button" disabled={!draft.undo.length} onClick={editor.undo}><Undo2 size={17} />{t('撤销', 'Undo')}</button>
          <button className={styles.control} type="button" onClick={editor.reset}>{t('恢复默认', 'Reset all')}</button>
          <button type="button" className={`btn-primary ${styles.control}`} onClick={() => {
            if (editor.save() && group !== 'all') void setQuery({ group: 'all' });
          }}>{t('完成', 'Done')}</button>
        </header>
        <div className={`${styles.heading} ${styles.editHeading}`}>
          <div>
            <h1>{tr(localized(draft.selected.product.name))}</h1>
            <p aria-live="polite">{draft.swapping ? t('点另一颗魔方，和它交换位置', 'Choose a puzzle to swap with')
              : t('点选调整朝向，拖到另一格换位', 'Select to rotate, drag to swap')}</p>
          </div>
          <Orientation editor={editor} />
        </div>
      </> : <>
        <header className={styles.top}>
          <PageBackLink fallback="/account" miniProgramTarget="account" />
          <span>{t('示例收藏', 'Demo')}</span>
          <div className={styles.actions}>
            {!journal && <button className={styles.control} type="button" onClick={() => setLit(!lit)} aria-pressed={lit} aria-label={t('展柜灯光', 'Cabinet lights')}>
              {lit ? <Lightbulb size={19} /> : <LightbulbOff size={19} />}
              {lit ? t('关灯', 'Lights off') : t('开灯', 'Lights on')}
            </button>}
            <button className={styles.control} type="button" onClick={() => void setQuery({ view: journal ? 'cabinet' : 'journal' })}>
              {journal ? <PanelsTopLeft size={18} /> : <BookOpen size={18} />}
              {journal ? t('陈列柜', 'Cabinet') : t('收藏手记', 'Journal')}
            </button>
            <HeaderToggles />
          </div>
        </header>
        <div className={styles.heading}>
          <div>
            <h1>{journal ? t('收藏手记', 'Collection journal') : t('魔方档案馆', 'Cube archive')}</h1>
            <p>{t(`始藏于 ${firstYear} 年`, `Collecting since ${firstYear}`)}<span>{t(`共 ${collection.length} 件藏品`, `${collection.length} puzzles`)}</span></p>
          </div>
          <LiquidGlassChips<Filter> ariaLabel={t('按用途筛选', 'Filter by use')} value={group}
            items={filters.map(value => ({ value, label: labels[value] }))}
            onChange={value => void setQuery({ group: value, cube: null })} />
        </div>
      </>}
      {journal ? <>
        <Journal items={items} open={open} />
        {entry && <ArchiveCard entry={entry} dismiss={dismiss} step={step} />}
      </> : <Cabinet items={items} editor={editor} open={open} lit={lit} entry={entry} dismiss={dismiss} step={step} />}
    </div>
  </main>;
}
