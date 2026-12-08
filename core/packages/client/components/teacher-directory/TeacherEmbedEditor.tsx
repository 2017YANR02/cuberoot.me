'use client';

import { useEffect, useEffectEvent, useId, useRef, useState, type ClipboardEvent, type ReactNode } from 'react';
import { Crosshair, GitFork, Globe, GraduationCap, Mail, MapPin, MessageCircle, Music2, Phone, Video } from '@app-foundation/icons/lucide';
import { BrandIcon } from '@app-foundation/icons';
import { teacherWidgetSource, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import { ClearButton } from '@/components/ClearButton';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, type Lang } from '@/i18n/tr';
import { resolveShortUrl } from '@/lib/recon-api';
import { loadVideoTitle } from '@/lib/recon-video-cover';
import { isPlainTeacherEditorEnter, parseTeacherEmbedInput, replaceTeacherEmbedSource, teacherEmbedMode, teacherEmbedPlatform, teacherEmbedPrefill, teacherContactLabels, type EmbedAutomaticTitles, type EmbedInput, type TeacherEmbedDraft } from '@/lib/teacher-embed-input';
import { localEmbedCityName, localEmbedPlaces, savedMapTitles, searchEmbedPlaces, type EmbedPlace } from '@/lib/teacher-embed-places';
import type { TeacherProfileCourse } from '@/lib/teacher-profile-data';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';

const modes = [
  { value: 'contact', label: { zh: '联系', en: 'Contact' }, Icon: MessageCircle },
  { value: 'web', label: { zh: '链接', en: 'Link' }, Icon: Globe },
  { value: 'map', label: { zh: '地图', en: 'Map' }, Icon: MapPin },
  { value: 'video', label: { zh: '视频', en: 'Video' }, Icon: Video },
  { value: 'music', label: { zh: '音乐', en: 'Music' }, Icon: Music2 },
  { value: 'cuberoot', label: { zh: '我的课程', en: 'My courses' }, Icon: GraduationCap },
] as const;
const contactChannels = ['wechat', 'qq', 'mailto', 'tel'] as const;

export type EmbedBlock = TeacherProfileCustomBlock & { kind: 'embed' };

