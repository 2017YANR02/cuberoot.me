'use client';

import { useTranslation } from 'react-i18next';
import { roundBucket } from '@cuberoot/shared/wca-round';
import type { ReviewAttempt } from '@cuberoot/shared/timing-review';
import { CompCell } from '@/components/CompCell/CompCell';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useLang, tr } from '@/i18n/tr';
import { localizeRound } from '@/lib/recon-utils';
import { formatWcaResult } from '@/lib/wca-format-result';
import { EVENT_ZH, EVENT_EN } from '@/lib/event-constants';
import type { WcaCompetition } from '@/lib/wca-person-api';
import './attempt-heading.css';

const ROUND_BUCKET_KEY = { first: '1', second: '2', third: '3', final: 'f' } as const;

export type AttemptCompetition = Pick<WcaCompetition, 'name' | 'country_iso2' | 'start_date'>;

export function AttemptHeading({ row, competition }: {
  row: ReviewAttempt;
  competition?: AttemptCompetition;
}) {
  const { t } = useTranslation();
  const isZh = useLang() === 'zh';
  const date = (row.date || competition?.start_date || '').slice(0, 10);
  const round = localizeRound(ROUND_BUCKET_KEY[roundBucket(row.round)], t);
  const event = tr({ zh: EVENT_ZH[row.eventId] ?? row.eventId, en: EVENT_EN[row.eventId] ?? row.eventId });
  return (
    <span className="trv-attempt-meta">
      {date && <time className="trv-attempt-date">{date}</time>}
      <span className="trv-attempt-comp">
        <CompCell
          compId={row.compId}
          compName={competition?.name || row.compId}
          country={competition?.country_iso2}
          isZh={isZh}
          date={date || null}
        />
        {round && tr({ zh: `，${round}`, en: `, ${round}` })}
        {tr({ zh: ` 第 ${row.attempt} 把`, en: ` Attempt ${row.attempt}` })}
      </span>
      <span className="trv-attempt-result">
        <EventIcon event={row.eventId} title={event} />
        <span className="sr-only">{event}</span>
        <strong>{formatWcaResult(row.value, row.eventId, 'single')}</strong>
      </span>
    </span>
  );
}
