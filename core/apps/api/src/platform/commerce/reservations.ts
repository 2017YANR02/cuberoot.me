import { type PlatformActor } from '../auth.js';
import { type PlatformDb, platformQuery, enqueuePlatformEvent } from '../db.js';
import { type PricedItem } from './types.js';

// Only whole-course purchases block another payment. Partial lesson grants,
// reversals and expired purchases must not lock the buyer out.
export const currentCoursePurchase = `
  e.status='active' AND e.valid_from<=statement_timestamp() AND (e.valid_until IS NULL OR e.valid_until>statement_timestamp())
  AND l.entry_type='purchase' AND l.delta_access=1 AND l.lesson_ids IS NULL
  AND l.valid_from<=statement_timestamp() AND (l.valid_until IS NULL OR l.valid_until>statement_timestamp())
  AND NOT EXISTS (SELECT 1 FROM platform_entitlement_ledger r WHERE r.reversal_of_ledger_id=l.id)
`;

export function courseAlreadyPurchased(order: 'o' | 'platform_orders') {
  return `(${order}.status='pending_payment' AND EXISTS (
    SELECT 1 FROM platform_order_items item
    JOIN platform_course_entitlements e ON e.course_id=item.course_id
    JOIN platform_entitlement_ledger l ON l.entitlement_id=e.id
    WHERE item.order_id=${order}.id AND e.user_id=${order}.buyer_user_id AND ${currentCoursePurchase}
  ))`;
}

// A verified late capture is retained even when the order is cancelled. A
// cancelled, failed or refunded attempt alone must not block another purchase.
export function capturedAfterClose(order: 'o' | 'platform_orders' | 'previous') {
  return `(${order}.status='cancelled' AND EXISTS (
    SELECT 1 FROM platform_payment_attempts capture WHERE capture.order_id=${order}.id AND capture.status='succeeded'
  ))`;
}

export function paymentReviewRequired(order: 'o' | 'platform_orders') {
  return `((${capturedAfterClose(order)} AND EXISTS (
    SELECT 1 FROM platform_order_items item WHERE item.order_id=${order}.id AND item.course_id IS NOT NULL
  )) OR (${order}.status='pending_payment' AND EXISTS (
    SELECT 1 FROM platform_order_items current_item
    JOIN platform_order_items prior_item ON prior_item.course_id=current_item.course_id
    JOIN platform_orders previous ON previous.id=prior_item.order_id
    WHERE current_item.order_id=${order}.id AND current_item.course_id IS NOT NULL
      AND previous.buyer_user_id=${order}.buyer_user_id AND ${capturedAfterClose('previous')}
  )))`;
}

// The order alias here is platform_orders. A missing registration must also
// invalidate a competition order, so identify it from the immutable item snapshot.
export const hasCompetitionItems = `EXISTS (SELECT 1 FROM platform_order_items i
  WHERE i.order_id=platform_orders.id AND jsonb_exists(i.sellable_snapshot,'competition'))`;

/** Validate every seat against wall time after the caller acquired the order lock. */
export async function competitionOrderPayable(db: PlatformDb, orderId: string) {
  const [live] = await platformQuery(db, `
    SELECT 1 FROM platform_orders o
    WHERE o.id=$1::uuid AND o.status='pending_payment' AND o.created_at+INTERVAL '30 minutes'>clock_timestamp()
      AND NOT EXISTS (
        SELECT 1 FROM platform_order_items i WHERE i.order_id=o.id AND NOT EXISTS (
          SELECT 1 FROM platform_event_registrations r
          JOIN platform_competition_sessions s ON s.id=r.competition_session_id
          JOIN platform_events e ON e.id=r.event_id JOIN platform_competitions c ON c.event_id=e.id
          JOIN organizations org ON org.id=c.organization_id
          WHERE r.order_item_id=i.id AND r.ticket_type_id=i.event_ticket_type_id
            AND r.status='reserved' AND r.reservation_expires_at>clock_timestamp()
            AND e.status='published' AND org.status='active' AND s.ends_at>clock_timestamp()
            AND c.finished_at IS NULL AND c.brackets_generated_at IS NULL
        )
      )
  `, [orderId]);
  return !!live;
}

// Payment attempts use alias p, joined to their order as platform_orders.
export const activePaymentAttempt = `platform_orders.status='pending_payment' AND p.status='pending'
  AND p.expires_at>clock_timestamp() AND platform_orders.created_at+INTERVAL '30 minutes'>clock_timestamp()
  AND p.amount_minor=platform_orders.total_amount_minor AND p.currency=platform_orders.currency
  AND p.checkout_payload IS NOT NULL`;

