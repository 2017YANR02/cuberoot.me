'use client';

import { openInstalledAppearance, useInstalledShellNavigation } from '@/lib/installed-shell-navigation';
import { usePagePaintsBackdrop } from '@/lib/installed-content';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AppearanceBackground, AppearanceBackgroundControl } from '@cuberoot/app-ui/appearance';
import { SceneOptions } from '@cuberoot/app-ui/appearance';
export { HOME_SCENES } from '@cuberoot/app-ui/appearance';
import type { HomeScene } from '@cuberoot/shared/appearance';
import { useHomeBackgroundChoice, useHomeScene } from '@/hooks/useHomeBackgroundChoice';
import type { HomeBackgroundChoice } from '@/lib/home-backgrounds';
import { tr, useLang } from '@/i18n/tr';
import { useEffectiveTheme } from '@/lib/theme';
import AppLink from './AppLink';
import WaterSoundButton from './WaterSoundButton';
import './site-background.css';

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
  const paint = usePagePaintsBackdrop();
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

  return <AppearanceBackground choice={choice} scheme={theme} enabled={ready && !pathname?.startsWith('/auth/')}
    paint={paint} manageDocument={manageDocument} />;
}

export function DynamicBackgroundOptions() {
  const theme = useEffectiveTheme();
  const language = useLang();
  const [scene, selectScene] = useHomeScene(theme);
  const [choice] = useHomeBackgroundChoice(theme);
  return <SceneOptions language={language} theme={theme} scene={scene} choice={choice}
    onSelect={selectScene} onPreview={id => previewBackground(id ? { theme, scene: id, choice: 'transparent' } : null)}>
    <AppLink href="/water" onClick={endBackgroundPreview}>{tr({ zh: '双源干涉', en: 'Wave interference' })}</AppLink>
    <WaterSoundButton />
  </SceneOptions>;
}

/** The same expanded selector is available in every appearance menu. */
export function SiteBackgroundControl() {
  const installed = useInstalledShellNavigation();
  const theme = useEffectiveTheme();
  const [, selectOther] = useHomeBackgroundChoice(theme === 'light' ? 'dark' : 'light');
  const [choice, selectBackground] = useHomeBackgroundChoice(theme);
  const language = useLang();
  useEffect(() => endBackgroundPreview, [theme]);
  return <AppearanceBackgroundControl managePhotos={installed ? openInstalledAppearance : undefined} language={language} choice={choice} scheme={theme} dynamicOptions={<DynamicBackgroundOptions />}
    onApplyPhoto={both => { selectBackground('auto'); if (both) selectOther('auto'); }}
    onChange={value => { selectBackground(value); endBackgroundPreview(); }}
    onPreview={value => previewBackground(value === null ? null : { theme, choice: value })} />;
}
