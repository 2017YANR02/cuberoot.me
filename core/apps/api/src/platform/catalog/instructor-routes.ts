import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION, signedInstructorPledge } from '@cuberoot/shared/platform';
import { requirePlatformActor, requirePlatformAdmin } from '../auth.js';
import { ownerKey } from '../../utils/account.js';
import {
  platformQuery,
  platformDb,
  withIdempotency,
  enqueuePlatformEvent,
  sendMutation,
  requireInstructor,
  type PlatformDb,
} from '../db.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { privateNoStore } from '../http.js';
import {
  readJsonObject,
  stringField,
  arrayField,
  pagination,
  resourceId,
  enumField,
  nullableStringField,
  integerField,
  booleanField,
} from '../validation.js';
import { requiredParam } from './course-access.js';
import { directoryImageIds, readDraft, validateDraft, validDirectoryProfileLayout, type DirectoryDraft } from '../../utils/teacher-directory-draft.js';
import { type Context, type Hono } from 'hono';

const APPLICATION_STATUSES = ['pending', 'approved', 'rejected', 'withdrawn'] as const;

type ProfileDraft = {
  publicName?: string; publicNameEn?: string; publicBio?: string; profileVisible?: boolean;
  city?: string; teachingMode?: string; specialties?: unknown[];
  profileDeferred?: boolean; homepage?: DirectoryDraft;
};

async function requireOwnedProfileImages(db:PlatformDb,profile:DirectoryDraft,owner:string):Promise<void>{
  const ids=directoryImageIds(profile);
  if(!ids.length)return;
  const rows=await platformQuery<{id:number;owner_wca_id:string}>(db,'SELECT id,owner_wca_id FROM article_image WHERE id=ANY($1::bigint[])',[ids]);
  if(rows.length!==ids.length||rows.some(row=>row.owner_wca_id!==owner))badRequest('Invalid or unowned teaching profile image');
}

/** Called only inside the account/identity write transaction. Existing profile
 * identifiers and unrelated public contact/image fields are preserved. */
