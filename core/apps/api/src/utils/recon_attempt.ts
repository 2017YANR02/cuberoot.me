import { combineReconVideos, publishedReconKey, reconAttemptKey } from '@cuberoot/shared/recon-identity';
import { toWcaEventId } from '@cuberoot/shared/wca-events';
import type { QueryRunner } from '../db/connection.js';
import { buildDuplicateQuery, rowToJson, type WcaUser } from './recon_helpers.js';

type Row = Record<string, unknown>;

// Published references are public only. For a submission also check this
// viewer's own drafts. Never expose or reserve another viewer's private work.
async function attemptPages(run: QueryRunner, row: Row, owner?: string) {
  const key = reconAttemptKey(rowToJson(row));
  if (!key) return [];
  const rows = await run<Row>(
    `SELECT id, event, person_id, comp_wca_id, round, solve_num, value, raw_time, video_url
       FROM recons WHERE official = 'wca' AND (visibility = 'public' OR added_by_id = ?)
        AND record_type IS DISTINCT FROM 'timing'
        AND upper(btrim(person_id)) = upper(btrim(?))
        AND upper(btrim(comp_wca_id)) = upper(btrim(?)) AND solve_num = ?
      ORDER BY id ASC`,
    [owner ?? null, row.person_id, row.comp_wca_id, Number(row.solve_num)],
  );
  return rows.map(rowToJson).filter(page => reconAttemptKey(page) === key);
}

export async function pageReferences(run: QueryRunner, row: Row) {
  const key = publishedReconKey(rowToJson(row));
  if (!key) return {};
  const pages = (await attemptPages(run, row)).filter(page => publishedReconKey(page) === key);
  if (pages.length < 2) return {};
  return {
    canonicalId: Number(pages[0].id),
    additionalVideoUrl: pages.slice(1).reduce((urls, page) => combineReconVideos(urls, page.videoUrl), ''),
  };
}

function conflict(id: unknown) {
  return {
    error: 'This attempt already has a reconstruction. Add an alternative to it.',
    existingId: Number(id), sameAttempt: true,
  };
}

// A repeated scramble can be a genuinely different attempt. Establish that
// from the two records, never from a checkbox or a client-supplied reason.
function distinctAttempt(a: Row, b: Row) {
  const left = reconAttemptKey(rowToJson(a));
  const right = reconAttemptKey(rowToJson(b));
  if (left && right) return left !== right;
  if (a.event && b.event && toWcaEventId(String(a.event)) !== toWcaEventId(String(b.event))) return true;
  if (a.comp_wca_id && b.comp_wca_id && String(a.comp_wca_id).trim().toUpperCase()
      !== String(b.comp_wca_id).trim().toUpperCase()) return true;
  return !!(a.solve_num && b.solve_num && Number(a.solve_num) !== Number(b.solve_num));
}

export async function reconConflict(run: QueryRunner, patch: Row, options: {
  current?: Row; excludeId?: number; viewer?: WcaUser | null; write?: boolean;
}) {
  const { current, viewer, write } = options;
  const excludeId = current ? Number(current.id) : options.excludeId;
  const target = { ...current, ...patch };
  // A solver-scoped transaction lock also covers a competing partial request
  // without a solve number. Re-read after the lock, even on the first INSERT.
  if (write) {
    const solver = String(target.person_id || target.person || target.added_by_id || '').trim().toUpperCase();
    await run('SELECT pg_advisory_xact_lock(hashtextextended(?, 0))', ['recon:' + solver]);
  }
  const pages = await attemptPages(run, target, viewer?.wcaId);
  const otherPage = pages.find(page => Number(page.id) !== excludeId);
  // Allow a correction to an already conflicting historical record without
  // allowing a different row to acquire this attempt or a draft to go public.
  if (otherPage && !(pages.some(page => Number(page.id) === excludeId)
    && (!current || current.visibility === target.visibility))) return conflict(otherPage.id);

  // Retries of unnumbered submissions with no usable scramble still have an
  // author and a payload. Restrict this fallback to a short retry window.
  if (write && !current && target.solution && !reconAttemptKey(rowToJson(target))) {
    const [retry] = await run<Row>(
      `SELECT id FROM recons WHERE added_by_id = ? AND created_at >= ?
         AND event IS NOT DISTINCT FROM ? AND person_id IS NOT DISTINCT FROM ? AND person IS NOT DISTINCT FROM ?
         AND comp_wca_id IS NOT DISTINCT FROM ? AND round IS NOT DISTINCT FROM ? AND solve_num IS NOT DISTINCT FROM ?
         AND solution = ? AND wca_scramble IS NOT DISTINCT FROM ? AND optimal_scramble IS NOT DISTINCT FROM ?
         AND scramble IS NOT DISTINCT FROM ? AND visibility = ? AND official = ? ORDER BY id LIMIT 1`,
      [target.added_by_id, Number(target.created_at) - 120, target.event, target.person_id, target.person,
        target.comp_wca_id, target.round, target.solve_num, target.solution, target.wca_scramble, target.optimal_scramble,
        target.scramble, target.visibility ?? 'public', target.official ?? 'wca'].map(v => v ?? null),
    );
    if (retry) return conflict(retry.id);
  }
  if (target.record_type === 'timing') return null;
  const dup = buildDuplicateQuery(target, { viewer, excludeId });
  if (!dup) return null;
  const matches = await run<Row>(dup.sql, dup.params);
  const match = matches.find(other => other.record_type !== 'timing' && !distinctAttempt(target, other));
  return match ? conflict(match.id) : null;
}
