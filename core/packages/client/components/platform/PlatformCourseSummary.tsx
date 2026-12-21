'use client';

import { useT } from '@/hooks/useT';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import { courseSummary } from '@/lib/platform-course-catalog';
import type { PlatformEntity } from '@/lib/platform-types';
import './platform-learning.css';

export function PlatformCourseSummary({ entity }: { entity: PlatformEntity }) {
  const t = useT();
  const summary = courseSummary(entity.data ?? {}, t('zh', 'en')) || entity.summary?.trim();
  if (!summary) return null;
  return <section className="platform-learning-course-intro platform-prose" aria-label={t('课程摘要', 'Course summary')}>
    {renderArticleMarkdown(summary)}
  </section>;
}
