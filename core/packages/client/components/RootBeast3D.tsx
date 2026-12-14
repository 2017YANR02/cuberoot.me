'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { tr } from '@/i18n/tr';
import type { Clip, Player } from '@/lib/rootbeast3d/player';

export default function RootBeast3D({ clip, label, player, onReady, still = false }: {
  clip: Clip;
  label?: string;
  player?: RefObject<Player | null>;
  onReady?: (paused: boolean) => void;
  still?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; }, [onReady]);
  useEffect(() => {
    let live = true;
    let instance: Player | undefined;
    void import('@/lib/rootbeast3d/player').then(async ({ attach, ready: loaded }) => {
      await loaded;
      if (!live || !ref.current) return;
      instance = attach(ref.current, clip, !!player, still);
      if (player) player.current = instance;
      ready.current?.(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }).catch(err => {
      if (live) {
        console.error('Root Beast 3D', err);
        setFailed(true);
      }
    });
    return () => {
      live = false;
      instance?.dispose();
      if (player) player.current = null;
    };
  }, [clip, player, still]);

  if (failed) return <span role="status">{tr({ zh: '无法加载 3D 场景', en: 'Could not load 3D scene' })}</span>;
  return <canvas ref={ref} data-rootbeast-3d={clip.id}
    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block',
      cursor: player ? 'grab' : undefined, touchAction: player ? 'none' : undefined }}
    role={player ? 'img' : undefined} aria-label={label} aria-hidden={!label}
    tabIndex={player ? 0 : undefined}
    onPointerDown={event => {
      if (!player || event.button !== 0 || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }}
    onPointerMove={event => {
      const last = drag.current;
      if (!last || last.id !== event.pointerId) return;
      const width = event.currentTarget.clientWidth;
      player?.current?.orbit((last.x - event.clientX) / width, (event.clientY - last.y) / width);
      last.x = event.clientX;
      last.y = event.clientY;
    }}
    onLostPointerCapture={() => { drag.current = null; }}
    onDoubleClick={() => player?.current?.reset()}
    onKeyDown={event => {
      if (!player || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') player.current?.reset();
      else player.current?.orbit(event.key === 'ArrowLeft' ? -.0625 : event.key === 'ArrowRight' ? .0625 : 0,
        event.key === 'ArrowUp' ? .05 : event.key === 'ArrowDown' ? -.05 : 0);
    }}
  />;
}
