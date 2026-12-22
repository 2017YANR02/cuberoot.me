'use client';

import { openInstalledAppearance, useInstalledShellNavigation } from '@/lib/installed-shell-navigation';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AppearanceBackground, AppearanceBackgroundControl } from '@cuberoot/app-ui/appearance';
import { Check } from '@app-foundation/icons/lucide';
import type { HomeScene } from '@cuberoot/shared/appearance';
import dynamic from 'next/dynamic';
import { useHomeBackgroundChoice, useHomeScene } from '@/hooks/useHomeBackgroundChoice';
import { HOME_BACKGROUND_ASSETS as ASSET_ROOT, type HomeBackgroundChoice } from '@/lib/home-backgrounds';
import { tr, useLang } from '@/i18n/tr';
import { useEffectiveTheme } from '@/lib/theme';
import AppLink from './AppLink';
import WaterSoundButton from './WaterSoundButton';
import './site-background.css';

// Keep the scene renderers out of the global shell until the gallery opens.
const HomeSceneThumbnail = dynamic(() => import('./HomeSceneThumbnail'));

const BACKGROUND_PREVIEW_EVENT = 'site-background-preview';
type BackgroundPreview = { theme: 'light' | 'dark'; choice: HomeBackgroundChoice; scene?: HomeScene } | null;
export function previewBackground(value: BackgroundPreview) {
  window.dispatchEvent(new CustomEvent(BACKGROUND_PREVIEW_EVENT, { detail: value }));
}
export function endBackgroundPreview() { previewBackground(null); }

export function useBackgroundPreview(theme: 'light' | 'dark') {
  const [preview, setPreview] = useState<BackgroundPreview>(null);
  useEffect(() => {
    const sync = (event: Event) => setPreview((event as CustomEvent<BackgroundPreview>).detail);
    window.addEventListener(BACKGROUND_PREVIEW_EVENT, sync);
    return () => window.removeEventListener(BACKGROUND_PREVIEW_EVENT, sync);
  }, []);
  return preview?.theme === theme ? preview : null;
}

/** One document-level landscape; preference and assets retain their existing keys. */
export default function SiteBackground({ manageDocument = true }: { manageDocument?: boolean } = {}) {
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [savedChoice] = useHomeBackgroundChoice(theme);
  const choice = useBackgroundPreview(theme)?.choice ?? savedChoice;
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const sync = () => {
      frame = 0;
      const scheme = getComputedStyle(document.documentElement).getPropertyValue('--site-color-scheme').trim();
      setTheme(scheme === 'dark' ? 'dark' : 'light');
      setReady(true);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    sync();
    // Route changes and root palette updates are sufficient. List and counter
    // updates elsewhere in the document must not trigger style recalculation.
    const rootObserver = new MutationObserver(schedule);
    rootObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme', 'data-contrast'] });
    const media = matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', schedule);
    window.addEventListener('theme-change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      rootObserver.disconnect();
      media.removeEventListener('change', schedule);
      window.removeEventListener('theme-change', schedule);
    };
  }, [pathname]);

  return <AppearanceBackground choice={choice} scheme={theme} enabled={ready && !pathname?.startsWith('/auth/')} manageDocument={manageDocument} />;
}

export const HOME_SCENES = {
  tide: { zh: '水光', en: 'Water' },
  tiles: { zh: '方糖', en: 'Tiles' },
} as const;

export function DynamicBackgroundOptions() {
  const theme = useEffectiveTheme();
  const language = useLang();
  const [scene, selectScene] = useHomeScene(theme);
  const [choice] = useHomeBackgroundChoice(theme);
  return <>
    <div className="site-background-category site-background-dynamic">
      <strong>{tr({ zh: '动态', en: 'Dynamic' })}</strong>
      <AppLink href="/water" onClick={endBackgroundPreview}>{tr({ zh: '双源干涉', en: 'Wave interference' })}</AppLink>
      <WaterSoundButton />
    </div>
    {(['tide', 'tiles'] as const).map(id => {
      const selected = choice === 'transparent' && scene === id;
      const preview = () => previewBackground({ theme, choice: 'transparent', scene: id });
      return <button key={id} type="button" className="site-background-option" aria-pressed={selected}
        onPointerEnter={event => { if (event.pointerType !== 'touch') preview(); }}
        onFocus={preview} onBlur={endBackgroundPreview}
        onClick={() => { selectScene(id); endBackgroundPreview(); }}>
        <HomeSceneThumbnail scene={id} scheme={theme} />
        <span className="site-background-caption">{HOME_SCENES[id][language]}
          <span className="site-background-check">{selected && <Check size={13} />}</span></span>
      </button>;
    })}
  </>;
}

/** The same expanded selector is available in every appearance menu. */
export function SiteBackgroundControl() {
  const installed = useInstalledShellNavigation();
  const theme = useEffectiveTheme();
  const [, selectOther] = useHomeBackgroundChoice(theme === 'light' ? 'dark' : 'light');
  const [choice, selectBackground] = useHomeBackgroundChoice(theme);
  const language = useLang();
  useEffect(() => endBackgroundPreview, [theme]);
  return <AppearanceBackgroundControl managePhotos={installed ? openInstalledAppearance : undefined} language={language} choice={choice} scheme={theme} assetRoot={ASSET_ROOT} dynamicOptions={<DynamicBackgroundOptions />}
    onApplyPhoto={both => { selectBackground('auto'); if (both) selectOther('auto'); }}
    onChange={value => { selectBackground(value); endBackgroundPreview(); }}
    onPreview={value => previewBackground(value === null ? null : { theme, choice: value })} />;
}
