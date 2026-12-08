'use client';

import { useEffect, useEffectEvent, useId, useRef, useState, type ClipboardEvent } from 'react';
import { ArrowUpRight, Crosshair, GitFork, Globe, MapPin, Music2, Video } from '@app-foundation/icons/lucide';
import { BrandIcon } from '@app-foundation/icons';
import { teacherCardImageIds, teacherWidgetSource, type TeacherPhotoMeta, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, type Lang } from '@/i18n/tr';
import { resolveShortUrl } from '@/lib/recon-api';
import { loadVideoTitle } from '@/lib/recon-video-cover';
import { isPlainTeacherEditorEnter, parseTeacherEmbedInput, replaceTeacherEmbedSource, teacherEmbedMode, teacherEmbedPlatform, teacherEmbedPrefill, type EmbedAutomaticTitles, type EmbedInput, type TeacherEmbedDraft, type TeacherEmbedMode } from '@/lib/teacher-embed-input';
import { localEmbedPlaces, searchEmbedPlaces, type EmbedPlace } from '@/lib/teacher-embed-places';
import type { DirectoryImage } from '@/lib/teacher-directory-api';
import { TeacherPhotoPicker } from './TeacherPhotoPicker';

const modes = [
  { value: 'video', label: { zh: '视频', en: 'Video' }, Icon: Video },
  { value: 'music', label: { zh: '音乐', en: 'Music' }, Icon: Music2 },
  { value: 'map', label: { zh: '地图', en: 'Map' }, Icon: MapPin },
  { value: 'web', label: { zh: '网页', en: 'Website' }, Icon: Globe },
  { value: 'github', label: { zh: 'GitHub', en: 'GitHub' }, Icon: GitFork },
] as const;

export type EmbedBlock = TeacherProfileCustomBlock & { kind: 'embed' };

