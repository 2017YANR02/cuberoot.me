import { useEffect, useState, useSyncExternalStore } from 'react';
import { center, frame, type Draft, type Scheme } from './wallpaper';

let preview: Draft | undefined;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function previewPhoto(value?: Draft) {
  preview = value;
  listeners.forEach(fn => fn());
}
export function usePhotoPreview() {
  return useSyncExternalStore(subscribe, () => preview, () => undefined);
}

export function useViewport() {
  const [size, set] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const resize = () => set({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return size;
}

export function WallpaperImage({ photo, scheme, size }: {
  photo: Draft; scheme: Scheme; size?: { w: number; h: number };
}) {
  const viewport = useViewport();
  const { w, h } = size ?? viewport;
  const [src, set] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(photo.blob);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [photo.blob]);
  const settings = photo[scheme];
  const crop = settings[h > w ? 'portrait' : 'landscape'] ?? settings.landscape ?? settings.portrait ?? center;
  return src ? <img alt="" draggable={false} data-glisse-backdrop="" src={src}
    style={{ position: 'absolute', ...frame(photo, crop, w, h), maxWidth: 'none', maxHeight: 'none',
      pointerEvents: 'none', opacity: settings.opacity / 100, filter: settings.blur ? 'blur(' + settings.blur + 'px)' : undefined }} /> : null;
}
