'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { parseAsString, parseAsStringEnum, useQueryState, useQueryStates } from 'nuqs';
import { BadgeCheck, ExternalLink, EyeOff, GraduationCap, MapPin, Mic2, Pencil, Plus, UserRound } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { PlatformTeacherCourses } from '@/components/platform/PlatformTeacherCourses';
import { PlatformInstructorCard } from '@/components/platform/PlatformInstructorCard';
import type { TeacherProfileCourse, TeacherProfileScript } from '@/lib/teacher-profile-data';
import PageBackLink from '@/components/PageBackLink';
import { TeacherProfileOwnerAction } from './TeacherProfilePage';
import BackHome from '@/components/BackHome';
import { CompactSelect } from '@/components/CompactSelect';
import PersonLink from '@/components/PersonLink';
import SearchInput from '@/components/SearchInput';
import { useIsAdmin, useOwnerKey } from '@/lib/auth-store';
import { tr, useLang } from '@/i18n/tr';
import { teacherPortrait, fetchMyTeacherDirectory, fetchTeacherDirectory, mergeTeacherDirectoryEntries, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { fetchTeacherLiveScripts, type TeacherLiveScript } from '@/lib/teacher-live-scripts-api';
import { creatorProfileHrefForWcaId } from '@/lib/creator-profile';
import { CONTACT_FIELDS, DIRECTORY_KINDS, URL_CONTACT_KEYS, directoryContactHref, directoryKindLabel, directoryModeLabel, directoryWebsiteLabel, localDirectoryTags, localDirectoryText } from '@/lib/teacher-directory-presentation';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { platformDisplayText } from '@/lib/platform-types';
import { usePlatformSearchBinding } from '@/lib/platform-navigation-context';
import './teacher-directory.css';

function DirectoryEntry({ entry, canEdit, isAdmin, scripts, showCourses, courses, primary = false }: { entry: TeacherDirectoryEntry; canEdit: boolean; isAdmin: boolean; scripts: TeacherProfileScript[]; showCourses: boolean; courses?: TeacherProfileCourse[]; primary?: boolean }) {
  const lang = useLang();
  const Heading = primary ? 'h1' : 'h2';
  const name = localDirectoryText(entry.nameZh, entry.nameEn, lang);
  const alternateName = [entry.nameZh, entry.nameEn].map(platformDisplayText).find((candidate) => candidate && candidate !== name);
  const location = localDirectoryText(entry.locationZh, entry.locationEn, lang);
  const tags = localDirectoryTags(entry.specialtiesZh, entry.specialtiesEn, lang).map(platformDisplayText);
  const contacts = CONTACT_FIELDS.flatMap((field) => {
    const value = entry.contacts[field.key];
    return value ? [{ ...field, value, href: directoryContactHref(field.key, value) }] : [];
  });
  const cover = teacherPortrait(entry) ?? entry.images.find(image => image.kind !== 'portrait');
  const gallery = entry.images.filter((image) => image.id !== cover?.id);
  const profileHref = creatorProfileHrefForWcaId(entry.wcaId);

  return (
    <article className="directory-entry" data-directory-kind={entry.kind}>
      <div className="directory-entry-heading">
        <div className="directory-entry-labels">
          <span>{directoryKindLabel(entry.kind, lang)}</span>
          {entry.kind === 'teacher' && entry.instructorStatus === 'active' && <span className="directory-curated"><BadgeCheck size={14} />{tr({ zh: '认证讲师', en: 'Verified instructor' }, lang)}</span>}
          {entry.kind === 'teacher' && entry.instructorStatus && entry.instructorStatus !== 'active' && <span className="directory-curated"><EyeOff size={14} />{tr({ zh: '未公开：讲师权限尚未生效', en: 'Not public: instructor access is inactive' }, lang)}</span>}
          {entry.isCurated && <span className="directory-curated"><BadgeCheck size={14} />{tr({ zh: '站方录入', en: 'Curated' }, lang)}</span>}
          {!entry.isVisible && <span className="directory-curated"><EyeOff size={14} />{tr({ zh: '仅自己可见', en: 'Only visible to you' }, lang)}</span>}
        </div>
        <Heading>{profileHref ? <AppLink className="directory-profile-name" href={profileHref}>{name}</AppLink> : name}</Heading>
        {alternateName && <p className="directory-alt-name">{alternateName}</p>}
        {location && <p className="directory-location"><MapPin size={15} />{location}</p>}
        {canEdit && <div className="directory-owner-actions">{entry.kind === 'teacher' && !isAdmin
          ? <AppLink href={entry.instructorStatus === 'active' ? '/platform/instructor/profile' : '/platform/teachers/apply'} prefetch={false} className="directory-edit-button"><Pencil size={15} />{tr({ zh: '讲师资料', en: 'Instructor profile' }, lang)}</AppLink>
          : <><AppLink href={`/teachers/edit?id=${entry.id}`} prefetch={false} className="directory-edit-button"><Pencil size={15} />{tr({ zh: '编辑资料', en: 'Edit profile' }, lang)}</AppLink><AppLink href={`/teachers/scripts/manage?teacher=${entry.id}`} prefetch={false} className="directory-edit-button"><Mic2 size={15} />{tr({ zh: '管理话术', en: 'Manage scripts' }, lang)}</AppLink></>}</div>}
      </div>
      <div className="directory-entry-body">
        {cover && <figure className="directory-cover"><img src={cover.url} alt={localDirectoryText(cover.captionZh, cover.captionEn, lang) || name} />{localDirectoryText(cover.captionZh, cover.captionEn, lang) && <figcaption>{localDirectoryText(cover.captionZh, cover.captionEn, lang)}</figcaption>}</figure>}
        <p className="directory-description">{localDirectoryText(entry.descriptionZh, entry.descriptionEn, lang)}</p>
        {tags.length > 0 && <div className="directory-tags" aria-label={tr({ zh: '擅长方向', en: 'Specialties' }, lang)}>{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        {scripts.length > 0 && <div className="directory-scripts"><p>{tr({ zh: '直播话术', en: 'Livestream scripts' }, lang)}</p>{scripts.slice(0, 2).map((script) => <AppLink key={script.id} href={`/teachers/scripts/${script.id}`} prefetch={false}><Mic2 size={14} /><span>{localDirectoryText(script.titleZh, script.titleEn, lang)}</span></AppLink>)}</div>}
        <div className="directory-facts"><span><GraduationCap size={16} />{directoryModeLabel(entry.teachingMode, lang)}</span>{profileHref && <AppLink href={profileHref} className="directory-link"><UserRound size={15} />{tr({ zh: '完整个人介绍', en: 'Full profile' }, lang)}</AppLink>}{entry.wcaId && <PersonLink wcaId={entry.wcaId} className="directory-link">WCA {entry.wcaId}</PersonLink>}{entry.website && <a className="directory-link" href={entry.website} target="_blank" rel="noreferrer">{directoryWebsiteLabel(entry.website)}<ExternalLink size={14} /></a>}</div>
        {contacts.length > 0 && <div className="directory-contacts"><div className="directory-contact-list">{contacts.map(({ key, label, value, href }) => href ? <a key={key} className="directory-contact-item directory-link" href={href} target={URL_CONTACT_KEYS.has(key) ? '_blank' : undefined} rel={URL_CONTACT_KEYS.has(key) ? 'noreferrer' : undefined}><span className="directory-contact-label">{tr(label, lang)}</span><span>{value}</span>{URL_CONTACT_KEYS.has(key) && <ExternalLink size={13} />}</a> : <span key={key} className="directory-contact-item"><span className="directory-contact-label">{tr(label, lang)}</span><span>{value}</span></span>)}</div></div>}
        {entry.kind === 'teacher' && <PlatformTeacherCourses teacherId={entry.id} inline={showCourses} initialCourses={courses} />}
        {gallery.length > 0 && <div className="directory-gallery">{gallery.map((image) => <figure key={image.id}><img src={image.url} alt={localDirectoryText(image.captionZh, image.captionEn, lang) || name} />{localDirectoryText(image.captionZh, image.captionEn, lang) && <figcaption>{localDirectoryText(image.captionZh, image.captionEn, lang)}</figcaption>}</figure>)}</div>}
      </div>
    </article>
  );
}

export function ClassicTeacherProfile({ entry, courses, scripts }: { entry: TeacherDirectoryEntry; courses: TeacherProfileCourse[]; scripts: TeacherProfileScript[] }) {
  const lang = useLang();
  return <div className="teachers-page teachers-page--platform" data-profile-mode="classic">
    <div className="teacher-profile-back">
      <PageBackLink fallback="/platform/teachers" label={tr({ zh: '返回讲师名录', en: 'Back to teachers' }, lang)} />
      <TeacherProfileOwnerAction profileId={entry.id} />
    </div>
    <DirectoryEntry entry={entry} primary canEdit={false} isAdmin={false} showCourses courses={courses} scripts={scripts} />
  </div>;
}

type DirectoryProps = { platform?: boolean; teacherId?: string };

const TEACHING_MODES = ['online', 'in_person', 'both'] as const;
const DIRECTORY_FILTERS = {
  q: parseAsString.withDefault(''),
  teachingMode: parseAsStringEnum(['', ...TEACHING_MODES]).withDefault(''),
  location: parseAsString.withDefault(''),
  specialty: parseAsString.withDefault(''),
};

const facetKey = (value: string) => value.trim().toLowerCase();
const locationKey = (entry: TeacherDirectoryEntry) => facetKey(entry.locationEn) || facetKey(entry.locationZh);

function facetItems(labels: Map<string, string>, selected: string, allLabel: string, lang: string) {
  const items = [...labels].map(([value, label]) => ({ value, label }));
  if (selected && !labels.has(selected)) items.push({ value: selected, label: selected });
  const { compare } = new Intl.Collator(lang);
  items.sort((a, b) => compare(a.label, b.label));
  return [{ value: '', label: allLabel }, ...items];
}

function TeachersDirectoryClient({ platform: inPlatformShell = false, teacherId }: DirectoryProps) {
  const lang = useLang();
  const ownerKey = useOwnerKey();
  const isAdmin = useIsAdmin();
  const [teacherQuery, setTeacher] = useQueryState('teacher', parseAsString.withDefault(''));
  const teacher = teacherId ?? teacherQuery;
  const [{ q: query, teachingMode, location, specialty }, setFilters] = useQueryStates(DIRECTORY_FILTERS);
  const [kind, setKind] = useQueryState('type', parseAsStringEnum([...DIRECTORY_KINDS]).withDefault('all'));
  const setQuery = (value: string) => { void setFilters({ q: value || null }); };
  usePlatformSearchBinding('teachers', query, value => { setQuery(value); void setTeacher(null); }, inPlatformShell, { routeId: 'teachers' });
  const [publicEntries, setPublicEntries] = useState<TeacherDirectoryEntry[]>([]);
  const [myEntries, setMyEntries] = useState<TeacherDirectoryEntry[]>([]);
  const [scripts, setScripts] = useState<TeacherLiveScript[]>([]);
  const [loadedOwnerKey, setLoadedOwnerKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [myLoadError, setMyLoadError] = useState('');

  useEffect(() => {
    let active = true;
    fetchTeacherDirectory().then((data) => { if (active) setPublicEntries(data); }).catch(() => { if (active) setLoadError(tr({ zh: '名录暂时无法加载。', en: 'The directory could not be loaded.' })); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const showDetails = !inPlatformShell || Boolean(teacher);
  useEffect(() => {
    if (!showDetails) return;
    let active = true;
    fetchTeacherLiveScripts().then(data => { if (active) setScripts(data); }).catch(() => {});
    return () => { active = false; };
  }, [showDetails]);

  useEffect(() => {
    if (inPlatformShell || !ownerKey) { setMyEntries([]); setLoadedOwnerKey(''); setMyLoadError(''); return; }
    let active = true;
    setMyLoadError('');
    fetchMyTeacherDirectory().then((data) => { if (active) setMyEntries(data); }).catch(() => { if (active) { setMyEntries([]); setMyLoadError(tr({ zh: '你的资料暂时无法加载。', en: 'Your entries could not be loaded.' })); } }).finally(() => { if (active) setLoadedOwnerKey(ownerKey); });
    return () => { active = false; };
  }, [ownerKey, inPlatformShell]);

  const ownedEntries = loadedOwnerKey === ownerKey ? myEntries : [];
  const entries = useMemo(() => inPlatformShell ? publicEntries : mergeTeacherDirectoryEntries(publicEntries, ownedEntries), [inPlatformShell, ownedEntries, publicEntries]);
  const myIds = useMemo(() => new Set(ownedEntries.map((entry) => entry.id)), [ownedEntries]);
  const scriptsByEntry = useMemo(() => {
    const map = new Map<number, TeacherLiveScript[]>();
    for (const script of scripts) map.set(script.teacherEntryId, [...(map.get(script.teacherEntryId) ?? []), script]);
    return map;
  }, [scripts]);
  const directoryLoading = loading || (!inPlatformShell && !!ownerKey && loadedOwnerKey !== ownerKey);
  const visibleEntries = useMemo(() => entries.filter((entry) => {
    if (teacher && String(entry.id) !== teacher) return false;
    if (inPlatformShell) {
      // Explicit organization detail links still work, but the instructor catalog is teachers only.
      if (!teacher && entry.kind !== 'teacher') return false;
      if (!entry.isVisible || (entry.kind === 'teacher' && entry.instructorStatus != null && entry.instructorStatus !== 'active')) return false;
    } else if (kind !== 'all' && entry.kind !== kind) return false;
    return true;
  }), [entries, inPlatformShell, kind, teacher]);
  const isCatalog = inPlatformShell && !teacher;
  const needle = query.trim().toLocaleLowerCase();
  const hasFilters = Boolean(needle || teachingMode || location || specialty);
  const filtered = useMemo(() => visibleEntries.filter(entry => {
    if (isCatalog) {
      if (teachingMode && entry.teachingMode !== teachingMode) return false;
      if (location && locationKey(entry) !== location) return false;
      if (specialty && ![...entry.specialtiesZh, ...entry.specialtiesEn].some(tag => facetKey(tag) === specialty)) return false;
    }
    return !needle || [entry.nameZh, entry.nameEn, entry.locationZh, entry.locationEn, entry.descriptionZh, entry.descriptionEn, entry.wcaId, ...Object.values(entry.contacts), ...entry.specialtiesZh, ...entry.specialtiesEn].join('\n').toLocaleLowerCase().includes(needle);
  }), [isCatalog, location, needle, specialty, teachingMode, visibleEntries]);

  const { locationItems, specialtyItems } = useMemo(() => {
    const locations = new Map<string, string>();
    const specialties = new Map<string, string>();
    if (isCatalog) {
      for (const entry of visibleEntries) {
        const key = locationKey(entry);
        if (key) locations.set(key, localDirectoryText(entry.locationZh.trim(), entry.locationEn.trim()));
        for (const tag of localDirectoryTags(entry.specialtiesZh, entry.specialtiesEn)) {
          const value = facetKey(tag);
          if (value) specialties.set(value, platformDisplayText(tag.trim()));
        }
      }
    }
    return {
      locationItems: facetItems(locations, location, tr({ zh: '全部地点', en: 'All locations' }), lang),
      specialtyItems: facetItems(specialties, specialty, tr({ zh: '全部擅长方向', en: 'All specialties' }), lang),
    };
  }, [isCatalog, lang, location, specialty, visibleEntries]);
  const modeItems = [
    { value: '', label: tr({ zh: '全部授课方式', en: 'All teaching modes' }) },
    ...TEACHING_MODES.map(value => ({ value, label: directoryModeLabel(value) })),
  ];
  const emptyCatalog = isCatalog && !directoryLoading && !loadError && visibleEntries.length === 0;
  const catalogTitle = tr({ zh: '全部讲师', en: 'All instructors' });
  const searchLabel = tr({ zh: '搜索讲师姓名或擅长方向', en: 'Search by instructor or specialty' });
  const Container = inPlatformShell ? 'div' : 'main';
  return (
    <Container className={`teachers-page${inPlatformShell ? ' teachers-page--platform' : ''}`}>
      {!inPlatformShell && <div className="teachers-back-row"><BackHome /></div>}
      {inPlatformShell ? (isCatalog
        ? <header className="platform-route-header platform-catalog-header"><div className="platform-route-heading">
          <h1>{catalogTitle}</h1>
          {!directoryLoading && !loadError && <span className="platform-catalog-result-count" role="status">{hasFilters
            ? tr({ zh: `找到 ${filtered.length} 位讲师`, en: `${filtered.length} matching ${filtered.length === 1 ? 'instructor' : 'instructors'}` })
            : tr({ zh: `共 ${filtered.length} 位讲师`, en: `${filtered.length} ${filtered.length === 1 ? 'instructor' : 'instructors'}` })}</span>}
        </div></header>
        : <h1 className="sr-only">{catalogTitle}</h1>) : <header className="teachers-hero">

        <h1>{tr({ zh: '魔方老师与机构', en: 'Cube Teachers & Schools' })}</h1>
        <p className="teachers-intro">{tr({ zh: '寻找认证讲师、线上课程或本地培训机构。讲师入驻审核通过后即可完善并公开资料。', en: 'Find verified instructors, online courses or local schools. Approved instructors can complete and publish their profiles.' })}</p>
        <div className="teachers-hero-actions"><AppLink href="/platform/teachers/apply" prefetch={false} className="directory-primary-button teachers-add-button"><Plus size={17} />{tr({ zh: '讲师入驻', en: 'Teach with us' })}</AppLink><AppLink href="/teachers/edit?kind=organization" prefetch={false} className="directory-edit-button">{tr({ zh: '添加培训机构', en: 'Add a school' })}</AppLink><AppLink href="/teachers/scripts" className="directory-edit-button teachers-script-library"><Mic2 size={15} />{tr({ zh: '浏览直播话术', en: 'Browse scripts' })}</AppLink></div>
      </header>}
      {teacher && (inPlatformShell ? <AppLink href="/platform/teachers" prefetch={false} className="directory-edit-button">{tr({ zh: '查看全部讲师', en: 'View all instructors' })}</AppLink> : <button type="button" className="directory-edit-button" onClick={() => { void setTeacher(null); }}>{tr({ zh: '查看全部老师与机构', en: 'Show all teachers and schools' })}</button>)}
      {isCatalog && !emptyCatalog && <div className="platform-toolbar platform-catalog-toolbar">
        <SearchInput type="search" withSearchIcon value={query} onChange={setQuery} placeholder={searchLabel} ariaLabel={searchLabel}
          className="platform-search" inputClassName="platform-search-input" />
        <CompactSelect label={modeItems.find(item => item.value === teachingMode)?.label ?? modeItems[0].label}
          ariaLabel={tr({ zh: '授课方式', en: 'Teaching mode' })} value={teachingMode} items={modeItems}
          onChange={value => { void setFilters({ teachingMode: TEACHING_MODES.find(mode => mode === value) ?? null }); }} showArrow keyboardListNavigation />
        {locationItems.length > 1 && <CompactSelect label={locationItems.find(item => item.value === location)?.label ?? locationItems[0].label}
          ariaLabel={tr({ zh: '地点', en: 'Location' })} value={location} items={locationItems}
          onChange={value => { void setFilters({ location: value || null }); }} showArrow keyboardListNavigation />}
        {specialtyItems.length > 1 && <CompactSelect label={specialtyItems.find(item => item.value === specialty)?.label ?? specialtyItems[0].label}
          ariaLabel={tr({ zh: '擅长方向', en: 'Specialties' })} value={specialty} items={specialtyItems}
          onChange={value => { void setFilters({ specialty: value || null }); }} showArrow keyboardListNavigation />}
        {hasFilters && <button type="button" className="platform-button" onClick={() => { void setFilters({ q: null, teachingMode: null, location: null, specialty: null }); }}>{tr({ zh: '清除筛选', en: 'Clear filters' })}</button>}
      </div>}
      {!inPlatformShell && <div className="directory-toolbar"><SearchInput value={query} onChange={setQuery} className="directory-search" inputClassName="directory-search-input" placeholder={tr({ zh: '搜索姓名、地点或擅长方向', en: 'Search names, places, or specialties' })} /><label className="directory-kind-filter"><span>{tr({ zh: '类型', en: 'Type' })}</span><select className="directory-kind-control" value={kind} onChange={(event) => { void setKind(event.target.value as typeof kind); }}><option value="all">{tr({ zh: '全部', en: 'All' })}</option><option value="teacher">{tr({ zh: '魔方老师', en: 'Teachers' })}</option><option value="organization">{tr({ zh: '培训机构', en: 'Schools' })}</option></select></label></div>}
      <section className="directory-list" aria-label={inPlatformShell ? catalogTitle : tr({ zh: '老师与机构名录', en: 'Teacher and school directory' })}>
        {directoryLoading && <p className="directory-state"><LoadingIndicator>{tr({ zh: '正在加载名录…', en: 'Loading the directory…' })}</LoadingIndicator></p>}
        {!directoryLoading && loadError && <p className="directory-state directory-load-error">{loadError}</p>}
        {!inPlatformShell && !directoryLoading && !loadError && myLoadError && <p className="directory-state directory-load-error">{myLoadError}</p>}
        {!directoryLoading && !loadError && filtered.length === 0 && <div className={isCatalog ? undefined : "directory-state"}>
          {emptyCatalog ? <div className="platform-teacher-empty"><h2>{tr({ zh: '讲师陆续入驻中', en: 'More instructors are joining' })}</h2><AppLink className="platform-button platform-button-primary" href="/platform/courses" prefetch={false}>{tr({ zh: '浏览课程', en: 'Browse courses' })}</AppLink></div> : <p>{tr({ zh: '没有找到符合条件的资料。', en: 'No matching entries.' })}</p>}
        </div>}
        {!showDetails && filtered.length > 0 ? <div className="platform-course-catalog-grid">{filtered.map(entry => <PlatformInstructorCard key={entry.id} teacher={entry} heading="h2" catalog />)}</div>
          : filtered.map((entry) => <DirectoryEntry key={entry.id} entry={entry} isAdmin={isAdmin} canEdit={!inPlatformShell && (isAdmin || myIds.has(entry.id))} scripts={scriptsByEntry.get(entry.id) ?? []} showCourses={inPlatformShell} />)}
      </section>
    </Container>
  );
}

export function TeacherDirectory(props: DirectoryProps) {
  return <Suspense><TeachersDirectoryClient {...props} /></Suspense>;
}
