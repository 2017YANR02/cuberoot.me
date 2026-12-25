'use client';

import { Play } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { films } from './catalogue';
import { filmPlatform, useFilmPlatform } from './useFilmPlatform';
import './film-preview.css';

export default function FilmPreview() {
  const t = useT();
  const lang = useLang();
  const { preferred } = useFilmPlatform();
  return <section className="landing-widget films-home" aria-label={t('魔方根出品', 'CubeRoot Originals')}>
    <div className="films-latest">
      {films.slice(0, 3).map((film, index) => {
        const platform = filmPlatform(film, preferred);
        return <article key={film.slug}>
          <Link href="/films" className="films-preview-link">
            <img src={film.wide} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} />
            <strong>{film.title[lang]}</strong>
            <span>{film.description[lang]}</span>
          </Link>
          <a className="films-preview-play" href={film.sources[platform]} target="_blank" rel="noopener noreferrer">
            <Play size={13} fill="currentColor" aria-hidden="true" />
            {platform === 'youtube' ? 'YouTube' : t('哔哩哔哩', 'Bilibili')}
          </a>
        </article>;
      })}
    </div>
  </section>;
}
