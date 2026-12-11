import { platformQuery, type PlatformDb } from '../db.js';
import { badRequest, conflict } from '../errors.js';
import { enumField, type JsonObject } from '../validation.js';
import { hasPublicCourseInstructors, requirePublicCourseInstructors } from './course-access.js';

export function instructorReviewLink(courseId: string, lessonId: string | null, quizId: string | null) {
  const path = `/platform/instructor/courses/${encodeURIComponent(courseId)}`;
  if (!lessonId) return `${path}?tab=details`;
  const query = new URLSearchParams({ lesson: lessonId });
  if (quizId) query.set('quiz', quizId);
  return `${path}?${query}`;
}

export function requiresContentReview(admin: boolean, status: string): boolean {
  return !admin && (status === 'published' || status === 'unlisted');
}

// Explicit submission intent fails closed against older API versions, which
// do not accept 'pending_review' as a publication status.
export function contentReviewIntent(body: JsonObject, admin: boolean, lesson = false): JsonObject {
  if (body.status !== 'pending_review') return body;
  if (admin) badRequest('Use the administrator publication status directly');
  const target = enumField(body, 'targetStatus', ['published', 'unlisted'] as const);
  if (!target || (lesson && target !== 'published')) badRequest('Invalid publication review target');
  return { ...body, status: target };
}

// Writers serialize on the parent course row. Candidates never replace the live pointer.
export async function nextContentRevision(db: PlatformDb, courseId: string, lessonId?: string, quizId?: string): Promise<number> {
  const rows = await platformQuery<{ revision: number }>(db, quizId
    ? 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_quiz_revisions WHERE quiz_id=$1::uuid'
    : lessonId
    ? 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_lesson_revisions WHERE lesson_id=$1::uuid'
    : 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_course_revisions WHERE course_id=$1::uuid', [quizId ?? lessonId ?? courseId]);
  return Number(rows[0]?.revision);
}

export async function withdrawPendingContentReview(db: PlatformDb, courseId: string, lessonId: string | null, all = false, quizId: string | null = null) {
  await platformQuery(db, `
    UPDATE platform_content_reviews SET status='withdrawn', decided_at=NOW()
    WHERE course_id=$1::uuid AND status='pending' AND ($3::boolean OR (lesson_id IS NOT DISTINCT FROM $2::uuid AND quiz_id IS NOT DISTINCT FROM $4::uuid))
  `, [courseId, lessonId, all, quizId]);
}

interface ContentReviewSubmission {
  courseId: string; lessonId?: string; quizId?: string; baseRevision: number; candidateRevision: number;
  targetStatus: string; metadata: Record<string, unknown>; userId: number | null;
}

export async function submitContentReview(db: PlatformDb, input: ContentReviewSubmission) {
  if (!input.lessonId && !input.quizId) {
    await requirePublicCourseInstructors(db, input.courseId, input.userId, input.targetStatus === 'published');
  }
  return insertContentReview(db, input);
}

async function insertContentReview(db: PlatformDb, input: ContentReviewSubmission) {
  await withdrawPendingContentReview(db, input.courseId, input.lessonId ?? null, false, input.quizId ?? null);
  const rows = await platformQuery<{ id: string }>(db, `
    INSERT INTO platform_content_reviews
      (course_id, lesson_id, base_revision, candidate_revision, target_status, metadata, submitted_by_user_id, quiz_id)
    VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6::jsonb,$7,$8::uuid) RETURNING id::text AS id
  `, [input.courseId, input.lessonId ?? null, input.baseRevision, input.candidateRevision, input.targetStatus, input.metadata, input.userId, input.quizId ?? null]);
  return rows[0]!.id;
}

export async function saveLessonWorkingDraft(db: PlatformDb, input: {
  courseId: string; lessonId: string; baseRevision: number; candidateRevision: number;
  metadata: Record<string, unknown>; userId: number | null;
}) {
  await platformQuery(db, `
    INSERT INTO platform_content_reviews
      (course_id,lesson_id,base_revision,candidate_revision,target_status,metadata,status,submitted_by_user_id)
    VALUES ($1::uuid,$2::uuid,$3,$4,'published',$5::jsonb,'draft',$6)
  `, [input.courseId, input.lessonId, input.baseRevision, input.candidateRevision, input.metadata, input.userId]);
}

// Called under the same course lock and transaction as the lesson submission.
export async function submitDraftCourseWithLesson(db: PlatformDb, courseId: string, userId: number | null) {
  const [course] = await platformQuery<{
    currentRevision: number; slug: string; baseAmountMinor: number | string;
    memberAmountMinor: number | string | null; currency: string; enrollmentMode: string;
  }>(db, `
    SELECT c.current_revision AS "currentRevision", c.slug, c.base_amount_minor AS "baseAmountMinor",
      c.member_amount_minor AS "memberAmountMinor", c.currency, c.enrollment_mode AS "enrollmentMode"
    FROM platform_courses c WHERE c.id=$1::uuid AND c.status='draft'
      AND NOT EXISTS (
        SELECT 1 FROM platform_content_reviews r WHERE r.course_id=c.id AND r.lesson_id IS NULL AND r.quiz_id IS NULL
          AND (r.status='pending' OR (r.base_revision=c.current_revision AND r.status IN ('rejected', 'withdrawn')))
      )
  `, [courseId]);
  if (!course) return { courseReviewId: null };
  if (!await hasPublicCourseInstructors(db, courseId, userId, true)) {
    return { courseReviewId: null, courseReviewNeedsPublicProfile: true };
  }
  const { currentRevision, baseAmountMinor, memberAmountMinor, ...metadata } = course;
  const courseReviewId = await insertContentReview(db, {
    courseId, baseRevision: currentRevision, candidateRevision: currentRevision, targetStatus: 'published', userId,
    metadata: {
      ...metadata,
      baseAmountMinor: Number(baseAmountMinor),
      memberAmountMinor: memberAmountMinor == null ? null : Number(memberAmountMinor),
    },
  });
  return { courseReviewId };
}

export async function assertNoPendingContentReview(db: PlatformDb, courseId: string, lessonId: string | null, quizId: string | null = null) {
  const rows = await platformQuery(db, `
    SELECT id FROM platform_content_reviews WHERE course_id=$1::uuid AND lesson_id IS NOT DISTINCT FROM $2::uuid AND quiz_id IS NOT DISTINCT FROM $3::uuid AND status='pending'
  `, [courseId, lessonId, quizId]);
  if (rows.length) conflict('Content is awaiting review; withdraw or decide the submission first');
}