async function ensureApprovedProfile(db: PlatformDb, input: {
  userId: number; ownerKey: string; wcaId: string | null; accountName: string;
  currentEntryId?: number | null; selectedEntryId?: number | null; draft: ProfileDraft; updateExisting?: boolean;
}): Promise<number> {
  let entryId = input.currentEntryId ?? null;
  if (entryId != null && input.selectedEntryId != null && entryId !== input.selectedEntryId) {
    conflict('This instructor already has a canonical profile');
  }
  if (entryId == null) {
    const profiles = await platformQuery<{ id: number }>(db, `
      SELECT t.id FROM teacher_directory_entries t WHERE t.kind='teacher'
        AND ((t.owner_key=$1 AND (t.wca_id IS NULL OR t.wca_id=$4)) OR ($4::text IS NOT NULL AND t.wca_id=$4))
        AND ($2::bigint IS NULL OR t.id=$2)
        AND NOT EXISTS (SELECT 1 FROM platform_instructors i WHERE i.teacher_entry_id=t.id AND i.user_id IS DISTINCT FROM $3)
      ORDER BY t.id LIMIT 2 FOR UPDATE
    `, [input.ownerKey, input.selectedEntryId ?? null, input.userId, input.wcaId]);
    if (input.selectedEntryId != null && !profiles.length) conflict('Teacher profile does not belong to the applicant or is already linked');
    if (profiles.length > 1) conflict('Multiple legacy teacher profiles require administrator selection');
    if (profiles.length === 1) {
      entryId = Number(profiles[0].id);
      const owned = await platformQuery(db, `SELECT id FROM teacher_directory_entries WHERE id=$1 AND owner_key=$2`, [entryId, input.ownerKey]);
      if (!owned.length && input.selectedEntryId == null) conflict('A legacy teacher profile requires administrator confirmation');
      // Only an explicitly selected, verified WCA match can be transferred.
      await platformQuery(db, `UPDATE teacher_directory_entries SET owner_key=$2,owner_name=$3 WHERE id=$1`, [entryId, input.ownerKey, input.accountName]);
    }
  }
  const { publicName, publicNameEn, publicBio, profileVisible, city, teachingMode, specialties, profileDeferred, homepage } = input.draft;
  const tags = Array.isArray(specialties) ? specialties.filter((value): value is string => typeof value === 'string').slice(0, 8).map(value => value.slice(0, 50)) : [];
  if(homepage&&input.updateExisting!==false){
    const profile=readDraft({...homepage,kind:'teacher',isCurated:false,wcaId:input.wcaId??'',contact:''});
    const problem=validateDraft(profile);if(problem)badRequest(`Invalid teaching profile: ${problem}`);
    await requireOwnedProfileImages(db,profile,input.ownerKey);
    const values=[profile.nameZh,profile.nameEn,profile.locationZh,profile.locationEn,profile.descriptionZh,profile.descriptionEn,profile.specialtiesZh,profile.specialtiesEn,profile.teachingMode,profile.contacts,profile.images,profile.contact,profile.website,profile.isVisible];
    if(entryId!=null){
      const owned=await platformQuery(db,`SELECT id FROM teacher_directory_entries WHERE id=$1 AND owner_key=$2 AND kind='teacher' FOR UPDATE`,[entryId,input.ownerKey]);
      if(!owned.length)conflict('Canonical teaching profile ownership requires administrator review');
      await platformQuery(db,`UPDATE teacher_directory_entries SET name_zh=$1,name_en=$2,location_zh=$3,location_en=$4,description_zh=$5,description_en=$6,specialties_zh=$7::jsonb,specialties_en=$8::jsonb,teaching_mode=$9,contacts=$10::jsonb,images=$11::jsonb,contact=$12,website=$13,is_visible=$14,
        profile_layout=CASE WHEN $16 THEN $17::jsonb ELSE profile_layout END
        WHERE id=$15 AND kind='teacher'`,[...values,entryId,profile.profileLayout !== undefined,profile.profileLayout ?? null]);
      return entryId;
    }
    const [created]=await platformQuery<{id:number}>(db,`INSERT INTO teacher_directory_entries(kind,name_zh,name_en,location_zh,location_en,description_zh,description_en,specialties_zh,specialties_en,teaching_mode,contacts,images,contact,website,is_visible,owner_key,owner_name,wca_id,profile_layout) VALUES('teacher',$1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16,$17,$18::jsonb) RETURNING id`,[...values,input.ownerKey,input.accountName,input.wcaId,profile.profileLayout ?? null]);
    return Number(created.id);
  }
  if (entryId != null) {
    if(input.updateExisting!==false&&profileDeferred){
      const owned=await platformQuery(db,`SELECT id FROM teacher_directory_entries WHERE id=$1 AND owner_key=$2 AND kind='teacher' FOR UPDATE`,[entryId,input.ownerKey]);
      if(!owned.length)conflict('Canonical teaching profile ownership requires administrator review');
      await platformQuery(db,`UPDATE teacher_directory_entries SET name_zh=COALESCE($2,name_zh),name_en=COALESCE($3,name_en),is_visible=false WHERE id=$1 AND kind='teacher'`,[entryId,publicName??null,publicNameEn??null]);
      return entryId;
    }
    if (input.updateExisting !== false && publicName && publicBio) {
      const owned = await platformQuery(db, `SELECT id FROM teacher_directory_entries WHERE id=$1 AND owner_key=$2 AND kind='teacher' FOR UPDATE`, [entryId, input.ownerKey]);
      if (!owned.length) conflict('Canonical teaching profile ownership requires administrator review');
      await platformQuery(db, `
      UPDATE teacher_directory_entries SET name_zh=$2,name_en=COALESCE($3,name_en),description_zh=$4,
        location_zh=COALESCE($5,location_zh),teaching_mode=COALESCE($6,teaching_mode),
        specialties_zh=$7::jsonb,is_visible=COALESCE($8,is_visible)
      WHERE id=$1 AND kind='teacher'
      `, [entryId, publicName, publicNameEn ?? null, publicBio, city ?? null, teachingMode ?? null, tags, profileVisible ?? null]);
    }
    return entryId;
  }
  const [created] = await platformQuery<{ id: number }>(db, `
    INSERT INTO teacher_directory_entries
      (kind,name_zh,name_en,description_zh,location_zh,teaching_mode,specialties_zh,is_visible,owner_key,owner_name,wca_id)
    VALUES ('teacher',$1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)
    RETURNING id
  `, [publicName || input.accountName.slice(0, 160), publicNameEn ?? '', publicBio ?? '', city ?? '', teachingMode ?? 'both', tags,
    Boolean(publicName && publicBio && profileVisible), input.ownerKey, input.accountName, input.wcaId]);
  return Number(created.id);
}

