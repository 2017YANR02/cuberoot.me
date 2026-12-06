import { sessionFetch } from '@/lib/session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { teacherIdentityCard, teacherIdentityImageIds, teacherIdentitySlotImageId, TEACHER_PROFILE_CONTACT_KEYS, type IdentityPhotoSlot, type TeacherPhotoMeta, normalizeTeacherProfileLayout, type TeacherProfileLayout, type TeacherProfileDisplayMode } from '@cuberoot/shared/platform';

export type DirectoryEntryKind = 'teacher' | 'organization';
export type DirectoryTeachingMode = 'online' | 'in_person' | 'both';
export type DirectoryImageKind = 'portrait' | 'organization' | 'teaching' | 'other';
export interface DirectoryImage {
  id: number;
  url: string;
  kind: DirectoryImageKind;
  captionZh: string;
  captionEn: string;
}
export const DIRECTORY_CONTACT_KEYS = TEACHER_PROFILE_CONTACT_KEYS;
export type DirectoryContactKey = typeof DIRECTORY_CONTACT_KEYS[number];
export type DirectoryContacts = Partial<Record<DirectoryContactKey, string>>;

export interface TeacherDirectoryEntry {
  id: number;
  kind: DirectoryEntryKind;
  nameZh: string;
  nameEn: string;
  locationZh: string;
  locationEn: string;
  specialtiesZh: string[];
  specialtiesEn: string[];
  teachingMode: DirectoryTeachingMode;
  descriptionZh: string;
  descriptionEn: string;
  contacts: DirectoryContacts;
  website: string;
  wcaId: string;
  isCurated: boolean;
  isVisible: boolean;
  instructorStatus?: 'active' | 'suspended' | 'archived' | 'unverified';
  images: DirectoryImage[];
  profileLayout?: TeacherProfileLayout | null;
  ownerKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherDirectoryDraft {
  kind: DirectoryEntryKind;
  nameZh: string;
  nameEn: string;
  locationZh: string;
  locationEn: string;
  specialtiesZh: string[];
  specialtiesEn: string[];
  teachingMode: DirectoryTeachingMode;
  descriptionZh: string;
  descriptionEn: string;
  contacts: DirectoryContacts;
  website: string;
  wcaId: string;
  isCurated: boolean;
  isVisible: boolean;
  images: DirectoryImage[];
  profileLayout?: TeacherProfileLayout | null;
}

type TeacherDirectoryImageWire = Omit<DirectoryImage, 'url'> & { url?: string };
export type TeacherDirectoryEntryWire = Omit<TeacherDirectoryEntry, 'isVisible' | 'contacts' | 'images'> & {
  isVisible?: boolean;
  contacts?: unknown;
  contact?: string;
  images?: unknown;
};

const DIRECTORY_IMAGE_KINDS = new Set<DirectoryImageKind>(['portrait', 'organization', 'teaching', 'other']);

export function normalizeDirectoryImages(value: unknown): DirectoryImage[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<number>();
  const images: DirectoryImage[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const source = item as Partial<TeacherDirectoryImageWire>;
    const id = Number(source.id);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    images.push({
      id,
      url: apiUrl(`/v1/article/img/${id}`),
      kind: DIRECTORY_IMAGE_KINDS.has(source.kind as DirectoryImageKind)
        ? source.kind as DirectoryImageKind
        : 'other',
      captionZh: typeof source.captionZh === 'string' ? source.captionZh : '',
      captionEn: typeof source.captionEn === 'string' ? source.captionEn : '',
    });
    if (images.length === 8) break;
  }
  return images;
}

export function normalizeDirectoryContacts(value: unknown, legacyContact = ''): DirectoryContacts {
  const contacts: DirectoryContacts = {};
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const source = value as Record<string, unknown>;
    for (const key of DIRECTORY_CONTACT_KEYS) {
      const contactValue = typeof source[key] === 'string' ? source[key].trim() : '';
      if (contactValue) contacts[key] = contactValue;
    }
  }
  if (Object.keys(contacts).length === 0 && legacyContact.trim()) {
    contacts.other = legacyContact.trim();
  }
  return contacts;
}

export function normalizeTeacherDirectoryEntry(entry: TeacherDirectoryEntryWire): TeacherDirectoryEntry {
  const { contact = '', ...rest } = entry;
  return {
    ...rest,
    contacts: normalizeDirectoryContacts(entry.contacts, contact),
    isVisible: entry.isVisible !== false,
    images: normalizeDirectoryImages(entry.images),
    ...(entry.kind === 'teacher' && { profileLayout: normalizeTeacherProfileLayout(entry.profileLayout) }),
  };
}

