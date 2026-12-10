import { cache } from 'react';
import { apiUrl } from './api-base';
import { normalizeTeacherDirectoryEntry, type TeacherDirectoryEntryWire } from './teacher-directory-api';
import type { TeacherLiveScript } from './teacher-live-scripts-api';

export type TeacherProfileCourse = {
  id: string;
  slug?: string;
  titleZh: string;
  titleEn: string;
  summaryZh?: string;
  summaryEn?: string;
  presentation?: Record<string, unknown>;
  enrollmentMode?: string;
  baseAmountMinor?: string | number;
  currency?: string;
  lessonCount?: number;
};

export type TeacherProfileScript = Pick<TeacherLiveScript, 'id' | 'teacherEntryId' | 'titleZh' | 'titleEn' | 'isVisible'>;

async function fetchPublic<T>(path: string, options: { cache: 'no-store' } | { next: { revalidate: number } }): Promise<T | null> {
  try {
    const response = await fetch(apiUrl(path), { ...options, signal: AbortSignal.timeout(4000) });
    return response.ok ? await response.json() as T : null;
  } catch {
    return null;
  }
}

// The page and its metadata share this read. An unlisted or hidden profile must
// stop appearing in server-rendered HTML as soon as the public API hides it.
export const getTeacherProfile = cache(async (id: string) => {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  const directory = await fetchPublic<{ entries: TeacherDirectoryEntryWire[] }>(`/v1/teachers?v=8&id=${id}`, { cache: 'no-store' });
  const entry = directory?.entries?.find(item => item.id === Number(id) && item.isVisible !== false
    && (item.kind === 'organization' || !item.instructorStatus || item.instructorStatus === 'active'));
  if (!entry) return null;
  const { kind, nameZh, nameEn, locationZh, locationEn, descriptionZh, descriptionEn, teachingMode,
    specialtiesZh, specialtiesEn, contacts, images, profileLayout, website, wcaId, isCurated, isVisible, instructorStatus, createdAt, updatedAt } = entry;
  return normalizeTeacherDirectoryEntry({
    id: entry.id, kind, nameZh, nameEn, locationZh, locationEn, descriptionZh, descriptionEn,
    teachingMode, specialtiesZh, specialtiesEn, contacts, images, profileLayout, website, wcaId, isCurated, isVisible,
    instructorStatus, createdAt, updatedAt,
  });
});

export async function getTeacherProfileResources(id: number) {
  const revalidate = { next: { revalidate: 60 } };
  const [catalog, library] = await Promise.all([
    fetchPublic<{ items: TeacherProfileCourse[] }>(`/v1/platform/teachers/${id}/courses?v=2`, { cache: 'no-store' }),
    fetchPublic<{ scripts: TeacherProfileScript[] }>(`/v1/teachers/scripts?v=3&teacher=${id}`, revalidate),
  ]);
  return {
    courses: (catalog?.items ?? []).map(({ id, slug, titleZh, titleEn, summaryZh, summaryEn,
      presentation, enrollmentMode, baseAmountMinor, currency, lessonCount }) => ({
      id, slug, titleZh, titleEn, summaryZh, summaryEn, presentation, enrollmentMode, baseAmountMinor, currency, lessonCount,
    })),
    scripts: (library?.scripts ?? []).filter(script => script.teacherEntryId === id && script.isVisible)
      .map(({ id, teacherEntryId, titleZh, titleEn, isVisible }) => ({ id, teacherEntryId, titleZh, titleEn, isVisible })),
  };
}
