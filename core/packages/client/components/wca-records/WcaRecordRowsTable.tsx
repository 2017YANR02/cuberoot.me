'use client';

import { useMemo, useState } from 'react';
import { useTeacherTableFilter } from '@/components/WcaRelationColumnHeader';
import AppLink from '@/components/AppLink';
import { CompCell } from '@/components/CompCell/CompCell';
import { EventIcon } from '@/components/EventIcon';
import { ResultsTable, ResultPerson } from '@/components/wca-results/ResultsTable';
import { RecordBadge } from '@/components/RecordBadge';
import {
  WcaTeacherCell,
  WcaTeacherColumnHeader,
  type WcaTeacherDirectory,
} from '@/components/WcaTeacherCell';
import { AttemptCells, AttemptHeaderCells } from '@/components/wca-results/AttemptsGrid';
import { tr } from '@/i18n/tr';
import { compLinkProps } from '@/lib/comp-link';
import { eventDisplayName } from '@/lib/wca-events';
import { trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { personFlagIso2 } from '@/lib/country-flags';
import { formatDateRangeIso } from '@/lib/wca-date';
import { formatWcaResult } from '@/lib/wca-format-result';

import type { WcaRecordRow } from '@cuberoot/shared/wca-records';
export type WcaRecordRowsTableRow = WcaRecordRow;

interface WcaRecordRowsTableProps {
  rows: WcaRecordRowsTableRow[];
  isZh: boolean;
  showEvent: boolean;
  showRank?: boolean;
  compactDate?: boolean;
  initialLimit?: number;
  onLookupLimitChange?: (count: number) => void;
  teacherDirectory: WcaTeacherDirectory;
}

export function WcaRecordRowsTable({
  rows,
  isZh,
  showEvent,
  showRank = true,
  compactDate = false,
  initialLimit,
  onLookupLimitChange,
  teacherDirectory,
}: WcaRecordRowsTableProps) {
  const teacherFilter = useTeacherTableFilter(teacherDirectory, isZh);
  const [expanded, setExpanded] = useState<{ rows: WcaRecordRowsTableRow[]; extra: number } | null>(null);
  // Parent filters supply a different row set. Keep expansion local to the visible results.
  if (expanded && expanded.rows !== rows) setExpanded(null);
  const extra = expanded?.rows === rows ? expanded.extra : 0;
  const filteredRows = rows.map((row, index) => ({ row, index })).filter(({ row }) => teacherFilter.matches(row.p, [row.e]));
  const limit = initialLimit ? initialLimit + extra : filteredRows.length;
  const ranks = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of rows) {
      const key = `${row.e}-${row.t}`;
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
    const seen = new Map<string, number>();
    return rows.map((row) => {
      const key = `${row.e}-${row.t}`;
      const previous = seen.get(key) ?? 0;
      seen.set(key, previous + 1);
      return (totals.get(key) ?? 0) - previous;
    });
  }, [rows]);
  const attemptCols = useMemo(
    () => Math.min(5, rows.reduce((max, row) => Math.max(max, trimEmptyAttempts(row.a ?? []).length), 0)),
    [rows],
  );

  return (
    <>
    <ResultsTable className={`wca-record-rows-table sticky-thead${showEvent ? ' wse-multi-event' : ''}`}>
      <thead>
        <tr>
          <th>{tr({ zh: '类型', en: 'Type' })}</th>
          {showEvent && <th>{tr({ zh: '项目', en: 'Event' })}</th>}
          <th className="wse-value-col">{tr({ zh: '单次', en: 'Single' })}</th>
          <th className="wse-value-col">{tr({ zh: '平均', en: 'Average' })}</th>
          <th className="wse-name-col wca-person-column">{tr({ zh: '选手', en: 'Person' })}</th>
          <WcaTeacherColumnHeader className="records-extra-column" filter={{
            ...teacherFilter.filter,
            // Search must see teachers beyond the currently expanded rows.
            onOpen: () => onLookupLimitChange?.(rows.length),
            onChange: value => { teacherFilter.filter.onChange(value); setExpanded(null); },
          }} />
          <th className="wse-name-col">{tr({ zh: '比赛', en: 'Competition' })}</th>
          <th className="records-extra-column">{tr({ zh: '日期', en: 'Date' })}</th>
          <AttemptHeaderCells count={attemptCols} />
        </tr>
      </thead>
      <tbody>
        {filteredRows.slice(0, limit).map(({ row, index }) => {
          const country = row.pc || personFlagIso2(row.p);
          return (
            <tr key={`${row.p}-${row.c}-${row.e}-${row.t}-${index}`}>
              <td>
                <RecordBadge record={row.l} iso2={country} />
                {showRank && <>{' '}<span className="wca-record-rank">#{ranks[index]}</span></>}
              </td>
              {showEvent && (
                <td>
                  <EventIcon event={row.e} />{' '}
                  <span>{eventDisplayName(row.e, isZh)}</span>
                </td>
              )}
              <td className="wse-value-col">
                {row.t === 's' ? formatWcaResult(row.v, row.e, 'single') : ''}
              </td>
              <td className="wse-value-col">
                {row.t === 'a' ? formatWcaResult(row.v, row.e, 'average') : ''}
              </td>
              <td className="wse-name-col">
                <ResultPerson id={row.p} name={row.pn} isZh={isZh} country={country}/>
              </td>
              <td className="records-extra-column">
                <WcaTeacherCell
                  studentWcaId={row.p}
                  eventIds={[row.e]}
                  directory={teacherDirectory}
                  isZh={isZh}
                />
              </td>
              <td className="wse-name-col">
                <AppLink {...compLinkProps(row.c)}>
                  <CompCell compId={row.c} compName={row.cn} isZh={isZh} date={row.d} />
                </AppLink>
                {compactDate && <small className="records-compact-date">{formatDateRangeIso(row.d, row.de ?? row.d)}</small>}
              </td>
              <td className="wse-detail-cell records-extra-column">{formatDateRangeIso(row.d, row.de ?? row.d)}</td>
              <AttemptCells attempts={row.a} eventId={row.e} count={attemptCols} />
            </tr>
          );
        })}
      </tbody>
    </ResultsTable>
    {limit < filteredRows.length && <button type="button" className="cs-record-detail-more" onClick={() => {
      const step = initialLimit ?? 100;
      setExpanded({ rows, extra: extra + step });
      onLookupLimitChange?.(limit + step);
    }}>{tr({ zh: '显示更多', en: 'Show more' })}</button>}
    </>
  );
}