async function listAdminApplications(c: Context): Promise<Response> {
  await requirePlatformAdmin(c);
  const { page, pageSize, offset } = pagination(c, 100);
  const id = c.req.param('id') ? requiredParam(c, 'id') : null;
  const category = c.req.query('category') || 'pending';
  const status = id || category === 'all' ? null : enumField({ category }, 'category', APPLICATION_STATUSES);
  const search = (c.req.query('q') ?? '').trim().slice(0, 200);
  const rows = await platformQuery(platformDb(), `
    SELECT a.id::text AS id, a.applicant_user_id AS "applicantUserId",
      a.applicant_display_name_snapshot AS "applicantDisplayName", a.revision, a.status,
      u.wca_id AS "wcaId", i.teacher_entry_id AS "currentTeacherEntryId", COUNT(*) OVER()::int AS "totalCount",
      a.application_snapshot AS application, a.decision_note AS "decisionNote",
      a.approved_instructor_id::text AS "approvedInstructorId", a.created_at AS "createdAt", a.decided_at AS "decidedAt"
    FROM platform_instructor_applications a LEFT JOIN app_users u ON u.id=a.applicant_user_id
    LEFT JOIN platform_instructors i ON i.user_id=a.applicant_user_id
    WHERE ($1::text IS NULL OR a.id::text = $1)
      AND ($4::text IS NULL OR a.status=$4)
      AND ($1::text IS NOT NULL OR $5='' OR position(lower($5) in lower(a.applicant_display_name_snapshot))>0 OR position(lower($5) in lower(COALESCE(u.wca_id,'')))>0)
    ORDER BY CASE a.status WHEN 'pending' THEN 0 ELSE 1 END, a.created_at DESC
    LIMIT $2 OFFSET $3
  `, [id, pageSize, offset, status ?? null, search]);
  if (id && !rows[0]) notFound('Instructor application');
  privateNoStore(c);
  const applications = rows.map(({ totalCount: _total, ...row }) => row);
  if (id) {
    const application = applications[0];
    const uid = Number(application.applicantUserId);
    const applicantKey = uid > 0 ? ownerKey(uid, typeof application.wcaId === 'string' ? application.wcaId : null) : null;
    const [history, profiles] = await Promise.all([
      platformQuery(platformDb(), `SELECT status, created_at AS "createdAt", decided_at AS "decidedAt", decision_note AS "decisionNote" FROM platform_instructor_applications WHERE applicant_user_id=$1 AND id::text<>$2 ORDER BY created_at DESC LIMIT 20`, [uid || null, id]),
      platformQuery(platformDb(), `SELECT t.id, name_zh AS "nameZh", name_en AS "nameEn", is_visible AS "isVisible", t.owner_key=$1 AS "owned" FROM teacher_directory_entries t WHERE ((owner_key=$1 AND (t.wca_id IS NULL OR t.wca_id=$3)) OR ($3::text IS NOT NULL AND t.wca_id=$3)) AND kind='teacher' AND NOT EXISTS (SELECT 1 FROM platform_instructors i WHERE i.teacher_entry_id=t.id AND i.user_id IS DISTINCT FROM $2) ORDER BY t.id`, [applicantKey, uid || null, application.wcaId || null]),
    ]);
    return c.json({ application: { ...application, history, profiles } });
  }
  return c.json({ applications, page, pageSize, total: Number(rows[0]?.totalCount ?? 0), categories: APPLICATION_STATUSES });
}

async function listAdminInstructors(c: Context): Promise<Response> {
  await requirePlatformAdmin(c);
  const { page, pageSize, offset } = pagination(c, 100);
  const id = c.req.param('id') ? requiredParam(c, 'id') : null;
  const rows = await platformQuery(platformDb(), `
    WITH instructors AS (
      SELECT i.id::text AS id, i.user_id AS "userId", i.teacher_entry_id AS "teacherEntryId",
        i.status, COALESCE(NULLIF(t.name_zh,''),NULLIF(t.name_en,''),i.display_name_snapshot) AS "displayName",
        COALESCE(t.description_zh,i.bio_zh) AS "bioZh", COALESCE(t.description_en,i.bio_en) AS "bioEn",
        i.created_at AS "createdAt", i.updated_at AS "updatedAt",t.is_visible AS "profileVisible",
        COUNT(co.course_id)::int AS "courseCount"
      FROM platform_instructors i LEFT JOIN platform_course_owners co ON co.instructor_id=i.id AND co.status='active'
      LEFT JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id AND t.kind='teacher'
      GROUP BY i.id,t.id
      UNION ALL
      SELECT 'legacy-'||t.id::text,NULL::bigint,t.id,'unverified',
        COALESCE(NULLIF(t.name_zh,''),t.name_en),t.description_zh,t.description_en,
        t.created_at,t.updated_at,t.is_visible,0
      FROM teacher_directory_entries t WHERE t.kind='teacher'
        AND NOT EXISTS (SELECT 1 FROM platform_instructors i WHERE i.teacher_entry_id=t.id)
    )
    SELECT *,COUNT(*) OVER()::int AS "totalCount" FROM instructors
    WHERE ($1::text IS NULL OR id=$1) ORDER BY "updatedAt" DESC,id LIMIT $2 OFFSET $3
  `, [id, pageSize, offset]);
  if (id && !rows[0]) notFound('Instructor');
  privateNoStore(c);
  if (id && rows[0]?.userId != null && rows[0]?.teacherEntryId == null) {
    const [account] = await platformQuery<{ wca_id: string | null }>(platformDb(),'SELECT wca_id FROM app_users WHERE id=$1',[rows[0].userId]);
    const profiles = account ? await platformQuery(platformDb(),`
      SELECT t.id,t.name_zh AS "nameZh",t.name_en AS "nameEn",t.is_visible AS "isVisible"
      FROM teacher_directory_entries t WHERE t.kind='teacher' AND ((t.owner_key=$1 AND (t.wca_id IS NULL OR t.wca_id=$2)) OR ($2::text IS NOT NULL AND t.wca_id=$2))
      AND NOT EXISTS (SELECT 1 FROM platform_instructors other WHERE other.teacher_entry_id=t.id)
      ORDER BY t.id
    `,[ownerKey(Number(rows[0].userId),account.wca_id),account.wca_id]) : [];
    return c.json({instructor:{...rows[0],profiles}});
  }
  return c.json(id ? { instructor: rows[0] } : { instructors: rows, page, pageSize, total: Number(rows[0]?.totalCount ?? 0) });
}

