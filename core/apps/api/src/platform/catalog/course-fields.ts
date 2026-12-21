import { PLATFORM_COURSE_PUZZLES, PLATFORM_COURSE_TITLE_RULES } from '@cuberoot/shared/platform';
import { badRequest } from '../errors.js';
import { isObject, stringField, type JsonObject, enumField, integerField } from '../validation.js';
import { createHash } from 'node:crypto';

export const SLUG = /^[a-z0-9][a-z0-9_-]{0,119}$/;

// A new revision should not move a lesson that learners could already open.
export const LESSON_FIRST_PUBLICATION = `(SELECT MIN(history.published_at)
  FROM platform_lesson_revisions history WHERE history.lesson_id = l.id)`;

const CURRENCY = /^[A-Z]{3}$/;

const COURSE_STATUSES = ['draft', 'published', 'archived'] as const;

const ENROLLMENT_MODES = ['free', 'purchase', 'invite', 'admin_grant'] as const;

export function hashJson(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex');
}

function coursePresentation(value: unknown): Record<string, unknown> | undefined {
  if (value === undefined) return undefined;
  if (!isObject(value)) badRequest('presentation must be an object');
  const result: Record<string, unknown> = {};
  for (const key of ['level','levelZh','levelEn','format','coverUrl','mobileCoverUrl','previewUrl','nextLiveAt']) {
    const text = stringField(value,key,{max:2048});
    if (text && ['coverUrl','mobileCoverUrl','previewUrl'].includes(key)) {
      const sitePath = key === 'mobileCoverUrl' ? /^\/(?![/\\])/.test(text) : text.startsWith('/');
      if (!sitePath && !/^https?:\/\//i.test(text)) badRequest(`${key} must be a site path or HTTP URL`);
    }
    if (text) result[key]=text;
  }
  for (const key of ['tags','highlights']) {
    if (value[key] == null) continue;
    if (!Array.isArray(value[key]) || value[key].length>100 || value[key].some(item=>typeof item!=='string'||item.length>2000)) badRequest(`${key} must be a text array`);
    result[key]=value[key];
  }
  if (value.outline != null) {
    if(!Array.isArray(value.outline)||value.outline.length>200||value.outline.some(item=>!isObject(item)||typeof item.label!=='string'||typeof item.topic!=='string'||item.label.length>200||item.topic.length>2000)) badRequest('outline must contain label and topic');
    result.outline=value.outline;
  }
  if (value.trialLessonIds !== undefined) {
    if (!Array.isArray(value.trialLessonIds) || value.trialLessonIds.length > 1000 || value.trialLessonIds.some(id => typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))) {
      badRequest('trialLessonIds must be an array of lesson IDs');
    }
    result.trialLessonIds = [...new Set((value.trialLessonIds as string[]).map(id => id.toLowerCase()))].sort();
  }
  return result;
}

export function courseFields(body: JsonObject, required: boolean) {
  return {
    presentation: coursePresentation(body.presentation),
    slug: stringField(body, 'slug', { required, max: 120, pattern: SLUG }),
    titleZh: stringField(body, 'titleZh', { required: false, max: 240 }),
    titleEn: stringField(body, 'titleEn', { required: false, max: 240 }),
    summaryZh: stringField(body, 'summaryZh', { max: 4_000 }),
    summaryEn: stringField(body, 'summaryEn', { max: 4_000 }),
    descriptionZh: stringField(body, 'descriptionZh', { max: 100_000, trim: false }),
    descriptionEn: stringField(body, 'descriptionEn', { max: 100_000, trim: false }),
    status: enumField(body, 'status', COURSE_STATUSES),
    enrollmentMode: enumField(body, 'enrollmentMode', ENROLLMENT_MODES),
    baseAmountMinor: integerField(body, 'baseAmountMinor', { min: 0, max: Number.MAX_SAFE_INTEGER }),
    memberAmountMinor: body.memberAmountMinor === null
      ? null
      : integerField(body, 'memberAmountMinor', { min: 0, max: Number.MAX_SAFE_INTEGER }),
    currency: stringField(body, 'currency', { max: 3, pattern: CURRENCY }),
  };
}

export function requireBilingualTitle(titleZh: string | undefined, titleEn: string | undefined) {
  const zh = titleZh?.trim() || '';
  const en = titleEn?.trim() || '';
  if (!zh && !en) badRequest('At least one of titleZh and titleEn is required');
  return { titleZh: zh || en, titleEn: en || zh };
}

