/** Public position identifiers accepted by the recruitment API. */
export const CAREER_POSITION_IDS = ['engineering', 'content-operations', 'partnerships'] as const;
export type CareerPositionId = typeof CAREER_POSITION_IDS[number];

/** The legacy city field distinguishes full-time roles from internships in Shanghai. */
export const CAREER_WORK_ARRANGEMENT_IDS = ['shanghai', 'shanghai-internship'] as const;
export type CareerWorkArrangementId = typeof CAREER_WORK_ARRANGEMENT_IDS[number];
export const CAREER_WORK_ARRANGEMENTS = {
  shanghai: { zh: '上海线下全职', en: 'Full-time on-site in Shanghai' },
  'shanghai-internship': { zh: '上海线下实习', en: 'On-site internship in Shanghai' },
} satisfies Record<CareerWorkArrangementId, { zh: string; en: string }>;
