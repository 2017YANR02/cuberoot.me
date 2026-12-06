/**
 * /teachers 与 Platform 共用的名录。讲师身份由 Platform 审核，
 * 名录只维护公开资料；机构沿用原有独立目录。
 */
import { Hono } from 'hono';
import { BANNED_WCA_IDS } from '@cuberoot/shared/admin';
import type { Context } from 'hono';
import { getIp } from '../utils/analytics_helpers.js';
import { query, withTransaction, type QueryRunner } from '../db/connection.js';
import { PUBLIC_DIRECTORY_ENTRY_PREDICATE } from '../platform/db.js';
import { directoryImageIds, cleanText, cleanContacts, cleanImages, isHttpUrl, readDraft, validateDraft, validDirectoryProfileLayout, type DirectoryDraft, type DirectoryImage, type DirectoryContacts, type EntryKind, type TeachingMode } from '../utils/teacher-directory-draft.js';
import { defaultTeacherProfileLayout, normalizeTeacherProfileLayout } from '@cuberoot/shared/platform';
import {
  checkRateLimit,
  requireAdminOrApiKey,
  requireAuth,
  type WcaUser,
} from '../utils/recon_helpers.js';

export const teacherDirectoryRoutes = new Hono();

export interface DirectoryRow {
  id: number | string;
  kind: EntryKind;
  name_zh: string;
  name_en: string;
  location_zh: string;
  location_en: string;
  description_zh: string;
  description_en: string;
  specialties_zh: string[] | null;
  specialties_en: string[] | null;
  teaching_mode: TeachingMode;
  contacts: DirectoryContacts | null;
  images: DirectoryImage[] | null;
  profile_layout: unknown;
  contact: string;
  website: string;
  wca_id: string | null;
  is_curated: boolean;
  is_visible: boolean;
  owner_key: string;
  owner_name: string;
  created_at: Date;
  updated_at: Date;
  instructor_status?: string | null;
}

