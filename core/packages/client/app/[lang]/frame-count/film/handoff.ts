import { createContext } from 'react';
import type { VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { Clip } from '@/lib/video-tools/round/project';

// In-memory only. Do not put files or measured move histories in the URL.
export interface FilmHandoff {
  file: File;
  transform?: VideoImageTransform;
  captions: NonNullable<Clip['captions']>;
  replay: NonNullable<Clip['replay']>;
}

export const SendToFilm = createContext<((solve: FilmHandoff) => void) | null>(null);
