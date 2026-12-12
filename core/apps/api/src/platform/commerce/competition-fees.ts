import { competitionDuelParticipated } from '../competition_brackets.js';
import { platformQuery, type PlatformDb } from '../db.js';
import { badRequest, conflict } from '../errors.js';
import { safeMoney } from './amounts.js';

// Lock before membership, order and inventory locks. A later statement must read the
// entrant's registrations so it sees checkouts and refunds committed while waiting.
export async function lockCompetitionCart(db: PlatformDb, tickets: string[], itemCount: number, couponCode?: string) {
  if (!tickets.length) return;
  const rows = await platformQuery<{
    event_id: string; base_fee_minor: number; competition_project: string; competition_device: string;
  }>(db, `
    SELECT c.event_id::text, c.base_fee_minor, t.competition_project, t.competition_device
    FROM platform_competitions c JOIN platform_event_ticket_types t ON t.event_id=c.event_id
    WHERE t.id=ANY($1::uuid[]) ORDER BY c.event_id FOR UPDATE OF c
  `, [tickets]);
  if (!rows.length) return;
  const divisions = new Set(rows.map(row => `${row.competition_project}:${row.competition_device}`));
  if (couponCode || divisions.size !== itemCount || rows.some(row => row.event_id !== rows[0].event_id)) {
    badRequest('Select distinct projects from one competition without a coupon');
  }
  return { eventId: rows[0].event_id, baseFeeMinor: safeMoney(rows[0].base_fee_minor) };
}

export async function competitionBaseFee(db: PlatformDb, eventId: string, userId: number, baseFeeMinor: number) {
  if (!baseFeeMinor) return 0;
  const [state] = await platformQuery<{ registered: boolean; pending: boolean; refunding: boolean }>(db, `
    SELECT BOOL_OR(r.status IN ('confirmed','attended')) AS registered,
      BOOL_OR(r.status='reserved' AND r.reservation_expires_at>clock_timestamp()) AS pending,
      BOOL_OR(EXISTS(SELECT 1 FROM platform_refunds f WHERE f.order_id=i.order_id AND
        (f.status IN ('requested','pending') OR (f.status='failed' AND f.approved_at IS NOT NULL)))) AS refunding
    FROM platform_event_registrations r JOIN platform_order_items i ON i.id=r.order_item_id
    WHERE r.event_id=$1::uuid AND r.user_id=$2 AND r.status IN ('reserved','confirmed','attended')
      AND (i.sellable_snapshot->'competition'->>'baseFeeMinor')::bigint>0
  `, [eventId, userId]);
  if (state.refunding) conflict('A competition refund is in progress');
  if (state.registered) return 0;
  if (state.pending) conflict('Pay or cancel your pending competition order first');
  return baseFeeMinor;
}

/**
 * The application deadline is independent of approval order. Under the competition
 * and order locks, check dependencies before paying out and re-read them after I/O.
 * A zero-price line in a paid order belongs to that paid order.
 */
export async function checkCompetitionRefund(db: PlatformDb, orderId: string, stage: 'approve' | 'provider' | 'complete' = 'approve') {
  const entries = await platformQuery<{
    id: string; generation: string; order_id: string; order_item_id: string; paid: boolean; unused: boolean;
  }>(db, `
    SELECT r.id::text, r.competition_video_generation::text AS generation, o.id::text AS order_id, r.order_item_id::text,
      (o.total_amount_minor>0 OR r.status='reserved') AS paid,
      (r.status='confirmed' AND o.status='fulfilled' AND o.coupon_id IS NULL AND additional.line_total_amount_minor=0
        AND r.checked_in_at IS NULL AND r.result_recorded_at IS NULL AND r.competition_attempts IS NULL
        AND r.competition_disqualified_at IS NULL
        AND NOT ${competitionDuelParticipated('r.id', 'r.ticket_type_id')}
        AND c.finished_at IS NULL AND c.finalized_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id)
        AND NOT EXISTS (SELECT 1 FROM platform_competition_disputes d WHERE d.registration_id=r.id AND d.resolved_at IS NULL)
      ) AS unused
    FROM platform_order_items i
    JOIN platform_event_registrations original ON original.order_item_id=i.id
    JOIN platform_competitions c ON c.event_id=original.event_id
    JOIN platform_event_registrations r ON r.event_id=original.event_id AND r.user_id=original.user_id
    JOIN platform_order_items additional ON additional.id=r.order_item_id
    JOIN platform_orders o ON o.id=additional.order_id
    WHERE i.order_id=$1::uuid AND additional.order_id<>i.order_id
      AND (i.sellable_snapshot->'competition'->>'baseFeeMinor')::bigint>0
      AND (r.status IN ('confirmed','attended')
        OR (r.status='reserved' AND r.reservation_expires_at>clock_timestamp()))
    ORDER BY r.id FOR UPDATE OF r
  `, [orderId]);
  if (entries.some(entry => entry.paid)) conflict('Cancel or refund paid additional registrations first');
  if (stage === 'approve' && entries.some(entry => !entry.unused)) conflict('A free additional registration is already in use');
  return entries;
}
