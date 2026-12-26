'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Link2, Play } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import HeaderToggles from '@/components/HeaderToggles';
import HomeLink from '@/components/HomeLink';
import { Tooltip } from '@/components/Tooltip';
import { useCopy } from '@/hooks/useCopy';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { filmPlatform, useFilmPlatform, type Platform } from './useFilmPlatform';
import { videoPlatformLogos } from '@/lib/video-platform';
import { films, type Film } from './catalogue';
import './films.css';

const platforms: Platform[] = ['youtube', 'bilibili'];

function Header() {
  const t = useT();
  const { copied, feedback, copy } = useCopy();
  const label = copied ? t('已复制链接', 'Link copied') : feedback ? t('复制失败，请重试', 'Copy failed, retry') : t('复制链接', 'Copy link');
  return <header className="films-header">
    <HomeLink aria-label={t('返回首页', 'Home')}>
      <img src="/icons/CubeRoot-mark-dark.svg" width="46" height="27" alt="" />
    </HomeLink>
    <h1>{t('魔方根出品', 'CubeRoot Originals')}</h1>
    <Tooltip content={label}>{tip => <button {...tip} className="films-icon" type="button"
      aria-label={label} onClick={() => void copy(window.location.href)}>
      {copied ? <Check size={20} /> : <Link2 size={20} />}
    </button>}</Tooltip>
    <HeaderToggles triggerClassName="films-appearance" />
  </header>;
}

function Feature({ film, preferred, choose }: { film: Film; preferred: Platform; choose: (platform: Platform) => void }) {
  const t = useT();
  const lang = useLang();
  const first = filmPlatform(film, preferred);
  const ordered = [first, ...platforms.filter(p => p !== first && film.sources[p])];
  const title = film.title[lang];
  return <section className="films-feature" aria-label={title}>
    <a className="films-art" href={film.sources[first]} target="_blank" rel="noopener noreferrer"
      aria-label={t('观看', 'Watch ') + title}>
      <img src={film.wide} alt="" fetchPriority="high" />
    </a>
    <div className="films-copy">
      <h2 lang={lang} className={film.posterTitle ? 'films-lettering' : undefined}>
        {film.posterTitle ? <img src={film.poster[lang]} alt={title} fetchPriority="high" /> : title}
      </h2>
      <p>{film.description[lang]}</p>
      <div className="films-meta">
        <time dateTime={film.date}>{film.date.slice(0, 4)}</time>
        <span>{film.genre[lang]}</span>
        <span>{film.seconds < 60 ? film.seconds + t(' 秒', ' sec') : Math.floor(film.seconds / 60) + ':' + String(film.seconds % 60).padStart(2, '0')}</span>
        {film.portrait && <span className="films-format">{t('竖屏', 'Vertical')}</span>}
      </div>
      <div className="films-actions">
        {ordered.map((platform, i) => {
          const name = platform === 'youtube' ? 'YouTube' : t('哔哩哔哩', 'Bilibili');
          return <a key={platform} className="films-watch" data-main={i === 0}
            href={film.sources[platform]} target="_blank" rel="noopener noreferrer"
            onClick={() => choose(platform)} aria-label={t(`在${name}观看`, `Watch on ${name}`)}>
            {i === 0 && <Play fill="currentColor" size={16} strokeWidth={2.6} />}
            <img width="24" height="20" alt="" src={videoPlatformLogos[platform]} />
            {name}
          </a>;
        })}
      </div>
    </div>
  </section>;
}

function Lightbox({ shots, start, dismiss }: { shots: Film['stills']; start: number; dismiss: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const step = (by: number) => setIndex(i => (i + by + shots.length) % shots.length);
  const { motionRef, close } = useDialogMotion(() => { dialog.current?.close(); dismiss(); }, { surface: true });
  const backdrop = useModalDismiss(close);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog className="films-lightbox" ref={dialog} aria-label={t('剧照', 'Film stills')}
    {...backdrop} onCancel={e => { e.preventDefault(); close(); }} onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <div ref={motionRef} className="films-slide">
      <img src={shots[index].src} alt={tr(shots[index].alt)} />
      <ClearButton className="films-close" variant="standalone" ariaLabel={t('关闭', 'Close')} onClick={close} />
      {shots.length > 1 && <div className="films-tools">
        <button className="films-tool" type="button" aria-label={t('上一张', 'Previous still')} onClick={() => step(-1)}><ChevronLeft /></button>
        <span aria-live="polite">{index + 1} / {shots.length}</span>
        <button className="films-tool" type="button" aria-label={t('下一张', 'Next still')} onClick={() => step(1)}><ChevronRight /></button>
      </div>}
    </div>
  </dialog>;
}

function Stills({ shots }: { shots: Film['stills'] }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([true, false]);
  useEffect(() => {
    const node = rail.current!;
    const update = () => setEnds([node.scrollLeft < 2, node.scrollWidth - node.clientWidth - node.scrollLeft < 2]);
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener('scroll', update);
    return () => { observer.disconnect(); node.removeEventListener('scroll', update); };
  }, []);
  const scroll = (by: number) => rail.current?.scrollBy({ left: by * rail.current.clientWidth * 0.85 });
  return <section className="films-stills">
    <div className="films-row">
      <h2>{t('精选剧照', 'Film stills')}</h2>
      {!(ends[0] && ends[1]) && <>
        <button type="button" className="films-icon" aria-label={t('向前翻', 'Scroll back')} disabled={ends[0]} onClick={() => scroll(-1)}><ChevronLeft size={19} /></button>
        <button type="button" className="films-icon" aria-label={t('向后翻', 'Scroll forward')} disabled={ends[1]} onClick={() => scroll(1)}><ChevronRight size={19} /></button>
      </>}
    </div>
    <div className="films-rail" ref={rail}>
      {shots.map(({ src, alt }, i) => <button className="films-still" key={src} type="button" onClick={() => setOpen(i)} aria-haspopup="dialog">
        <img src={src} loading="lazy" alt={tr(alt)} />
      </button>)}
    </div>
    {open !== null && <Lightbox start={open} shots={shots} dismiss={() => setOpen(null)} />}
  </section>;
}

export default function FilmsPage() {
  const t = useT();
  const [film, setFilm] = useState(films[0]);
  const { preferred, choose } = useFilmPlatform();
  return <main className="films-page">
    <Header />
    <Feature film={film} preferred={preferred} choose={choose} />
    {films.length > 1 && [false, true].map(portrait => {
      const group = films.filter(item => item.portrait === portrait);
      return group.length > 0 && <section key={String(portrait)} className="films-shelf" data-portrait={portrait}>
        <h2>{portrait ? t('竖屏短片', 'Vertical shorts') : t('横屏作品', 'Widescreen')}</h2>
        <div>{group.map(item => <article key={item.slug}>
          <a href={item.sources[filmPlatform(item, preferred)]} target="_blank" rel="noopener noreferrer">
            <img src={tr(item.poster)} alt={tr(item.title)} loading="lazy" />
          </a>
          <button className="films-shelf-title" type="button" aria-pressed={item === film}
            onClick={() => { setFilm(item); window.scrollTo({ top: 0 }); }}>
            <strong>{tr(item.title)}</strong>
          </button>
        </article>)}</div>
      </section>;
    })}
    {film.stills.length > 0 && <Stills key={film.slug} shots={film.stills} />}
  </main>;
}
