import { presentLessonTasks } from './lesson-tasks.js';
import { requirePlatformActor } from '../auth.js';
import { requireLessonRead } from '../learning/lesson-access.js';
import { platformQuery, platformDb, publicCourse, CURRENT_COURSE_GRANT_PREDICATE, courseEntitlementPredicate, findCourseReviewEntitlement, type PlatformDb } from '../db.js';
import { badRequest, notFound } from '../errors.js';
import { privateNoStore } from '../http.js';
import { enumField, pagination, resourceId, positiveIntegerParam } from '../validation.js';
import { courseKey } from './course-access.js';
import { catalogTags, puzzleCatalog, COURSE_PRESENTATION, COURSE_PROJECTION, LESSON_FIRST_PUBLICATION } from './course-fields.js';
import { type Hono } from 'hono';

const REVIEW_PAGE_SIZE = 10;
const MAX_REVIEW_PAGE = 10000;
type CourseOutlineLesson = { id: string; hasPoster: boolean };
// Keep the list and detail views on the same public instructor identity.
// A published course uses the chosen author name even when its teaching
// directory page is hidden; hidden profiles never receive a public link.
const PUBLIC_COURSE_INSTRUCTORS = `
  COALESCE((SELECT jsonb_agg(jsonb_build_object(
    'id', i.id::text,
    'displayName', COALESCE(NULLIF(t.name_zh, ''), NULLIF(t.name_en, ''), i.display_name_snapshot),
    'displayNameZh', COALESCE(NULLIF(t.name_zh, ''), NULLIF(t.name_en, ''), i.display_name_snapshot),
    'displayNameEn', COALESCE(NULLIF(t.name_en, ''), NULLIF(t.name_zh, ''), i.display_name_snapshot),
    'teacherEntryId', CASE WHEN t.is_visible AND i.user_id IS NOT NULL THEN t.id ELSE NULL END, 'role', co.role
  ) ORDER BY CASE co.role WHEN 'owner' THEN 0 ELSE 1 END, i.display_name_snapshot)
  FROM platform_course_owners co JOIN platform_instructors i ON i.id = co.instructor_id
  LEFT JOIN teacher_directory_entries t ON t.id = i.teacher_entry_id AND t.kind = 'teacher'
  WHERE co.course_id = c.id AND co.status = 'active' AND i.status = 'active' AND i.user_id IS NOT NULL AND co.role IN ('owner', 'co_instructor')), '[]'::jsonb) AS instructors
`;
const PUBLIC_COURSE_LESSON_COUNT = `
  (SELECT COUNT(*)::int FROM platform_lessons l
    JOIN platform_lesson_revisions lr ON lr.lesson_id = l.id AND lr.revision = l.current_revision
    WHERE l.course_id = c.id AND l.status = 'published') AS "lessonCount"
`;
// Mirror courseLevelTag on the card. An explicit level tag wins over legacy
// level IDs, then localized labels. Never infer difficulty from a topic or title.
const CATALOG_LEVEL = `COALESCE((
  SELECT levels.id
  FROM (VALUES ('beginner','初级','Beginner',1), ('intermediate','进阶','Intermediate',2),
               ('advanced','高级','Advanced',3)) AS levels(id,zh,en,ordinal)
  CROSS JOIN LATERAL (SELECT ${COURSE_PRESENTATION} AS data) presentation
  CROSS JOIN LATERAL (SELECT CASE
    WHEN EXISTS (SELECT 1 FROM jsonb_array_elements_text(catalog_tags.tags) tag
      WHERE btrim(tag)='level:'||levels.id) THEN 1
    WHEN btrim(data->>'level')=levels.id THEN 2
    WHEN levels.zh=COALESCE(NULLIF(btrim(data->>'levelZh'),''), NULLIF(btrim(data->>'levelEn'),''), btrim(data->>'level'))
      OR levels.en=COALESCE(NULLIF(btrim(data->>'levelEn'),''), NULLIF(btrim(data->>'levelZh'),''), btrim(data->>'level')) THEN 3
  END AS priority) recognized
  WHERE priority IS NOT NULL ORDER BY priority, ordinal LIMIT 1
), 'unknown')`;
const PUBLIC_TRIAL_LESSONS = `
  FROM platform_lessons l
  JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision
  WHERE l.course_id=c.id AND l.status='published' AND l.access_scope='public'
`;
const PUBLIC_COURSE_FALLBACK_COVER = `
  (
    SELECT '/v1/platform/lessons/' || l.id::text || '/cover'
    FROM platform_lessons l
    JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision
    WHERE l.course_id=c.id AND l.status='published' AND lr.status='published'
      AND EXISTS (SELECT 1 FROM platform_media_assets m
        WHERE m.status='ready' AND m.access_scope IN ('public', 'entitled')
          AND ((m.id=lr.cover_media_id AND m.mime_type IN ('image/jpeg', 'image/png', 'image/webp'))
            OR (m.id=lr.media_id AND m.mime_type LIKE 'video/%')))
    ORDER BY (l.access_scope='public') DESC, l.ordinal, l.id LIMIT 1
  ) AS "fallbackCoverUrl"
`;
const PUBLIC_COURSE_BY_KEY = `
  FROM platform_courses c
  JOIN platform_course_revisions r ON r.course_id = c.id AND r.revision = c.current_revision
  WHERE (c.id::text = $1 OR c.slug = $1) AND ${publicCourse('c')}
`;

