'use client';

import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, FlaskConical, Library, PackageOpen, Volume2, VolumeX, X } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { Tooltip } from '@/components/Tooltip';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { historyHref, localized, puzzleForSize } from '@/lib/wca-hardware/events';
import type { FactoryChoice } from '../factorySelection';
import type { LabSource } from './lab/choices';
import styles from './Showroom.module.css';

// Local next dev compiles dynamic imports on their first interaction. Keep
// release builds split so other puzzles never have to download these scenes.
const { Unbox, Lab, ProductProfile, Cabinet } = process.env.NODE_ENV === 'development'
  ? require('./panels.dev') as typeof import('./panels.dev')
  : {
    Unbox: lazy(() => import('./Unbox')),
    Lab: lazy(() => import('./Lab')),
    ProductProfile: lazy(() => import('./ProductProfile')),
    Cabinet: lazy(() => import('./Cabinet')),
  };

export type View = 'unbox' | 'profile' | 'lab' | 'cabinet';

function views() {
  return [
    { value: 'unbox', label: tr({ zh: '开箱', en: 'Unbox' }), Icon: PackageOpen },
    { value: 'profile', label: tr({ zh: '档案', en: 'Details' }), Icon: BookOpen },
    { value: 'lab', label: tr({ zh: '实验室', en: 'Lab' }), Icon: FlaskConical },
    { value: 'cabinet', label: tr({ zh: '收藏柜', en: 'Shelf' }), Icon: Library },
  ] as const;
}

export function ShowroomActions({ onOpen }: { onOpen: (view: View) => void }) {
  const t = useT();
  return <div className={styles.actions}>
    {views().map(({ value, Icon, label }) =>
      <button data-hardware-control type="button" key={value} className={value === 'unbox' ? 'btn-primary' : undefined}
        onClick={() => onOpen(value)} aria-haspopup="dialog">
        <Icon size={16} aria-hidden />
        {value === 'unbox' ? t('一键开箱', 'Unbox') : value === 'profile' ? t('产品档案', 'Details') : label}
      </button>)}
  </div>;
}

// A GPU or download error in a preview must not take down the simulator.
class PreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className={styles.status} role="alert">
      {tr({ zh: '预览加载失败，请关闭后重试。', en: 'Preview unavailable. Close and try again.' })}
    </div> : this.props.children;
  }
}

export default function Showroom({ stock, initial, onClose, sound, onSound }: {
  stock: LabSource;
  initial: View;
  onClose: () => void;
  sound: boolean;
  onSound: (enabled: boolean) => void;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState(initial);
  const [preview, setPreview] = useState<FactoryChoice>();
  const [opening, setOpening] = useState<'play' | 'box' | 'kit'>(initial === 'unbox' ? 'play' : 'box');
  const next = useRef<FactoryChoice | undefined>(undefined);
  const { motionRef, close, isClosing } = useDialogMotion(() => {
    onClose();
    if (next.current) stock.applySetup?.(next.current);
  });
  const backdrop = useModalDismiss(close);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  const active = preview ? { ...stock, selected: preview,
    archiveHref: historyHref(puzzleForSize[preview.product.event], stock.discipline, preview) } : stock;
  const { product, edition } = active.selected;
  const apply = (choice: FactoryChoice) => {
    next.current = choice;
    close();
  };
  const toggleSound = sound ? t('静音', 'Mute') : t('开启声音', 'Enable sound');
  const custom = 'samples' in stock;
  const name = custom ? t('魔方根设计对比', 'Compare CubeRoot designs') : tr(localized(product.name));
  return createPortal(
    <dialog className={styles.layer} ref={dialog} role="dialog" aria-label={name}
      onCancel={event => { event.preventDefault(); close(); }}>
      <div className={styles.scrim} ref={motionRef} {...backdrop}>
        <div className={styles.panel}>
          <header className={styles.head}>
            <div className={styles.title}><strong>{name}</strong>{!custom && <span>{tr(localized(edition.name))}</span>}</div>
            {custom ? <span /> : <LiquidGlassChips<View> ariaLabel={t('体验项目', 'Explore')} items={views()} value={view}
              className={styles.tabs} onChange={value => {
                if (value === view) return;
                setOpening('box');
                setView(value);
                if (value === 'cabinet') setPreview(undefined);
              }} />}
            <div className={styles.tools}>
              <Tooltip content={toggleSound}>{tip => <button data-hardware-control {...tip} type="button" aria-label={toggleSound}
                onClick={() => onSound(!sound)}>{sound ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>}</Tooltip>
              <button data-hardware-control type="button" onClick={close} aria-label={t('关闭', 'Close')}><X size={21}/></button>
            </div>
          </header>
          <div className={styles.content} data-view={view} key={view}>
            <PreviewBoundary>
              <Suspense fallback={<div className={styles.status}><LoadingIndicator /></div>}>
                {view === 'unbox' && <Unbox choice={active.selected} plainCaps={active.plainCaps} sound={!isClosing && sound}
                  opening={opening} closing={isClosing} onDone={close} fromShelf={!!preview}
                  onUse={apply} onLab={() => setView('lab')} />}
                {view === 'lab' && <Lab stock={active} sound={!isClosing && sound} onApply={apply}/>}
                {view === 'profile' && !('samples' in active) && <ProductProfile stock={active} inspect={() => {
                  setOpening('kit');
                  setView('unbox');
                }}/>}
                {view === 'cabinet' && <Cabinet current={stock.selected} discipline={stock.discipline} onApply={apply} onUnbox={choice => {
                  setPreview(choice);
                  setOpening('play');
                  setView('unbox');
                }}/>}
              </Suspense>
            </PreviewBoundary>
          </div>
        </div>
      </div>
    </dialog>, document.body);
}
