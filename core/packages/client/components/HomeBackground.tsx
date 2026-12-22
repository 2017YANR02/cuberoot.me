'use client';

import { SceneCanvas } from '@cuberoot/app-ui/appearance';
import { useEffectiveTheme } from '@/lib/theme';
import { useBackgroundPreview } from './SiteBackground';
import { useHomeBackgroundChoice, useHomeScene } from '@/hooks/useHomeBackgroundChoice';
import { usePagePaintsBackdrop } from '@/lib/installed-content';

export { SceneCanvas };

export default function HomeBackground() {
  const theme = useEffectiveTheme();
  const [choice] = useHomeBackgroundChoice(theme);
  const [savedScene] = useHomeScene(theme);
  const preview = useBackgroundPreview(theme);
  const scene = (preview?.choice ?? choice) === 'transparent' ? preview?.scene ?? savedScene : null;
  const paint = usePagePaintsBackdrop();
  return paint && scene ? <SceneCanvas scene={scene} /> : null;
}