// The instructor row has already been locked by the status update. Lock all
// related courses in UUID order before changing any grants. Published revisions
// and student entitlements remain intact, even if the instructor reapplies.
async function revokeDistribution(db: PlatformDb, id: string) {
  await platformQuery(db, `
    UPDATE teacher_directory_entries SET is_visible=false
    WHERE id=(SELECT teacher_entry_id FROM platform_instructors WHERE id=$1::uuid) AND kind='teacher'
  `, [id]);
  // Include courses with staged footage when taking locks. Read the current
  // revision again in a separate statement after concurrent writes finish.
  const mediaCourses = `
    FROM platform_instructors i
    JOIN platform_media_assets m ON m.owner_instructor_id=i.id OR m.owner_user_id=i.user_id
    JOIN platform_lesson_revisions r ON r.media_id=m.id
    JOIN platform_lessons l ON l.id=r.lesson_id
    WHERE i.id=$1::uuid`;
  await platformQuery(db, `
    SELECT id FROM platform_courses WHERE id IN (
      SELECT course_id FROM platform_course_owners WHERE instructor_id=$1::uuid AND status='active'
      UNION SELECT l.course_id ${mediaCourses}
    ) ORDER BY id FOR UPDATE
  `, [id]);
  await platformQuery(db, `
    UPDATE platform_courses SET is_public=false WHERE is_public AND id IN (
      SELECT course_id FROM platform_course_owners WHERE instructor_id=$1::uuid
        AND status='active' AND role IN ('owner','co_instructor')
      UNION SELECT l.course_id ${mediaCourses} AND l.current_revision=r.revision AND l.status='published'
    )
  `, [id]);
  await platformQuery(db, `UPDATE platform_course_owners SET status='inactive' WHERE instructor_id=$1::uuid AND status='active'`, [id]);
}

async function archiveInstructor(db: PlatformDb, id: string) {
  const rows = await platformQuery<{ id: string }>(db, `
    UPDATE platform_instructors SET status='archived' WHERE id::text=$1 RETURNING id::text AS id
  `, [id]);
  if (!rows[0]) notFound('Instructor');
  await revokeDistribution(db, rows[0].id);
  return { status: 200 as const, body: { instructor: { ...rows[0], status: 'archived' } }, resourceType: 'instructor', resourceId: id };
}