async function readCourseReviewPage(db: PlatformDb, courseId: string, page: number) {
  const reviews = await platformQuery(db, `
    SELECT review.id::text, review.rating, review.title, review.body,
      review.created_at AS "createdAt", NULLIF(author.display_name, '') AS "authorName"
    FROM platform_course_reviews review LEFT JOIN app_users author ON author.id = review.user_id
    WHERE review.course_id = $1::uuid AND review.status = 'published'
      AND (review.title <> '' OR review.body <> '')
    ORDER BY review.created_at DESC, review.id DESC LIMIT $2 OFFSET $3
  `, [courseId, REVIEW_PAGE_SIZE + 1, (page - 1) * REVIEW_PAGE_SIZE]);
  return {
    reviews: reviews.slice(0, REVIEW_PAGE_SIZE),
    reviewsHasMore: page < MAX_REVIEW_PAGE && reviews.length > REVIEW_PAGE_SIZE,
  };
}

export function registerPublicRoutes(platformCatalogRoutes: Hono): void {
  platformCatalogRoutes.get('/platform/courses', async (c) => {
    const { page, pageSize, offset } = pagination(c, 60);
    const db = platformDb();
    const terms = (c.req.query('q')?.trim().slice(0, 200) ?? '').split(/\s+/).filter(Boolean);
    const puzzle = c.req.query('puzzle')?.slice(0, 40) ?? '';
    const category = c.req.query('category')?.slice(0, 40) ?? '';
    const price = enumField(c.req.query(), 'price', ['', 'free', 'paid']) ?? '';
    const level = enumField(c.req.query(), 'level', ['', 'beginner', 'intermediate', 'advanced', 'unknown']) ?? '';
    const trialOnly = c.req.query('trial') === '1';
    const owner = c.req.query('owned') === '1' ? await requirePlatformActor(c) : null;
    const facets = c.req.query('facets') === '1';
    const sort = c.req.query('sort') ?? 'updated';
    type Facet = { tag: string; puzzle: string | null };
    // Infer legacy puzzle tags once for both search and unfiltered facets.
    // Only carry IDs and sort keys through pagination, then load full course
    // data for that page. Keep the total even when the requested page is empty.
    const results = await platformQuery<{ id: string | null; resultTotal: number; facets: Facet[] | null }>(db, `
      WITH listed AS MATERIALIZED (
        SELECT c.id, CASE WHEN $9::boolean OR $2<>'' OR $3<>'' OR $11<>'' OR cardinality($1::text[])>0
          THEN catalog_tags.tags ELSE '[]'::jsonb END AS tags
        FROM platform_courses c
        JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
        ${catalogTags('$5')}
        WHERE ${publicCourse('c', true)}
      ), matched AS MATERIALIZED (
        SELECT c.id, c.updated_at,
          CASE WHEN $6='title' THEN COALESCE(NULLIF(r.title_zh,''),r.title_en) END AS sort_title
        FROM listed catalog_tags
        JOIN platform_courses c ON c.id=catalog_tags.id
        JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
        WHERE ($2='' OR catalog_tags.tags ? ('puzzle:'||$2))
          AND ($3='' OR catalog_tags.tags ? ('topic:'||$3))
          AND ($10='' OR ($10='free' AND (c.enrollment_mode='free' OR (c.enrollment_mode='purchase' AND c.base_amount_minor=0)))
            OR ($10='paid' AND c.enrollment_mode='purchase' AND c.base_amount_minor>0))
          AND ($11='' OR ${CATALOG_LEVEL}=$11)
          AND (NOT $4::boolean OR EXISTS (SELECT 1 ${PUBLIC_TRIAL_LESSONS}))
          ${owner ? `AND EXISTS (
            SELECT 1 FROM platform_course_entitlements e
            WHERE e.course_id=c.id AND e.user_id=$12 AND ${CURRENT_COURSE_GRANT_PREDICATE}
          )` : ''}
          AND NOT EXISTS (
            SELECT 1 FROM unnest($1::text[]) term
            WHERE strpos(lower(concat_ws(' ', r.title_zh, r.title_en, r.summary_zh, r.summary_en, r.description_zh, r.description_en,
              c.presentation_defaults->>'summaryZh', c.presentation_defaults->>'summaryEn',
              (SELECT string_agg($5::jsonb->'labels'->>tag, ' ') FROM jsonb_array_elements_text(catalog_tags.tags) tags(tag)),
              ${COURSE_PRESENTATION}->>'level', ${COURSE_PRESENTATION}->>'levelZh', ${COURSE_PRESENTATION}->>'levelEn',
              catalog_tags.tags::text,
              (SELECT string_agg(concat_ws(' ', i.display_name_snapshot, t.name_zh, t.name_en), ' ')
               FROM platform_course_owners o JOIN platform_instructors i ON i.id=o.instructor_id
               LEFT JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id
               WHERE o.course_id=c.id AND o.status='active' AND o.role IN ('owner', 'co_instructor') AND i.status='active' AND i.user_id IS NOT NULL)
            )), lower(term))=0
          )
      ), page AS (
        SELECT * FROM matched ORDER BY sort_title, updated_at DESC, id LIMIT $7 OFFSET $8
      )
      SELECT ${COURSE_PROJECTION}, ${PUBLIC_COURSE_INSTRUCTORS}, ${PUBLIC_COURSE_LESSON_COUNT},
        ${PUBLIC_COURSE_FALLBACK_COVER},
        (SELECT l.id::text ${PUBLIC_TRIAL_LESSONS}
          ORDER BY (lr.media_id IS NOT NULL) DESC, l.ordinal, l.id LIMIT 1) AS "firstTrialLessonId",
        totals."resultTotal",
        CASE WHEN $9::boolean AND row_number() OVER (ORDER BY page.sort_title, page.updated_at DESC, page.id)=1 THEN (
          SELECT json_agg(facet ORDER BY tag, puzzle) FROM (
            SELECT DISTINCT tag, puzzle FROM listed
            CROSS JOIN LATERAL jsonb_array_elements_text(listed.tags) tag
            LEFT JOIN LATERAL (
              SELECT substr(value, 8) AS puzzle FROM jsonb_array_elements_text(listed.tags) value WHERE value LIKE 'puzzle:%'
            ) topic_puzzles ON tag LIKE 'topic:%'
            WHERE tag LIKE 'puzzle:%' OR tag LIKE 'topic:%'
          ) facet
        ) END AS facets
      FROM (SELECT COUNT(*)::int AS "resultTotal" FROM matched) totals
      LEFT JOIN page ON TRUE
      LEFT JOIN platform_courses c ON c.id=page.id
      LEFT JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
      ORDER BY page.sort_title, page.updated_at DESC, page.id
    `, [terms, puzzle, category, trialOnly, puzzleCatalog, sort, pageSize, offset, facets, price, level, ...(owner ? [owner.userId] : [])]);
    const tags = facets ? results[0]?.facets ?? [] : undefined;
    const rows = results.flatMap(({ resultTotal, facets, ...course }) => course.id ? [course] : []);
    const topicPuzzles = new Map<string, string[]>();
    for (const { tag, puzzle: matchingPuzzle } of tags ?? []) {
      if (!tag.startsWith('topic:')) continue;
      const key = tag.slice(6);
      const puzzles = topicPuzzles.get(key) ?? [];
      if (matchingPuzzle) puzzles.push(matchingPuzzle);
      topicPuzzles.set(key, puzzles);
    }
    privateNoStore(c);
    return c.json({ courses: rows, total: results[0]?.resultTotal ?? 0, page, pageSize,
      ...(tags && { categories: [...new Set(tags.map(row => row.tag))], catalogTopicPuzzles: Object.fromEntries(topicPuzzles) }) });
  });

  platformCatalogRoutes.get('/platform/courses/:id', async (c) => {
    const key = resourceId(c.req.param('id'));
    const reviewPage = positiveIntegerParam(c.req.query('reviewPage') ?? '1', 'reviewPage');
    if (reviewPage > MAX_REVIEW_PAGE) badRequest('reviewPage is out of range');
    const db = platformDb();
    if (c.req.query('reviewsOnly') === '1') {
      const [course] = await platformQuery<{ id: string }>(db, `
        SELECT c.id::text AS id ${PUBLIC_COURSE_BY_KEY}
      `, [key]);
      if (!course) notFound('Course');
      const page = await readCourseReviewPage(db, course.id, reviewPage);
      privateNoStore(c);
      return c.json({ course: { id: course.id, ...page } });
    }
    const actor = c.req.query('includeAccess') === '1' ? await requirePlatformActor(c) : null;
    const rows = await platformQuery<{ id: string; lessons: CourseOutlineLesson[]; isPublic: boolean } & Record<string, unknown>>(db, `
      SELECT ${COURSE_PROJECTION}, ${publicCourse('c')} AS "isPublic",
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'id', l.id::text, 'slug', l.slug, 'ordinal', l.ordinal, 'lessonType', l.lesson_type,
          'titleZh', lr.title_zh, 'titleEn', lr.title_en, 'publishedAt', publication.first_published_at,
          'durationSeconds', lr.duration_seconds, 'accessScope', l.access_scope,
          'hasVideo', lr.media_id IS NOT NULL,
          'hasPoster', lr.status='published' AND (cover.id IS NOT NULL OR video.id IS NOT NULL),
          'hasQuiz', EXISTS (SELECT 1 FROM platform_quizzes q WHERE q.lesson_id = l.id AND q.status = 'published' AND q.current_revision IS NOT NULL)
        ) ORDER BY l.ordinal)
        FROM platform_lessons l
        JOIN platform_lesson_revisions lr ON lr.lesson_id = l.id AND lr.revision = l.current_revision
        CROSS JOIN LATERAL (SELECT ${LESSON_FIRST_PUBLICATION} AS first_published_at) publication
        LEFT JOIN platform_media_assets video ON video.id = lr.media_id AND video.status = 'ready' AND video.mime_type LIKE 'video/%' AND video.access_scope IN ('public', 'entitled')
        LEFT JOIN platform_media_assets cover ON cover.id = lr.cover_media_id AND cover.status = 'ready' AND cover.mime_type IN ('image/jpeg', 'image/png', 'image/webp') AND cover.access_scope IN ('public', 'entitled')
        WHERE l.course_id = c.id AND l.status = 'published'), '[]'::jsonb) AS lessons,
        ${PUBLIC_COURSE_INSTRUCTORS}, ${PUBLIC_COURSE_LESSON_COUNT}, ${PUBLIC_COURSE_FALLBACK_COVER}
      FROM platform_courses c
      JOIN platform_course_revisions r ON r.course_id = c.id AND r.revision = c.current_revision
      WHERE (c.id::text = $1 OR c.slug = $1) AND c.status IN ('published', 'unlisted')
        AND (${publicCourse('c')}${actor ? ` OR EXISTS (
          SELECT 1 FROM platform_course_entitlements e
          WHERE e.course_id=c.id AND e.user_id=$2 AND ${CURRENT_COURSE_GRANT_PREDICATE}
        )` : ''})
    `, actor ? [key, actor.userId] : [key]);
    if (!rows[0]) notFound('Course');
    const course = rows[0];
    const [summary, reviews, lessonAccess, reviewEntitlement, personalReview, teachingRoles] = await Promise.all([
      platformQuery(db, `
        SELECT COUNT(*)::int AS count, AVG(rating)::float8 AS average,
          ARRAY[
            COUNT(*) FILTER (WHERE rating = 1)::int,
            COUNT(*) FILTER (WHERE rating = 2)::int,
            COUNT(*) FILTER (WHERE rating = 3)::int,
            COUNT(*) FILTER (WHERE rating = 4)::int,
            COUNT(*) FILTER (WHERE rating = 5)::int
          ] AS distribution
        FROM platform_course_reviews WHERE course_id = $1::uuid AND status = 'published'
      `, [course.id]),
      readCourseReviewPage(db, course.id, reviewPage),
      actor ? platformQuery<{ id: string; status: string | null }>(db, `
        SELECT lesson.id::text AS id, progress.status AS status
        FROM platform_lessons lesson
        LEFT JOIN platform_lesson_progress progress ON progress.lesson_id = lesson.id AND progress.user_id = $1
        WHERE lesson.course_id = $2::uuid AND lesson.status = 'published' AND lesson.current_revision IS NOT NULL
          AND ((lesson.access_scope = 'public' AND $4::boolean) OR $3::boolean OR ${courseEntitlementPredicate('lesson.course_id', 'lesson.id')})
        ORDER BY (progress.status = 'in_progress') DESC NULLS LAST, progress.updated_at DESC NULLS LAST, lesson.ordinal
      `, [actor.userId, course.id, actor.isAdmin, course.isPublic]) : Promise.resolve(null),
      actor ? findCourseReviewEntitlement(db, actor.userId, course.id) : undefined,
      actor ? platformQuery(db, `
        SELECT id::text, rating, title, body
        FROM platform_course_reviews WHERE user_id = $1 AND course_id = $2::uuid
      `, [actor.userId, course.id]) : null,
      // Navigation hint only. The destination and every write recheck the live relationship.
      actor ? platformQuery<{ role: string }>(db, `
        SELECT co.role FROM platform_course_owners co JOIN platform_instructors i ON i.id=co.instructor_id
        WHERE co.course_id=$1::uuid AND i.user_id=$2 AND i.status='active' AND co.status='active'
          AND co.role IN ('owner','co_instructor','editor')
      `, [course.id, actor.userId]) : [],
    ]);
    const lessons = (course.lessons ?? []).map(({ hasPoster, ...lesson }) => !course.isPublic
      ? { ...lesson, accessScope: 'entitled' } : hasPoster
      ? { ...lesson, posterUrl: `/v1/platform/lessons/${encodeURIComponent(lesson.id)}/cover` }
      : lesson);
    const result: Record<string, unknown> = { ...course, lessons, ...reviews, reviewSummary: summary[0] };
    if (!course.isPublic) {
      result.fallbackCoverUrl = null;
      result.reviewsHasMore = false;
    }
    if (lessonAccess) result.lessonAccess = lessonAccess;
    if (actor) {
      result.canReview = Boolean(reviewEntitlement);
      result.myReview = personalReview?.[0] ?? null;
      if (teachingRoles.length) result.courseManagerKey = actor.ownerKey;
      if (teachingRoles.some(item => item.role === 'owner')) result.lessonCoverEditorKey = actor.ownerKey;
    }
    // A successful review write is immediately followed by a fresh course read.
    c.header('Cache-Control', 'no-store');
    return c.json({ course: result });
  });

  platformCatalogRoutes.get('/platform/courses/:courseId/lessons/:lessonId', async (c) => {
    const course = courseKey(c);
    const lesson = resourceId(c.req.param('lessonId'), 'lessonId');
    const db = platformDb();
    const rows = await platformQuery<{ course_id: string; access_scope: string; distributed: boolean } & Record<string, unknown>>(db, `
      SELECT l.course_id::text, l.access_scope, ${publicCourse('c')} AS distributed,
        l.id::text AS id, l.slug, l.ordinal, l.status, l.lesson_type AS "lessonType", l.access_scope AS "accessScope",
        lr.revision, lr.title_zh AS "titleZh", lr.title_en AS "titleEn",
        lr.body_zh AS "bodyZh", lr.body_en AS "bodyEn",
        lr.body_zh->'videoChapters' AS "videoChapters",
        lr.media_id::text AS "mediaId", lr.duration_seconds AS "durationSeconds",
        q.id::text AS "quizId", qr.title_zh AS "quizTitleZh", qr.title_en AS "quizTitleEn",
        qr.passing_score_bps AS "passingScoreBps", qr.max_attempts AS "maxAttempts",
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'id', qq.id::text, 'ordinal', qq.ordinal, 'type', qq.question_type,
          'promptZh', qq.prompt_zh, 'promptEn', qq.prompt_en, 'choices', qq.choices,
          'points', qq.points
        ) ORDER BY qq.ordinal) FROM platform_quiz_questions qq
        WHERE qq.quiz_id = q.id AND qq.quiz_revision = q.current_revision), '[]'::jsonb) AS questions
      FROM platform_courses c
      JOIN platform_lessons l ON l.course_id = c.id
      JOIN platform_lesson_revisions lr ON lr.lesson_id = l.id AND lr.revision = l.current_revision
      LEFT JOIN platform_quizzes q ON q.lesson_id = l.id AND q.status = 'published'
      LEFT JOIN platform_quiz_revisions qr ON qr.quiz_id = q.id AND qr.revision = q.current_revision
      WHERE (c.id::text = $1 OR c.slug = $1) AND (l.id::text = $2 OR l.slug = $2)
        AND c.status IN ('published', 'unlisted') AND l.status = 'published' AND lr.status='published'
    `, [course, lesson]);
    const row = rows[0];
    if (!row) notFound('Lesson');
    await requireLessonRead(c, db, row.course_id, String(row.id), row.distributed, row.access_scope);
    if (!row.distributed) row.accessScope = row.access_scope = 'entitled';
    const { distributed: _distributed, ...lessonData } = row;
    // Trial access can be revoked by the instructor at any time.
    privateNoStore(c);
    presentLessonTasks(lessonData);
    return c.json({ lesson: lessonData });
  });

  platformCatalogRoutes.get('/platform/teachers/:id/courses', async c => {
    const id = positiveIntegerParam(c.req.param('id'));
    const rows=await platformQuery(platformDb(),`SELECT ${COURSE_PROJECTION}, ${PUBLIC_COURSE_LESSON_COUNT}, ${PUBLIC_COURSE_FALLBACK_COVER}
      FROM platform_courses c JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
      WHERE ${publicCourse('c', true)} AND EXISTS(SELECT 1 FROM platform_course_owners o JOIN platform_instructors i ON i.id=o.instructor_id
        JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id AND t.kind='teacher' AND t.is_visible=TRUE
        WHERE o.course_id=c.id AND o.status='active' AND o.role IN ('owner', 'co_instructor')
          AND i.status='active' AND i.user_id IS NOT NULL AND i.teacher_entry_id=$1)
      ORDER BY c.published_at DESC, c.id`,[id]);
    c.header('Cache-Control', 'no-store');
    return c.json({ items: rows });
  });
}