export function TeacherEmbedEditor({ block, language, cities, courses, scriptsAvailable, automaticTitles, drafts, onChange, onFinish, children }: {
  block: EmbedBlock; language: Lang;
  cities: readonly string[]; courses?: TeacherProfileCourse[]; scriptsAvailable?: boolean;
  automaticTitles: Map<string, EmbedAutomaticTitles>;
  drafts: Map<string, TeacherEmbedDraft>;
  onChange: (block: EmbedBlock) => void; onFinish?: () => void; children: ReactNode;
}) {
  const t = useT();
  const inputId = useId();
  const primary = useRef<HTMLInputElement>(null);
  const advanced = useRef<HTMLInputElement>(null);
  const selectOnFocus = useRef(Boolean(drafts.get(block.id)?.replacing));
  const request = useRef(0);
  const titleTouched = useRef(new Set<Lang>());
  const saved = block.source ?? '';
  const autoTitleSource = useRef<string | undefined>(automaticTitles.has(JSON.stringify([block.id, saved])) ? saved : undefined);
  const emptyDraft: TeacherEmbedDraft = { source: saved, input: '', mapLink: '', replacing: false };
  const [pending, setPending] = useState(() => {
    const previous = drafts.get(block.id);
    return previous?.source === saved ? previous : emptyDraft;
  });
  const draft = pending.source === saved ? pending : emptyDraft;
  const { mode, replacing, input, mapLink, mapLinkOpen = false, channel = 'wechat' } = draft;
  const updateDraft = (patch: Partial<Omit<TeacherEmbedDraft, 'source'>>) => {
    const next = { ...draft, ...patch };
    drafts.set(block.id, next);
    setPending(next);
  };
  const [composing, setComposing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [online, setOnline] = useState<{ query: string; language: Lang; places: EmbedPlace[] }>();
  const source = teacherWidgetSource(saved);
  const choosing = !source || replacing;
  const title = language === 'zh' ? 'titleZh' : 'titleEn';
  const choosingMap = choosing && mode === 'map';
  const query = choosingMap && !composing ? input.trim() : '';
  const exactPlaces = localEmbedPlaces(query, language, true);
  const localPlaces = exactPlaces.length ? exactPlaces : localEmbedPlaces(query, language).slice(0, 3);
  const myCity = cities.flatMap(city => localEmbedPlaces(city, language, true))[0];

  const focusDraft = useEffectEvent(() => {
    const field = mode === 'map' && mapLinkOpen && !input ? advanced.current : primary.current;
    field?.focus({ preventScroll: true });
    if (selectOnFocus.current) field?.select();
    selectOnFocus.current = false;
  });

  useEffect(() => {
    if (choosing && !primary.current?.closest('[inert]')) focusDraft();
  }, [choosing, mode, channel]);
  useEffect(() => () => { request.current++; }, []);
  useEffect(() => {
    const previous = drafts.get(block.id);
    if (previous && previous.source !== saved) drafts.delete(block.id);
  }, [block.id, drafts, saved]);

  useEffect(() => {
    if (query.length < 2 || !/\p{L}/u.test(query) || parseTeacherEmbedInput(query, 'map')) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void searchEmbedPlaces(query, language, AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]))
        .then(places => { if (!controller.signal.aborted) setOnline({ query, language, places }); }).catch(() => {});
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, language]);

  // Track only titles that this canvas filled. A saved title with unknown origin is kept.
  const sourceKey = (value: string) => JSON.stringify([block.id, value]);
  const setSource = (value: string, suggestedTitle?: string) => {
    if (value !== saved) {
      titleTouched.current.clear();
      autoTitleSource.current = value;
    }
    const nextSource = teacherWidgetSource(value);
    const locationTitle = nextSource?.type === 'map' ? localEmbedCityName(nextSource.coordinates, language) : undefined;
    const previousTitles = { ...savedMapTitles(block), ...automaticTitles.get(sourceKey(saved)) };
    const result = replaceTeacherEmbedSource(block, value, title, suggestedTitle ?? locationTitle, previousTitles);
    automaticTitles.set(sourceKey(value), result.titles);
    onChange(result.block);
  };
  const candidateFor = (text: string, mapOnly = false) => {
    const parsed = parseTeacherEmbedInput(text, mapOnly ? 'map' : mode, channel);
    return !parsed || mapOnly && parsed.source.type !== 'map' ? null : parsed;
  };
  const endDraft = () => {
    request.current++;
    setLocating(false);
    setComposing(false);
    drafts.delete(block.id);
    setPending(emptyDraft);
    onFinish?.();
  };
  const unchanged = (parsed: EmbedInput) => replacing &&
    (parsed.value === saved || parsed.value === parseTeacherEmbedInput(saved, mode)?.value);
  const accept = (parsed: EmbedInput) => {
    endDraft();
    if (unchanged(parsed)) return;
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

  const describe = (source: EmbedInput['source']) => {
    const kind = teacherEmbedMode(source);
    const platform = teacherEmbedPlatform(source);
    const provider = platform.name && tr(platform.name, language);
    const Icon = kind === 'github' ? GitFork : modes.find(item => item.value === kind)!.Icon;
    const heading = provider ?? (kind === 'github' ? 'GitHub'
      : tr(modes.find(item => item.value === kind)!.label, language));
    return { platform, Icon, heading };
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
    const guide = t('粘贴链接或输入账号', 'Paste a link or enter a contact');
    const placeholders = {
      video: t('粘贴 B站 / 抖音 / YouTube / Vimeo 链接或 MP4 地址', 'Paste a Bilibili, Douyin, YouTube, Vimeo or MP4 link'),
      music: t('粘贴 Spotify / Apple Music / SoundCloud 链接或 MP3 地址', 'Paste a Spotify, Apple Music, SoundCloud or MP3 link'),
      map: t('搜索城市或地点', 'Search for a city or place'),
      web: t('输入网址，例如 cuberoot.me', 'Enter a website, for example cuberoot.me'),
      github: t('输入用户名', 'Enter a username'),
      contact: tr(teacherContactLabels[channel], language),
      cuberoot: t('粘贴课程链接', 'Paste a course link'),
    };
    const remote = online?.query === query && online.language === language ? online.places : [];
    const visiblePlaces = [...localPlaces, ...remote].filter((place, index, list) =>
      list.findIndex(other => other.name === place.name && Math.abs(other.coordinates[0] - place.coordinates[0]) < .02 &&
        Math.abs(other.coordinates[1] - place.coordinates[1]) < .02) === index).slice(0, 5);
    const candidate = !composing && candidateFor(input);
    const advancedCandidate = !composing && candidateFor(mapLink, true);
    const mapLabel = t('粘贴地图链接或输入坐标', 'Paste a map link or enter coordinates');
    const unchangedPlace = replacing && source?.type === 'map' &&
      input.trim() !== '' && input === teacherEmbedPrefill(source, saved, block[title]).input;
    return <div className="teacher-embed-editor">
      <label className="sr-only" htmlFor={inputId}>{guide}</label>
      <div className="teacher-embed-input">
        {mode === 'github' && <span aria-hidden>github.com/</span>}
        <input id={inputId} ref={primary} className="directory-field-control" value={input}
          aria-label={mode === 'map' ? placeholders.map : undefined}
          placeholder={mode ? placeholders[mode] : t('例如 youtube.com 或 cuberoot.me', 'For example, youtube.com or cuberoot.me')}
          autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={4000}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          onChange={event => updateDraft({ input: event.target.value })}
          onPaste={event => pasteInput(event, false)}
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
        {modes.filter(item => item.value !== 'cuberoot' || Boolean(courses?.length) || scriptsAvailable).map(({ Icon, value, label }) => <button key={value} type="button" className="teacher-embed-choice"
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
          }}><Icon size={16} aria-hidden />{value === 'cuberoot' && !courses?.length ? t('直播话术', 'Livestream scripts') : tr(label, language)}</button>)}
      </div>
      {mode === 'contact' && <div className="teacher-embed-types" role="group" aria-label={t('联系方式', 'Contact channel')}>
        {contactChannels.map(value => {
          const label = tr(teacherContactLabels[value], language);
          return <button type="button" key={value} className="teacher-embed-choice" aria-label={label} aria-pressed={channel === value}
            onClick={() => updateDraft({ channel: value, input: '' })}>
            {value === 'wechat' || value === 'qq' ? <BrandIcon name={value} size={16} /> : value === 'mailto' ? <Mail size={16} /> : <Phone size={16} />}
            {label}
          </button>;
        })}
      </div>}
      {mode === 'cuberoot' && (Boolean(courses?.length) || scriptsAvailable) && <div className="teacher-embed-types">
        {Boolean(courses?.length) && <button type="button" className="teacher-embed-choice" onClick={() => {
          endDraft(); setSource('cuberoot:courses');
        }}>{t('全部课程', 'All courses')}</button>}
        {courses?.map(course => <button type="button" className="teacher-embed-choice" key={course.id}
          onClick={() => { endDraft(); setSource(`cuberoot:course/${course.id}`); }}>
          {localDirectoryText(course.titleZh, course.titleEn, language)}
        </button>)}
        {scriptsAvailable && <button type="button" className="teacher-embed-choice"
          onClick={() => { endDraft(); setSource('cuberoot:scripts'); }}>
          {t('直播话术', 'Livestream scripts')}
        </button>}
      </div>}
      {!choosingMap && input.trim() && !candidate && !composing && <small role="status">{mode === 'contact'
        ? t('请输入有效的账号。', 'Enter a valid contact.')
        : t('请输入有效的链接或联系方式。', 'Enter a valid link or contact.')}</small>}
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

  return children;
}