type ScriptCueKind = 'action' | 'interaction' | 'transition' | 'optional';
interface LocalizedText { zh: string; en: string }
interface ScriptBeat {
  kind: 'say' | 'cue';
  cue?: ScriptCueKind;
  text: LocalizedText;
}
interface ScriptSection {
  id: string;
  title: LocalizedText;
  duration: LocalizedText;
  goal: LocalizedText;
  beats: ScriptBeat[];
}
interface ScriptLink { href: string; label: LocalizedText }
interface ScriptContent {
  preparation: LocalizedText[];
  sections: ScriptSection[];
  notes: LocalizedText[];
  referenceLinks: ScriptLink[];
}
interface LiveScriptDraft {
  teacherEntryId: number;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  durationMinutes: number;
  content: ScriptContent;
  isVisible: boolean;
}
interface LiveScriptRow {
  id: number | string;
  teacher_entry_id: number | string;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  summary_en: string;
  duration_minutes: number;
  content: ScriptContent;
  is_visible: boolean;
  owner_key: string;
  teacher_kind: EntryKind;
  teacher_name_zh: string;
  teacher_name_en: string;
  teacher_is_visible: boolean;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = `id, kind, name_zh, name_en, location_zh, location_en,
  description_zh, description_en, specialties_zh, specialties_en, teaching_mode,
  contacts, images, profile_layout, contact, website, wca_id, is_curated, is_visible, owner_key, owner_name, created_at, updated_at`;
const INSTRUCTOR_STATUS = `CASE WHEN t.kind='teacher' THEN COALESCE(
  (SELECT i.status FROM platform_instructors i WHERE i.teacher_entry_id=t.id), 'unverified') END AS instructor_status`;
// A legacy directory creator must not retain control over another account's
// now-canonical profile. Non-teacher and unattached entries keep owner_key.
const DIRECTORY_OWNER_PREDICATE = `NOT EXISTS (
  SELECT 1 FROM platform_instructors i LEFT JOIN app_users u ON u.id=i.user_id
  WHERE i.teacher_entry_id=t.id
    AND COALESCE(NULLIF(u.wca_id,''),'u'||u.id::text) IS DISTINCT FROM ?
)`;
const SCRIPT_CUE_KINDS: readonly ScriptCueKind[] = ['action', 'interaction', 'transition', 'optional'];
const SCRIPT_COLUMNS = `s.id, s.teacher_entry_id, s.title_zh, s.title_en, s.summary_zh, s.summary_en,
  s.duration_minutes, s.content, s.is_visible, s.created_at, s.updated_at,
  t.owner_key, t.kind AS teacher_kind, t.name_zh AS teacher_name_zh,
  t.name_en AS teacher_name_en, t.is_visible AS teacher_is_visible`;

function noStore(c: { header: (key: string, value: string) => void }): void {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
}

async function validateImageOwnership(
  ids: number[],
  user: WcaUser,
  admin: boolean,
  run: QueryRunner = query,
): Promise<string | null> {
  if (ids.length === 0) return null;
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await run<{ id: number | string; owner_wca_id: string }>(
    `SELECT id, owner_wca_id FROM article_image WHERE id IN (${placeholders})`,
    ids,
  );
  if (rows.length !== ids.length) return 'image_not_found';
  if (!admin && rows.some((row) => row.owner_wca_id !== user.wcaId)) return 'image_not_owned';
  return null;
}

function cleanLocalizedText(value: unknown, max: number): LocalizedText {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return { zh: cleanText(source.zh, max), en: cleanText(source.en, max) };
}

function cleanScriptContent(value: unknown): ScriptContent {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const preparation = Array.isArray(source.preparation)
    ? source.preparation.slice(0, 12).map((item) => cleanLocalizedText(item, 500)).filter((item) => item.zh || item.en)
    : [];
  const notes = Array.isArray(source.notes)
    ? source.notes.slice(0, 12).map((item) => cleanLocalizedText(item, 1000)).filter((item) => item.zh || item.en)
    : [];
  const referenceLinks: ScriptLink[] = [];
  if (Array.isArray(source.referenceLinks)) {
    for (const item of source.referenceLinks.slice(0, 12)) {
      if (!item || typeof item !== 'object') continue;
      const link = item as Record<string, unknown>;
      const href = cleanText(link.href, 2000);
      const label = cleanLocalizedText(link.label, 160);
      if (!href || (!href.startsWith('/') && !isHttpUrl(href)) || (!label.zh && !label.en)) continue;
      referenceLinks.push({ href, label });
    }
  }
  const sections: ScriptSection[] = [];
  const sectionIds = new Set<string>();
  if (Array.isArray(source.sections)) {
    for (const [sectionIndex, item] of source.sections.slice(0, 30).entries()) {
      if (!item || typeof item !== 'object') continue;
      const section = item as Record<string, unknown>;
      const beats: ScriptBeat[] = [];
      if (Array.isArray(section.beats)) {
        for (const beatItem of section.beats.slice(0, 50)) {
          if (!beatItem || typeof beatItem !== 'object') continue;
          const beat = beatItem as Record<string, unknown>;
          const text = cleanLocalizedText(beat.text, 5000);
          if (!text.zh && !text.en) continue;
          if (beat.kind === 'cue') {
            beats.push({
              kind: 'cue',
              cue: SCRIPT_CUE_KINDS.includes(beat.cue as ScriptCueKind) ? beat.cue as ScriptCueKind : 'action',
              text,
            });
          } else {
            beats.push({ kind: 'say', text });
          }
        }
      }
      const title = cleanLocalizedText(section.title, 200);
      if ((!title.zh && !title.en) || beats.length === 0) continue;
      const rawId = cleanText(section.id, 80).toLocaleLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
      const baseId = rawId || `section-${sectionIndex + 1}`;
      let id = baseId;
      let suffix = 2;
      while (sectionIds.has(id)) id = `${baseId}-${suffix++}`;
      sectionIds.add(id);
      sections.push({
        id,
        title,
        duration: cleanLocalizedText(section.duration, 80),
        goal: cleanLocalizedText(section.goal, 500),
        beats,
      });
    }
  }
  return { preparation, sections, notes, referenceLinks };
}

function readLiveScriptDraft(body: Partial<LiveScriptDraft>, defaults?: { isVisible: boolean }): LiveScriptDraft {
  const content = cleanScriptContent(body.content);
  return {
    teacherEntryId: Number(body.teacherEntryId),
    titleZh: cleanText(body.titleZh, 200),
    titleEn: cleanText(body.titleEn, 200),
    summaryZh: cleanText(body.summaryZh, 1000),
    summaryEn: cleanText(body.summaryEn, 1000),
    durationMinutes: Number(body.durationMinutes),
    content,
    isVisible: typeof body.isVisible === 'boolean' ? body.isVisible : defaults?.isVisible ?? true,
  };
}

function validateLiveScriptDraft(draft: LiveScriptDraft): string | null {
  if (!Number.isSafeInteger(draft.teacherEntryId) || draft.teacherEntryId <= 0) return 'teacher_required';
  if (!draft.titleZh && !draft.titleEn) return 'title_required';
  if (!Number.isInteger(draft.durationMinutes) || draft.durationMinutes < 1 || draft.durationMinutes > 240) return 'duration_invalid';
  if (draft.content.sections.length === 0) return 'section_required';
  if (JSON.stringify(draft.content).length > 200_000) return 'content_too_large';
  return null;
}

function liveScriptToJson(row: LiveScriptRow, withOwner = false) {
  return {
    id: Number(row.id),
    teacherEntryId: Number(row.teacher_entry_id),
    titleZh: row.title_zh,
    titleEn: row.title_en,
    summaryZh: row.summary_zh,
    summaryEn: row.summary_en,
    durationMinutes: row.duration_minutes,
    content: cleanScriptContent(row.content),
    isVisible: row.is_visible,
    teacher: {
      id: Number(row.teacher_entry_id),
      kind: row.teacher_kind,
      nameZh: row.teacher_name_zh,
      nameEn: row.teacher_name_en,
      isVisible: row.teacher_is_visible,
    },
    ...(withOwner ? { ownerKey: row.owner_key } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function requireOwnedTeacherEntry(id: number, user: WcaUser, admin: boolean, run: QueryRunner = query): Promise<DirectoryRow | null> {
  const rows = await run<DirectoryRow>(`SELECT ${COLUMNS} FROM teacher_directory_entries t WHERE id = ?${admin ? '' : ` AND owner_key=? AND ${DIRECTORY_OWNER_PREDICATE}`}`, admin ? [id] : [id, user.wcaId, user.wcaId]);
  if (rows.length === 0 || (!admin && rows[0].owner_key !== user.wcaId)) return null;
  return rows[0];
}

async function hasPublishedCourses(run: QueryRunner, id: number) {
  const [course] = await run<{ published: boolean }>(`SELECT EXISTS (
      SELECT 1 FROM platform_instructors i JOIN platform_course_owners o ON o.instructor_id=i.id
      JOIN platform_courses c ON c.id=o.course_id
      WHERE i.teacher_entry_id=? AND i.status='active' AND i.user_id IS NOT NULL
        AND o.status='active' AND o.role IN ('owner','co_instructor') AND c.status='published'
    ) AS published`, [id]);
  return Boolean(course?.published);
}

async function updateDirectoryVisibility<T>(id: number, hidingTeacher: boolean, update: (run: QueryRunner) => Promise<T>): Promise<T | null> {
  if (!hidingTeacher) return update(query);
  return withTransaction(async run => {
    const [entry] = await run<{ is_visible: boolean }>('SELECT is_visible FROM teacher_directory_entries WHERE id=? FOR UPDATE', [id]);
    return entry?.is_visible && await hasPublishedCourses(run, id) ? null : update(run);
  });
}

function publicCoursesRequireProfile(c: Context) {
  return c.json({ error: 'Published courses require a visible instructor profile', code: 'public_courses_require_visible_profile' }, 409);
}

export function teacherDirectoryEntryJson(row: DirectoryRow, withOwner = false) {
  return {
    id: Number(row.id),
    kind: row.kind,
    nameZh: row.name_zh,
    nameEn: row.name_en,
    locationZh: row.location_zh,
    locationEn: row.location_en,
    descriptionZh: row.description_zh,
    descriptionEn: row.description_en,
    specialtiesZh: row.specialties_zh ?? [],
    specialtiesEn: row.specialties_en ?? [],
    teachingMode: row.teaching_mode,
    contacts: cleanContacts(row.contacts, row.contact),
    images: cleanImages(row.images),
    ...(row.kind === 'teacher' ? { profileLayout: normalizeTeacherProfileLayout(row.profile_layout) } : {}),
    website: row.website,
    wcaId: row.wca_id ?? '',
    isCurated: row.is_curated,
    isVisible: row.is_visible,
    ...(row.instructor_status ? { instructorStatus: row.instructor_status } : {}),
    ...(withOwner ? { ownerKey: row.owner_key, ownerName: row.owner_name, contact: row.contact } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function requireDirectoryEditor(c: Context): Promise<{ user: WcaUser; admin: boolean }> {
  if (c.req.header('X-Admin-Key')) {
    return { user: await requireAdminOrApiKey(c), admin: true };
  }
  const user = await requireAuth(c);
  return { user, admin: user.isAdmin };
}

teacherDirectoryRoutes.get('/teachers', async (c) => {
  const requested = c.req.query('id');
  const id = requested === undefined ? undefined : Number(requested);
  if (requested !== undefined && (!/^[1-9]\d*$/.test(requested) || !Number.isSafeInteger(id))) {
    noStore(c);
    return c.json({ error: 'Invalid entry id' }, 400);
  }
  const rows = await query<DirectoryRow>(
    `SELECT ${COLUMNS}, ${INSTRUCTOR_STATUS} FROM teacher_directory_entries t
     WHERE ${PUBLIC_DIRECTORY_ENTRY_PREDICATE}${id === undefined ? '' : ' AND t.id = ?'}
     ORDER BY is_curated DESC, created_at, id`,
    id === undefined ? [] : [id],
  );
  if (id !== undefined || rows.length === 0) noStore(c);
  else c.header('Cache-Control', 'public, max-age=60, s-maxage=300');
  return c.json({ entries: rows.map((row) => teacherDirectoryEntryJson(row)) });
});

teacherDirectoryRoutes.get('/teachers/mine', async (c) => {
  noStore(c);
  const user = await requireAuth(c);
  const rows = await query<DirectoryRow>(
    `SELECT ${COLUMNS}, ${INSTRUCTOR_STATUS} FROM teacher_directory_entries t
     WHERE owner_key = ? AND ${DIRECTORY_OWNER_PREDICATE} ORDER BY updated_at DESC, id DESC`,
    [user.wcaId,user.wcaId],
  );
  return c.json({ entries: rows.map((row) => teacherDirectoryEntryJson(row, true)) });
});

teacherDirectoryRoutes.get('/teachers/admin/:id', async (c) => {
  noStore(c);
  const { admin } = await requireDirectoryEditor(c);
  if (!admin) return c.json({ error: 'Admin access required' }, 403);
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid entry id' }, 400);
  const rows = await query<DirectoryRow>(`SELECT ${COLUMNS}, ${INSTRUCTOR_STATUS} FROM teacher_directory_entries t WHERE id = ?`, [id]);
  if (!rows[0]) return c.json({ error: 'Directory entry not found' }, 404);
  return c.json({ entry: teacherDirectoryEntryJson(rows[0], true) });
});

teacherDirectoryRoutes.get('/teachers/scripts', async (c) => {
  const requested = c.req.query('teacher');
  const id = requested === undefined ? undefined : Number(requested);
  if (requested !== undefined && (!/^[1-9]\d*$/.test(requested) || !Number.isSafeInteger(id))) {
    noStore(c);
    return c.json({ error: 'Invalid teacher id' }, 400);
  }
  const rows = await query<LiveScriptRow>(
    `SELECT ${SCRIPT_COLUMNS}
     FROM teacher_live_scripts s
     JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id
     WHERE s.is_visible = TRUE AND ${PUBLIC_DIRECTORY_ENTRY_PREDICATE}${id === undefined ? '' : ' AND s.teacher_entry_id = ?'}
     ORDER BY s.updated_at DESC, s.id DESC`,
    id === undefined ? [] : [id],
  );
  if (rows.length === 0) noStore(c);
  else c.header('Cache-Control', 'public, max-age=60, s-maxage=300');
  return c.json({ scripts: rows.map((row) => liveScriptToJson(row)) });
});

teacherDirectoryRoutes.get('/teachers/scripts/mine', async (c) => {
  noStore(c);
  const user = await requireAuth(c);
  const rows = await query<LiveScriptRow>(
    `SELECT ${SCRIPT_COLUMNS}
     FROM teacher_live_scripts s
     JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id
     WHERE t.owner_key = ? AND ${DIRECTORY_OWNER_PREDICATE}
     ORDER BY s.updated_at DESC, s.id DESC`,
    [user.wcaId,user.wcaId],
  );
  return c.json({ scripts: rows.map((row) => liveScriptToJson(row, true)) });
});

teacherDirectoryRoutes.get('/teachers/scripts/owned/:id', async (c) => {
  noStore(c);
  const { user, admin } = await requireDirectoryEditor(c);
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid script id' }, 400);
  const rows = await query<LiveScriptRow>(
    `SELECT ${SCRIPT_COLUMNS}
     FROM teacher_live_scripts s
     JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id
     WHERE s.id = ?`,
    [id],
  );
  if (rows.length === 0) return c.json({ error: 'Live script not found' }, 404);
  if (!admin && rows[0].owner_key !== user.wcaId) return c.json({ error: 'Cannot view this live script' }, 403);
  if (!admin && !await requireOwnedTeacherEntry(Number(rows[0].teacher_entry_id),user,admin)) return c.json({ error: 'Cannot view this live script' }, 403);
  return c.json({ script: liveScriptToJson(rows[0], true) });
});

teacherDirectoryRoutes.get('/teachers/scripts/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid script id' }, 400);
  const rows = await query<LiveScriptRow>(
    `SELECT ${SCRIPT_COLUMNS}
     FROM teacher_live_scripts s
     JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id
     WHERE s.id = ? AND s.is_visible = TRUE AND ${PUBLIC_DIRECTORY_ENTRY_PREDICATE}`,
    [id],
  );
  if (rows.length === 0) {
    noStore(c);
    return c.json({ error: 'Live script not found' }, 404);
  }
  c.header('Cache-Control', 'public, max-age=60, s-maxage=300');
  return c.json({ script: liveScriptToJson(rows[0]) });
});

teacherDirectoryRoutes.post('/teachers/scripts', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const draft = readLiveScriptDraft(await c.req.json<Partial<LiveScriptDraft>>());
  const error = validateLiveScriptDraft(draft);
  if (error) return c.json({ error: 'Invalid live script', code: error }, 400);
  const teacher = await requireOwnedTeacherEntry(draft.teacherEntryId, user, admin);
  if (!teacher) return c.json({ error: 'Cannot create a script for this directory entry' }, 403);
  const rows = await query<LiveScriptRow>(
    `WITH inserted AS (
       INSERT INTO teacher_live_scripts
         (teacher_entry_id, title_zh, title_en, summary_zh, summary_en, duration_minutes, content, is_visible)
       VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, ?)
       RETURNING *
     )
     SELECT i.id, i.teacher_entry_id, i.title_zh, i.title_en, i.summary_zh, i.summary_en,
       i.duration_minutes, i.content, i.is_visible, i.created_at, i.updated_at,
       t.owner_key, t.kind AS teacher_kind, t.name_zh AS teacher_name_zh,
       t.name_en AS teacher_name_en, t.is_visible AS teacher_is_visible
     FROM inserted i JOIN teacher_directory_entries t ON t.id = i.teacher_entry_id`,
    [
      draft.teacherEntryId, draft.titleZh, draft.titleEn, draft.summaryZh, draft.summaryEn,
      draft.durationMinutes, draft.content, draft.isVisible,
    ],
  );
  return c.json({ script: liveScriptToJson(rows[0], true) }, 201);
});

teacherDirectoryRoutes.put('/teachers/scripts/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid script id' }, 400);
  const existing = await query<LiveScriptRow>(
    `SELECT ${SCRIPT_COLUMNS}
     FROM teacher_live_scripts s JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id
     WHERE s.id = ?`,
    [id],
  );
  if (existing.length === 0) return c.json({ error: 'Live script not found' }, 404);
  if (!admin && existing[0].owner_key !== user.wcaId) return c.json({ error: 'Cannot edit this live script' }, 403);
  if (!admin && !await requireOwnedTeacherEntry(Number(existing[0].teacher_entry_id),user,admin)) return c.json({ error: 'Cannot edit this live script' }, 403);
  const draft = readLiveScriptDraft(await c.req.json<Partial<LiveScriptDraft>>(), { isVisible: existing[0].is_visible });
  const error = validateLiveScriptDraft(draft);
  if (error) return c.json({ error: 'Invalid live script', code: error }, 400);
  const teacher = await requireOwnedTeacherEntry(draft.teacherEntryId, user, admin);
  if (!teacher) return c.json({ error: 'Cannot move this script to that directory entry' }, 403);
  const rows = await query<LiveScriptRow>(
    `WITH updated AS (
       UPDATE teacher_live_scripts SET
         teacher_entry_id = ?, title_zh = ?, title_en = ?, summary_zh = ?, summary_en = ?,
         duration_minutes = ?, content = ?::jsonb, is_visible = ?
       WHERE id = ? RETURNING *
     )
     SELECT u.id, u.teacher_entry_id, u.title_zh, u.title_en, u.summary_zh, u.summary_en,
       u.duration_minutes, u.content, u.is_visible, u.created_at, u.updated_at,
       t.owner_key, t.kind AS teacher_kind, t.name_zh AS teacher_name_zh,
       t.name_en AS teacher_name_en, t.is_visible AS teacher_is_visible
     FROM updated u JOIN teacher_directory_entries t ON t.id = u.teacher_entry_id`,
    [
      draft.teacherEntryId, draft.titleZh, draft.titleEn, draft.summaryZh, draft.summaryEn,
      draft.durationMinutes, draft.content, draft.isVisible, id,
    ],
  );
  return c.json({ script: liveScriptToJson(rows[0], true) });
});

