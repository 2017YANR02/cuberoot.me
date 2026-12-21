'use client';

// Gallery and story player, opened from the existing search toolbar.

import { useEffect, useId, useRef, useState, useLayoutEffect, type ReactNode, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Download, Play, Pause, RotateCcw } from '@app-foundation/icons/lucide';
import { galleryGroups, galleryMedia, galleryItem } from '@/lib/deskpet-gallery';
import { getDeskPetScene } from '@/lib/deskpet-playtime';
import RootBeast3D from './RootBeast3D';
import type { Player } from '@/lib/rootbeast3d/player';
import { getRootBeastScene, ROOTBEAST_BASE, ROOTBEAST_VERSION, ROOTBEAST_COLLECTIONS } from '@/lib/deskpet-rootbeast';
import { ORIGINAL_CHARACTERS, ORIGINAL_COLLECTIONS } from '@/lib/deskpet-originals';
import { saveBlob, snapshotSvgElement, svgToRasterBlob } from '@/lib/puzzle-image/image-export';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import LazyVisible from '@/components/LazyVisible';
import { Tooltip } from '@/components/Tooltip';
import { tr } from '@/i18n/tr';

import './DeskPetGallery.css';

// These reactions play once on the desktop pet. Allow a short rest after
// the action, then restart the cached image only while its tile is visible.
const replayIntervals = new Map([
  ['/deskpet/clawd-idle-yawn.svg', 5000],
  ['/deskpet/clawd-wake.svg', 3000],
  ['/deskpet/calico/calico-happy.png', 9000],
  ['/deskpet/calico/calico-yawning.png', 9000],
  ['/deskpet/calico/calico-waking.png', 6500],
]);

function replayOneShot(image: HTMLImageElement | null) {
  const src = image?.getAttribute('src');
  if (!image || !src) return;
  const interval = replayIntervals.get(src.split('?')[0]);
  if (!interval) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timer = window.setInterval(() => {
    if (!document.hidden && !reduced.matches && image.complete && image.naturalWidth) {
      image.src = src;
    }
  }, interval);
  return () => window.clearInterval(timer);
}

function SceneTile({ src, clip, label, description, scripted, zoom, onSelect, playAll }: {
  clip?: ReturnType<typeof getRootBeastScene>; playAll: boolean;
  src: string; label: string; description?: string; scripted?: boolean; zoom?: CSSProperties; onSelect: () => void;
}) {
  const descriptionId = useId();
  const [preview, setPreview] = useState(false);
  const cover = clip?.id === 'aurora';
  const play = !cover && (playAll || preview);
  return <button data-story-button type="button" className="deskpet-gallery-tile" onClick={onSelect} aria-label={label}
    onPointerEnter={event => { if (clip && event.pointerType === 'mouse') setPreview(true); }}
    onPointerLeave={() => setPreview(false)}
    onFocus={event => { if (clip && event.currentTarget.matches(':focus-visible')) setPreview(true); }}
    onBlur={() => setPreview(false)}
    aria-describedby={description ? descriptionId : undefined}>
    <figure>
      <LazyVisible className="deskpet-gallery-media" minHeight={0} rootMargin="0px" unmountWhenHidden>
        {cover ? <picture>
          <source media="(max-width: 700px)" srcSet={`${ROOTBEAST_BASE}cover-small.webp?v=${ROOTBEAST_VERSION}`} />
          <img src={`${ROOTBEAST_BASE}cover.webp?v=${ROOTBEAST_VERSION}`} alt="" draggable={false} />
        </picture> : clip ? <picture>
          {play && <source media="(prefers-reduced-motion: no-preference)" srcSet={src} />}
          <img src={clip.posterSrc} alt="" draggable={false} />
        </picture> : scripted ? <>
          <object type="image/svg+xml" data={src} aria-hidden="true" tabIndex={-1} style={zoom} />
          <img className="deskpet-save-image" src={src} alt="" aria-hidden="true" draggable={false} style={zoom} />
        </> : <img ref={replayOneShot} src={src} alt="" draggable={false} style={zoom} />}
      </LazyVisible>
      <figcaption>
        <span className="deskpet-gallery-scene-name">{label}</span>
        {description && <span className={cover ? "deskpet-cover-description" : "sr-only"} id={descriptionId}>{description}</span>}
        {cover && <span className="deskpet-cover-play"><Play size={14} fill="currentColor" aria-hidden="true" />
          {tr({zh:'播放 3D 动画', en:'Play in 3D'})}</span>}
      </figcaption>
    </figure>
  </button>;
}

