'use client';

import { useEffect, useRef } from 'react';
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
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current && scene) return mountHomeScene(canvas.current, scene);
  }, [scene]);
  if (!scene) return null;
  return <canvas ref={canvas} className="home-scene" data-scene={scene} data-glisse-backdrop="" aria-hidden="true" />;
}
