'use client';

import { useEffect, useState } from 'react';
import { loadIpCountry } from '@/lib/ip-country';
import { videoPlatformOrder } from '@/lib/video-platform';
import { films, type Film } from './catalogue';

export type Platform = keyof Film['sources'];

export function useFilmPlatform() {
  const [manual, choose] = useState<Platform>();
  const [region, setRegion] = useState<Platform>('youtube');
  useEffect(() => {
    if (!films.some(film => film.sources.bilibili && film.sources.youtube)) return;
    let alive = true;
    void loadIpCountry().then(country => {
      if (alive) setRegion(videoPlatformOrder(country)[0]);
    });
    return () => { alive = false; };
  }, []);
  return { preferred: manual ?? region, choose };
}

export function filmPlatform(film: Film, preferred: Platform): Platform {
  if (film.sources[preferred]) return preferred;
  return film.sources.youtube ? 'youtube' : 'bilibili';
}