teacherDirectoryRoutes.delete('/teachers/scripts/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Invalid script id' }, 400);
  const rows = await query<{ owner_key: string; teacher_entry_id: number }>(
    `SELECT t.owner_key,s.teacher_entry_id FROM teacher_live_scripts s
     JOIN teacher_directory_entries t ON t.id = s.teacher_entry_id WHERE s.id = ?`,
    [id],
  );
  if (rows.length === 0) return c.json({ error: 'Live script not found' }, 404);
  if (!admin && rows[0].owner_key !== user.wcaId) return c.json({ error: 'Cannot delete this live script' }, 403);
  if (!admin && !await requireOwnedTeacherEntry(Number(rows[0].teacher_entry_id),user,admin)) return c.json({ error: 'Cannot delete this live script' }, 403);
  await query('DELETE FROM teacher_live_scripts WHERE id = ?', [id]);
  return c.json({ ok: true });
});

teacherDirectoryRoutes.post('/teachers', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const draft = readDraft(await c.req.json<Partial<DirectoryDraft>>());
  if (draft.kind === 'teacher') return c.json({ error: 'Apply through the instructor admission flow', code: 'instructor_application_required' }, 403);
  const error = validateDraft(draft) ?? await validateImageOwnership(directoryImageIds(draft), user, admin);
  if (error) return c.json({ error: 'Invalid directory entry', code: error }, 400);

  const rows = await query<DirectoryRow>(
    `INSERT INTO teacher_directory_entries
       (kind, name_zh, name_en, location_zh, location_en, description_zh, description_en,
        specialties_zh, specialties_en, teaching_mode, contacts, images, contact, website, wca_id,
        is_curated, is_visible, owner_key, owner_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?, ?::jsonb, ?::jsonb, ?, ?, ?, ?, ?, ?, ?)
     RETURNING ${COLUMNS}`,
    [
      draft.kind, draft.nameZh, draft.nameEn, draft.locationZh, draft.locationEn,
      draft.descriptionZh, draft.descriptionEn, draft.specialtiesZh, draft.specialtiesEn,
      draft.teachingMode, draft.contacts, draft.images, draft.contact, draft.website, draft.wcaId || null,
      admin ? draft.isCurated : false, draft.isVisible, user.wcaId, user.name,
    ],
  );
  return c.json({ entry: teacherDirectoryEntryJson(rows[0], true) }, 201);
});

