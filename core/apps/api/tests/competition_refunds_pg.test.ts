import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null as unknown, paymentOrder: '', paymentAmount: 0, refund: vi.fn(), retire: vi.fn() }));
// Only identity and provider I/O are simulated: retain the real SQL driver and fulfillment helpers.
vi.mock('../src/db/connection.js', () => ({ get sql() { return state.db; } }));
vi.mock('../src/platform/auth.js', () => ({
  requirePlatformActor: async () => ({ userId: 3, ownerKey: 'user:3', displayName: 'Entrant', isAdmin: false, viaApiKey: false, wcaId: null }),
  requirePlatformAdmin: async () => ({ userId: 1, ownerKey: 'user:1', displayName: 'Admin', isAdmin: true, viaApiKey: false, wcaId: null }),
}));
vi.mock('../src/platform/payment.js', () => ({
  PLATFORM_PAYMENT_PROVIDERS: ['wechat', 'alipay'],
  orderPaymentChannels: () => ({ alipay: true, wechatNative: true, wechatH5: true, wechatMiniProgram: true }),
  queryProviderPayment: async () => null,
  createProviderPayment: async (input: { orderNo: string; amountCents: number }) => {
    state.paymentOrder = input.orderNo;
    state.paymentAmount = input.amountCents;
    return { checkoutUrl: 'https://example.invalid/fixture-payment' };
  },
  verifyProviderNotification: async () => ({ provider: 'wechat', eventId: 'fixture-paid-' + state.paymentOrder, providerTransactionId: 'fixture-transaction-' + state.paymentOrder, orderNo: state.paymentOrder,
    paid: true, amountCents: state.paymentAmount, currency: 'CNY', merchantId: 'fixture-merchant', raw: { fixture: true } }),
}));
vi.mock('../src/platform/refund_provider.js', () => ({ assertRefundProvider: () => undefined, runProviderRefund: state.refund }));
vi.mock('../src/routes/video_rooms.js', () => ({ retireCompetitionVideoGeneration: state.retire }));
import { platformCommerceRoutes } from '../src/routes/platform_commerce.js';
import { platformCompetitionRoutes } from '../src/routes/platform_competitions.js';
import { platformRefundRoutes, synchronizePlatformRefund } from '../src/routes/platform_refunds.js';
import { competitionHostOverview, competitionSettlement } from '../src/platform/competition_settlement.js';
import type { PlatformDb } from '../src/platform/db.js';

