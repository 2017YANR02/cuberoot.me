'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { HOME_BACKGROUND_ASSETS, resolveHomeBackground, type HomeBackgroundChoice } from '@cuberoot/shared/appearance';
import './appearance-background.css';

/** One decorative layer; hosts provide asset origins, never executable code. */
export function AppearanceBackground({ choice, scheme, assetRoot = HOME_BACKGROUND_ASSETS, enabled = true, manageDocument = true }: {
  choice: HomeBackgroundChoice;
  scheme: 'light' | 'dark';
  assetRoot?: string;
  enabled?: boolean;
  manageDocument?: boolean;
}) {
  const scene = resolveHomeBackground(choice, scheme);
  const source = scene ? `${assetRoot.replace(/\/$/, '')}/${scene.id}.webp` : null;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  useEffect(() => { setFailedSource(null); }, [choice, scheme, assetRoot]);
  const active = enabled && scene && source !== failedSource;
  const material = active ? scene.id : null;
  const imageFailed = enabled && source !== null && source === failedSource;
  useEffect(() => {
    if (!manageDocument) return;
    // An image temporarily replaces the host's default material.
    const hostMaterial = document.body.getAttribute('data-site-scenery');
    if (material) document.body.dataset.siteScenery = material;
    document.body.toggleAttribute('data-site-scenery-failed', imageFailed);
    return () => {
      if (hostMaterial === null) delete document.body.dataset.siteScenery;
      else document.body.dataset.siteScenery = hostMaterial;
      document.body.removeAttribute('data-site-scenery-failed');
    };
  }, [material, imageFailed, manageDocument]);
  if (!active || !source) return null;
  return <div className="site-scenery" aria-hidden="true"
    style={{ '--site-scene-position': scene.position } as CSSProperties}>
    {/* Reuse the image so the previous frame can stay visible while the next source loads. */}
    <img data-glisse-backdrop="" src={source} alt="" onError={() => setFailedSource(source)} />
  </div>;
}
