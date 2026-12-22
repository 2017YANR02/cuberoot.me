'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { publicBackgroundAsset } from './background-asset';
import { resolveHomeBackground, type HomeBackgroundChoice, type HomeScene } from '@cuberoot/shared/appearance';
import { SceneCanvas } from './scenes/SceneCanvas';
import './appearance-background.css';
import { usePhoto, useWallpaperId } from './wallpaper';
import { WallpaperImage, usePhotoPreview } from './WallpaperImage';

/** One decorative layer; hosts provide asset origins, never executable code. */
export function AppearanceBackground({ choice, scheme, homeScene, backgroundAsset = publicBackgroundAsset, enabled = true, manageDocument = true, paint = true }: {
  choice: HomeBackgroundChoice;
  homeScene?: HomeScene;
  scheme: 'light' | 'dark';
  backgroundAsset?: typeof publicBackgroundAsset;
  enabled?: boolean;
  manageDocument?: boolean;
  /** Keep document material tokens when an installed host paints the image. */
  paint?: boolean;
}) {
  const scene = resolveHomeBackground(choice, scheme);
  const source = scene ? backgroundAsset(scene.id) : null;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  useEffect(() => { setFailedSource(null); }, [choice, scheme, backgroundAsset]);
  const active = enabled && scene && source !== failedSource;
  const dynamic = enabled && choice === 'transparent' ? homeScene : undefined;
  const stored = usePhoto(useWallpaperId(scheme, enabled && paint ? choice : 'none'));
  const preview = usePhotoPreview();
  const photo = enabled && (preview ?? stored);
  const material = photo ? 'custom' : active ? scene.id : dynamic ?? null;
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
  if (!paint) return null;
  if (photo) return <div className="site-scenery wall-photo" aria-hidden="true">
    <WallpaperImage photo={photo} scheme={scheme} />
  </div>;
  if (dynamic) return <SceneCanvas scene={dynamic} />;
  if (!active || !source) return null;
  return <div className="site-scenery" aria-hidden="true"
    style={{ '--site-scene-position': scene.position } as CSSProperties}>
    {/* Reuse the image so the previous frame can stay visible while the next source loads. */}
    <img data-glisse-backdrop="" src={source} alt="" onError={() => setFailedSource(source)} />
  </div>;
}