function PlaytimePreview({ scene, onStep, shareButton, locked }: {
  shareButton?: ReactNode; locked?: boolean;
  scene: NonNullable<ReturnType<typeof getDeskPetScene>>; onStep: (delta: number) => void;
}) {
  const art = useRef<HTMLObjectElement>(null);
  const clip = getRootBeastScene(scene.state);
  const player = useRef<Player | null>(null);
  const animations = useRef<Animation[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const details = 'details' in scene ? scene.details : undefined;
  const download = async (format: 'png' | 'svg') => {
    if (downloading) return;
    setDownloading(true);
    setDownloadFailed(false);
    try {
      let blob: Blob;
      if (clip) {
        if (!player.current) throw new Error('Scene not ready');
        blob = await player.current.snapshot();
      } else if (format === 'svg') {
        const response = await fetch(scene.src);
        if (!response.ok) throw new Error('SVG download failed');
        blob = await response.blob();
      } else {
        const source = art.current?.contentDocument?.querySelector('svg');
        if (!source) throw new Error('SVG not ready');
        const frame = snapshotSvgElement(source, { freezeAnimations: true });
        blob = await svgToRasterBlob(frame.svg, { width: frame.width * 2, height: frame.height * 2 });
      }
      saveBlob(blob, `${scene.state.replace(':', '-')}.${format}`);
    } catch {
      setDownloadFailed(true);
    } finally {
      setDownloading(false);
    }
  };
  const control = (pause: boolean, at?: number) => {
    player.current?.control(pause, at);
    for (const animation of animations.current) {
      if (at !== undefined) animation.currentTime = at;
      if (pause) animation.pause(); else animation.play();
    }
    if (at !== undefined) setTime(at);
    setPaused(pause);
  };
  useEffect(() => {
    if (!ready || paused) return;
    const timer = setInterval(() => {
      const current = player.current?.time() ?? animations.current[0]?.currentTime;
      if (typeof current === 'number') setTime(current % scene.durationMs);
    }, 100);
    return () => clearInterval(timer);
  }, [ready, paused, scene.durationMs]);
  return (
    <div className="deskpet-story" data-pet={scene.character} data-light={ORIGINAL_CHARACTERS.some(pet => pet.id === scene.character)}>
      <div className="deskpet-story-art"
        style={{ imageRendering: ORIGINAL_CHARACTERS.find(pet => pet.id === scene.character)?.pixel ? 'pixelated' : 'auto' }}
      >
        {clip ? <RootBeast3D clip={clip} label={tr(scene)} player={player} onFallback={() => setFallback(true)} onReady={pause => {
          setPaused(pause);
          setTime(player.current?.time() ?? 0);
          setReady(true);
        }} /> : <><object
          ref={art}
          type="image/svg+xml" data={scene.src} aria-label={tr(scene)} tabIndex={-1}
          onLoad={(event) => {
            animations.current = event.currentTarget.contentDocument?.getAnimations() ?? [];
            if (!animations.current.length) { setFailed(true); return; }
            for (const animation of animations.current) animation.effect?.updateTiming({ delay: 0 });
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            control(reduced, reduced ? scene.poster * scene.durationMs : 0);
            setReady(true);
          }}
          onError={() => setFailed(true)}
        />
        <img className="deskpet-save-image" src={scene.src} alt="" aria-hidden="true" draggable={false} />
        </>}
      </div>
      <h1>{tr(scene)}</h1>
      <p className="deskpet-story-caption">{tr({ zh: scene.description, en: scene.descriptionEn })}</p>
      {failed && <p role="status">{tr({ zh: '动画加载失败，请重新打开。', en: 'The animation could not load. Please reopen it.' })}</p>}
      {clip && !fallback && <button data-story-button type="button" className="deskpet-view-reset" disabled={!ready} onClick={() => {
        player.current?.reset();
        if (clip.id === 'idle') control(true, 0);
      }}>
        {clip.id === 'idle'
          ? tr({ zh: '拖动旋转，点击回到标准姿势', en: 'Drag to rotate, tap to return to the reference pose' })
          : tr({ zh: '拖动旋转，点击此处重置视角', en: 'Drag to rotate, tap here to reset the view' })}
      </button>}
      <input hidden={fallback} data-story-input type="range" min={0} max={scene.durationMs} step={10} value={time} disabled={!ready}
        aria-label={tr({ zh: '动画进度', en: 'Animation progress' })}
        onChange={(event) => control(true, Number(event.target.value))} />
      <div className="deskpet-story-controls deskpet-story-playback">
        <Tooltip content={tr({ zh: '上一个', en: 'Previous' })}>{tip =>
          <button data-story-button {...tip} type="button" aria-label={tr({ zh: '上一个', en: 'Previous' })} onClick={() => onStep(-1)}><ArrowLeft size={15} aria-hidden="true" /></button>
        }</Tooltip>
        <Tooltip content={paused ? tr({ zh: '播放', en: 'Play' }) : tr({ zh: '暂停', en: 'Pause' })}>{tip =>
          <button data-story-button {...tip} type="button" hidden={fallback} disabled={!ready} aria-label={paused ? tr({ zh: '播放', en: 'Play' }) : tr({ zh: '暂停', en: 'Pause' })} onClick={() => control(!paused)}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          </button>
        }</Tooltip>
        <Tooltip content={tr({ zh: '重播', en: 'Replay' })}>{tip =>
          <button data-story-button {...tip} type="button" hidden={fallback} disabled={!ready} aria-label={tr({ zh: '重播', en: 'Replay' })} onClick={() => control(false, 0)}><RotateCcw size={15} aria-hidden="true" /></button>
        }</Tooltip>
        <Tooltip content={tr({ zh: '下一个', en: 'Next' })}>{tip =>
          <button data-story-button {...tip} type="button" aria-label={tr({ zh: '下一个', en: 'Next' })} onClick={() => onStep(1)}><ArrowRight size={15} aria-hidden="true" /></button>
        }</Tooltip>
      </div>
      <div className="deskpet-story-controls deskpet-story-actions">
        {shareButton}
        {clip ? <button data-story-button type="button" hidden={fallback} onClick={() => void download('png')} disabled={!ready || downloading}>
          <Download size={16} aria-hidden="true" />{tr({zh:'保存当前画面，PNG',en:'Save frame, PNG'})}
        </button> : <CompactSelect<'png' | 'svg'>
          className="deskpet-download" popupClassName="deskpet-gallery-collection-menu"
          unstyledTrigger disabled={downloading}
          ariaLabel={downloading ? tr({ zh: '正在下载…', en: 'Downloading…' }) : tr({ zh: '下载', en: 'Download' })}
          label={<><Download size={16} aria-hidden="true" />{tr({zh:'下载',en:'Download'})}</>}
          items={[{ value: 'png', label: tr({zh:'保存当前画面，PNG',en:'Save frame, PNG'}), disabled: !ready }, { value: 'svg', label: tr({zh:'下载动画 SVG',en:'Download animation, SVG'}) }]}
          onChange={format => void download(format)}
        />}
        {!locked && <AppLink className="deskpet-story-perform" href={`/pets?pet=${scene.character}`} prefetch={false}>
          <Play size={16} />{tr({ zh: '和它一起玩', en: 'Spend time together' })}
        </AppLink>}
      </div>
      {downloadFailed && <p role="status">{tr({ zh: '下载失败，请重试。', en: 'Download failed. Please try again.' })}</p>}
      {details && details.length > 0 && <section className="deskpet-story-details" aria-label={tr({ zh: '动作细节', en: 'Animation details' })}>
        <h4>{tr({ zh: '动作细节', en: 'Animation details' })}</h4>
        <ul>{details.map(detail => <li key={detail.en}>{tr(detail)}</li>)}</ul>
      </section>}
    </div>
  );
}

const featured = ['aurora','sakura','airmail','timer','personal-best','cube-pop','claw-machine','whale','moon-egg'];
const order = (file: string) => {
  const index = featured.indexOf(file.replace(/^\d+-/, '').replace(/\.(svg|webp)$/, ''));
  return index < 0 ? featured.length : index;
};

export default function DeskPetGallery({ character, characters, selected, setSelected, collectionId, setCollectionId, picker, shareButton, locked }: {
  character: string;
  characters: { id: string; label: { zh: string; en: string }; thumb: string; thumbScale?: number }[];
  selected: string | null;
  setSelected: (value: string | null) => void;
  collectionId: string;
  setCollectionId: (value: string) => void;
  picker?: ReactNode;
  shareButton?: ReactNode;
  locked?: boolean;
}) {
  const [playAll, setPlayAll] = useState(false);
  const isOriginal = ORIGINAL_CHARACTERS.some(item => item.id === character);
  const collections = character === 'rootbeast' ? ROOTBEAST_COLLECTIONS : isOriginal ? ORIGINAL_COLLECTIONS : [];
  const collection = collections.find(item => item.id === collectionId);
  const pet = characters.find(item => item.id === character) ?? characters[0];
  const rootFilter = character === 'rootbeast' && ROOTBEAST_COLLECTIONS.find(item => item.id === collectionId);
  const groups = galleryGroups(pet?.id ?? character).map(group => {
    const anims = group.anims.filter(anim => {
      if (!collection) return true;
      const story = getDeskPetScene(anim.state);
      if (!story) return false;
      return rootFilter
        ? 'id' in story && rootFilter.sceneIds.includes(story.id)
        : 'collection' in story && story.collection === collection.id;
    });
    return { ...group, anims: anims.sort((a,b) => order(a.file) - order(b.file)) };
  });
  const items = groups.flatMap(group => group.anims.map(anim => galleryMedia(group, anim)));
  const current = selected && pet ? galleryItem(pet.id,selected) : undefined;
  const scene = current ? getDeskPetScene(current.state) : undefined;
  const step = (delta: number) => {
    if (!items.length) return;
    const index = items.findIndex(item => item.state === selected);
    setSelected(items[(index + delta + items.length) % items.length].state);
  };
  const top = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const start = useRef<[number,number] | null>(null);
  useLayoutEffect(() => {
    if (current) {
      if (!last.current) window.scrollTo(0,0);
      last.current = current.state;
    } else if (last.current) {
      const target = Array.from(top.current?.querySelectorAll<HTMLElement>('[data-story-id]') ?? [])
        .find(el => el.dataset.storyId === last.current)?.querySelector('button');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'center'});
      last.current = null;
    }
  }, [current?.state]);
  const filterName = (value: string) => {
    if (value === 'daily') return tr({zh:'日常',en:'Everyday'});
    if (value === 'adventures') return tr({zh:'魔方奇遇',en:'Adventures'});
    if (value === 'play') return tr({zh:'玩耍',en:'Play'});
    if (value === 'candidates') return tr({zh:'特别篇',en:'Extras'});
    return tr({zh:'全部表情',en:'All expressions'});
  };
  return <div className="deskpet-gallery" data-character={character} ref={top}>
    {current ? <>
      <button data-story-button type="button" className="deskpet-story-back" aria-label={tr({zh:'返回图鉴',en:'Back to gallery'})}
        onClick={() => setSelected(null)}><ArrowLeft size={19}/></button>
      <div onTouchStart={event => {
        const touch=event.touches[0];
        start.current=!getRootBeastScene(current.state) && event.touches.length===1 && (event.target as Element).closest('.deskpet-story-art')
          ? [touch.clientX,touch.clientY] : null;
      }} onTouchCancel={() => {start.current=null;}} onTouchEnd={event => {
        if (!start.current) return;
        const [x,y]=start.current;
        start.current=null;
        const touch=event.changedTouches[0];
        const dx=touch.clientX-x;
        if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(touch.clientY-y)*1.5) step(dx<0?1:-1);
      }}>
        {scene ? <PlaytimePreview key={scene.state} scene={scene} onStep={step} locked={locked} shareButton={shareButton}/>
          : <div className="deskpet-story">
            <div className="deskpet-story-art">
              {current.scripted ? <object type="image/svg+xml" data={current.src} aria-label={tr(current)}/>
                : <img src={current.src} alt={tr(current)}/>}
            </div>
            <h1>{tr(current)}</h1>
            <div className="deskpet-story-controls deskpet-story-playback">
              <button data-story-button type="button" onClick={() => step(-1)} aria-label={tr({zh:'上一个',en:'Previous'})}><ArrowLeft size={16}/></button>
              {shareButton}
              <a href={current.src} download={current.file}><Download size={16}/>{tr({zh:'下载',en:'Download'})}</a>
              <button data-story-button type="button" onClick={() => step(1)} aria-label={tr({zh:'下一个',en:'Next'})}><ArrowRight size={16}/></button>
            </div>
          </div>}
      </div>
    </> : <>
      <div className="deskpet-gallery-filters">
        {picker}
        {character === 'rootbeast' && <button type="button" className="deskpet-grid-play" aria-pressed={playAll}
          onClick={() => setPlayAll(value => !value)}>
          {playAll ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {playAll ? tr({zh:'停止播放',en:'Stop previews'}) : tr({zh:'全部播放',en:'Play all'})}
        </button>}
        {collections.length>0 && <CompactSelect keyboardListNavigation unstyledTrigger showArrow align="end"
          popupClassName="deskpet-gallery-collection-menu" ariaLabel={tr({zh:'表情分类',en:'Filter expressions'})}
          label={filterName(collection?.id ?? 'all')} value={collection?.id ?? 'all'} onChange={setCollectionId}
          items={['all',...collections.map(c=>c.id)].map(value=>({value,label:filterName(value)}))}/>}
      </div>
      {groups.map(group => <section key={group.id} data-pet={group.id} data-pixel={group.pixel} data-light={group.lightBackground}>
        <div className="deskpet-gallery-grid">
          {group.anims.map(anim => {
            const media = galleryMedia(group,anim);
            const preview = getDeskPetScene(anim.state);
            const zoom = group.scale && !preview
              ? { transform: `scale(${group.scale})`, transformOrigin: group.scaleOrigin ?? 'center' } : undefined;
            return <div key={media.state} data-story-id={media.state}>
              <SceneTile playAll={playAll} clip={getRootBeastScene(media.state)} src={media.src} label={tr(anim)} scripted={media.scripted} zoom={zoom}
                description={preview && tr({zh:preview.description,en:preview.descriptionEn})}
                onSelect={() => setSelected(media.state)} />
            </div>;
          })}
        </div>
      </section>)}
    </>}
  </div>;
}