export function mergeTeacherDirectoryEntries(
  publicEntries: TeacherDirectoryEntry[],
  ownedEntries: TeacherDirectoryEntry[],
): TeacherDirectoryEntry[] {
  const ownedById = new Map(ownedEntries.map((entry) => [entry.id, entry]));
  const publicIds = new Set(publicEntries.map((entry) => entry.id));
  return [
    ...publicEntries.map((entry) => ownedById.get(entry.id) ?? entry),
    ...ownedEntries.filter((entry) => !publicIds.has(entry.id)),
  ];
}

export async function fetchTeacherDirectory(): Promise<TeacherDirectoryEntry[]> {
  const data = await handleApi<{ entries: TeacherDirectoryEntryWire[] }>(
    await sessionFetch(apiUrl('/v1/teachers?v=7')),
  );
  return data.entries.map(normalizeTeacherDirectoryEntry);
}

export async function fetchMyTeacherDirectory(signal?: AbortSignal): Promise<TeacherDirectoryEntry[]> {
  const data = await handleApi<{ entries: TeacherDirectoryEntryWire[] }>(
    await sessionFetch(apiUrl('/v1/teachers/mine'), { headers: authHeaders(false), signal }),
  );
  return data.entries.map(normalizeTeacherDirectoryEntry);
}

export async function fetchAdminTeacherDirectoryEntry(id: number): Promise<TeacherDirectoryEntry> {
  const data = await handleApi<{ entry: TeacherDirectoryEntryWire }>(await sessionFetch(apiUrl(`/v1/teachers/admin/${id}`), { headers: authHeaders(false), cache: 'no-store' }));
  return normalizeTeacherDirectoryEntry(data.entry);
}

export async function createTeacherDirectoryEntry(draft: TeacherDirectoryDraft): Promise<TeacherDirectoryEntry> {
  const data = await handleApi<{ entry: TeacherDirectoryEntryWire }>(await sessionFetch(apiUrl('/v1/teachers'), {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(draft),
  }));
  return normalizeTeacherDirectoryEntry(data.entry);
}

export async function updateTeacherDirectoryEntry(
  id: number,
  draft: TeacherDirectoryDraft & { displayMode?: TeacherProfileDisplayMode },
): Promise<TeacherDirectoryEntry> {
  const data = await handleApi<{ entry: TeacherDirectoryEntryWire }>(await sessionFetch(apiUrl(`/v1/teachers/${id}`), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(draft),
  }));
  return normalizeTeacherDirectoryEntry(data.entry);
}

export async function deleteTeacherDirectoryEntry(id: number): Promise<void> {
  await handleApi(await sessionFetch(apiUrl(`/v1/teachers/${id}`), {
    method: 'DELETE',
    headers: authHeaders(false),
  }));
}

export function teacherPortrait(profile: Pick<TeacherDirectoryEntry, 'images' | 'profileLayout'>): DirectoryImage | undefined {
  const override = teacherIdentityCard(profile.profileLayout)?.avatarId;
  if (override === null) return undefined;
  if (override === undefined) return profile.images.find(image => image.kind === 'portrait');
  return profile.images.find(image => image.id === override) ?? {
    id: override, kind: 'portrait', url: apiUrl(`/v1/article/img/${override}`), captionZh: '', captionEn: '',
  };
}

export function teacherDirectoryPhoto(images: DirectoryImage[], id: number): DirectoryImage {
  return images.find(image => image.id === id) ?? {
    id, kind: 'portrait', url: apiUrl(`/v1/article/img/${id}`), captionZh: '', captionEn: '',
  };
}

export function pruneTeacherProfilePhotoMeta(layout: TeacherProfileLayout, images: readonly DirectoryImage[]): TeacherProfileLayout {
  if (!layout.photoMeta) return layout;
  const ids = new Set([...images.map(photo => photo.id), ...teacherIdentityImageIds(teacherIdentityCard(layout))]);
  const current = Object.entries(layout.photoMeta);
  const available = current.filter(([id]) => ids.has(Number(id)));
  return available.length === current.length ? layout : { ...layout, photoMeta: Object.fromEntries(available) };
}

export function teacherIdentityPhotos(profile: Pick<TeacherDirectoryEntry, 'images' | 'profileLayout'>): DirectoryImage[] {
  const primary = teacherPortrait(profile);
  const ids = teacherIdentityImageIds(teacherIdentityCard(profile.profileLayout));
  if (primary && !ids.includes(primary.id)) ids.unshift(primary.id);
  return ids.map(id => teacherDirectoryPhoto(profile.images, id));
}

export function teacherIdentityStylePhoto(
  profile: Pick<TeacherDirectoryEntry, 'images' | 'profileLayout'>, slot: IdentityPhotoSlot,
  [w, h]: readonly [number, number], photoMeta: TeacherPhotoMeta,
) {
  const id = teacherIdentitySlotImageId(teacherIdentityCard(profile.profileLayout), teacherPortrait(profile)?.id, slot, [w, h], photoMeta);
  return id === undefined ? undefined : teacherDirectoryPhoto(profile.images, id);
}