export function effectiveCoursePresentation(column: 'r.presentation' | 'live.presentation' | '($2::jsonb)') {
  return `((
    (c.presentation_defaults - ARRAY['summaryZh','summaryEn'])
    - CASE WHEN ${column} ? 'level' THEN ARRAY['levelZh','levelEn'] ELSE ARRAY[]::text[] END
    - CASE WHEN ${column} ? 'target' THEN ARRAY['targetZh','targetEn'] ELSE ARRAY[]::text[] END
  ) || COALESCE(${column}, '{}'::jsonb))`;
}

export const COURSE_PRESENTATION = effectiveCoursePresentation('r.presentation');

const summaryZh = "COALESCE(NULLIF(r.summary_zh,''), c.presentation_defaults->>'summaryZh', r.summary_zh)";
const summaryEn = "COALESCE(NULLIF(r.summary_en,''), c.presentation_defaults->>'summaryEn', r.summary_en)";

export const puzzleCatalog = {
  rules: PLATFORM_COURSE_TITLE_RULES,
  explicitCount: PLATFORM_COURSE_PUZZLES.length,
  labels: Object.fromEntries(PLATFORM_COURSE_PUZZLES.map(({ id, names }) => [`puzzle:${id}`, names.join(' ')])),
};

// Course lists, facets and private learning signals must classify legacy courses
// identically. An explicit title wins, then a single puzzle in the summary,
// then a method named in the title. Multiple puzzles in the summary stop inference.
export function catalogTags(parameter: '$1' | '$2' | '$4' | '$5') {
  const rules = `jsonb_array_elements(${parameter}::jsonb->'rules') WITH ORDINALITY AS rules(rule, priority)`;
  const explicitCount = `(${parameter}::jsonb->>'explicitCount')::int`;
  const fromTitle = (mode: 'puzzle' | 'method') => `(
    SELECT jsonb_build_array('puzzle:' || (rule->>'id'))
    FROM ${rules}
    WHERE priority ${mode === 'puzzle' ? '<=' : '>'} ${explicitCount}
      AND lower(replace(r.title_zh || ' ' || r.title_en, '×', 'x')) ~ (rule->>'pattern')
    ORDER BY priority LIMIT 1
  )`;
  return `
    CROSS JOIN LATERAL (
      SELECT CASE WHEN jsonb_typeof(${COURSE_PRESENTATION}->'tags')='array'
        THEN ${COURSE_PRESENTATION}->'tags' ELSE '[]'::jsonb END AS tags
    ) stored
    CROSS JOIN LATERAL (
      SELECT CASE WHEN EXISTS (SELECT 1 FROM jsonb_array_elements_text(stored.tags) tag WHERE tag LIKE 'puzzle:%')
        THEN stored.tags ELSE stored.tags || COALESCE(${fromTitle('puzzle')}, (
          SELECT CASE WHEN COUNT(*) = 1 THEN jsonb_build_array('puzzle:' || MIN(rule->>'id'))
                      ELSE '[]'::jsonb END
          FROM ${rules}
          WHERE priority <= ${explicitCount}
            AND lower(replace(concat_ws(' ', ${summaryZh}, ${summaryEn}), '×', 'x')) ~ (rule->>'pattern')
          HAVING COUNT(*) > 0
        ), ${fromTitle('method')}, '[]'::jsonb) END AS tags
    ) catalog_tags`;
}

export function courseProjection(presentation = `(${COURSE_PRESENTATION} - 'trialLessonIds')`) {
  return `
  c.id::text AS id, c.slug, c.status, c.base_amount_minor AS "baseAmountMinor",
  c.member_amount_minor AS "memberAmountMinor", c.currency,
  c.enrollment_mode AS "enrollmentMode", c.current_revision AS "currentRevision",
  r.title_zh AS "titleZh", r.title_en AS "titleEn",
  ${summaryZh} AS "summaryZh", ${summaryEn} AS "summaryEn", r.description_zh AS "descriptionZh",
  r.description_en AS "descriptionEn", ${presentation} AS presentation, c.published_at AS "publishedAt",
  c.created_at AS "createdAt", c.updated_at AS "updatedAt"`;
}

export const COURSE_PROJECTION = courseProjection();
