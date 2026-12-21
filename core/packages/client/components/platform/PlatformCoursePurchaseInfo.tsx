'use client';

import { useState } from 'react';
import SettingsDialog from '@/components/SettingsDialog';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { COURSE_LEVELS, courseLevelTag, type courseCatalogDetails } from '@/lib/platform-course-catalog';
import type { PlatformEntity } from '@/lib/platform-types';
import './platform-course-purchase.css';

function videoDuration(lessons: readonly unknown[], count: number | undefined, t: ReturnType<typeof useT>) {
  let seconds = 0;
  let incomplete = !lessons.length || (count != null && count !== lessons.length);
  for (const item of lessons) {
    const lesson = commerceRecord(item);
    if (lesson.hasVideo === false || (lesson.hasVideo == null && lesson.mediaId === null)) continue;
    const duration = lesson.durationSeconds;
    if (typeof duration === 'number' && Number.isSafeInteger(duration) && duration > 0) seconds += duration;
    else incomplete = true;
  }
  if (!seconds) return incomplete ? t('未提供', 'Not provided') : t('无视频课时', 'No video lessons');
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  const known = [
    minutes && t(`${minutes} 分`, `${minutes} min`),
    remainder && t(`${remainder} 秒`, `${remainder} sec`),
  ].filter(Boolean).join(' ');
  return incomplete ? t(`已知 ${known}，部分时长未提供`, `${known} recorded, some durations missing`) : known;
}

// Direct purchases have no valid_until (commerce/settlement). Invites can differ.
// platform_refunds limits self-service to competitions. A completed full refund
// reverses only this order's grant (commerce/refund-service).
export function PlatformCoursePurchaseInfo({ course, details, lessons, listPrice, compact = false }: {
  compact?: boolean;
  listPrice?: string | null;
  course: PlatformEntity; details: ReturnType<typeof courseCatalogDetails>; lessons: readonly unknown[];
}) {
  const t = useT();
  const presentation = commerceRecord(course.data?.presentation);
  const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  const zh = text(presentation.targetZh);
  const en = text(presentation.targetEn);
  const goal = t(zh || en, en || zh) || text(presentation.target);
  const highlights = Array.isArray(presentation.highlights) ? presentation.highlights.map(text).filter(Boolean) : [];
  const level = courseLevelTag(details);
  const audience = level ? t(COURSE_LEVELS[level].zh, COURSE_LEVELS[level].en) : t(details.audience.zh, details.audience.en);
  const missing = t('未说明', 'Not specified');

  const [open, setOpen] = useState(false);
  const label = t('访问期限与退款说明', 'Access and refund terms');
  const terms = <>
    <dt>{t('访问期限', 'Access period')}</dt>
    <dd>{t('购买后未设固定到期日。课程删除后将无法访问。', 'No fixed expiry date. Access ends if the course is deleted.')}</dd>
    <dt>{t('退款说明', 'Refunds')}</dt>
    <dd>{t('退款条件未说明，课程订单暂不支持自助申请退款。全额退款后，本次购买的访问权限将失效。', 'Refund eligibility is not specified. Self-service refunds are unavailable for courses. A full refund removes access granted by this purchase.')}
      {' '}<AppLink href="/contact" prefetch={false}>{t('购买前咨询', 'Ask before buying')}</AppLink>
    </dd>
  </>;

  return <>
    <dl className="platform-course-purchase-info" aria-label={t('购买前须知', 'Before you buy')}>
      <dt>{t('学习目标', 'Learning goal')}</dt><dd>{goal || missing}</dd>
      {highlights.length > 0 && <>
        <dt>{t('课程亮点', 'Highlights')}</dt>
        <dd>{highlights.map((item, index) => <div key={index}>{item}</div>)}</dd>
      </>}
      <dt>{t('适用基础', 'Course level')}</dt><dd>{audience || missing}</dd>
      <dt>{t('视频总时长', 'Total video time')}</dt><dd>{videoDuration(lessons, details.lessonCount, t)}</dd>
      {listPrice !== undefined && <>
        <dt>{t('课程标价', 'List price')}</dt>
        <dd>{listPrice ? <><strong className="platform-course-overview-price">{listPrice}</strong>{' '}{t('实付金额以结算页为准。', 'See checkout for the final price.')}</> : missing}</dd>
      </>}
      {!compact && terms}
    </dl>
    {compact && <>
      <button type="button" className="platform-course-terms" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && <SettingsDialog label={label} heading panelClassName="platform-course-terms-dialog" onClose={() => setOpen(false)}>
        <dl className="platform-course-purchase-info">{terms}</dl>
      </SettingsDialog>}
    </>}
  </>;
}
