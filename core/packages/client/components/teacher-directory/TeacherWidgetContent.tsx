'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BrandIcon } from '@app-foundation/icons';
import { ArrowUpRight, Globe, MapPin, Pause, Play } from '@app-foundation/icons/lucide';
import type { teacherWidgetSource } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { loadBiliCover, loadDouyinCover } from '@/lib/recon-video-cover';
import { teacherEmbedPlatform } from '@/lib/teacher-embed-input';

type Source = NonNullable<ReturnType<typeof teacherWidgetSource>>;

function providerArtworkRequest(host: string, href: string) {
  const url = new URL(href);
  switch (host) {
    case 'player.vimeo.com':
      return `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(href)}&width=640`;
    case 'open.spotify.com':
      return `https://open.spotify.com/oembed?url=${encodeURIComponent(href)}`;
    case 'w.soundcloud.com':
      return `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(href)}`;
    case 'embed.music.apple.com': {
      const id = url.searchParams.get('i') ?? url.pathname.match(/(?:^|\/)(?:id)?(\d+)\/?$/)?.[1];
      const country = url.pathname.split('/')[1];
      return id && /^\d+$/.test(id) && /^[a-z]{2}$/.test(country)
        ? `https://itunes.apple.com/lookup?id=${id}&country=${country}`
        : undefined;
    }
  }
}

function ProviderCover({ source, title, customCover }: { source: Exclude<Source, { type: 'map' }>; title: string; customCover?: string }) {
  const t = useT();
  const url = new URL(source.src);
  const { brand, name, host } = teacherEmbedPlatform(source);
  const provider = name ? tr(name) : host;
  const youtubeId = url.hostname === 'www.youtube-nocookie.com' ? url.pathname.split('/').at(-1) : undefined;
  const request = providerArtworkRequest(url.hostname, source.href);
  const [artwork, setArtwork] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);
  const automatic = youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : artwork;
  const cover = [customCover, automatic].find(candidate => candidate && !failed.includes(candidate));

  const biliId = source.provider === 'bilibili' ? url.pathname.match(/^\/video\/(BV[a-z0-9]+)/i)?.[1] : undefined;
  const douyinUrl = source.provider === 'douyin' ? source.href : undefined;
  useEffect(() => {
    const pending = biliId ? loadBiliCover(biliId) : douyinUrl ? loadDouyinCover(douyinUrl) : undefined;
    if (!pending) return;
    let current = true;
    void pending.then(cover => {
      if (current && cover && /^https:\/\//i.test(cover)) setArtwork(cover);
    });
    return () => { current = false; };
  }, [biliId, douyinUrl]);

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    void fetch(request, { signal: controller.signal, credentials: 'omit' })
      .then(async response => {
        if (!response.ok) return;
        const data = await response.json() as { thumbnail_url?: unknown; results?: { artworkUrl100?: unknown }[] };
        const image = data.thumbnail_url ?? data.results?.[0]?.artworkUrl100;
        if (typeof image !== 'string' || controller.signal.aborted) return;
        const thumbnail = new URL(image);
        if (thumbnail.protocol === 'https:' && !thumbnail.username && !thumbnail.password && !thumbnail.port) {
          setArtwork(thumbnail.href);
        }
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [request]);

  return <a className="bento-provider" href={source.href} target="_blank" rel="noreferrer"
    aria-label={t(`打开原链接：${title}`, `Open original link: ${title}`)}>
    {cover
      ? <img src={cover} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(previous => [...previous, cover])} />
      : <span className="bento-provider-name">{brand && <BrandIcon name={brand} size={25} aria-hidden />}{provider}</span>}
    <span className="bento-provider-source" aria-hidden>
      <span>{t('打开原链接', 'Open original link')}</span><ArrowUpRight size={14} />
    </span>
  </a>;
}