type DirectoryWriteResult =
  | { status: 200; entry: ReturnType<typeof teacherDirectoryEntryJson> }
  | { status: 400 | 403 | 404 | 409; error: string; code?: string };

/** Both REST and scoped MCP writes validate and update the same locked row. */
export async function saveTeacherDirectoryEntry(run: QueryRunner, existing: DirectoryRow, user: WcaUser, admin: boolean,
  body: Partial<DirectoryDraft> & { displayMode?: unknown }, dryRun = false): Promise<DirectoryWriteResult> {
  const id = Number(existing.id);
  const mode = body.displayMode;
  if (mode !== undefined && ((mode !== 'classic' && mode !== 'canvas') || existing.kind !== 'teacher' || body.profileLayout !== undefined)) {
    return { status: 400, error: 'Invalid directory entry', code: 'profile_layout_invalid' };
  }
  if (!validDirectoryProfileLayout(body.profileLayout, existing.profile_layout)) return { status: 400, error: 'Invalid directory entry', code: 'profile_layout_invalid' };
  const draft = readDraft(body, {
    isVisible: existing.is_visible,
    contacts: existing.contacts ?? {},
    images: existing.images ?? [],
    contact: existing.contact,
  });
  if (draft.kind !== existing.kind) return { status: 400, error: 'Directory entry type cannot be changed', code: 'kind_immutable' };
  const error = validateDraft(draft) ?? await validateImageOwnership(directoryImageIds(draft), user, admin, run);
  if (error) return { status: 400, error: 'Invalid directory entry', code: error };
  if (draft.kind === 'teacher' && existing.is_visible && !draft.isVisible && await hasPublishedCourses(run, id)) {
    return { status: 409, error: 'Published courses require a visible instructor profile', code: 'public_courses_require_visible_profile' };
  }
  if (dryRun) return { status: 200, entry: { ...teacherDirectoryEntryJson(existing, true), ...draft } };
  const rows = await run<DirectoryRow>(
    `UPDATE teacher_directory_entries t SET
       kind = ?, name_zh = ?, name_en = ?, location_zh = ?, location_en = ?,
       description_zh = ?, description_en = ?, specialties_zh = ?::jsonb,
       specialties_en = ?::jsonb, teaching_mode = ?, contacts = ?::jsonb, images = ?::jsonb, contact = ?, website = ?,
       wca_id = ?, is_curated = ?, is_visible = ?,
       profile_layout = CASE WHEN ? THEN ?::jsonb
         WHEN ? THEN COALESCE(t.profile_layout, ?::jsonb) || ?::jsonb
         ELSE t.profile_layout END
     WHERE id = ?${admin ? '' : ` AND owner_key=? AND ${DIRECTORY_OWNER_PREDICATE}`} RETURNING ${COLUMNS}, ${INSTRUCTOR_STATUS}`,
    [
      draft.kind, draft.nameZh, draft.nameEn, draft.locationZh, draft.locationEn,
      draft.descriptionZh, draft.descriptionEn, draft.specialtiesZh, draft.specialtiesEn,
      draft.teachingMode, draft.contacts, draft.images, draft.contact, draft.website, draft.wcaId || null,
      admin ? draft.isCurated : existing.is_curated, draft.isVisible,
      draft.profileLayout !== undefined, draft.profileLayout ?? null,
      mode !== undefined, { ...defaultTeacherProfileLayout(), template: existing.is_visible ? 'editorial' : 'bento' },
      { displayMode: mode }, id, ...(admin ? [] : [user.wcaId,user.wcaId]),
    ],
  );
  if (!rows[0]) return { status: 403, error: 'Cannot edit this canonical directory entry' };
  return { status: 200, entry: teacherDirectoryEntryJson(rows[0], true) };
}

