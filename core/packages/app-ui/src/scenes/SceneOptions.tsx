'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import BoolToggle from '@cuberoot/timer-ui/bool-toggle';
import { useDropSound } from './drop-sound';
import { Check } from 'lucide-react';
import type { HomeScene, HomeBackgroundChoice } from '@cuberoot/shared/appearance';

const HomeSceneThumbnail = lazy(() => import('./HomeSceneThumbnail'));

export const HOME_SCENES = {
  tide: { zh: '水光', en: 'Water' },
  tiles: { zh: '方糖', en: 'Tiles' },
} as const;

export function SceneOptions({ language, theme, scene, choice, onSelect, onPreview, children }: {
  language: 'zh' | 'en'; theme: 'light' | 'dark'; scene: HomeScene; choice: HomeBackgroundChoice;
  onSelect: (id: HomeScene) => void; onPreview?: (id: HomeScene | null) => void; children: ReactNode;
}) {
  const [sound, setSound] = useDropSound();
  return <>
    <div className="site-background-category site-background-dynamic">
      <strong>{{ zh: '动态', en: 'Dynamic' }[language]}</strong>
      {children}
    </div>
    {(['tide', 'tiles'] as const).map(id => {
      const selected = choice === 'transparent' && scene === id;
      const preview = () => onPreview?.(id);
      return <button key={id} type="button" className="site-background-option" aria-pressed={selected}
        onPointerEnter={event => { if (event.pointerType !== 'touch') preview(); }}
        onFocus={preview} onBlur={() => onPreview?.(null)}
        onClick={() => { onSelect(id); onPreview?.(null); }}>
        <Suspense fallback={<span className="home-scene-thumbnail" />}><HomeSceneThumbnail scene={id} scheme={theme} /></Suspense>
        <span className="site-background-caption">{HOME_SCENES[id][language]}
          <span className="site-background-check">{selected && <Check size={13} />}</span></span>
      </button>;
    })}
    <BoolToggle className="water-sound" value={sound} onChange={setSound}
      label={{ zh: '水波音效', en: 'Ripple sounds' }[language]} />
  </>;
}
