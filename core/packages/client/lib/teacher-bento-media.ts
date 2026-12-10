import { useEffect, useState } from 'react';
import { reducePortablePhotoAspect, type TeacherPhotoMeta } from '@cuberoot/shared/platform';
import type { TileSize } from './teacher-bento-layout';

type Photo = { id: number; url: string };
type Dimensions = TeacherPhotoMeta[string];
export type PhotoAspect = readonly [width: number, height: number];

export const reducePhotoRatio = reducePortablePhotoAspect;

export function formatPhotoRatio(aspect: PhotoAspect): string {
  return reducePhotoRatio(aspect).join(':');
}

export function photoOrientation({ w, h }: Dimensions) {
  const ratio = w / h;
  return ratio < .85 ? 'portrait' : ratio > 1.18 ? 'landscape' : 'square';
}

export function pickBestPhotos<T extends { id: number }>(photos: readonly T[], slots: readonly PhotoAspect[], photoMeta: TeacherPhotoMeta = {}) {
  const remaining = [...new Map(photos.map(photo => [photo.id, photo])).values()];
  if (remaining.some(photo => !photoMeta[photo.id])) return remaining.slice(0, slots.length);
  return slots.slice(0, remaining.length).map(([w, h]) => {
    const target = w / h;
    let best = 0;
    let distance = Infinity;
    for (const [index, photo] of remaining.entries()) {
      const size = photoMeta[photo.id];
      const loss = Math.abs(Math.log(size.w / size.h / target));
      if (loss < distance) {
        best = index;
        distance = loss;
      }
    }
    return remaining.splice(best, 1)[0];
  });
}

export function photoAspects(size: TileSize, kind: 'card' | 'embed' | 'teaching', cover = false, count?: number): PhotoAspect[] {
  if (size.shape === 'strip') return [[1, 1]];
  const large = size.tier === 'lg' || size.tier === 'xl';
  const main: PhotoAspect = cover ? [size.w, size.h]
    : size.shape === 'portrait' ? [4, 5] : size.shape === 'compact' ? [1, 1] : [16, 10];
  if (kind === 'teaching') {
    const row: PhotoAspect = [4, 3];
    if (count === 2) return [row, row];
    return [count && count > 4 ? row : main, row, row, row, row, row, row, row];
  }
  if (kind === 'card') {
    if (cover || size.shape === 'compact') return [main];
    const split: PhotoAspect = size.shape === 'portrait' ? [1, 1] : [4, 5];
    return [size.shape === 'landscape' ? [1, 1] : main, split, split, split];
  }
  return large ? [main, [1, 1], [4, 3], [3, 4]] : [main];
}

const measurements = new Map<string, Promise<Dimensions | undefined>>();

function measurePhoto(url: string) {
  const cached = measurements.get(url);
  if (cached) return cached;
  const pending = new Promise<Dimensions | undefined>(resolve => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth && image.naturalHeight ? { w: image.naturalWidth, h: image.naturalHeight } : undefined);
    image.onerror = () => resolve(undefined);
    image.src = url;
  });
  if (measurements.size >= 128) measurements.delete(measurements.keys().next().value!);
  measurements.set(url, pending);
  return pending;
}

export function useTeacherPhotoMeta(photos: readonly Photo[], saved: TeacherPhotoMeta = {}): TeacherPhotoMeta {
  const [measured, setMeasured] = useState<Record<string, Dimensions>>({});
  const missing = JSON.stringify([...new Set(photos.filter(photo => !saved[photo.id]).map(photo => photo.url))]);
  useEffect(() => {
    const urls = JSON.parse(missing) as string[];
    if (!urls.length) return;
    let current = true;
    void Promise.all(urls.map(async url => [url, await measurePhoto(url)] as const)).then(values => {
      if (current) setMeasured(Object.fromEntries(values.filter((entry): entry is readonly [string, Dimensions] => Boolean(entry[1]))));
    });
    return () => { current = false; };
  }, [missing]);
  const meta = { ...saved };
  for (const photo of photos) {
    if (!meta[photo.id] && measured[photo.url]) meta[photo.id] = measured[photo.url];
  }
  return meta;
}

export function defaultTeacherMediaPosition(size?: TileSize): 'top' | 'left' {
  return size?.shape === 'landscape' || size?.shape === 'strip' ? 'left' : 'top';
}

export function effectiveTeacherMediaPosition(position: import('@cuberoot/shared/platform').TeacherMediaPosition, width: number) {
  if (width < 320) {
    if (position === 'left') return 'top';
    if (position === 'right') return 'bottom';
  }
  return position;
}

export function teacherMediaRatio(value: number, snap = false) {
  const bounded = Math.min(.75, Math.max(.25, value));
  const target = snap ? [.33, .5, .67].find(ratio => Math.abs(ratio - bounded) <= .025 + Number.EPSILON) : undefined;
  return target ?? Math.round(bounded * 100) / 100;
}
