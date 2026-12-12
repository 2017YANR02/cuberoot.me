import type { LucideIcon } from 'lucide-react';
import type { Msg } from '@/i18n/tr';
import type { CubePose } from './cube-motion';

export type CubeFace = 'system' | 'compute' | 'design' | 'build' | 'operations' | 'ecosystem';

export interface DevEntry {
  href: string;
  name: Msg;
  description: Msg;
}

export interface DevFace {
  id: CubeFace;
  name: Msg;
  icon: LucideIcon;
  entries: DevEntry[];
}

export type WcaFaceCode = 'F' | 'U' | 'R' | 'L' | 'D' | 'B';

export interface WcaFaceMeta {
  code: WcaFaceCode;
  cssVar: string;
  fallbackHex: string;
  normal: readonly [number, number, number];
  right: readonly [number, number, number];
  down: readonly [number, number, number];
  viewPose: CubePose;
}

/**
 * Authentic WCA BOY color scheme (U=White, F=Green, R=Red, B=Blue, L=Orange, D=Yellow)
 * mapped onto CubeRoot's native semantic tokens so every face adapts to dark/light themes.
 */
export const WCA_FACE_META: Record<CubeFace, WcaFaceMeta> = {
  system: {
    code: 'F',
    cssVar: 'var(--dev-face-f)',
    fallbackHex: '#4ea877',
    normal: [0, 0, 1],
    right: [1, 0, 0],
    down: [0, -1, 0],
    viewPose: { x: 22, y: -26 },
  },
  compute: {
    code: 'U',
    cssVar: 'var(--dev-face-u)',
    fallbackHex: '#e6e0d5',
    normal: [0, 1, 0],
    right: [1, 0, 0],
    down: [0, 0, 1],
    viewPose: { x: 68, y: -26 },
  },
  design: {
    code: 'R',
    cssVar: 'var(--dev-face-r)',
    fallbackHex: '#d95b57',
    normal: [1, 0, 0],
    right: [0, 0, -1],
    down: [0, -1, 0],
    viewPose: { x: 22, y: -116 },
  },
  build: {
    code: 'L',
    cssVar: 'var(--dev-face-l)',
    fallbackHex: '#d97757',
    normal: [-1, 0, 0],
    right: [0, 0, 1],
    down: [0, -1, 0],
    viewPose: { x: 22, y: 64 },
  },
  operations: {
    code: 'D',
    cssVar: 'var(--dev-face-d)',
    fallbackHex: '#d4a259',
    normal: [0, -1, 0],
    right: [1, 0, 0],
    down: [0, 0, -1],
    viewPose: { x: -68, y: -26 },
  },
  ecosystem: {
    code: 'B',
    cssVar: 'var(--dev-face-b)',
    fallbackHex: '#4a90e2',
    normal: [0, 0, -1],
    right: [-1, 0, 0],
    down: [0, -1, 0],
    viewPose: { x: 22, y: 154 },
  },
};

/** Symmetric 3x3 layouts per entry count so every face looks deliberately composed. */
export function faceSlotOrder(count: number): readonly number[] {
  if (count === 3) return [1, 3, 5];
  if (count === 4) return [0, 2, 6, 8];
  if (count === 5) return [0, 1, 3, 5, 7];
  if (count === 6) return [0, 1, 2, 6, 7, 8];
  return [0, 1, 2, 3, 5, 6, 7, 8];
}

export function buildFaceStickerMap(face: DevFace): Map<number, DevEntry> {
  const order = faceSlotOrder(face.entries.length);
  const map = new Map<number, DevEntry>();
  face.entries.forEach((entry, index) => {
    const cell = order[index];
    if (cell !== undefined) map.set(cell, entry);
  });
  return map;
}

export function matchDevEntry(entry: DevEntry, face: DevFace, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const meta = WCA_FACE_META[face.id];
  const haystack = [
    entry.name.zh,
    entry.name.en,
    entry.description.zh,
    entry.description.en,
    entry.href,
    face.name.zh,
    face.name.en,
    meta.code,
  ].join('\n').toLowerCase();
  return q.split(/\s+/).every(token => haystack.includes(token));
}