function LocationPreview({ source, title }: { source: Extract<Source, { type: 'map' }>; title: string }) {
  const t = useT();
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [tilesReady, setTilesReady] = useState(0);
  const [failed, setFailed] = useState(false);
  const ready = tilesReady === 9 && !failed;
  useEffect(() => {
    if (!frame.current || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || ready || failed) return;
    const timeout = window.setTimeout(() => setFailed(true), 6500);
    return () => window.clearTimeout(timeout);
  }, [visible, ready, failed]);
  const [lat, lon] = source.coordinates;
  const z = 14, world = 2 ** z;
  const x = (lon + 180) / 360 * world;
  const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * world;
  const left = Math.floor(x) - 1, top = Math.max(0, Math.min(world - 3, Math.floor(y) - 1));
  return <div className="bento-map" ref={frame} role="group" aria-label={title} data-loaded={ready || undefined}>
    {visible && !failed && <div className="bento-map-tiles" style={{ '--map-x': `-${(x - left) * 100 / 3}%`, '--map-y': `-${(y - top) * 100 / 3}%` } as CSSProperties} aria-hidden>
      {Array.from({ length: 9 }, (_, index) => index).map(index => <img key={index} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin"
        src={`https://tile.openstreetmap.org/${z}/${(left + index % 3 + world) % world}/${top + Math.floor(index / 3)}.png`}
        onLoad={() => setTilesReady(count => count + 1)} onError={() => setFailed(true)} />)}
    </div>}
    <div className="bento-map-location">
      <MapPin size={22} aria-hidden />
      {!ready && <span role="status">{failed ? t('地图预览暂不可用', 'Map preview unavailable') : t('正在加载地图…', 'Loading map…')}</span>}
    </div>
    <a className="bento-map-open" href={source.href} target="_blank" rel="noreferrer" aria-label={t('打开地图', 'Open map')}><ArrowUpRight size={16} aria-hidden /></a>
    {ready && <a className="bento-map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>}
  </div>;
}

function timeLabel(seconds: number) {
  const time = Math.floor(Number.isFinite(seconds) ? seconds : 0);
  return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
}

function AudioPlayer({ src, title, onError, artwork }: { src: string; title: string; onError: () => void; artwork?: string }) {
  const t = useT();
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const label = playing ? t('暂停', 'Pause') : t('播放', 'Play');
  return <div className="bento-audio" role="group" aria-label={title}>
    <audio ref={player} src={src} preload="metadata" onError={onError}
      onDurationChange={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    <button type="button" className="bento-audio-play" onClick={() => {
      if (!player.current) return;
      if (player.current.paused) void player.current.play().catch(onError);
      else player.current.pause();
    }} aria-label={label} data-artwork={Boolean(artwork) || undefined}>
      {artwork && <img className="bento-audio-artwork" src={artwork} alt="" />}
      {playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
    </button>
    <div className="bento-audio-progress">
      <input type="range" className="bento-audio-range" min={0} max={duration || 1} step=".01" value={elapsed} disabled={!duration}
        style={{ '--audio-progress': `${duration ? elapsed / duration * 100 : 0}%` } as CSSProperties}
        aria-label={t('播放进度', 'Playback position')} aria-valuetext={timeLabel(elapsed)} onChange={event => {
          if (player.current) player.current.currentTime = Number(event.currentTarget.value);
          setElapsed(Number(event.currentTarget.value));
        }} />
      <span>{timeLabel(elapsed)} / {timeLabel(duration)}</span>
    </div>
  </div>;
}

function VideoPlayer({ source, title, onError, poster }: { source: Exclude<Source, { type: 'map' }>; title: string; onError: () => void; poster?: string }) {
  const t = useT();
  const [started, setStarted] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current && video.current.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) setFrameReady(true);
  }, []);
  const previewSrc = source.src.includes('#') ? source.src : source.src + '#t=0.001';
  return <div className="bento-video" data-started={started || undefined} data-frame-ready={frameReady || Boolean(poster) || undefined}>
    <video ref={video} src={previewSrc} poster={poster} controls={started} playsInline preload="metadata" aria-label={title}
      onLoadedData={() => setFrameReady(true)} onError={onError} />
    {!started && <button type="button" className="af-glass-surface bento-video-play" aria-label={t('播放视频', 'Play video')} onClick={() => {
      setStarted(true);
      void video.current?.play().catch(() => setStarted(false));
    }}><Play size={22} aria-hidden /></button>}
  </div>;
}

type WidgetMediaProps = { source: Source; title: string; captionTitle: boolean; customCover?: string };

export function TeacherWidgetContent(props: WidgetMediaProps) {
  return <WidgetMedia key={props.source.href} {...props} />;
}

function WidgetMedia({ source, title, captionTitle, customCover }: WidgetMediaProps) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const [failedCover, setFailedCover] = useState<string>();
  const cover = customCover && customCover !== failedCover ? customCover : undefined;
  const fail = () => setFailed(true);
  if (source.type === 'map') return <LocationPreview source={source} title={title} />;
  if (source.type === 'link' || failed) {
    const { host, brand, name } = teacherEmbedPlatform(source);
    return <a className="bento-bookmark" href={source.href} target="_blank" rel="noreferrer">
      {cover ? <img className="bento-bookmark-cover" src={cover} alt="" loading="lazy" onError={() => setFailedCover(cover)} />
        : brand ? <BrandIcon name={brand} size={21} aria-hidden /> : <Globe size={18} aria-hidden />}
      <span>
        {!captionTitle && (failed || name) && <strong>{failed ? title : name && tr(name)}</strong>}
        <small>{failed ? t('预览不可用，打开原链接', 'Preview unavailable. Open the source.') : host}</small>
      </span>
      <ArrowUpRight size={16} aria-hidden />
    </a>;
  }
  if (source.type === 'audio') return <AudioPlayer src={source.src} title={title} onError={fail} artwork={cover} />;
  if (source.type === 'video') return <VideoPlayer source={source} title={title} onError={fail} poster={cover} />;
  if (source.type === 'embed') return <ProviderCover source={source} title={title} customCover={cover} />;
  return <img className={source.type === 'github' ? 'bento-contributions' : undefined} src={source.src}
    alt={source.type === 'github' ? t('GitHub 贡献日历', 'GitHub contribution calendar') : title} loading="lazy" onError={fail} />;
}
