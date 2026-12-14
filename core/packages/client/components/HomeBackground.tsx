'use client';

import { useEffect, useRef, useState } from 'react';
import type { HomeScene } from '@cuberoot/shared/appearance';
import { useEffectiveTheme } from '@/lib/theme';
import { useBackgroundPreview } from './SiteBackground';
import { useHomeBackgroundChoice, useHomeScene } from '@/hooks/useHomeBackgroundChoice';
import { mountHomeScene } from './home-scene';

export default function HomeBackground() {
  const theme = useEffectiveTheme();
  const [choice] = useHomeBackgroundChoice(theme);
  const [savedScene] = useHomeScene(theme);
  const preview = useBackgroundPreview(theme);
  const scene = (preview?.choice ?? choice) === 'transparent' ? preview?.scene ?? savedScene : null;
  return scene && <SceneCanvas scene={scene} />;
}

export function SceneCanvas({ scene, demo = false, paused = false }: {
  scene: HomeScene; demo?: boolean; paused?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [generation, setGeneration] = useState(0);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    if (!canvas.current) return;
    return mountHomeScene(canvas.current, scene, fallback ? undefined : reason => {
      if (reason === 'fallback') setFallback(true);
      setGeneration(n => n + 1);
    });
  }, [scene, generation, fallback, demo]);
  return <canvas key={scene + generation} ref={canvas} className={demo ? 'water-experiment' : 'home-scene'}
    data-scene={scene} data-demo={demo || undefined} data-paused={paused || undefined}
    data-glisse-backdrop="" aria-hidden="true" />;
}