export function TeacherEmbedEditor({ block, language, initialMode, cities, images, photoMeta, automaticTitles, drafts, onChange, onUpload }: {
  block: EmbedBlock; language: Lang; initialMode?: TeacherEmbedMode;
  cities: readonly string[]; images: DirectoryImage[]; photoMeta?: TeacherPhotoMeta;
  automaticTitles: Map<string, EmbedAutomaticTitles>;
  drafts: Map<string, TeacherEmbedDraft>;
  onChange: (block: EmbedBlock) => void; onUpload?: () => void;
}) {
  const t = useT();
  const inputId = useId();
  const primary = useRef<HTMLInputElement>(null);
  const advanced = useRef<HTMLInputElement>(null);
  const selectOnFocus = useRef(false);
  const status = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const titleTouched = useRef(new Set<Lang>());
  const autoTitleSource = useRef<string | undefined>(undefined);
  const saved = block.source ?? '';
  const emptyDraft: TeacherEmbedDraft = { source: saved, mode: initialMode, input: '', mapLink: '', replacing: false };
  const [pending, setPending] = useState(() => {
    const previous = drafts.get(block.id);
    return previous?.source === saved ? previous : emptyDraft;
  });
  const draft = pending.source === saved ? pending : emptyDraft;
  const { mode, replacing, input, mapLink, mapLinkOpen = false } = draft;
  const updateDraft = (patch: Partial<Omit<TeacherEmbedDraft, 'source'>>) => {
    const next = { ...draft, ...patch };
    drafts.set(block.id, next);
    setPending(next);
  };
  const [composing, setComposing] = useState(false);
  const [keptAsLink, setKeptAsLink] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [online, setOnline] = useState<{ query: string; language: Lang; places: EmbedPlace[] }>();
  const source = teacherWidgetSource(saved);
  const choosing = !source || replacing;
  const title = language === 'zh' ? 'titleZh' : 'titleEn';
  const body = language === 'zh' ? 'bodyZh' : 'bodyEn';
  const choosingMap = choosing && mode === 'map';
  const query = choosingMap && !composing ? input.trim() : '';
  const exactCity = localEmbedPlaces(query, language, true).length > 0;
  const localPlaces = localEmbedPlaces(query, language);
  const myCity = cities.flatMap(city => localEmbedPlaces(city, language, true))[0];

  const focusDraft = useEffectEvent(() => {
    const field = mode === 'map' && mapLinkOpen && !input ? advanced.current : primary.current;
    field?.focus({ preventScroll: true });
    if (selectOnFocus.current) field?.select();
    selectOnFocus.current = false;
  });

  useEffect(() => {
    if (choosing) {
      focusDraft();
      return;
    }
    const frame = requestAnimationFrame(() => status.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [choosing, mode]);
  useEffect(() => () => { request.current++; }, []);
  useEffect(() => {
    const previous = drafts.get(block.id);
    if (previous && previous.source !== saved) drafts.delete(block.id);
  }, [block.id, drafts, saved]);

  useEffect(() => {
    if (exactCity || query.length < 2 || !/\p{L}/u.test(query) || parseTeacherEmbedInput(query, 'map')) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void searchEmbedPlaces(query, language, AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]))
        .then(places => { if (!controller.signal.aborted) setOnline({ query, language, places }); }).catch(() => {});
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [exactCity, query, language]);

  // Track only titles that this canvas filled. A saved title with unknown origin is kept.
  const sourceKey = (value: string) => JSON.stringify([block.id, value]);
  const setSource = (value: string, suggestedTitle?: string) => {
    if (value !== saved) {
      titleTouched.current.clear();
      autoTitleSource.current = value;
    }
    const result = replaceTeacherEmbedSource(block, value, title, suggestedTitle, automaticTitles.get(sourceKey(saved)) ?? {});
    automaticTitles.set(sourceKey(value), result.titles);
    onChange(result.block);
  };
  const candidateFor = (text: string, mapOnly = false) => {
    const parsed = parseTeacherEmbedInput(text, mode);
    return !parsed || mapOnly && parsed.source.type !== 'map' ? null : parsed;
  };
  const endDraft = () => {
    request.current++;
    setLocating(false);
    setComposing(false);
    drafts.delete(block.id);
    setPending(emptyDraft);
  };
  const unchanged = (parsed: EmbedInput) => replacing &&
    (parsed.value === saved || parsed.value === parseTeacherEmbedInput(saved, mode)?.value);
  const accept = (parsed: EmbedInput) => {
    endDraft();
    if (unchanged(parsed)) return;
    setKeptAsLink((mode === 'video' || mode === 'music') && parsed.source.type === 'link');
    setSource(parsed.value, parsed.title);
  };
  const pasteInput = (event: ClipboardEvent<HTMLInputElement>, mapOnly: boolean) => {
    const text = event.clipboardData.getData('text').slice(0, 4000);
    const pasted = candidateFor(text, mapOnly);
    const field = event.currentTarget;
    const allSelected = field.selectionStart === 0 && field.selectionEnd === field.value.length;
    const fullLink = /^https?:\/\//i.test(text.trimStart());
    const coordinates = pasted?.source.type === 'map' && teacherWidgetSource(text)?.type === 'map';
    if (!pasted || field.value && !allSelected && !fullLink && !coordinates) return;
    event.preventDefault();
    accept(pasted);
  };

  const applyMetadata = useEffectEvent((original: string, canonical?: string, label?: string) => {
    if (saved !== original || replacing) return;
    const isNewSource = autoTitleSource.current === original;
    const nextTitle = isNewSource && !block[title].trim() && !titleTouched.current.has(language)
      ? label?.trim().slice(0, 120) : undefined;
    if (canonical && canonical !== original) {
      if (isNewSource) autoTitleSource.current = canonical;
      automaticTitles.set(sourceKey(canonical), automaticTitles.get(sourceKey(saved)) ?? {});
      onChange({ ...block, source: canonical });
    } else if (nextTitle) {
      automaticTitles.set(sourceKey(saved), { ...automaticTitles.get(sourceKey(saved)), [title]: nextTitle });
      onChange({ ...block, [title]: nextTitle });
    }
  });
  useEffect(() => {
    const parsed = teacherWidgetSource(saved);
    if (choosing || parsed?.type !== 'embed' || parsed.media !== 'video') return;
    let disposed = false;
    const host = new URL(parsed.href).hostname;
    if (parsed.provider === 'bilibili' && host === 'b23.tv') {
      void resolveShortUrl(parsed.href).then(({ url }) => {
        const result = teacherWidgetSource(url);
        if (disposed || result?.type !== 'embed' || result.provider !== 'bilibili' || new URL(result.href).hostname === 'b23.tv') return;
        const canonical = new URL(result.href);
        canonical.hostname = 'www.bilibili.com';
        canonical.hash = '';
        canonical.pathname = canonical.pathname.replace(/\/$/, '');
        const page = canonical.searchParams.get('p');
        canonical.search = '';
        if (page && /^\d+$/.test(page)) canonical.searchParams.set('p', page);
        applyMetadata(saved, canonical.href);
      }).catch(() => {});
    } else if (autoTitleSource.current === saved &&
      (parsed.provider === 'bilibili' || new URL(parsed.src).hostname === 'www.youtube-nocookie.com')) {
      void loadVideoTitle(parsed.href).then(label => { if (!disposed && label) applyMetadata(saved, undefined, label); });
    }
    return () => { disposed = true; };
  }, [choosing, saved, language]);

  const pickPlace = (place: EmbedPlace) => {
    endDraft();
    setKeptAsLink(false);
    setSource(place.coordinates.join(', '), place.name);
  };
  // The callback reads the current draft instead of replacing it with the draft at permission prompt time.
  const latestPlaceHandler = useRef(pickPlace);
  useEffect(() => { latestPlaceHandler.current = pickPlace; });
  const locate = () => {
    setLocationUnavailable(false);
    if (!navigator.geolocation) { setLocationUnavailable(true); return; }
    const current = ++request.current;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request.current !== current) return;
      const coordinates = [Number(coords.latitude.toFixed(6)), Number(coords.longitude.toFixed(6))] as const;
      if (!teacherWidgetSource(coordinates.join(', '))) { setLocating(false); setLocationUnavailable(true); return; }
      latestPlaceHandler.current({ name: t('当前位置', 'Current location'), coordinates });
    }, () => {
      if (request.current !== current) return;
      setLocating(false);
      setLocationUnavailable(true);
    }, { timeout: 8000, maximumAge: 60000 });
  };

  const describe = (source: EmbedInput['source'], placeTitle = '') => {
    const kind = teacherEmbedMode(source);
    const platform = teacherEmbedPlatform(source);
    const provider = platform.name && tr(platform.name, language);
    const Icon = modes.find(item => item.value === kind)!.Icon;
    const heading = source.type === 'map' ? (placeTitle ? t(`地图 / ${placeTitle}`, `Map / ${placeTitle}`) : t('地图', 'Map'))
    : source.type === 'github' ? `GitHub / ${new URL(source.href).pathname.slice(1)}`
    : source.type === 'link' ? t('网页书签', 'Bookmark')
    : source.type === 'image' ? t('图片', 'Image')
    : kind === 'video' ? (provider ? t(`${provider} 视频`, `${provider} video`) : t('视频', 'Video'))
    : (provider ? t(`${provider} 音乐`, `${provider} audio`) : t('音频', 'Audio'));
    return { kind, platform, Icon, heading };
  };
  const confirmation = (candidate: EmbedInput) => {
    const { heading, Icon, platform } = describe(candidate.source);
    return <div className="teacher-embed-confirm">
      <Icon size={17} aria-hidden />
      <span role="status"><strong>{heading}</strong><small>{candidate.source.type === 'map'
        ? candidate.source.coordinates.join(', ') : platform.host}</small></span>
      <button type="button" className="platform-button platform-button-primary" onClick={() => accept(candidate)}>
        {t('使用此内容', 'Use this content')}
      </button>
    </div>;
  };

  if (choosing) {
    const guide = t('粘贴链接，或选一种内容', 'Paste a link or pick a type');
    const placeholders = {
      video: t('粘贴 B站 / 抖音 / YouTube / Vimeo 链接或 MP4 地址', 'Paste a Bilibili, Douyin, YouTube, Vimeo or MP4 link'),
      music: t('粘贴 Spotify / Apple Music / SoundCloud 链接或 MP3 地址', 'Paste a Spotify, Apple Music, SoundCloud or MP3 link'),
      map: t('搜索城市或地点', 'Search for a city or place'),
      web: t('输入网址，例如 cuberoot.me', 'Enter a website, for example cuberoot.me'),
      github: t('输入用户名', 'Enter a username'),
    };
    const remote = !exactCity && online?.query === query && online.language === language ? online.places : [];
    const visiblePlaces = [...localPlaces, ...remote].filter((place, index, list) =>
      list.findIndex(other => other.name === place.name && Math.abs(other.coordinates[0] - place.coordinates[0]) < .02 &&
        Math.abs(other.coordinates[1] - place.coordinates[1]) < .02) === index).slice(0, 5);
    const candidate = !composing && candidateFor(input, choosingMap);
    const advancedCandidate = !composing && candidateFor(mapLink, true);
    const mapLabel = t('粘贴地图链接或输入坐标', 'Paste a map link or enter coordinates');
    const unchangedPlace = replacing && source?.type === 'map' &&
      input.trim() !== '' && input === teacherEmbedPrefill(source, saved, block[title]).input;
    return <div className="teacher-embed-editor">
      <label htmlFor={inputId} className="teacher-embed-guide">{guide}</label>
      <div className="teacher-embed-input">
        {mode === 'github' && <span aria-hidden>github.com/</span>}
        <input id={inputId} ref={primary} className="directory-field-control" value={input}
          aria-label={mode === 'map' ? placeholders.map : undefined}
          placeholder={mode ? placeholders[mode] : t('例如 youtube.com 或 cuberoot.me', 'For example, youtube.com or cuberoot.me')}
          autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={4000}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          onChange={event => updateDraft({ input: event.target.value })}
          onPaste={event => pasteInput(event, choosingMap)}
          onKeyDown={event => {
            if (!isPlainTeacherEditorEnter(event)) return;
            event.preventDefault();
            if (candidate) accept(candidate);
            else if (unchangedPlace) endDraft();
            else if (choosingMap && visiblePlaces.length) pickPlace(visiblePlaces[0]);
          }} />
        {input && <ClearButton variant="standalone" preserveFocus onClick={() => { updateDraft({ input: '' }); primary.current?.focus(); }} />}
      </div>
      {candidate && !unchanged(candidate) && confirmation(candidate)}
      <div className="teacher-embed-types" role="group" aria-label={t('内容类型', 'Content type')}>
        {modes.map(({ Icon, value, label }) => <button key={value} type="button" className="teacher-embed-choice"
          aria-pressed={mode === value} onClick={() => {
            if (mode === value) {
              const field = mode === 'map' && mapLinkOpen && !input ? advanced.current : primary.current;
              field?.focus({ preventScroll: true });
              return;
            }
            request.current++;
            setLocating(false);
            setLocationUnavailable(false);
            updateDraft({ mode: value, input: '', mapLink: '', mapLinkOpen: false });
          }}><Icon size={16} aria-hidden />{tr(label)}</button>)}
      </div>
      {mode === 'video' && <small>{t('支持视频分享文案和视频文件链接。', 'Video share text and direct video links work here.')}</small>}
      {!choosingMap && input.trim() && !candidate && !composing &&
        <small role="status">{mode === 'github'
          ? t('输入用户名或 GitHub 个人主页地址。', 'Enter a username or a GitHub profile URL.')
          : t('还没识别出链接。要添加地点，请选择「地图」，或粘贴完整网址。', 'No link found. For a place, choose Map, or paste a full website address.')}</small>}
      {choosingMap && <>
        {visiblePlaces.length > 0 && <ul className="teacher-embed-places">
          {visiblePlaces.map(place => <li key={place.coordinates.join(',')}>
            <button type="button" className="teacher-embed-place" onClick={() => pickPlace(place)}><MapPin size={16} aria-hidden />
              <span>{place.name}{place.detail && <small>{place.detail}</small>}</span>
            </button>
          </li>)}
        </ul>}
        {remote.length > 0 && <small><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></small>}
        <div className="teacher-embed-actions">
          {myCity && <button type="button" className="platform-text-button" onClick={() => pickPlace(myCity)}>
            {t(`使用我的城市（${myCity.name}）`, `Use my city (${myCity.name})`)}</button>}
          <button type="button" className="platform-text-button" disabled={locating} onClick={locate}>
            <Crosshair size={15} aria-hidden />{locating ? t('正在定位…', 'Finding your location…') : t('定位当前位置', 'Use my current location')}</button>
        </div>
        {locationUnavailable && <small role="status">{t('暂时无法定位，可以搜索城市或地点。', 'Location is unavailable. You can search for a city or place.')}</small>}
        <details open={mapLinkOpen} onToggle={event => {
          const open = event.currentTarget.open;
          if (open !== mapLinkOpen) updateDraft({ mapLinkOpen: open });
        }}><MoreToggle as="summary">{mapLabel}</MoreToggle>
          <input ref={advanced} className="directory-field-control" aria-label={mapLabel} value={mapLink}
            placeholder={t('Google Maps / Apple Maps / OpenStreetMap 或经纬度', 'Map URL or latitude and longitude')}
            onChange={event => updateDraft({ mapLink: event.target.value })}
            onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
            onPaste={event => pasteInput(event, true)}
            onKeyDown={event => {
              if (!isPlainTeacherEditorEnter(event)) return;
              event.preventDefault();
              if (advancedCandidate) accept(advancedCandidate);
            }} />
          {advancedCandidate && !unchanged(advancedCandidate) && confirmation(advancedCandidate)}
        </details>
      </>}
      {replacing && <button type="button" className="platform-text-button teacher-embed-cancel" onClick={endDraft}>
        {t('取消更换', 'Cancel replacement')}
      </button>}
    </div>;
  }

  const { kind, platform, Icon, heading } = describe(source, source.type === 'map' ? block[title].trim() : '');
  const coverLabel = source.type === 'audio' ? t('音频封面（可选）', 'Audio artwork (optional)') : t('自定义封面（可选）', 'Custom cover (optional)');
  const photoIds = teacherCardImageIds(block);
  const cover = <TeacherPhotoPicker photos={images} selected={photoIds.slice(0, 1)} limit={1}
    label={coverLabel} recommendation="" photoMeta={photoMeta} onUpload={onUpload}
    onChange={imageIds => onChange({ ...block, imageId: undefined, imageIds: [...new Set([...imageIds, ...photoIds.slice(1)])] })} />;
  return <div className="teacher-embed-editor">
    <div ref={status} className="teacher-embed-status" tabIndex={-1}>
      <span className="teacher-embed-icon" aria-hidden>{platform.brand ? <BrandIcon name={platform.brand} size={20} /> : <Icon size={20} />}</span>
      <div className="teacher-embed-status-title"><strong>{heading}</strong><small>{source.type === 'map'
        ? source.coordinates.join(', ') : platform.host}</small></div>
      <button type="button" className="platform-text-button" onClick={() => {
        selectOnFocus.current = true;
        updateDraft({ ...teacherEmbedPrefill(source, saved, block[title]), replacing: true });
      }}>{t('更换', 'Replace')}</button>
      <a className="platform-text-button" href={source.href} target="_blank" rel="noreferrer" aria-label={t('打开原链接', 'Open original link')}><ArrowUpRight size={16} /></a>
    </div>
    {keptAsLink && source.type === 'link' && <small role="status">{t('已生成网页书签，可在下方选一张封面。', 'Created a bookmark. You can choose a cover below.')}</small>}
    <div className="teacher-embed-caption">
      <label>{t('标题（选填）', 'Title (optional)')}<input className="directory-field-control" value={block[title]} maxLength={120}
        onChange={event => {
          titleTouched.current.add(language);
          const marks = { ...automaticTitles.get(sourceKey(saved)) };
          delete marks[title];
          automaticTitles.set(sourceKey(saved), marks);
          onChange({ ...block, [title]: event.target.value });
        }}
        onKeyDown={event => {
          if (!isPlainTeacherEditorEnter(event)) return;
          event.preventDefault();
          event.currentTarget.blur();
        }} /></label>
      <label>{t('补充说明（选填）', 'Description (optional)')}<textarea className="directory-field-control teacher-embed-description" value={block[body]} rows={2} maxLength={1600}
        onChange={event => onChange({ ...block, [body]: event.target.value })} /></label>
    </div>
    {(kind === 'video' || source.type === 'map' || source.type === 'image' || source.type === 'github') &&
      <BoolToggle label={t('只看画面（隐藏文字）', 'Media only (hide text)')} value={Boolean(block.hideCaption)} onChange={hideCaption => onChange({ ...block, hideCaption })} />}
    {source.type === 'audio' ? <div className="teacher-embed-audio-cover"><strong>{coverLabel}</strong>{cover}</div>
      : source.type !== 'map' && <details><MoreToggle as="summary">{coverLabel}</MoreToggle>{cover}</details>}
  </div>;
}
