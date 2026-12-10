'use client';

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { BrandIcon } from '@app-foundation/icons';
import { Check, Copy, Mail, Phone, ArrowUpRight, GitFork, Globe, MapPin, Music2, Pause, Play, Video } from '@app-foundation/icons/lucide';
import type { teacherWidgetSource } from '@cuberoot/shared/platform';
import { useCopy } from '@/hooks/useCopy';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { loadBiliCover, loadDouyinCover } from '@/lib/recon-video-cover';
import { teacherContactLabels, teacherEmbedPlatform } from '@/lib/teacher-embed-input';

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

function WidgetImage({ src, alt, className, onFailure, onLoad }: {
  src: string; alt: string; className?: string; onFailure: () => void; onLoad?: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const failure = useEffectEvent(onFailure);
  const loaded = useEffectEvent(() => onLoad?.());
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    if (element.complete && element.naturalWidth) {
      loaded();
      return;
    }
    let timer: number | undefined;
    const stop = () => window.clearTimeout(timer);
    const start = () => {
      if (element.complete && element.naturalWidth) return;
      timer = window.setTimeout(failure, 6500);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer?.disconnect();
      start();
    });
    if (observer) observer.observe(element);
    else start();
    element.addEventListener('load', stop);
    return () => {
      observer?.disconnect();
      stop();
      element.removeEventListener('load', stop);
    };
  }, [src]);
  return <img ref={image} className={className} src={src} alt={alt} loading="lazy" decoding="async"
    referrerPolicy="no-referrer" onLoad={onLoad} onError={onFailure} />;
}

function ProviderCover({ source, title, customCover }: { source: Exclude<Source, { type: 'map' | 'contact' | 'cuberoot' }>; title: string; customCover?: string }) {
  const t = useT();
  const url = new URL(source.src);
  const { brand, name, host } = teacherEmbedPlatform(source);
  const provider = name ? t(name.zh, name.en) : host;
  const FallbackIcon = source.media === 'audio' ? Music2 : source.media === 'video' ? Video : Globe;
  const youtubeId = url.hostname === 'www.youtube-nocookie.com' ? url.pathname.split('/').at(-1) : undefined;
  const request = providerArtworkRequest(url.hostname, source.href);
  const [artwork, setArtwork] = useState<string>();
  const [loadedCover, setLoadedCover] = useState<string>();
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
    const timer = window.setTimeout(() => controller.abort(), 6500);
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

  return <a className="bento-provider" data-artwork={Boolean(cover && loadedCover === cover) || undefined} href={source.href} target="_blank" rel="noreferrer"
    aria-label={t(`打开原链接：${title}`, `Open original link: ${title}`)}>
    <span className="bento-provider-name" aria-hidden>{brand ? <BrandIcon name={brand} size={25} aria-hidden />
      : <FallbackIcon size={25} aria-hidden />}{provider}</span>
    {cover && <WidgetImage key={cover} src={cover} alt="" onLoad={() => setLoadedCover(cover)} onFailure={() => setFailed(previous => [...previous, cover])} />}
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

function VideoPlayer({ source, title, onError, poster }: { source: Exclude<Source, { type: 'map' | 'contact' | 'cuberoot' }>; title: string; onError: () => void; poster?: string }) {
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

function TeacherContactWidget({ source }: { source: Extract<Source, { type: 'contact' }> }) {
  const t = useT();
  const { copy, copiedKey, feedback } = useCopy({ scope: source.src });
  const platform = teacherEmbedPlatform(source);
  const label = t(teacherContactLabels[source.channel].zh, teacherContactLabels[source.channel].en);
  const actionable = source.channel === 'mailto' || source.channel === 'tel';
  const copied = copiedKey === source.src;
  const copyLabel = copied ? t('已复制', 'Copied') : t(`复制${label}`, `Copy ${label}`);
  return <div className="teacher-smart-contact">
    <span className="teacher-smart-contact-icon" aria-hidden>{platform.brand ? <BrandIcon name={platform.brand} size={20} />
      : source.channel === 'mailto' ? <Mail size={19} /> : <Phone size={19} />}</span>
    <span className="teacher-smart-contact-copy"><strong>{label}</strong>
      {actionable ? <a href={source.href}>{source.value}</a> : <span>{source.value}</span>}
    </span>
    <Tooltip content={copyLabel}>{trigger => <button {...trigger} className="teacher-profile-icon-button" type="button" aria-label={copyLabel}
      onClick={() => void copy(source.value, source.src)}>{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}</button>}</Tooltip>
    <span role="status" className="sr-only">{feedback && (feedback.copied
      ? t('已复制联系方式', 'Contact copied') : t('复制失败', 'Copy failed'))}</span>
  </div>;
}

export function TeacherWidgetContent(props: WidgetMediaProps) {
  return <WidgetMedia key={props.source.href} {...props} />;
}

function WidgetMedia({ source, title, captionTitle, customCover }: WidgetMediaProps) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const [failedCover, setFailedCover] = useState<string>();
  const cover = customCover && customCover !== failedCover ? customCover : undefined;
  const fail = () => setFailed(true);
  if (source.type === 'contact') return <TeacherContactWidget source={source} />;
  if (source.type === 'cuberoot') return null;
  if (source.type === 'map') return <LocationPreview source={source} title={title} />;
  if (failed && source.type === 'github') return <a className="bento-bookmark" href={source.href} target="_blank" rel="noreferrer">
    <GitFork size={21} aria-hidden /><span><strong>{`GitHub / ${new URL(source.href).pathname.slice(1)}`}</strong></span><ArrowUpRight size={16} aria-hidden />
  </a>;
  if (source.type === 'link' || failed) {
    const { host, brand, name } = teacherEmbedPlatform(source);
    return <a className="bento-bookmark" href={source.href} target="_blank" rel="noreferrer">
      {cover ? <WidgetImage key={cover} className="bento-bookmark-cover" src={cover} alt="" onFailure={() => setFailedCover(cover)} />
        : brand ? <BrandIcon name={brand} size={21} aria-hidden /> : host === 'github.com' ? <GitFork size={20} aria-hidden /> : <Globe size={18} aria-hidden />}
      <span>
        {!captionTitle && (failed || name) && <strong>{failed ? title : name && t(name.zh, name.en)}</strong>}
        <small>{failed ? t('预览不可用，打开原链接', 'Preview unavailable. Open the source.') : host}</small>
      </span>
      <ArrowUpRight size={16} aria-hidden />
    </a>;
  }
  if (source.type === 'audio') return <AudioPlayer src={source.src} title={title} onError={fail} artwork={cover} />;
  if (source.type === 'video') return <VideoPlayer source={source} title={title} onError={fail} poster={cover} />;
  if (source.type === 'embed') return <ProviderCover source={source} title={title} customCover={cover} />;
  return <WidgetImage className={source.type === 'github' ? 'bento-contributions' : undefined} src={source.src}
    alt={source.type === 'github' ? t('GitHub 贡献日历', 'GitHub contribution calendar') : title} onFailure={fail} />;
}