export function registerInstructorRoutes(platformCatalogRoutes: Hono): void {
  platformCatalogRoutes.get('/platform/instructor/applications/current', async (c) => {
    const actor = await requirePlatformActor(c);
    const db = platformDb();
    const [rows, instructors, profiles] = await Promise.all([platformQuery(db, `
      SELECT id::text AS id, revision, status, application_snapshot AS application,
        decision_note AS "decisionNote", decided_at AS "decidedAt", created_at AS "createdAt", updated_at AS "updatedAt"
      FROM platform_instructor_applications WHERE applicant_user_id = $1
      ORDER BY created_at DESC LIMIT 1
    `, [actor.userId]), platformQuery(db, `
      SELECT i.id::text AS id, i.status, COALESCE(NULLIF(t.name_zh,''),NULLIF(t.name_en,''),i.display_name_snapshot) AS "displayName",
        COALESCE(t.description_zh,i.bio_zh) AS "bioZh", COALESCE(t.description_en,i.bio_en) AS "bioEn", i.teacher_entry_id AS "teacherEntryId", t.is_visible AS "profileVisible"
      FROM platform_instructors i LEFT JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id
      WHERE i.user_id=$1
    `, [actor.userId]), platformQuery(db, `
      SELECT t.id, t.name_zh AS "nameZh", t.name_en AS "nameEn", t.is_visible AS "isVisible",
        t.description_zh AS "descriptionZh",t.description_en AS "descriptionEn",t.location_zh AS "locationZh",
        t.location_en AS "locationEn",t.specialties_zh AS "specialtiesZh",t.specialties_en AS "specialtiesEn",t.teaching_mode AS "teachingMode",
        t.contacts,t.images,t.website,t.profile_layout AS "profileLayout"
      FROM teacher_directory_entries t WHERE t.owner_key=$1 AND t.kind='teacher' AND (t.wca_id IS NULL OR t.wca_id=$3)
      AND NOT EXISTS (SELECT 1 FROM platform_instructors i WHERE i.teacher_entry_id=t.id AND i.user_id IS DISTINCT FROM $2)
      ORDER BY t.updated_at DESC, t.id
    `, [actor.ownerKey, actor.userId, actor.wcaId])]);
    privateNoStore(c);
    return c.json({ application: rows[0] ?? null, instructor: instructors[0] ?? null, profiles, homepageDraftSupported:true });
  });

  platformCatalogRoutes.post('/platform/instructor/applications', async (c) => {
    const actor = await requirePlatformActor(c);
    const body = await readJsonObject(c);
    if (body.pledgeAccepted !== true || body.pledgeVersion !== PLATFORM_INSTRUCTOR_PLEDGE_VERSION) {
      badRequest('Accept the current instructor content pledge before applying');
    }
    const experience = stringField(body, 'experience', { required: true, max: 20_000 });
    const specialties = arrayField(body, 'specialties', { required: true, maxItems: 30 });
    const contact = stringField(body, 'contact', { required: true, max: 500 });
    const city = stringField(body, 'city', { max: 160 });
    const teachingMode = enumField(body, 'teachingMode', ['online', 'in_person', 'both'] as const);
    const achievements = stringField(body, 'achievements', { max: 5000 });
    let publicName = stringField(body, 'publicName', { max: 160 });
    let publicNameEn = stringField(body, 'publicNameEn', { max: 160 });
    let publicBio = stringField(body, 'publicBio', { max: 2000 });
    let profileVisible = booleanField(body, 'profileVisible');
    const profileDeferred=booleanField(body,'profileDeferred')===true;
    let homepage:DirectoryDraft|undefined;
    if(body.homepage!=null){
      if(profileDeferred||typeof body.homepage!=='object'||Array.isArray(body.homepage))badRequest('Invalid teaching profile draft');
      const submitted = body.homepage as Partial<DirectoryDraft>;
      if (!validDirectoryProfileLayout(submitted.profileLayout)) badRequest('Invalid teaching profile layout');
      homepage=readDraft({...submitted,kind:'teacher',isCurated:false,wcaId:actor.wcaId??'',contact:''});
      const problem=validateDraft(homepage);if(problem)badRequest(`Invalid teaching profile: ${problem}`);
      publicName=homepage.nameZh||homepage.nameEn;publicNameEn=homepage.nameEn;publicBio=homepage.descriptionZh||homepage.descriptionEn;profileVisible=homepage.isVisible;
    }else if(profileDeferred){
      if(!publicName)badRequest('Public instructor name is required');
      publicBio='';profileVisible=false;
    }else if ((publicName !== undefined || publicBio !== undefined || profileVisible !== undefined) && (!publicName || !publicBio)) {
      badRequest('Public instructor name and biography are required');
    }
    if (!specialties?.length || !specialties.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120)) {
      badRequest('specialties must contain non-empty strings of at most 120 characters');
    }
    const result = await withIdempotency(c, actor, 'platform.instructor.apply', body, async (db) => {
      await platformQuery(db, 'SELECT id FROM app_users WHERE id=$1 FOR UPDATE', [actor.userId]);
      const instructor = await platformQuery(db, 'SELECT id, status FROM platform_instructors WHERE user_id=$1 FOR UPDATE', [actor.userId]);
      // Archived instructors may apply again; active and suspended access must
      // never be changed by submitting another application.
      if (instructor[0] && instructor[0].status !== 'archived') conflict('This account already has an instructor record');
      const existing = await platformQuery<{ id: string }>(db, `
        SELECT id::text AS id FROM platform_instructor_applications
        WHERE applicant_user_id = $1 AND status = 'pending'
      `, [actor.userId]);
      if (existing[0]) conflict('A pending instructor application already exists');
      if(homepage)await requireOwnedProfileImages(db,homepage,actor.ownerKey);
      const applicantName = actor.displayName.trim() || publicName || actor.ownerKey;
      const rows = await platformQuery<{ id: string; status: string }>(db, `
        INSERT INTO platform_instructor_applications (
          applicant_user_id, applicant_display_name_snapshot, application_snapshot
        ) VALUES ($1, $2, $3::jsonb)
        RETURNING id::text AS id, status
      `, [actor.userId, applicantName, {
        pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION, pledgeAcceptedAt: new Date().toISOString(),
        experience, specialties, contact, ...(city ? { city } : {}), ...(teachingMode ? { teachingMode } : {}), ...(achievements ? { achievements } : {}),
        ...(publicName && (publicBio || profileDeferred || homepage) ? { publicName, publicNameEn: publicNameEn ?? '', publicBio:publicBio??'', profileVisible: profileVisible ?? false } : {}),...(profileDeferred?{profileDeferred:true}:{}),...(homepage?{homepage}:{}) }]);
      await enqueuePlatformEvent(db, 'platform.instructor.application_submitted', 'instructor_application', rows[0].id,
        `instructor-application:${rows[0].id}:submitted`, { applicationId: rows[0].id });
      return { status: 201, body: { application: rows[0] }, resourceType: 'instructor_application', resourceId: rows[0].id };
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.post('/platform/instructor/applications/:id/withdraw', async c => {
    const actor = await requirePlatformActor(c);
    const id = requiredParam(c, 'id');
    const result = await withIdempotency(c, actor, `platform.instructor.withdraw:${id}`, {}, async db => {
      const rows = await platformQuery(db, `SELECT status FROM platform_instructor_applications WHERE id::text=$1 AND applicant_user_id=$2 FOR UPDATE`, [id, actor.userId]);
      if (!rows[0]) notFound('Instructor application');
      if (rows[0].status !== 'pending') conflict('Only pending applications can be withdrawn');
      await platformQuery(db, `UPDATE platform_instructor_applications SET status='withdrawn', decided_at=NOW(), decided_by_user_id=$2, decided_by_actor_key=$3 WHERE id::text=$1`, [id, actor.userId, actor.ownerKey]);
      await enqueuePlatformEvent(db, 'platform.instructor.application_withdrawn', 'instructor_application', id, `instructor-application:${id}:withdrawn`, { applicationId: id });
      return { status: 200, body: { application: { id, status: 'withdrawn' } }, resourceType: 'instructor_application', resourceId: id };
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.post('/platform/instructor/archive', async c => {
    const actor = await requirePlatformActor(c);
    const result = await withIdempotency(c, actor, 'platform.instructor.archive', {}, async db => {
      await platformQuery(db, 'SELECT id FROM app_users WHERE id=$1 FOR UPDATE', [actor.userId]);
      const [instructor] = await platformQuery<{ id: string; status: string }>(db,
        'SELECT id, status FROM platform_instructors WHERE user_id=$1 FOR UPDATE', [actor.userId]);
      if (!instructor) notFound('Instructor');
      if (instructor.status !== 'active') conflict('Only active instructors can archive their own identity');
      return archiveInstructor(db, instructor.id);
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.post('/platform/instructor/profile-link', async c => {
    const actor = await requirePlatformActor(c);
    const body = await readJsonObject(c);
    const entryId = integerField(body, 'teacherEntryId', { required: true, min: 1 });
    const result = await withIdempotency(c, actor, 'platform.instructor.profile-link', body, async db => {
      const instructorId = await requireInstructor(db, actor);
      const locked = await platformQuery(db, `SELECT id,teacher_entry_id FROM platform_instructors WHERE id::text=$1 AND status='active' FOR UPDATE`, [instructorId]);
      if (!locked[0]) conflict('Instructor access is no longer active');
      if (locked[0].teacher_entry_id != null && Number(locked[0].teacher_entry_id) !== entryId) conflict('This instructor already has a canonical profile');
      const profiles = await platformQuery(db, `SELECT id FROM teacher_directory_entries WHERE id=$1 AND owner_key=$2 AND kind='teacher' AND (wca_id IS NULL OR wca_id=$3) FOR UPDATE`, [entryId, actor.ownerKey, actor.wcaId]);
      if (!profiles[0]) notFound('Teacher profile');
      const linked = await platformQuery(db, `SELECT id FROM platform_instructors WHERE teacher_entry_id=$1 AND id::text<>$2`, [entryId, instructorId]);
      if (linked.length) conflict('This teacher profile is already linked');
      if (locked[0].teacher_entry_id == null) {
        const candidates = await platformQuery(db, `SELECT t.id FROM teacher_directory_entries t WHERE t.owner_key=$1 AND t.kind='teacher'
          AND (t.wca_id IS NULL OR t.wca_id=$2)
          AND NOT EXISTS (SELECT 1 FROM platform_instructors i WHERE i.teacher_entry_id=t.id AND i.id::text<>$3)
          ORDER BY t.id LIMIT 2`,[actor.ownerKey,actor.wcaId,instructorId]);
        if (candidates.length !== 1) conflict('Multiple legacy teacher profiles require administrator selection');
      }
      const updated = await platformQuery(db, `UPDATE platform_instructors SET teacher_entry_id=$1 WHERE id::text=$2 AND status='active' RETURNING id`, [entryId, instructorId]);
      if (!updated[0]) conflict('Instructor access is no longer active');
      return { status: 200, body: { ok: true }, resourceType: 'instructor', resourceId: instructorId };
    });
    return sendMutation(c, result);
  });

  // Older approved instructors may have no directory record. Provision a hidden
  // canonical draft only after checking for any possible historical profile.
  platformCatalogRoutes.post('/platform/instructor/profile', async c => {
    const actor = await requirePlatformActor(c);
    const result = await withIdempotency(c, actor, 'platform.instructor.profile.initialize', {}, async db => {
      const instructorId = await requireInstructor(db, actor);
      await platformQuery(db, 'SELECT id FROM app_users WHERE id=$1 FOR UPDATE', [actor.userId]);
      const [instructor] = await platformQuery<{ id: string; teacher_entry_id: number | null }>(db,
        `SELECT id,teacher_entry_id FROM platform_instructors WHERE id::text=$1 AND user_id=$2 AND status='active' FOR UPDATE`, [instructorId, actor.userId]);
      if (!instructor) conflict('Instructor access is no longer active');
      let entryId = instructor.teacher_entry_id == null ? null : Number(instructor.teacher_entry_id);
      if (entryId == null) {
        // Include ambiguous, curated and already-linked records, not just the
        // entries the caller is allowed to edit. Never invent a duplicate.
        const possible = await platformQuery(db, `SELECT t.id FROM teacher_directory_entries t WHERE t.kind='teacher'
          AND (t.owner_key=$1 OR ($2::text IS NOT NULL AND t.wca_id=$2)) ORDER BY t.id LIMIT 1 FOR UPDATE`, [actor.ownerKey, actor.wcaId]);
        if (possible.length) conflict('A legacy teacher profile already exists; confirm the existing profile or contact an administrator');
        entryId = await ensureApprovedProfile(db, { userId: actor.userId!, ownerKey: actor.ownerKey, wcaId: actor.wcaId,
          accountName: actor.displayName, draft: { profileVisible: false }, updateExisting: false });
        const updated = await platformQuery(db, `UPDATE platform_instructors SET teacher_entry_id=$1 WHERE id::text=$2 AND status='active' RETURNING id`, [entryId, instructorId]);
        if (!updated[0]) conflict('Instructor access is no longer active');
      }
      return { status: 200, body: { teacherEntryId: entryId }, resourceType: 'instructor', resourceId: instructorId };
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.get('/platform/admin/instructor-applications', listAdminApplications);

  platformCatalogRoutes.get('/platform/admin/instructor-applications/:id', listAdminApplications);

  platformCatalogRoutes.post('/platform/admin/instructor-applications/:id/decision', async (c) => {
    const actor = await requirePlatformAdmin(c);
    const id = resourceId(c.req.param('id'));
    const body = await readJsonObject(c);
    const decision = enumField(body, 'decision', ['approved', 'rejected'] as const, { required: true });
    const note = nullableStringField(body, 'note', { max: 10_000 });
    if (decision === 'rejected' && !note?.trim()) badRequest('A rejection reason is required');
    const teacherEntryId = body.teacherEntryId === null ? null : integerField(body, 'teacherEntryId', { min: 1 });
    const result = await withIdempotency(c, actor, `platform.admin.instructor-application.decision:${id}`, body, async (db) => {
      const applications = await platformQuery<{ applicant_user_id: number | null; applicant_display_name: string; status: string; application_snapshot?: ProfileDraft }>(db, `
        SELECT applicant_user_id, applicant_display_name_snapshot AS applicant_display_name, status, application_snapshot
        FROM platform_instructor_applications WHERE id::text = $1 FOR UPDATE
      `, [id]);
      const application = applications[0];
      if (!application) notFound('Instructor application');
      if (application.status !== 'pending') conflict('Instructor application has already been decided');
      if (decision === 'approved' && !signedInstructorPledge(application.application_snapshot)) {
        conflict('The applicant must sign the current pledge and resubmit');
      }
      if (decision === 'approved' && application.applicant_user_id == null) conflict('The applicant account no longer exists');
      let instructorId: string | null = null;
      const applicant = application.applicant_user_id == null ? null : (await platformQuery<{ wca_id: string | null }>(db, 'SELECT wca_id FROM app_users WHERE id=$1 FOR UPDATE', [application.applicant_user_id]))[0];
      const applicantKey = applicant && application.applicant_user_id != null ? ownerKey(application.applicant_user_id, applicant.wca_id) : null;
      if (decision === 'approved') {
        if (!applicantKey) conflict('The applicant account no longer exists');
        const existing = await platformQuery(db, `SELECT id, status, teacher_entry_id FROM platform_instructors WHERE user_id=$1 FOR UPDATE`, [application.applicant_user_id]);
        if (existing[0] && existing[0].status === 'suspended') conflict('Instructor access is suspended');
        const linkedEntry = await ensureApprovedProfile(db, {
          userId: application.applicant_user_id!, ownerKey: applicantKey!, wcaId: applicant?.wca_id ?? null,
          accountName: application.applicant_display_name, currentEntryId: existing[0]?.teacher_entry_id == null ? null : Number(existing[0].teacher_entry_id),
          selectedEntryId: teacherEntryId, draft: application.application_snapshot ?? {},
        });
        const instructors = await platformQuery<{ id: string }>(db, `
          INSERT INTO platform_instructors (user_id, teacher_entry_id, display_name_snapshot)
          VALUES ($1, $2, $3)
          ON CONFLICT (user_id) DO UPDATE SET
            teacher_entry_id = COALESCE(platform_instructors.teacher_entry_id, EXCLUDED.teacher_entry_id),
            status = 'active'
          RETURNING id::text AS id
        `, [application.applicant_user_id, linkedEntry, application.applicant_display_name]);
        instructorId = instructors[0].id;
      }
      await platformQuery(db, `
        UPDATE platform_instructor_applications SET status=$2, decision_note=$3,
          decided_by_user_id=$4, decided_by_actor_key=$5, decided_at=NOW(), approved_instructor_id=$6::uuid
        WHERE id::text=$1
      `, [id, decision, note ?? null, actor.userId, actor.ownerKey, instructorId]);
      await enqueuePlatformEvent(db, `platform.instructor.application_${decision}`, 'instructor_application', id,
        `instructor-application:${id}:${decision}`, { applicationId: id, instructorId });
      if (applicantKey) await platformQuery(db, `INSERT INTO notifications (user_key, kind, actor_key, actor_name, title, excerpt, link, dedupe_key)
        VALUES ($1,$2,'','CubeRoot',$3,$4,'/platform/teachers/apply',$5) ON CONFLICT DO NOTHING`,
        [applicantKey, decision === 'approved' ? 'instructor_approved' : 'instructor_rejected', '讲师申请 / Instructor application', note ?? '', `instructor-application:${id}:${decision}`]);
      return { status: 200, body: { application: { id, status: decision, instructorId } }, resourceType: 'instructor_application', resourceId: id };
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.get('/platform/admin/instructors', listAdminInstructors);

  platformCatalogRoutes.get('/platform/admin/instructors/:id', listAdminInstructors);

  platformCatalogRoutes.patch('/platform/admin/instructors/:id', async (c) => {
    const actor = await requirePlatformAdmin(c);
    const id = resourceId(c.req.param('id'));
    const body = await readJsonObject(c);
    const status = enumField(body, 'status', ['active', 'suspended', 'archived'] as const);
    const displayName = stringField(body, 'displayName', { max: 200 });
    const bioZh = stringField(body, 'bioZh', { max: 50_000, trim: false });
    const bioEn = stringField(body, 'bioEn', { max: 50_000, trim: false });
    const teacherEntryId = body.teacherEntryId === null ? null : integerField(body, 'teacherEntryId', { min: 1 });
    const result = await withIdempotency(c, actor, `platform.admin.instructor.update:${id}`, body, async (db) => {
      const [existing] = await platformQuery<{ user_id: number | null; teacher_entry_id: number | null; display_name_snapshot: string; status: string }>(db,
        'SELECT user_id,teacher_entry_id,display_name_snapshot,status FROM platform_instructors WHERE id::text=$1 FOR UPDATE',[id]);
      if (!existing) notFound('Instructor');
      if (existing.status === 'archived' && status && status !== 'archived') conflict('A new instructor application is required');
      let linked = existing.teacher_entry_id == null ? null : Number(existing.teacher_entry_id);
      if (linked != null && teacherEntryId != null && linked !== teacherEntryId) conflict('This instructor already has a canonical profile');
      if (linked == null && (teacherEntryId != null || status === 'active')) {
        if (existing.user_id == null) conflict('Instructor account no longer exists');
        const [account] = await platformQuery<{ wca_id: string | null }>(db,'SELECT wca_id FROM app_users WHERE id=$1',[existing.user_id]);
        if (!account) notFound('Applicant account');
        linked = await ensureApprovedProfile(db,{userId:existing.user_id!,ownerKey:ownerKey(existing.user_id!,account.wca_id),wcaId:account.wca_id,
          accountName:displayName || existing.display_name_snapshot,selectedEntryId:teacherEntryId,draft:{}});
      }
      const rows = await platformQuery<{ id: string }>(db, `
        UPDATE platform_instructors SET status=COALESCE($2,status), display_name_snapshot=COALESCE($3,display_name_snapshot),
          bio_zh=COALESCE($4,bio_zh), bio_en=COALESCE($5,bio_en),
          teacher_entry_id=COALESCE(teacher_entry_id,$6)
        WHERE id::text=$1 RETURNING id::text AS id
      `, [id, status ?? null, linked == null ? displayName ?? null : null, linked == null ? bioZh ?? null : null, linked == null ? bioEn ?? null : null, linked]);
      if (!rows[0]) notFound('Instructor');
      if (status === 'suspended' || status === 'archived') await revokeDistribution(db, rows[0].id);
      return { status: 200, body: { instructor: rows[0] }, resourceType: 'instructor', resourceId: id };
    });
    return sendMutation(c, result);
  });

  platformCatalogRoutes.delete('/platform/admin/instructors/:id', async (c) => {
    const actor = await requirePlatformAdmin(c);
    const id = resourceId(c.req.param('id'));
    const result = await withIdempotency(c, actor, `platform.admin.instructor.archive:${id}`, {}, db => archiveInstructor(db, id));
    return sendMutation(c, result);
  });
}