const app = new Hono().route('/v1/platform', platformCommerceRoutes).route('/v1', platformRefundRoutes).route('/v1', platformCompetitionRoutes);
const databaseUrl = process.env.COMPETITION_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('paid competition refund with real PostgreSQL fulfillment', () => {
  const schema = `competition_refund_${randomUUID().replaceAll('-', '')}`;
  const org = randomUUID(), event = randomUUID(), ticket = randomUUID(), session = randomUUID();
  let admin: ReturnType<typeof postgres>, db: ReturnType<typeof postgres>;
  const migration = (name: string) => readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
  const post = (path: string, body: unknown = {}, key = randomUUID()) => app.request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body),
  });
  const statement = () => competitionSettlement(db as unknown as PlatformDb, event);
  const overview = () => competitionHostOverview(db as unknown as PlatformDb, {
    userId: 1, ownerKey: 'user:1', displayName: 'Organizer', isAdmin: false, viaApiKey: false, wcaId: null,
  });
  beforeAll(async () => {
    if (!['localhost', '127.0.0.1'].includes(new URL(databaseUrl!).hostname)) throw new Error('Loopback PostgreSQL required');
    vi.stubEnv('WECHAT_MCHID', 'fixture-merchant');
    admin = postgres(databaseUrl!, { max: 1, onnotice: () => undefined }); await admin.unsafe(`CREATE SCHEMA "${schema}"`);
    db = postgres(databaseUrl!, { max: 4, connection: { search_path: schema } }); state.db = db;
    await db.unsafe(`CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at=NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users(id BIGINT PRIMARY KEY);
      CREATE TABLE teacher_directory_entries(id BIGINT PRIMARY KEY);`);
    await db.unsafe(migration('0142_teaching_foundation.sql').split('CREATE TABLE student_profiles')[0]);
    for (const name of ['0167_platform_core.sql', '0219_platform_lesson_grants.sql', '0224_online_competitions.sql', '0226_competition_settlement_ledger.sql', '0228_platform_provider_refunds.sql', '0354_competition_draft_setup.sql', '0355_competition_draft_project_fee.sql']) await db.unsafe(migration(name));
    for (const name of ['0229_organizer_applications.sql','0356_competition_unified_workflow.sql','0365_competition_test_mode.sql','0357_competition_double_elimination.sql','0378_competition_completion.sql','0383_competition_supervisor_pool.sql','0414_competition_base_fee.sql']) {
      await db.unsafe(migration(name));
    }
    // Minimal result verification column consumed by the competition summary (0381).
    await db.unsafe('ALTER TABLE platform_event_registrations ADD COLUMN competition_disqualified_at TIMESTAMPTZ');
    await db.unsafe(`INSERT INTO app_users VALUES(1),(2),(3);
      INSERT INTO organizations(id,slug,name,created_by_user_id) VALUES('${org}','refund-test','Refund test',1);
      INSERT INTO organization_members(organization_id,user_id,role,joined_at) VALUES('${org}',1,'owner',NOW()),('${org}',2,'teacher',NOW());
      INSERT INTO platform_events(id,slug,title_zh,title_en,status,starts_at,ends_at,timezone,published_at) VALUES('${event}','refund-test','退款测试','Refund test','published',NOW()+INTERVAL '1 hour',NOW()+INTERVAL '3 hours','Asia/Shanghai',NOW());
      INSERT INTO platform_competitions(event_id,organization_id,registration_opens_at,registration_closes_at,commission_bps,settlement_days,settlement_anchor,refund_template) VALUES('${event}','${org}',NOW()-INTERVAL '1 day',NOW()+INTERVAL '30 minutes',1000,0,'finalized','before_start');
      INSERT INTO platform_event_ticket_types(id,event_id,code,title_zh,title_en,amount_minor,currency,capacity,competition_project,competition_device) VALUES('${ticket}','${event}','333','三阶','3x3',1000,'CNY',1,'333','ordinary');
      INSERT INTO platform_competition_sessions(id,event_id,starts_at,ends_at,capacity,supervisor_user_id) VALUES('${session}','${event}',NOW()+INTERVAL '1 hour',NOW()+INTERVAL '2 hours',1,2);`);
  }, 60_000);
  afterAll(async () => {
    vi.unstubAllEnvs(); await db?.end();
    if (admin) { await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`); await admin.end(); }
  });

  it('preserves entry while pending, reverses once on success, and makes replay harmless', async () => {
    const created = await post('/v1/platform/orders', { clientOrderKey: randomUUID(), items: [{ sellableType: 'event_ticket', eventTicketTypeId: ticket, quantity: 1, device: 'ordinary' }] });
    const order = await created.json(); expect(created.status, JSON.stringify(order)).toBe(201); expect(order.status).toBe('pending_payment');
    const payment = await post(`/v1/platform/orders/${order.id}/payment-attempts`, { provider: 'wechat', clientType: 'pc' });
    expect(payment.status, JSON.stringify(await payment.json())).toBe(201);
    expect(state.paymentAmount).toBe(1000);
    const paid = await post('/v1/platform/payments/wechat/notify'); expect(paid.status, await paid.text()).toBe(200);
    const [registration] = await db.unsafe(`SELECT r.id,r.status,r.competition_video_generation FROM platform_event_registrations r JOIN platform_order_items i ON i.id=r.order_item_id WHERE i.order_id=$1`, [order.id]);
    expect(registration.status).toBe('confirmed');
    expect((await db.unsafe(`SELECT sold_quantity,reserved_quantity FROM platform_event_ticket_types WHERE id=$1`, [ticket]))[0]).toMatchObject({ sold_quantity: 1, reserved_quantity: 0 });
    expect(await statement()).toMatchObject({ organizerAmountMinor: '900', netCollectedMinor: '1000' });
    const paidOverview = { registered: 1, organizerAmountMinor: '900', netCollectedMinor: '1000', refundedMinor: '0' };
    expect(await overview()).toMatchObject({ totals: paidOverview, competitions: [{ id: event, ...paidOverview }] });
    await db.unsafe('UPDATE platform_competitions SET commission_bps=NULL WHERE event_id=$1', [event]);
    expect(await overview()).toMatchObject({ totals: { ...paidOverview, organizerAmountMinor: null } });
    await db.unsafe('UPDATE platform_competitions SET commission_bps=1000 WHERE event_id=$1', [event]);
    // Seed a previously completed external transfer to exercise refund-after-settlement reconciliation.
    const { transfers: _transfers, ...snapshot } = await statement();
    await db.unsafe(`INSERT INTO platform_competition_settlement_ledger(event_id,entry_type,amount_minor,provider_reference_hash,transferred_at,statement_snapshot,actor_user_id,actor_key)
      VALUES($1,'payout',900,'fixture-prior-transfer',NOW(),$2::jsonb,1,'user:1')`, [event, snapshot]);
    const requested = await post(`/v1/platform/orders/${order.id}/refund-requests`, { reasonCode: 'entrant_requested' });
    const refund = await requested.json(); expect(requested.status, JSON.stringify(refund)).toBe(201);
    const listed = await app.request(`/v1/platform/orders/${order.id}/refunds`); expect(listed.status).toBe(200); expect((await listed.json()).items[0].id).toBe(refund.id);
    state.refund.mockResolvedValueOnce({ id: 'fixture-refund', status: 'pending', providerStatus: 'PROCESSING' });
    const approved = await post(`/v1/admin/refunds/${refund.id}/approve`);
    expect(approved.status).toBe(200); expect(await approved.json()).toMatchObject({ status: 'pending', amountMinor: '1000', failureCode: null, providerStatus: 'PROCESSING' });
    expect((await db.unsafe(`SELECT status FROM platform_event_registrations WHERE id=$1`, [registration.id]))[0].status).toBe('confirmed');
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_fulfillment_ledger WHERE entry_type='reversal'`))[0].n).toBe(0);
    expect((await statement()).transfers).toHaveLength(1);

    state.refund.mockResolvedValue({ id: 'fixture-refund', status: 'succeeded', providerStatus: 'SUCCESS' });
    const refreshed = await post(`/v1/admin/refunds/${refund.id}/refresh`);
    expect(refreshed.status).toBe(200);
    const refreshedBody = await refreshed.json();
    expect(refreshedBody).toMatchObject({ status: 'succeeded', failureCode: null });
    const [after] = await db.unsafe(`SELECT status,competition_video_generation FROM platform_event_registrations WHERE id=$1`, [registration.id]);
    expect(after.status).toBe('refunded'); expect(after.competition_video_generation).not.toBe(registration.competition_video_generation);
    expect((await db.unsafe(`SELECT sold_quantity,reserved_quantity FROM platform_event_ticket_types WHERE id=$1`, [ticket]))[0]).toMatchObject({ sold_quantity: 0, reserved_quantity: 0 });
    expect((await db.unsafe(`SELECT status FROM platform_orders WHERE id=$1`, [order.id]))[0].status).toBe('refunded');
    expect((await db.unsafe(`SELECT status FROM platform_payment_attempts WHERE order_id=$1`, [order.id]))[0].status).toBe('refunded');
    expect(await statement()).toMatchObject({ organizerAmountMinor: '0', netCollectedMinor: '0', refundedMinor: '1000', outstandingMinor: '-900', transferStatus: 'reconciliation_required' });
    const refundedOverview = { registered: 0, organizerAmountMinor: '0', netCollectedMinor: '0', refundedMinor: '1000' };
    expect(await overview()).toMatchObject({ totals: refundedOverview, competitions: [{ id: event, ...refundedOverview }] });
    const replay = await post(`/v1/admin/refunds/${refund.id}/refresh`); expect(replay.status).toBe(200); expect((await replay.json()).status).toBe('succeeded');
    expect(state.refund).toHaveBeenCalledTimes(2);
    expect(state.refund.mock.calls[1][0].requestId).toBe(state.refund.mock.calls[0][0].requestId);
    const repeatedPayment = await post('/v1/platform/payments/wechat/notify'); expect(repeatedPayment.status).toBe(200);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n,COALESCE(SUM(delta_quantity),0)::integer total FROM platform_fulfillment_ledger WHERE entry_type='reversal'`))[0]).toMatchObject({ n: 1, total: -1 });
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_competition_settlement_ledger WHERE entry_type='adjustment'`))[0].n).toBe(1);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_audit_events WHERE action='commerce.refund.completed'`))[0].n).toBe(1);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_outbox_events WHERE event_type='platform.order.refunded'`))[0].n).toBe(1);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_fulfillment_ledger WHERE jsonb_typeof(metadata)<>'object'`))[0].n).toBe(0);
    expect((await db.unsafe(`SELECT competition_video_generation FROM platform_event_registrations WHERE id=$1`, [registration.id]))[0].competition_video_generation).toBe(after.competition_video_generation);
  }, 60_000);

  it('expires an unpaid replacement entry, frees its reserved seat, and replays once', async () => {
    const created = await post('/v1/platform/orders', { clientOrderKey: randomUUID(), items: [{ sellableType: 'event_ticket', eventTicketTypeId: ticket, quantity: 1, device: 'ordinary' }] });
    const order = await created.json(); expect(created.status, JSON.stringify(order)).toBe(201);
    expect((await db.unsafe(`SELECT reserved_quantity FROM platform_event_ticket_types WHERE id=$1`, [ticket]))[0].reserved_quantity).toBe(1);
    const { entries } = await (await app.request('/v1/platform/competitions/me/entries')).json();
    expect(entries).toEqual(expect.arrayContaining([expect.objectContaining({
      orderId: order.id, action: 'pay', reservationExpiresAt: expect.any(String),
    })]));
    const entry = entries.find((row: { orderId: string }) => row.orderId === order.id);
    expect(Date.parse(entry.reservationExpiresAt)).toBeGreaterThan(Date.now());
    const payment = await post(`/v1/platform/orders/${order.id}/payment-attempts`, { provider: 'wechat', clientType: 'pc' }); expect(payment.status).toBe(201);
    await db.unsafe(`UPDATE platform_orders SET created_at=NOW()-INTERVAL '31 minutes' WHERE id=$1`, [order.id]);
    await db.unsafe(`UPDATE platform_event_registrations r SET reservation_expires_at=NOW()-INTERVAL '1 minute'
      FROM platform_order_items i WHERE r.order_item_id=i.id AND i.order_id=$1`, [order.id]);
    expect(await (await app.request(`/v1/platform/competitions/${event}`)).json())
      .toMatchObject({ competition: { projects: [{ id: ticket, available: 1 }], sessions: [{ id: session, available: 1 }] } });
    const key = randomUUID();
    const expired = await post('/v1/platform/admin/orders/expire-reservations', { limit: 10 }, key);
    expect(expired.status, await expired.clone().text()).toBe(200); expect(await expired.json()).toMatchObject({ expiredOrders: 1, expiredAttempts: 0 });
    const replay = await post('/v1/platform/admin/orders/expire-reservations', { limit: 10 }, key);
    expect(replay.status).toBe(200); expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    expect((await db.unsafe(`SELECT status FROM platform_orders WHERE id=$1`, [order.id]))[0].status).toBe('cancelled');
    expect((await db.unsafe(`SELECT r.status FROM platform_event_registrations r JOIN platform_order_items i ON i.id=r.order_item_id WHERE i.order_id=$1`, [order.id]))[0].status).toBe('cancelled');
    expect((await db.unsafe(`SELECT status,failure_code FROM platform_payment_attempts WHERE order_id=$1`, [order.id]))[0]).toMatchObject({ status: 'cancelled', failure_code: 'reservation_expired' });
    expect((await db.unsafe(`SELECT sold_quantity,reserved_quantity FROM platform_event_ticket_types WHERE id=$1`, [ticket]))[0]).toMatchObject({ sold_quantity: 0, reserved_quantity: 0 });
    const audits = await db.unsafe(`SELECT metadata FROM platform_audit_events WHERE action='commerce.order.expire_reservations'`);
    expect(audits).toHaveLength(1); expect(audits[0].metadata).toEqual({ expiredOrders: 1, expiredAttempts: 0, limit: 10 });
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_outbox_events WHERE event_type='platform.order.reservation_expired'`))[0].n).toBe(1);
  }, 60_000);
  it('keeps a late provider payment for reconciliation without granting an expired seat', async () => {
    const items = [{ eventTicketTypeId: ticket, quantity: 1, device: 'ordinary' }];
    const created = await post('/v1/platform/orders', { clientOrderKey: randomUUID(), items });
    const order = await created.json();
    expect(created.status).toBe(201);
    expect((await post(`/v1/platform/orders/${order.id}/payment-attempts`, { provider: 'wechat', clientType: 'pc' })).status).toBe(201);
    await db.unsafe(`UPDATE platform_event_registrations r SET reservation_expires_at=NOW()-INTERVAL '1 second'
      FROM platform_order_items i WHERE r.order_item_id=i.id AND i.order_id=$1`, [order.id]);
    const summary = await (await app.request('/v1/platform/competitions')).json();
    expect(summary.competitions[0].projects[0].available).toBe(1);
    expect((await post('/v1/platform/orders/quote', { items })).status).toBe(200);
    for (let n = 0; n < 2; n++) expect((await post('/v1/platform/payments/wechat/notify')).status).toBe(200);
    expect(await db.unsafe('SELECT status FROM platform_orders WHERE id=$1', [order.id])).toMatchObject([{ status: 'cancelled' }]);
    expect(await db.unsafe('SELECT sold_quantity, reserved_quantity FROM platform_event_ticket_types WHERE id=$1', [ticket]))
      .toMatchObject([{ sold_quantity: 0, reserved_quantity: 0 }]);
    expect(await db.unsafe("SELECT id FROM platform_outbox_events WHERE event_type='platform.payment.reconciliation_required'")).toHaveLength(1);
  });

  async function feeCompetition() {
    state.refund.mockReset();
    state.retire.mockClear();
    const id = randomUUID();
    await db.unsafe(`
      INSERT INTO platform_events(id,slug,title_zh,title_en,status,starts_at,ends_at,timezone,published_at)
        VALUES('${id}','fees-${id}','合单退款','Combined registration','published',NOW()+INTERVAL '2 hours',NOW()+INTERVAL '4 hours','Asia/Shanghai',NOW());
      INSERT INTO platform_competitions(event_id,organization_id,registration_opens_at,registration_closes_at,
        commission_bps,settlement_days,settlement_anchor,refund_template,supervision_mode,competition_format,base_fee_minor)
        VALUES('${id}','${org}',NOW()-INTERVAL '1 hour',NOW()+INTERVAL '1 hour',1000,0,'finalized','before_start','self_service','average',605);
      INSERT INTO platform_competition_sessions(event_id,starts_at,ends_at,capacity,session_kind)
        VALUES('${id}',NOW()+INTERVAL '2 hours',NOW()+INTERVAL '4 hours',12,'self_service');`);
    const tickets = await db.unsafe<{ id: string; code: string }[]>(`
      INSERT INTO platform_event_ticket_types(event_id,code,title_zh,title_en,amount_minor,currency,capacity,competition_project,competition_device)
      SELECT $1,project,project,project,price,'CNY',1,project,'ordinary'
      FROM (VALUES ('222',103),('333',207),('444',129),('555',0),('666',0),('777',0)) fees(project,price)
      RETURNING id,code`, [id]);
    const items = (...projects: string[]) => projects.map(project => ({
      eventTicketTypeId: tickets.find(ticket => ticket.code === project)!.id, device: 'ordinary', quantity: 1,
    }));
    const order = async (total: number, ...projects: string[]) => {
      const response = await post('/v1/platform/orders', { items: items(...projects), expectedTotalAmountMinor: total });
      expect(response.status, await response.clone().text()).toBe(201);
      const created = await response.json();
      expect(created).toMatchObject({ totalAmountMinor: total, status: total ? 'pending_payment' : 'fulfilled' });
      return created.id as string;
    };
    const statement = () => competitionSettlement(db as unknown as PlatformDb, id);
    return { id, items, order, statement };
  }

  const paymentAttempt = (id: string, key = randomUUID()) =>
    post(`/v1/platform/orders/${id}/payment-attempts`, { provider: 'wechat', clientType: 'pc' }, key);
  const notify = () => post('/v1/platform/payments/wechat/notify');
  async function pay(id: string, amount: number) {
    const response = await paymentAttempt(id);
    expect(response.status, await response.clone().text()).toBe(201);
    expect(state.paymentAmount).toBe(amount);
    expect((await notify()).status).toBe(200);
  }
  async function requestRefund(id: string, amount: number) {
    const response = await post(`/v1/platform/orders/${id}/refund-requests`, { reasonCode: 'entrant_requested' });
    expect(response.status, await response.clone().text()).toBe(201);
    const refund = await response.json();
    expect(refund).toMatchObject({ orderId: id, amountMinor: String(amount), status: 'requested' });
    return refund.id as string;
  }
  const approve = (id: string) => post(`/v1/admin/refunds/${id}/approve`);
  const refresh = (id: string) => post(`/v1/admin/refunds/${id}/refresh`);
  const seats = (orderId: string) => db.unsafe(`
    SELECT r.id,r.status,r.competition_video_generation AS generation,t.sold_quantity,t.reserved_quantity
    FROM platform_order_items i JOIN platform_event_registrations r ON r.order_item_id=i.id
    JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id WHERE i.order_id=$1 ORDER BY i.line_number`, [orderId]);

  it('collects the base fee once, refunds paid additions first and reverses only unused free additions', async () => {
    const { id, items, order, statement } = await feeCompetition();
    const first = await order(915, '222', '333');
    await pay(first, 915);
    expect((await notify()).status).toBe(200);
    expect(await seats(first)).toMatchObject(Array(2).fill({ status: 'confirmed', sold_quantity: 1, reserved_quantity: 0 }));
    const quote = await post('/v1/platform/orders/quote', { items: items('444', '555') });
    expect(await quote.json()).toMatchObject({ baseFeeMinor: 0, projectFeeMinor: 129, totalAmountMinor: 129 });
    const extra = await order(129, '444', '555');
    await pay(extra, 129);
    const free = await order(0, '666', '777');
    const freeSeats = await seats(free);
    expect(freeSeats).toMatchObject(Array(2).fill({ status: 'confirmed', sold_quantity: 1 }));
    // Per-order rounding gives floor(915/10)+floor(129/10)=103. Per-line or per-event rounding differs.
    expect(await statement()).toMatchObject({ netCollectedMinor: '1044', platformFeeMinor: '103', organizerAmountMinor: '941', refundedMinor: '0' });
    expect((await overview()).competitions.find(row => row.id === id)).toMatchObject({
      registered: 1, netCollectedMinor: '1044', organizerAmountMinor: '941', refundedMinor: '0',
    });

    const baseRefund = await requestRefund(first, 915);
    const extraRefund = await requestRefund(extra, 129);
    expect((await approve(baseRefund)).status).toBe(409);
    expect(state.refund).not.toHaveBeenCalled();
    state.refund.mockResolvedValueOnce({ id: extraRefund, status: 'pending', providerStatus: 'PROCESSING' });
    expect(await (await approve(extraRefund)).json()).toMatchObject({ status: 'pending' });
    expect((await approve(baseRefund)).status).toBe(409);
    expect(state.refund).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ totalMinor: 129, amountMinor: 129 }), true);
    state.refund.mockResolvedValueOnce({ id: extraRefund, status: 'succeeded', providerStatus: 'SUCCESS' });
    expect(await (await refresh(extraRefund)).json()).toMatchObject({ status: 'succeeded' });
    // Even a zero-priced project bundled into the paid order is refunded with that order.
    expect(await seats(extra)).toMatchObject(Array(2).fill({ status: 'refunded', sold_quantity: 0 }));
    expect(await statement()).toMatchObject({ netCollectedMinor: '915', organizerAmountMinor: '824', refundedMinor: '129' });
    const newEntry = { items: items('444') };
    expect((await post('/v1/platform/orders/quote', newEntry)).status).toBe(409);
    state.refund.mockResolvedValueOnce({ id: baseRefund, status: 'pending', providerStatus: 'PROCESSING' });
    expect(await (await approve(baseRefund)).json()).toMatchObject({ status: 'pending' });
    expect((await post('/v1/platform/orders', newEntry)).status).toBe(409);
    expect(await seats(free)).toEqual(freeSeats);
    state.refund.mockResolvedValueOnce({ id: baseRefund, status: 'succeeded', providerStatus: 'SUCCESS' });
    for (let n = 0; n < 2; n++) expect(await (await refresh(baseRefund)).json()).toMatchObject({ status: 'succeeded' });
    expect(state.refund).toHaveBeenCalledTimes(4);
    expect(state.refund).toHaveBeenLastCalledWith(expect.objectContaining({ totalMinor: 915, amountMinor: 915 }), false);
    expect(await seats(first)).toMatchObject(Array(2).fill({ status: 'refunded', sold_quantity: 0 }));
    expect(await seats(free)).toMatchObject(Array(2).fill({ status: 'cancelled', sold_quantity: 0 }));
    for (const seat of freeSeats) expect(state.retire).toHaveBeenCalledWith(seat.id, seat.generation);
    expect(await db.unsafe(`SELECT order_id, COUNT(*)::int AS reversals, SUM(delta_quantity)::int AS quantity
      FROM platform_fulfillment_ledger WHERE order_id=ANY($1::uuid[]) AND entry_type='reversal' GROUP BY order_id`,
    [[first, extra, free]])).toEqual(expect.arrayContaining([first, extra, free].map(order_id => ({ order_id, reversals: 2, quantity: -2 }))));
    expect(await statement()).toMatchObject({ netCollectedMinor: '0', platformFeeMinor: '0', organizerAmountMinor: '0', refundedMinor: '1044' });
    expect((await overview()).competitions.find(row => row.id === id)).toMatchObject({ registered: 0, refundedMinor: '1044' });
    expect(await (await post('/v1/platform/orders/quote', newEntry)).json()).toMatchObject({ baseFeeMinor: 605, totalAmountMinor: 734 });
  });

  it('does not replay a checkout URL or partially fulfill a cart after one reservation expires', async () => {
    const { order, statement } = await feeCompetition();
    const id = await order(915, '222', '333');
    const key = randomUUID();
    const payment = await paymentAttempt(id, key);
    expect(payment.status).toBe(201);
    expect(await (await paymentAttempt(id, key)).json()).toEqual(await payment.json());
    const [, second] = await seats(id);
    await db.unsafe("UPDATE platform_event_registrations SET reservation_expires_at=NOW()-INTERVAL '1 second' WHERE id=$1", [second.id]);
    expect((await paymentAttempt(id, key)).status).toBe(409);
    for (let n = 0; n < 2; n++) expect((await notify()).status).toBe(200);
    expect(await seats(id)).toMatchObject(Array(2).fill({ status: 'cancelled', sold_quantity: 0, reserved_quantity: 0 }));
    expect(await statement()).toMatchObject({ netCollectedMinor: '0', refundedMinor: '0' });
    expect(await db.unsafe("SELECT id FROM platform_fulfillment_ledger WHERE order_id=$1 AND entry_type='grant'", [id])).toHaveLength(0);
  });

  it('blocks base approval for an unpaid add-on, then cancels every reserved line and invalidates the payment attempt', async () => {
    const { order } = await feeCompetition();
    const first = await order(605, '555');
    await pay(first, 605);
    const extra = await order(310, '222', '333');
    const key = randomUUID();
    expect((await paymentAttempt(extra, key)).status).toBe(201);
    const refund = await requestRefund(first, 605);
    expect((await approve(refund)).status).toBe(409);
    expect(state.refund).not.toHaveBeenCalled();
    expect((await post(`/v1/platform/orders/${extra}/cancel`)).status).toBe(200);
    expect((await paymentAttempt(extra, key)).status).toBe(409);
    expect(await seats(extra)).toMatchObject(Array(2).fill({ status: 'cancelled', sold_quantity: 0, reserved_quantity: 0 }));
    state.refund.mockResolvedValueOnce({ id: refund, status: 'succeeded', providerStatus: 'SUCCESS' });
    expect(await (await approve(refund)).json()).toMatchObject({ status: 'succeeded' });
    expect(await seats(first)).toMatchObject([{ status: 'refunded', sold_quantity: 0 }]);
  });

  it('allows before-start refunds for a free add-on seeded into a bye after registration closes', async () => {
    const { id, order } = await feeCompetition();
    // This fixture uses standard cubes across multiple events.
    await db.unsafe(`UPDATE platform_competitions SET competition_format='advancement', supervision_mode='offline',
      offline_venue='{"city":"Shanghai","address":"Venue"}'::jsonb WHERE event_id=$1`, [id]);
    await db.unsafe("UPDATE platform_competition_sessions SET session_kind='offline' WHERE event_id=$1", [id]);
    const first = await order(708, '222');
    await pay(first, 708);
    const free = await order(0, '555');
    const [entry] = await seats(free);
    await db.unsafe(`UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '1 minute',
      brackets_generated_at=NOW() WHERE event_id=$1`, [id]);
    await db.unsafe(`INSERT INTO platform_competition_matches(event_id,ticket_type_id,bracket_side,round_number,
        match_number,best_of,player_a_registration_id,slot_a_resolved,slot_b_resolved,winner_registration_id,status)
      SELECT event_id,ticket_type_id,'winners',1,1,3,id,TRUE,TRUE,id,'bye'
      FROM platform_event_registrations WHERE id=$1`, [entry.id]);
    const refund = await requestRefund(first, 708);
    state.refund.mockResolvedValueOnce({ id: refund, status: 'succeeded', providerStatus: 'SUCCESS' });
    expect(await (await approve(refund)).json()).toMatchObject({ status: 'succeeded' });
    expect(await seats(free)).toMatchObject([{ id: entry.id, status: 'cancelled', sold_quantity: 0 }]);
  });

  it('retries the approved request if the provider missed it and an add-on was used meanwhile', async () => {
    const { order } = await feeCompetition();
    const first = await order(708, '222');
    await pay(first, 708);
    const extra = await order(0, '555');
    const [entry] = await seats(extra);
    const refund = await requestRefund(first, 708);
    state.refund.mockResolvedValueOnce(null);
    expect(await (await approve(refund)).json()).toMatchObject({ status: 'pending', failureCode: 'provider_not_found' });
    await db.unsafe('UPDATE platform_event_registrations SET checked_in_at=NOW() WHERE id=$1', [entry.id]);
    state.refund.mockResolvedValueOnce({ id: refund, status: 'succeeded', providerStatus: 'SUCCESS' });
    const retried = await synchronizePlatformRefund(refund, {
      userId: null, ownerKey: '__refund_reconciler__', displayName: 'Refund reconciliation',
      wcaId: null, isAdmin: false, viaApiKey: false,
    }, true);
    expect(retried).toMatchObject({ status: 'succeeded', failureCode: null });
    expect(state.refund).toHaveBeenLastCalledWith(expect.objectContaining({ requestId: state.refund.mock.calls[0][0].requestId }), true);
    expect(await seats(extra)).toEqual([entry]);
    expect(await db.unsafe(`SELECT id FROM platform_audit_events
      WHERE action='commerce.refund.registration_review' AND resource_id=$1`, [refund])).toHaveLength(1);
  });

  it('keeps a used free add-on intact and blocks approval before contacting the provider', async () => {
    const { order } = await feeCompetition();
    const first = await order(708, '222');
    await pay(first, 708);
    const extra = await order(0, '555');
    const refund = await requestRefund(first, 708);
    const [entry] = await seats(extra);
    await db.unsafe('UPDATE platform_event_registrations SET checked_in_at=NOW() WHERE id=$1', [entry.id]);
    const blocked = await approve(refund);
    expect(blocked.status).toBe(409);
    expect(await blocked.json()).toMatchObject({ error: { message: 'A free additional registration is already in use' } });
    expect(state.refund).not.toHaveBeenCalled();
    expect(await seats(extra)).toEqual([entry]);
  });

  it('preserves an add-on used during provider processing and flags it once for reconciliation', async () => {
    const { order, statement } = await feeCompetition();
    const first = await order(708, '222');
    await pay(first, 708);
    const extra = await order(0, '555', '666');
    const [used, unused] = await seats(extra);
    const refund = await requestRefund(first, 708);
    state.refund.mockResolvedValueOnce({ id: refund, status: 'pending', providerStatus: 'PROCESSING' });
    expect(await (await approve(refund)).json()).toMatchObject({ status: 'pending' });
    // An entrant can check in between provider calls, after approval has committed.
    await db.unsafe('UPDATE platform_event_registrations SET checked_in_at=NOW() WHERE id=$1', [used.id]);
    state.refund.mockResolvedValueOnce({ id: refund, status: 'succeeded', providerStatus: 'SUCCESS' });
    for (let n = 0; n < 2; n++) expect(await (await refresh(refund)).json()).toMatchObject({ status: 'succeeded' });
    expect(state.refund).toHaveBeenCalledTimes(2);
    expect(state.refund).toHaveBeenLastCalledWith(expect.objectContaining({ amountMinor: 708 }), false);
    expect(await seats(extra)).toMatchObject([used, { id: unused.id, status: 'cancelled', sold_quantity: 0 }]);
    expect(state.retire).toHaveBeenCalledExactlyOnceWith(unused.id, unused.generation);
    expect(await statement()).toMatchObject({ netCollectedMinor: '0', refundedMinor: '708' });
    expect(await db.unsafe(`SELECT payload FROM platform_outbox_events
      WHERE event_type='platform.payment.reconciliation_required' AND aggregate_id=$1`, [first]))
      .toMatchObject([{ payload: { refundId: refund, registrationIds: [used.id], reasonCode: 'registration_used_during_refund' } }]);
  });
});
