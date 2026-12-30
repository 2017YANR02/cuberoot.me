'use client';

import { useEffect, useRef, useState } from 'react';
import { trFor, useLang } from '@/i18n/tr';
import { AtlasProvider } from './AtlasData';
import AtlasExplorer from './AtlasExplorer';
import { atlasRegions, type AtlasRegionId } from './regions';
import type { AtlasMode, VisitScene } from './map-regions';

type Props = { initialMode: AtlasMode; onClose: () => void; visit: VisitScene };

function containTab(panel: HTMLElement, event: KeyboardEvent) {
  // MapLibre adds markers, links and an attribution summary as the view moves.
  // Re-read the two ends so a covered marker or inactive canvas cannot win.
  const controls = [...panel.querySelectorAll<HTMLElement>('a[href], button, input, summary, [tabindex]')]
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]')
      && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
  const first = controls[0], last = controls.at(-1);
  const active = document.activeElement;
  if (active && panel.contains(active) && active !== panel && active !== (event.shiftKey ? first : last)) return;
  event.preventDefault();
  ((event.shiftKey ? last : first) ?? panel).focus({ preventScroll: true });
}

export default function CityAtlas({ initialMode, onClose, visit }: Props) {
  const t = trFor(useLang());
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<'liandao' | null>(null);
  const [selected, setSelected] = useState<AtlasRegionId | null>('shanghai');
  const [mode, setMode] = useState(initialMode);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const root = panel.current;
      if (!root || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Tab') return containTab(root, event);
      if (event.key !== 'Escape' || place || event.repeat || event.keyCode === 229) return;
      event.preventDefault();
      // usePopoverDismiss defers Escape to the containing modal. Toggle the
      // owner's button so both the region and photo menus keep their state.
      const open = [...root.querySelectorAll<HTMLButtonElement>('button[aria-expanded="true"][aria-controls]')];
      const active = document.activeElement;
      const trigger = open.find(button => button === active ||
        document.getElementById(button.getAttribute('aria-controls')!)?.contains(active)) ?? open.at(-1);
      // MapLibre also opens credits automatically on small viewports. They
      // should only consume Escape when keyboard focus is in that control.
      const control = trigger ?? active?.closest('.maplibregl-ctrl-attrib.maplibregl-compact[open]')?.querySelector('summary');
      if (control) {
        control.click();
        control.focus({ preventScroll: true });
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [onClose, place]);
  return <div ref={panel} role="dialog" aria-modal="true" tabIndex={-1}
    aria-label={t({ zh: '世界地图', en: 'World map' })}>
    <AtlasProvider regions={atlasRegions}>
      <AtlasExplorer place={place} setPlace={setPlace} selected={selected} setSelected={setSelected}
        mode={mode} setMode={setMode} onClose={onClose} visit={visit} />
    </AtlasProvider>
  </div>;
}
