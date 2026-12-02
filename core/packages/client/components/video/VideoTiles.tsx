'use client';
import type { ComponentProps } from 'react';
import Tiles from '@cuberoot/timer-ui/video/VideoTiles';
import { tr } from '@/i18n/tr';
export default function VideoTiles(props: Omit<ComponentProps<typeof Tiles>, 'language'>) {
  return <Tiles {...props} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} />;
}
