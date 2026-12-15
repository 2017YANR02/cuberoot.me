'use client';

import { useEffect, useState } from 'react';
import {
  parseWcaRecordsBundle, selectCurrentRecords, WCA_WORLD_RECORDS_PATH, type WcaRecordRow,
} from '@cuberoot/shared/wca-records';
import { RecordBadge } from '@/components/RecordBadge';
import SpeedStacksDisplayIcon from '@/components/SpeedStacksDisplayIcon';
import { tr, useLang } from '@/i18n/tr';
import { statsUrl } from '@/lib/stats-base';
import { isAo5Bracketed } from '@/lib/wca-ao5-brackets';
import { computeWcaBestAverage } from '@/lib/wca-compute';
import { eventDisplayName } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';

function progression(rows: WcaRecordRow[], kind: WcaRecordRow['t']) {
  // Keep the best result on each date and skip ties.
  const history: WcaRecordRow[] = [];
  for (const row of rows) {
    if (row.t === kind && row.v < (history.at(-1)?.v ?? Infinity)) history.push(row);
  }
  return history.slice(-12);
}

async function loadRecords() {
  const response = await fetch(statsUrl(WCA_WORLD_RECORDS_PATH));
  const bundle = response.ok && parseWcaRecordsBundle(await response.json());
  if (!bundle) throw new Error('Invalid record history');
  const rows = bundle.rows.filter(row => row.e === '333' && row.l === 'WR' && row.v > 0 && Number.isFinite(Date.parse(row.d)))
    .sort((a, b) => a.d.localeCompare(b.d) || a.v - b.v);
  const current = selectCurrentRecords(rows);
  return {
    single: current.find(row => row.t === 's'),
    average: current.find(({ t, a, v }) => t === 'a' && a?.length === 5
      && a.every(time => time > 0 || time === -1 || time === -2)
      && computeWcaBestAverage(a, '333').average === v),
    singles: progression(rows, 's'),
    averages: progression(rows, 'a'),
  };
}

// Share one request across the visible cards and quick switches between tabs.
type Records = Awaited<ReturnType<typeof loadRecords>>;
let request: Promise<Records> | undefined;
let expires = 0;
function getRecords() {
  if (!request || Date.now() >= expires) {
    expires = Date.now() + 5 * 60_000;
    request = loadRecords().catch(error => {
      request = undefined;
      throw error;
    });
  }
  return request;
}

function result(row: WcaRecordRow) {
  return formatWcaResult(row.v, row.e, row.t === 's' ? 'single' : 'average');
}

function RecordLabel({ row, history }: { row: WcaRecordRow; history?: boolean }) {
  const event = eventDisplayName(row.e, useLang() === 'zh');
  return (
    <span className="bento-record-label">
      {event} {row.t === 's' ? tr({ zh: '单次', en: 'single' }) : 'Ao5'}
      <RecordBadge record={row.l} variant="inline" />
      {history && tr({ zh: '历史', en: 'history' })}
    </span>
  );
}

function RecordHistory({ rows }: { rows: WcaRecordRow[] }) {
  if (rows.length < 2) return null;
  const first = rows[0];
  const last = rows[rows.length - 1];
  const start = Date.parse(first.d);
  const duration = Date.parse(last.d) - start;
  // A record stands until the date of the next improvement.
  const path = 'M5 5' + rows.slice(1).map(row => {
    const x = 5 + 166 * (Date.parse(row.d) - start) / duration;
    const y = 5 + 46 * (first.v - row.v) / (first.v - last.v);
    return `H${x.toFixed(2)}V${y.toFixed(2)}`;
  }).join('');
  return (
    <div className="bento-history">
      <RecordLabel row={last} history />
      <div><span>{result(first)}</span><strong>{result(last)}</strong></div>
      <svg viewBox="0 0 176 56" fill="none" aria-hidden="true">
        <path d="M5 5H171M5 28H171M5 51H171" stroke="var(--bento-rule)" strokeDasharray="3 3" />
        <path d={path + 'H5Z'} fill="currentColor" opacity=".09" />
        <path d={path} stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        <circle cx="171" cy="51" r="4" fill="currentColor" />
      </svg>
      <div><time dateTime={first.d}>{first.d.slice(0, 7)}</time><time dateTime={last.d}>{last.d.slice(0, 7)}</time></div>
    </div>
  );
}

export function LandingBentoRecords({ cardId }: { cardId: string }) {
  const [records, setRecords] = useState<Records>();
  useEffect(() => {
    let active = true;
    getRecords().then(data => { if (active) setRecords(data); }).catch(() => {
      // The card still links to the full tool when the snapshot is unavailable.
    });
    return () => { active = false; };
  }, []);
  if (!records) return null;
  const { single, average } = records;
  if (cardId === 'wca-stats') return <RecordHistory rows={records.averages} />;
  if (cardId === 'prediction') return <RecordHistory rows={records.singles} />;
  if (cardId === 'wca-results') {
    return single && (
      <div className="bento-display">
        <RecordLabel row={single} />
        <SpeedStacksDisplayIcon displayValue={result(single)} aria-hidden={false} role="img" aria-label={result(single)} />
        <time>{single.d}</time>
      </div>
    );
  }
  const attempts = average?.a;
  if (!average || !attempts) return null;
  const simulation = cardId === 'comp-sim';
  return (
    <div className="bento-round">
      <div className={simulation ? 'bento-attempts' : 'bento-average'}>
        {attempts.map((value, i) => {
          const time = formatWcaResult(value, average.e, 'single');
          if (!simulation) return isAo5Bracketed(attempts, i) ? <s key={i}>{time}</s> : <span key={i}>{time}</span>;
          return <span key={i}><small>{i + 1}</small><b>{time}</b></span>;
        })}
      </div>
      <div className="bento-total"><RecordLabel row={average} /><strong>{result(average)}</strong></div>
      <time>{average.d}</time>
    </div>
  );
}