/** Checks the live account, canonical instructor and directory ownership on one connection. */
export async function activeTeacherDirectoryEntry(run: QueryRunner, userId: number, teacherEntryId: number, lock = false) {
  const [owner] = await run<{ owner_key: string; owner_name: string }>(`SELECT t.owner_key, t.owner_name
    FROM platform_instructors i JOIN app_users u ON u.id=i.user_id
    JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id
    WHERE i.user_id=? AND i.teacher_entry_id=? AND i.status='active' AND t.kind='teacher'
      AND t.owner_key=COALESCE(NULLIF(u.wca_id,''),'u'||u.id::text)${lock ? ' FOR UPDATE OF i, t, u' : ''}`, [userId, teacherEntryId]);
  if (!owner || BANNED_WCA_IDS.includes(owner.owner_key)) return null;
  const user: WcaUser = { uid: userId, wcaId: owner.owner_key, name: owner.owner_name, isAdmin: false };
  const entry = await requireOwnedTeacherEntry(teacherEntryId, user, false, run);
  return entry ? { user, entry } : null;
}

teacherDirectoryRoutes.put('/teachers/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid entry id' }, 400);
  const body = await c.req.json<Partial<DirectoryDraft> & { displayMode?: unknown }>();
  const result = await withTransaction(async (run): Promise<DirectoryWriteResult> => {
    const [existing] = await run<DirectoryRow>(`SELECT ${COLUMNS} FROM teacher_directory_entries WHERE id = ? FOR UPDATE`, [id]);
    if (!existing) return { status: 404, error: 'Directory entry not found' };
    if (!admin && existing.owner_key !== user.wcaId) return { status: 403, error: 'Cannot edit this directory entry' };
    if (!admin && !await requireOwnedTeacherEntry(id, user, admin, run)) return { status: 403, error: 'Cannot edit this canonical directory entry' };
    return saveTeacherDirectoryEntry(run, existing, user, admin, body);
  });
  if (result.status === 200) return c.json({ entry: result.entry });
  if (result.status === 409) return publicCoursesRequireProfile(c);
  return c.json({ error: result.error, ...(result.code && { code: result.code }) }, result.status);
});

