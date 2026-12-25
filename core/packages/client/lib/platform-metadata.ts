import { teacherWidgetSource, withTeacherIdentity, withoutDuplicateTeacherAbout } from '@cuberoot/shared/platform';
import type { Metadata } from 'next';
import { applyTeacherPageDefaults } from './teacher-bento-layout';
import { apiUrl, SITE_READER_HEADERS } from './api-base';
import { platformDisplayText } from './platform-types';
import { metadataFromEntry } from './page-meta';
import { fillPlatformParams, matchPlatformRoute } from './platform-routes';
import { findShopDesign } from './shop-designs';
import { teacherPortrait, type TeacherDirectoryEntry } from './teacher-directory-api';
import { directoryContactGroups, directoryProfileNames, isDirectoryHttpUrl } from './teacher-directory-presentation';
import { getTeacherProfile } from './teacher-profile-data';

const teacherProfilePath = (id: number) => `/platform/teachers/${id}`;
const teacherProfilePortrait = (entry: TeacherDirectoryEntry) => teacherPortrait(entry)?.url;

function teacherProfileAlternates(id: number, lang: string) {
  const path = teacherProfilePath(id);
  const en = `https://cuberoot.me${path}`;
  const zh = `https://cuberoot.me/zh${path}`;
  return { canonical: lang === 'zh' ? zh : en, languages: { en, zh, 'x-default': en } };
}

function teacherProfileStory(entry: TeacherDirectoryEntry) {
  const saved = entry.profileLayout;
  if (!saved || saved.displayMode === 'classic') return { intro: true, specialties: true };
  const layout = entry.kind === 'teacher' ? withoutDuplicateTeacherAbout(withTeacherIdentity(applyTeacherPageDefaults(saved))) : saved;
  if (layout.blocks.some(block => block.kind === 'about')) return { intro: true, specialties: true };
  const identity = !layout.identityHidden && layout.blocks.find(block => block.kind === 'identity');
  return {
    intro: Boolean(identity && identity.showIntro !== false),
    specialties: Boolean(identity && identity.showSpecialties !== false),
  };
}