export async function reserveOrderItem(db: PlatformDb, orderId: string, itemId: string, item: PricedItem, actor: PlatformActor): Promise<void> {
  await platformQuery(db, `
    INSERT INTO platform_fulfillment_ledger (order_id, order_item_id, entry_type, delta_quantity, actor_user_id)
    VALUES ($1::uuid, $2::uuid, 'reserve', $3, $4)
  `, [orderId, itemId, item.quantity, actor.userId]);
  if (item.productVariantId) {
    await platformQuery(db, `
      INSERT INTO platform_inventory_ledger (product_variant_id, entry_type, delta_reserved, order_item_id, actor_user_id)
      VALUES ($1::uuid, 'reserve', $2, $3::uuid, $4)
    `, [item.productVariantId, item.quantity, itemId, actor.userId]);
  }
  if (item.eventTicketTypeId) {
    const eventId = String(item.snapshot.eventId);
    await platformQuery(db, `
      UPDATE platform_event_ticket_types
      SET reserved_quantity = reserved_quantity + $2, capacity_revision = capacity_revision + 1
      WHERE id = $1::uuid
    `, [item.eventTicketTypeId, item.quantity]);
    await platformQuery(db, `
      INSERT INTO platform_event_registrations (
        event_id, ticket_type_id, user_id, order_item_id, status, quantity, reservation_expires_at,competition_session_id,competition_project
      ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, 'reserved', $5, NOW() + INTERVAL '30 minutes',$6::uuid,$7)
    `, [eventId, item.eventTicketTypeId, actor.userId, itemId, item.quantity,
      item.snapshot.competition?.sessionId ?? null,
      item.snapshot.competition?.project ?? null]);
  }
}

export async function releaseOrder(db: PlatformDb, orderId: string, actorUserId: number | null): Promise<void> {
  const items = await platformQuery<{
    id: string; product_variant_id: string | null; event_ticket_type_id: string | null; quantity: number;
  }>(db, `SELECT id::text, product_variant_id::text, event_ticket_type_id::text, quantity
          FROM platform_order_items WHERE order_id = $1::uuid ORDER BY event_ticket_type_id, line_number FOR UPDATE`, [orderId]);
  for (const item of items) {
    await platformQuery(db, `
      INSERT INTO platform_fulfillment_ledger (order_id, order_item_id, entry_type, delta_quantity, actor_user_id)
      VALUES ($1::uuid, $2::uuid, 'release', -$3::integer, $4)
    `, [orderId, item.id, item.quantity, actorUserId]);
    if (item.product_variant_id) {
      await platformQuery(db, `
        INSERT INTO platform_inventory_ledger (product_variant_id, entry_type, delta_reserved, order_item_id, actor_user_id)
        VALUES ($1::uuid, 'release', -$2::integer, $3::uuid, $4)
      `, [item.product_variant_id, item.quantity, item.id, actorUserId]);
    }
    if (item.event_ticket_type_id) {
      await platformQuery(db, `
        UPDATE platform_event_ticket_types SET reserved_quantity = reserved_quantity - $2, capacity_revision = capacity_revision + 1
        WHERE id = $1::uuid
      `, [item.event_ticket_type_id, item.quantity]);
      await platformQuery(db, `
        UPDATE platform_event_registrations SET status = 'cancelled', cancelled_at = NOW(),competition_video_generation=gen_random_uuid()
        WHERE order_item_id = $1::uuid AND status = 'reserved'
      `, [item.id]);
    }
  }
  await platformQuery(db, `
    UPDATE platform_coupon_redemptions SET status = 'released', released_at = NOW()
    WHERE order_id = $1::uuid AND status = 'reserved'
  `, [orderId]);
}

// Multiple orders can overlap the same tickets in different line orders. Lock the
// full set in UUID order before processing any release, refund or payment.
export async function lockCompetitionTickets(db: PlatformDb, orderIds: string[], selectedTickets: string[] = []) {
  if (!orderIds.length && !selectedTickets.length) return;
  await platformQuery(db, `SELECT id FROM platform_event_ticket_types
    WHERE competition_project IS NOT NULL AND id IN (
      SELECT event_ticket_type_id FROM platform_order_items WHERE order_id=ANY($1::uuid[])
      UNION ALL SELECT unnest($2::uuid[])
    ) ORDER BY id FOR UPDATE`, [orderIds, selectedTickets]);
}

export async function expireCompetitionHolds(db: PlatformDb, competitionTicketIds: string[]) {
  // Take order locks before ticket locks, matching cancellation/callback lock order.
  const expired=await platformQuery<{id:string}>(db,`SELECT o.id::text FROM platform_orders o WHERE o.status='pending_payment'
    AND EXISTS(SELECT 1 FROM platform_order_items i JOIN platform_event_registrations r ON r.order_item_id=i.id
      WHERE i.order_id=o.id AND r.competition_session_id IS NOT NULL
        AND (o.created_at+INTERVAL '30 minutes'<=clock_timestamp() OR r.reservation_expires_at<=clock_timestamp())
        AND r.event_id IN (SELECT event_id FROM platform_event_ticket_types WHERE id=ANY($1::uuid[])))
    ORDER BY o.id FOR UPDATE OF o SKIP LOCKED`,[competitionTicketIds]);
  await lockCompetitionTickets(db, expired.map(order => order.id), competitionTicketIds);
  for (const stale of expired) await expireLockedOrder(db, stale.id);
}

/** The caller must lock the unpaid order and confirm its reservation expired. */
export async function expireLockedOrder(db: PlatformDb, orderId: string) {
  await releaseOrder(db, orderId, null);
  await platformQuery(db, `UPDATE platform_payment_attempts SET status='cancelled',failure_code='reservation_expired'
    WHERE order_id=$1::uuid AND status IN ('initiated','pending')`, [orderId]);
  await platformQuery(db, `UPDATE platform_orders SET status='cancelled',cancelled_at=NOW() WHERE id=$1::uuid`, [orderId]);
  await enqueuePlatformEvent(db, 'platform.order.reservation_expired', 'platform_order', orderId,
    `order:${orderId}:reservation-expired`, { orderId });
}
