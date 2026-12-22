'use client';

import { useEffect, useRef, useState } from 'react';
import type { HomeScene } from '@cuberoot/shared/appearance';

export function SceneCanvas({ scene, demo = false, paused = false }: {
  scene: HomeScene; demo?: boolean; paused?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [generation, setGeneration] = useState(0);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    // The appearance entry is global. Only active scenes need the simulation.
    void import('./home-scene').then(({ mountHomeScene }) => {
      if (disposed) return;
      cleanup = mountHomeScene(element, scene, fallback ? undefined : reason => {
        if (reason === 'fallback') setFallback(true);
        setGeneration(n => n + 1);
      });
    }).catch(() => { /* Keep the CSS backdrop when the optional chunk is offline. */ });
    return () => { disposed = true; cleanup?.(); };
  }, [scene, generation, fallback, demo]);
  return <canvas key={scene + generation} ref={canvas} className={demo ? 'water-experiment' : 'home-scene'}
    data-scene={scene} data-demo={demo || undefined} data-paused={paused || undefined}
    data-glisse-backdrop="" aria-hidden="true" />;
}