export function teacherProfileJsonLd(entry: TeacherDirectoryEntry, lang: string) {
  const names = directoryProfileNames(entry);
  const name = lang === 'zh' ? names.zh : names.en;
  const location = lang === 'zh' ? entry.locationZh || entry.locationEn : entry.locationEn || entry.locationZh;
  const specialties = lang === 'zh' ? entry.specialtiesZh : entry.specialtiesEn;
  const showContacts = (entry.profileLayout?.displayMode === 'classic' || entry.profileLayout?.blocks.some(block => block.kind === 'contact') !== false);
  const story = teacherProfileStory(entry);
  const description = lang === 'zh' ? entry.descriptionZh || entry.descriptionEn : entry.descriptionEn || entry.descriptionZh;
  const links = entry.profileLayout?.blocks.flatMap(block => {
    if (block.kind !== 'embed') return [];
    const source = teacherWidgetSource(block.source ?? '');
    return source?.type === 'link' || source?.type === 'github' ? [source.href] : [];
  }) ?? [];
  const traditional = showContacts
    ? [entry.website, ...directoryContactGroups(entry.contacts).social.flatMap(item => item.href ?? [])].filter(isDirectoryHttpUrl) : [];
  const sameAs = [...new Set([...traditional, ...links].map(href => new URL(href).href))];
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    url: teacherProfileAlternates(entry.id, lang).canonical,
    ...(teacherProfilePortrait(entry) ? { image: teacherProfilePortrait(entry) } : {}),
    ...(location ? { address: { '@type': 'PostalAddress', addressLocality: location } } : {}),
    ...(story.intro && description.trim() && { description: description.trim() }),
    ...(story.specialties && { knowsAbout: specialties.length ? specialties : lang === 'zh' ? entry.specialtiesEn : entry.specialtiesZh }),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

function teacherProfileMetadata(entry: TeacherDirectoryEntry, lang: string): Metadata {
  const name = directoryProfileNames(entry);
  const excerpt = (description: string) => Array.from(description.trim().replace(/\s+/g, ' ')).slice(0, 120).join('');
  const metadata = metadataFromEntry({
    title: { zh: `${name.zh}（魔方讲师）`, en: `${name.en}, Cube Instructor` },
    ...(teacherProfileStory(entry).intro && {
      description: { zh: excerpt(entry.descriptionZh || entry.descriptionEn), en: excerpt(entry.descriptionEn || entry.descriptionZh) },
    }),
  }, lang);
  const image = teacherProfilePortrait(entry);
  return {
    ...metadata,
    alternates: teacherProfileAlternates(entry.id, lang),
    ...(image ? { openGraph: { ...metadata.openGraph, images: [image] }, twitter: { ...metadata.twitter, images: [image] } } : {}),
  };
}

async function detailMetadata(id: string, resourceId: string | undefined) {
  const resources: Record<string, string> = { 'course-detail': 'courses', 'path-detail': 'paths', 'event-detail': 'events', 'news-detail': 'news', 'product-detail': 'products' };
  if (!resources[id] || !resourceId) return null;
  try {
    const course = resources[id] === 'courses';
    const version = course ? 6 : 3;
    const response = await fetch(apiUrl('/v1/platform/' + resources[id] + '/' + encodeURIComponent(resourceId) + '?v=' + version), { headers: SITE_READER_HEADERS, ...(course ? { cache: 'no-store' as const } : { next: { revalidate: 60 } }), signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const payload = await response.json() as Record<string, unknown>;
    const record = (payload.course ?? payload.path ?? payload.event ?? payload.article ?? payload.product ?? payload.item ?? payload) as Record<string, unknown>;
    const titleZh = typeof record.titleZh === 'string' ? platformDisplayText(record.titleZh) : '';
    const titleEn = typeof record.titleEn === 'string' ? platformDisplayText(record.titleEn) : '';
    if (!titleZh && !titleEn) return null;
    const description = (language: 'Zh' | 'En') => {
      for (const key of ['summary', 'excerpt', 'description']) {
        const value = record[key + language];
        if (typeof value === 'string' && value.trim()) return value.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').slice(0, 180);
      }
      return '';
    };
    const zh = description('Zh'); const en = description('En');
    return { title: { zh: titleZh || titleEn, en: titleEn || titleZh }, description: { zh: zh || en, en: en || zh } };
  } catch { return null; }
}

export async function platformPageMetadata(lang: string, segments: string[]): Promise<Metadata> {
  const match = matchPlatformRoute(segments);
  if (!match) return { robots: { index: false, follow: false } };
  if (match.definition.id === 'teacher-detail') {
    const profile = await getTeacherProfile(match.params.id);
    if (profile?.kind === 'teacher') return teacherProfileMetadata(profile, lang);
    if (!profile) return { ...metadataFromEntry({ title: match.definition.title }, lang), robots: { index: false, follow: false } };
  }

  const noindex = match.definition.access !== 'public'
    || ['shop-cart', 'shop-checkout'].includes(match.definition.id)
    || ['skills', 'search', 'offline', 'login', 'notifications', 'course-lesson', 'course-section-introduction', 'course-section-trial', 'course-section-core', 'certificate', 'qr'].includes(match.definition.id);
  const detail = noindex ? null : await detailMetadata(match.definition.id, match.params.id);
  const design = match.definition.id === 'product-detail' ? findShopDesign(match.params.id) : undefined;
  const metadata = metadataFromEntry(detail ?? (design ? { title: design.title, description: design.summary } : {
    title: match.definition.title,
    description: match.definition.description,
  }), lang);
  const canonicalPath = match.definition.canonicalHref
    ? fillPlatformParams(match.definition.canonicalHref, match.params)
    : `/platform/${segments.map(encodeURIComponent).join('/')}`;
  const en = `https://cuberoot.me${canonicalPath}`;
  const zh = `https://cuberoot.me/zh${canonicalPath}`;

  return {
    ...metadata,
    ...(match.definition.id === 'order-detail' ? { referrer: 'origin' as const } : {}),
    alternates: noindex ? undefined : {
      canonical: lang === 'zh' ? zh : en,
      languages: { en, zh, 'x-default': en },
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
