'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { getRootBeastScene } from '@/lib/deskpet-rootbeast';
import type { Clip, Player } from '@/lib/rootbeast3d/player';

export default function RootBeast3D({ clip, label, player, onReady, onFallback, still = false }: {
  clip: Clip;
  label?: string;
  player?: RefObject<Player | null>;
  onFallback?: () => void;
  onReady?: (paused: boolean) => void;
  still?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = useRef(onReady);
  const fallback = useRef(onFallback);
  useEffect(() => { ready.current = onReady; fallback.current = onFallback; }, [onReady, onFallback]);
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
        console.warn('Using the pre-rendered Root Beast scene', err);
        setFailed(true);
        fallback.current?.();
      }
    });
    return () => {
      live = false;
      instance?.dispose();
      if (player) player.current = null;
    };
  }, [clip, player, still]);

  if (failed) {
    const film = getRootBeastScene('rootbeast:' + clip.id);
    return <picture style={{ display:'block', width:'100%', height:'100%' }}>
      {!still && <source media="(prefers-reduced-motion: no-preference)" srcSet={film?.src} />}
      <img src={film?.posterSrc} alt={label ?? ''} style={{ width:'100%', height:'100%', objectFit:'contain' }} />
    </picture>;
  }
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