teacherDirectoryRoutes.delete('/teachers/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const { user, admin } = await requireDirectoryEditor(c);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid entry id' }, 400);
  const rows = await query<{ owner_key: string; kind: EntryKind }>(
    'SELECT owner_key,kind FROM teacher_directory_entries WHERE id = ?',
    [id],
  );
  if (rows.length === 0) return c.json({ error: 'Directory entry not found' }, 404);
  if (!admin && rows[0].owner_key !== user.wcaId) {
    return c.json({ error: 'Cannot delete this directory entry' }, 403);
  }
  if (!admin && !await requireOwnedTeacherEntry(id,user,admin)) return c.json({ error: 'Cannot edit this canonical directory entry' }, 403);
  if (rows[0].kind === 'teacher') {
    const hidden = await updateDirectoryVisibility(id, true, run => run(`UPDATE teacher_directory_entries t SET is_visible=FALSE WHERE id = ?${admin ? '' : ` AND owner_key=? AND ${DIRECTORY_OWNER_PREDICATE}`} RETURNING id`, admin ? [id] : [id,user.wcaId,user.wcaId]));
    if (hidden === null) return publicCoursesRequireProfile(c);
    if (!hidden.length) return c.json({ error: 'Cannot hide this canonical directory entry' }, 403);
  } else await query('DELETE FROM teacher_directory_entries WHERE id = ?', [id]);
  return c.json({ ok: true });
});
