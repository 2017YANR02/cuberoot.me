import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { Hono } from 'hono';
import { afterAll,beforeAll,describe,expect,it,vi } from 'vitest';
const state=vi.hoisted(()=>({db:null as unknown,userId:1,create:vi.fn(),notify:vi.fn(),query:vi.fn()}));
vi.mock('../src/db/connection.js',()=>({get sql(){return state.db;}}));
vi.mock('../src/platform/auth.js',()=>({requirePlatformActor:async()=>({userId:state.userId,ownerKey:`user:${state.userId}`,displayName:'Fixture',isAdmin:false,viaApiKey:false,wcaId:null}),requirePlatformAdmin:async()=>({userId:1,ownerKey:'user:1',displayName:'Fixture',isAdmin:true,viaApiKey:false,wcaId:null})}));
vi.mock('../src/platform/payment.js',async(importOriginal)=>({
 ...await importOriginal<typeof import('../src/platform/payment.js')>(),
 createProviderPayment:state.create,verifyProviderNotification:state.notify,queryProviderPayment:state.query,
 orderPaymentChannels:(currency:string)=>({alipay:currency==='CNY',wechatNative:currency==='CNY',wechatH5:currency==='CNY',wechatMiniProgram:false}),
}));
import {platformCommerceRoutes} from '../src/routes/platform_commerce.js';
import {platformContentRoutes} from '../src/routes/platform_content.js';
import {platformLearningRoutes} from '../src/routes/platform_learning.js';
const app=new Hono().route('/v1/platform',platformCommerceRoutes).route('/v1/platform',platformLearningRoutes).route('/v1',platformContentRoutes);
const url=process.env.PLATFORM_COMMERCE_TEST_DATABASE_URL;
describe.skipIf(!url)('commerce completion against PostgreSQL',()=>{
 const schema=`commerce_${randomUUID().replaceAll('-','')}`;let admin:ReturnType<typeof postgres>,db:ReturnType<typeof postgres>,productId:string,variantId:string;
 const migration=(name:string)=>readFileSync(new URL(`../migrations/${name}`,import.meta.url),'utf8');
 beforeAll(async()=>{if(!['localhost','127.0.0.1'].includes(new URL(url!).hostname))throw new Error('Loopback required');admin=postgres(url!,{max:1,onnotice:()=>{}});await admin.unsafe(`CREATE SCHEMA "${schema}"`);db=postgres(url!,{max:4,connection:{search_path:schema},onnotice:()=>{}});state.db=db;
 await db.unsafe(`CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at=NOW(); RETURN NEW; END $$;CREATE TABLE app_users(id BIGINT PRIMARY KEY);CREATE TABLE teacher_directory_entries(id BIGINT PRIMARY KEY);`);
 await db.unsafe(migration('0142_teaching_foundation.sql').split('CREATE TABLE student_profiles')[0]);for(const file of ['0167_platform_core.sql','0183_platform_physical_bundle_codes.sql','0219_platform_lesson_grants.sql','0224_online_competitions.sql','0228_platform_provider_refunds.sql','0260_platform_commerce_completion.sql','0296_wechat_instructor_payouts.sql','0349_platform_content_reviews.sql','0365_competition_test_mode.sql','0401_platform_course_visibility.sql','0414_competition_base_fee.sql'])await db.unsafe(migration(file));await db.unsafe('INSERT INTO app_users VALUES(1)');},60000);
 afterAll(async()=>{vi.unstubAllEnvs();await db?.end();if(admin){await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`);await admin.end();}});
 const write=(path:string,body:unknown,method='POST')=>app.request(path,{method,headers:{'Content-Type':'application/json','Idempotency-Key':randomUUID()},body:JSON.stringify(body)});
 async function pendingOrderPayment(items: unknown[], couponCode?: string) {
  const response = await write('/v1/platform/orders', { items, couponCode });
  const order = await response.json(); expect(response.status, JSON.stringify(order)).toBe(201);
  const payment = await write(`/v1/platform/orders/${order.id}/payment-attempts`, { provider: 'wechat', clientType: 'pc' });
  expect(payment.status, await payment.clone().text()).toBe(201);
  const input = state.create.mock.calls.at(-1)![0];
  return { order, event: { provider: 'wechat', eventId: randomUUID(), providerTransactionId: randomUUID(), orderNo: input.orderNo,
   paid: true, amountCents: order.totalAmountMinor, currency: 'CNY', merchantId: 'fixture-merchant', raw: { fixture: true } } };
 }
 async function advisoryGate(key: string) {
  let release!: () => void, ready!: (pid: number) => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const locked = new Promise<number>(resolve => { ready = resolve; });
  const closed = db.begin(async tx => {
   await tx.unsafe('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [key]);
   ready(Number((await tx.unsafe('SELECT pg_backend_pid() pid'))[0].pid));
   await gate;
  });
  return { pid: await locked, release, closed };
 }
 async function waitForAdvisoryWaiters(pid: number, count: number): Promise<number[]> {
  let waiters: number[] = [];
  await vi.waitFor(async () => {
   const rows = await admin.unsafe(`SELECT waiting.pid FROM pg_locks waiting JOIN pg_locks held
     ON held.locktype=waiting.locktype AND held.database=waiting.database AND held.classid=waiting.classid
     AND held.objid=waiting.objid AND held.objsubid=waiting.objsubid
     WHERE held.pid=$1 AND held.granted AND NOT waiting.granted AND waiting.locktype='advisory'`, [pid]);
   waiters = rows.map(row => Number(row.pid)); expect(waiters).toHaveLength(count);
  }, { timeout: 3000, interval: 10 });
  return waiters;
 }
 async function shiftMembershipTimeline(membershipId: string, interval: string) {
  // Fixture clock control: move existing immutable intervals, preserving their status.
  await db.begin(async tx => {
   await tx.unsafe('ALTER TABLE platform_membership_ledger DISABLE TRIGGER USER');
   await tx.unsafe('UPDATE platform_membership_ledger SET valid_from=valid_from+$2::interval,valid_until=valid_until+$2::interval WHERE membership_id=$1', [membershipId, interval]);
   await tx.unsafe('ALTER TABLE platform_membership_ledger ENABLE TRIGGER USER');
   await tx.unsafe('UPDATE platform_memberships SET valid_from=valid_from+$2::interval,valid_until=valid_until+$2::interval WHERE id=$1', [membershipId, interval]);
  });
 }
 async function membershipIsActive(membershipId: string) {
  const response = await app.request('/v1/platform/me/memberships');
  const body = await response.json(); expect(response.status, JSON.stringify(body)).toBe(200);
  return body.items.find((item: { id: string }) => item.id === membershipId)?.isActive;
 }
 it('filters before pagination and preserves presentation',async()=>{for(const [slug,title,category] of [['alpha-cube','Alpha cube','cubes'],['beta-cube','Beta cube','cubes'],['alpha-book','Alpha book','books']]){const response=await write('/v1/platform/admin/products',{slug,productType:'digital',status:'active',titleZh:title,titleEn:title,category,memberOnly:slug==='alpha-cube',presentation:{brand:'Fixture'},variants:[{sku:slug.toUpperCase(),titleZh:'Standard',titleEn:'Standard',amountMinor:1200,memberAmountMinor:900,currency:'CNY',inventoryOnHand:3,status:'active'}]});const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(201);if(slug==='alpha-cube')productId=body.product.id;}
 const list=await(await app.request('/v1/platform/products?q=Alpha&category=cubes&pageSize=1')).json();expect(list.total).toBe(1);expect(list.products).toHaveLength(1);expect(list.products[0]).toMatchObject({id:productId,memberOnly:true});const page=await(await app.request('/v1/platform/products?category=cubes&pageSize=1&page=2')).json();expect(page.total).toBe(2);expect(page.products).toHaveLength(1);const detail=await(await app.request(`/v1/platform/products/${productId}`)).json();variantId=detail.product.variants[0].id;expect(detail.product.presentation.brand).toBe('Fixture');expect(detail.product.related).toHaveLength(1);});
 it('shares member/coupon pricing without quote side effects',async()=>{const payload={items:[{productVariantId:variantId,quantity:2}],couponCode:'FIXTURE'};expect((await write('/v1/platform/orders/quote',payload)).status).toBe(400);
 const plans=await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_zh,name_en,status,period_unit,period_count,amount_minor,currency) VALUES('fixture','会员','Member','active','month',1,100,'CNY') RETURNING id`);await db.unsafe(`INSERT INTO platform_memberships(user_id,plan_id,status,valid_from,valid_until) VALUES(1,$1,'active',NOW()-INTERVAL '1 day',NOW()+INTERVAL '1 month')`,[plans[0].id]);const coupon=await write('/v1/platform/admin/coupons',{code:'FIXTURE',status:'active',discountType:'percent',discountBps:1250,perUserLimit:1,eligibility:{memberOnly:true,productIds:[productId]}});expect(coupon.status,JSON.stringify(await coupon.json())).toBe(201);
 const quote=await write('/v1/platform/orders/quote',payload);expect(quote.status,JSON.stringify(await quote.clone().json())).toBe(200);expect(await quote.json()).toMatchObject({member:true,subtotalAmountMinor:1800,discountAmountMinor:225,totalAmountMinor:1575});expect((await db.unsafe('SELECT COUNT(*)::int n FROM platform_orders'))[0].n).toBe(0);expect((await db.unsafe('SELECT inventory_reserved FROM platform_product_variants WHERE id=$1',[variantId]))[0].inventory_reserved).toBe(0);
 const response=await write('/v1/platform/orders',payload);const order=await response.json();expect(response.status,JSON.stringify(order)).toBe(201);expect((await db.unsafe('SELECT total_amount_minor::int amount FROM platform_orders WHERE id=$1',[order.id]))[0].amount).toBe(1575);expect((await db.unsafe('SELECT inventory_reserved FROM platform_product_variants WHERE id=$1',[variantId]))[0].inventory_reserved).toBe(2);expect((await write('/v1/platform/orders/quote',payload)).status).toBe(409);});
 it('reads business aggregates and exact collection totals',async()=>{for(const path of ['/v1/platform/orders','/v1/platform/admin/orders','/v1/platform/admin/coupons','/v1/platform/admin/instructor-payouts','/v1/platform/admin/reconciliation','/v1/platform/admin/logs']){const response=await app.request(`${path}?q=FIXTURE`);expect(response.status,path).toBe(200);expect(typeof(await response.json()).total).toBe('number');}const response=await app.request('/v1/platform/admin/analytics');const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(200);expect(body.item.summary.orders).toBe(1);expect(body.item.summary.paidOrders).toBe(0);});
 it('enforces ticket sales dates and preserves venue/program',async()=>{const response=await write('/v1/platform/admin/events',{slug:'fixture-event',titleZh:'活动',titleEn:'Fixture event',status:'published',startsAt:'2099-01-02T01:00:00Z',endsAt:'2099-01-02T03:00:00Z',timezone:'Asia/Shanghai',category:'training',program:['三阶'],venue:{city:'杭州',name:'Training room'},tickets:[{code:'ticket',titleZh:'入场票',titleEn:'Admission',amountMinor:2000,currency:'CNY',capacity:10,salesStartAt:'2099-01-01T00:00:00Z',salesEndAt:'2099-01-02T00:00:00Z',status:'active'}]});const result=await response.json();expect(response.status,JSON.stringify(result)).toBe(201);const detail=await(await app.request(`/v1/platform/events/${result.event.id}`)).json();expect(detail.event.venue.city).toBe('杭州');expect(detail.event.program).toEqual(['三阶']);expect(detail.event.tickets[0].available).toBe(10);expect((await write('/v1/platform/orders/quote',{items:[{eventTicketTypeId:detail.event.tickets[0].id,quantity:1}]})).status).toBe(404);const search=await(await app.request('/v1/platform/search?q=Alpha&pageSize=1&page=2')).json();expect(search.total).toBe(2);expect(search.results).toHaveLength(1);});
 it('round-trips Markdown and related news',async()=>{for(const slug of ['news-one','news-two']){const response=await write('/v1/platform/admin/news',{slug,titleZh:slug,titleEn:slug,status:'published',category:'teaching',excerptZh:'摘要',excerptEn:'Summary',bodyZh:{markdown:'# 标题'},bodyEn:{markdown:'# Heading'}});expect(response.status,JSON.stringify(await response.json())).toBe(201);}const response=await app.request('/v1/platform/news/news-one');const body=await response.json();expect(response.status).toBe(200);expect(body.article.excerptZh).toBe('摘要');expect(body.article.related).toHaveLength(1);expect(body.article.bodyEn.markdown).toBe('# Heading');const edited=await app.request(`/v1/platform/admin/news/${body.article.id}`,{method:'PATCH',headers:{'Content-Type':'application/json','Idempotency-Key':randomUUID()},body:JSON.stringify({excerptZh:'',bodyEn:{markdown:'Updated **body**'}})});expect(edited.status,JSON.stringify(await edited.json())).toBe(200);const saved=await(await app.request('/v1/platform/news/news-one')).json();expect(saved.article.excerptZh).toBe('');expect(saved.article.bodyEn.markdown).toBe('Updated **body**');});
 // Exercise real order/reservation/settlement SQL; only payment-network I/O is simulated.
 async function paymentFixture(provider: 'wechat' | 'alipay' = 'wechat', clientType: 'pc' | 'wap' = 'pc') {
  vi.stubEnv('WECHAT_MCHID', 'fixture-merchant');
  vi.stubEnv('ALIPAY_APP_ID', 'fixture-alipay');
  vi.stubEnv('PLATFORM_DATA_ENCRYPTION_KEY_V1', Buffer.alloc(32, 7).toString('base64'));
  state.userId = 1;
  state.query.mockReset().mockResolvedValue(null);
  state.create.mockReset().mockResolvedValue({ qrCodeDataUrl: 'data:image/png;base64,fixture' });
  const slug = `merch-${randomUUID()}`;
  const productResponse = await write('/v1/platform/admin/products', {
   slug, productType: 'physical', status: 'active', titleZh: '测试周边', titleEn: 'Fixture merchandise', category: 'lifestyle',
   variants: [{ sku: slug.toUpperCase(), titleZh: '标准', titleEn: 'Standard', amountMinor: 2900, currency: 'CNY', inventoryOnHand: 3, status: 'active' }],
  });
  const product = await productResponse.json(); expect(productResponse.status, JSON.stringify(product)).toBe(201);
  const detail = await (await app.request(`/v1/platform/products/${product.product.id}`)).json();
  const variant = detail.product.variants[0].id;
  const address = await (await write('/v1/platform/me/shipping-addresses', {
   recipientName: 'Fixture', phone: '13800000000', countryCode: 'CN', city: 'Fixture city', addressLine1: 'Fixture address',
  })).json();
  const created = await write('/v1/platform/orders', { shippingAddressId: address.id, items: [{ productVariantId: variant, quantity: 2 }], totalAmountMinor: 1 });
  const order = await created.json(); expect(created.status, JSON.stringify(order)).toBe(201);
  expect(order.totalAmountMinor).toBe(5800);
  const response = await write(`/v1/platform/orders/${order.id}/payment-attempts`, { provider, clientType, lang: 'zh' });
  const attempt = await response.json(); expect(response.status, JSON.stringify(attempt)).toBe(201);
  const input = state.create.mock.calls[0][0];
  expect(input).toMatchObject({ provider, clientType, amountCents: 5800, currency: 'CNY', lang: 'zh' });
  const event = { provider, eventId: randomUUID(), providerTransactionId: randomUUID(), orderNo: input.orderNo,
   paid: true, amountCents: 5800, currency: 'CNY', merchantId: provider === 'wechat' ? 'fixture-merchant' : 'fixture-alipay', raw: { fixture: true } };
  state.notify.mockReset().mockResolvedValue(event);
  const inventory = async () => (await db.unsafe('SELECT inventory_on_hand,inventory_reserved FROM platform_product_variants WHERE id=$1', [variant]))[0];
  const notify = () => write(`/v1/platform/payments/${provider}/notify`, {});
  return { order, attempt, variant, event, inventory, notify };
 }
 async function makeQueryDue(attemptId: string) {
  // Fixture clock control only: production updates use the normal timestamp trigger.
  await db.unsafe('ALTER TABLE platform_payment_attempts DISABLE TRIGGER USER');
  try { await db.unsafe("UPDATE platform_payment_attempts SET updated_at=NOW()-INTERVAL '20 seconds' WHERE id=$1", [attemptId]); }
  finally { await db.unsafe('ALTER TABLE platform_payment_attempts ENABLE TRIGGER USER'); }
 }
 it.each(['wechat', 'alipay'] as const)('resumes %s and settles concurrent callback replays exactly once', async provider => {
  const f = await paymentFixture(provider);
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 3, inventory_reserved: 2 });
  const read = await app.request(`/v1/platform/orders/${f.order.id}`);
  expect(await read.json()).toMatchObject({ activePayment: { id: f.attempt.id, provider, clientType: 'pc', qrCodeDataUrl: 'data:image/png;base64,fixture' } });
  const resumed = await write(`/v1/platform/orders/${f.order.id}/payment-attempts`, { provider, clientType: 'pc', lang: 'zh' });
  expect(resumed.status).toBe(200); expect(await resumed.json()).toMatchObject({ id: f.attempt.id });
  expect(state.create.mock.calls[1][0].orderNo).toBe(f.event.orderNo);
  expect((await write(`/v1/platform/orders/${f.order.id}/payment-attempts`, { provider: provider === 'wechat' ? 'alipay' : 'wechat', clientType: 'pc' })).status).toBe(409);
  const notices = await Promise.all([f.notify(), f.notify()]);
  expect(notices.map(r => r.status)).toEqual([200, 200]);
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 1, inventory_reserved: 0 });
  const paid = await (await app.request(`/v1/platform/orders/${f.order.id}`)).json();
  expect(paid.status).toBe('paid'); expect(paid.activePayment).toBeNull();
  expect((await db.unsafe("SELECT COUNT(*)::int n FROM platform_inventory_ledger WHERE product_variant_id=$1 AND entry_type='sell'", [f.variant]))[0].n).toBe(1);
 });
 it('rejects amount, currency, merchant and order mismatches without changing stock', async () => {
  const f = await paymentFixture();
  for (const mismatch of [{ amountCents: 1 }, { currency: 'USD' }, { merchantId: 'another-merchant' }, { orderNo: 'another-order' }]) {
   state.notify.mockResolvedValue({ ...f.event, ...mismatch });
   expect((await f.notify()).status).toBe(403);
  }
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 3, inventory_reserved: 2 });
  expect((await (await app.request(`/v1/platform/orders/${f.order.id}`)).json()).status).toBe('pending_payment');
 });
 it('recovers a missed notification only through an authenticated provider query', async () => {
  const f = await paymentFixture();
  await makeQueryDue(f.attempt.id);
  state.userId = 2;
  expect((await app.request(`/v1/platform/orders/${f.order.id}`)).status).toBe(404);
  expect(state.query).not.toHaveBeenCalled(); state.userId = 1;
  state.query.mockRejectedValueOnce(new Error('Fixture provider unavailable'));
  expect((await (await app.request(`/v1/platform/orders/${f.order.id}`)).json()).status).toBe('pending_payment');
  await makeQueryDue(f.attempt.id);
  state.query.mockResolvedValue({ ...f.event, eventId: `query:${f.event.providerTransactionId}` });
  const recovered = await (await app.request(`/v1/platform/orders/${f.order.id}`)).json();
  expect(recovered.status).toBe('paid');
  expect(state.query).toHaveBeenLastCalledWith('wechat', f.event.orderNo);
  expect((await f.notify()).status).toBe(200);
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 1, inventory_reserved: 0 });
 });
 it('refreshes H5 URLs on the same payment and rejects WeChat embedded H5', async () => {
  const f = await paymentFixture('wechat', 'wap');
  state.create.mockResolvedValue({ checkoutUrl: 'https://example.invalid/refreshed-h5' });
  const resumed = await write(`/v1/platform/orders/${f.order.id}/payment-attempts`, { provider: 'wechat', clientType: 'wap' });
  expect(await resumed.json()).toMatchObject({ id: f.attempt.id, checkoutUrl: 'https://example.invalid/refreshed-h5' });
  expect(state.create.mock.calls[1][0].orderNo).toBe(f.event.orderNo);
  const blocked = await app.request(`/v1/platform/orders/${f.order.id}/payment-attempts`, { method: 'POST',
   headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), 'User-Agent': 'iPhone MicroMessenger/8.0' },
   body: JSON.stringify({ provider: 'wechat', clientType: 'wap' }) });
  expect(blocked.status).toBe(400); expect(state.create).toHaveBeenCalledTimes(2);
 });
 it('records a late payment for reconciliation without selling released stock', async () => {
  const f = await paymentFixture();
  expect((await write(`/v1/platform/orders/${f.order.id}/cancel`, {})).status).toBe(200);
  expect((await f.notify()).status).toBe(200);
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 3, inventory_reserved: 0 });
  expect((await (await app.request(`/v1/platform/orders/${f.order.id}`)).json()).status).toBe('cancelled');
  expect((await db.unsafe('SELECT rejection_code FROM platform_provider_events WHERE payment_attempt_id=$1', [f.attempt.id]))[0].rejection_code).toBe('late_payment_after_order_closed');
 });
 it('keeps an unpaid provider notification pending until the transaction is settled', async () => {
  const f = await paymentFixture('alipay');
  state.notify.mockResolvedValue({ ...f.event, paid: false, closed: false });
  expect((await f.notify()).status).toBe(200);
  expect((await db.unsafe('SELECT status FROM platform_payment_attempts WHERE id=$1', [f.attempt.id]))[0].status).toBe('pending');
  state.notify.mockResolvedValue(f.event); expect((await f.notify()).status).toBe(200);
  expect(await f.inventory()).toMatchObject({ inventory_on_hand: 1, inventory_reserved: 0 });
 });

 it('resumes a single course order across tabs and blocks unavailable or changed checkout before reserving a coupon', async () => {
  state.userId = 1;
  const courseId = randomUUID(), lessonId = randomUUID();
  await db.begin(async tx => {
   await tx`INSERT INTO app_users(id) VALUES(5011) ON CONFLICT DO NOTHING`;
   await tx`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(5011,'Author')`;
   await tx`INSERT INTO platform_courses(id,slug,status,current_revision,base_amount_minor,currency,published_at)
     VALUES(${courseId},${'checkout-'+courseId},'published',1,1000,'USD',NOW())`;
   await tx`INSERT INTO platform_course_revisions(course_id,revision,title_zh,title_en,status,content_hash,published_at)
     VALUES(${courseId},1,'课程','Course','published',decode(repeat('ab',32),'hex'),NOW())`;
   await tx`INSERT INTO platform_course_owners(course_id,instructor_id,role) SELECT ${courseId},id,'owner' FROM platform_instructors WHERE user_id=5011`;
   await tx`INSERT INTO platform_lessons(id,course_id,slug,ordinal,status,current_revision)
     VALUES(${lessonId},${courseId},'first',1,'published',1)`;
   await tx`INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,status,content_hash,published_at)
     VALUES(${lessonId},1,'First','published',decode(repeat('cd',32),'hex'),NOW())`;
  });
  const orders = '/v1/platform/orders';
  const payload = { items: [{courseId}], couponCode:'COURSE50', expectedTotalAmountMinor:500, expectedCurrency:'CNY' };
  const quote = async () => (await write(orders+'/quote',payload)).json();
  expect((await write('/v1/platform/admin/coupons', { code:'COURSE50', status:'active', discountType:'percent', discountBps:5000, perUserLimit:1 })).status).toBe(201);
  expect(await quote()).toMatchObject({ paymentChannels:{ alipay:false, wechatNative:false }, pendingOrder:null });
  expect((await write(orders,payload)).status).toBe(409);
  expect((await write(orders,{ ...payload, expectedCurrency:'USD' })).status).toBe(503);
  const [plan] = await db`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES('checkout-usd','Checkout','active','month',1,100,'USD') RETURNING id`;
  expect((await write(orders,{items:[{membershipPlanId:plan.id},{courseId}]})).status).toBe(503);
  await db`UPDATE platform_courses SET currency='CNY' WHERE id=${courseId}`;
  await db`UPDATE platform_membership_plans SET currency='CNY' WHERE id=${plan.id}`;
  const mixed = await (await write(orders,{items:[{membershipPlanId:plan.id},{courseId}]})).json();
  expect(mixed.status).toBe('pending_payment');
  await db`UPDATE platform_orders SET created_at=NOW()-INTERVAL '31 minutes' WHERE id=${mixed.id}`;
  await db.begin(async tx => {
   await tx`SELECT id FROM platform_orders WHERE id=${mixed.id} FOR UPDATE`;
   expect((await write(orders,payload)).status).toBe(409);
  });
  expect((await write(orders,{ ...payload, expectedTotalAmountMinor:499 })).status).toBe(409);
  const responses = await Promise.all([write(orders,payload), write(orders,payload)]);
  expect(responses.map(response => response.status).sort()).toEqual([201,409]);
  expect(await db`SELECT status FROM platform_orders WHERE id=${mixed.id}`).toMatchObject([{status:'pending_payment'}]);
  expect(await db`SELECT id FROM platform_fulfillment_ledger WHERE order_id=${mixed.id} AND entry_type='release'`).toHaveLength(0);
  const order = await responses.find(response => response.status===201)!.json();
  expect(await responses.find(response => response.status===409)!.json()).toMatchObject({
   error:{ message:'A pending order already exists for this course', details:{ pendingOrder:{ id:order.id } } },
  });
  expect(await quote()).toMatchObject({ paymentChannels:{ alipay:true }, pendingOrder:{ id:order.id, currency:'CNY', totalAmountMinor:500 } });
  const detail = await (await app.request(orders+'/'+order.id)).json();
  expect(Date.parse(detail.paymentExpiresAt)-Date.parse(detail.createdAt)).toBe(30*60*1000);
  const list = await (await app.request(orders+'?q='+order.orderNumber)).json();
  expect(list.items).toMatchObject([{ id:order.id, courseTitleZh:'课程', courseTitleEn:'Course', paymentExpiresAt:detail.paymentExpiresAt }]);
  expect(detail).toMatchObject({paymentAttempted:false, paymentReviewRequired:false});
  state.userId = 5011;
  expect(await quote()).toMatchObject({ pendingOrder:null });
  state.userId = 1;
  await db`UPDATE platform_orders SET created_at=NOW()-INTERVAL '31 minutes' WHERE id=${order.id}`;
  expect(await quote()).toMatchObject({ pendingOrder:null, totalAmountMinor:500 });
  await db.begin(async tx => {
   const [original] = await tx`SELECT status FROM platform_orders WHERE id=${order.id} FOR UPDATE`;
   expect(original.status).toBe('pending_payment');
   // Simulate a notification already settling when this tab starts another checkout.
   expect((await write(orders,payload)).status).toBe(409);
  });
  const replacement = await (await write(orders,payload)).json();
  expect(replacement.status).toBe('pending_payment');
  expect(await (await app.request(orders+'/'+order.id)).json()).toMatchObject({ status:'cancelled' });
  expect((await write(orders+'/'+replacement.id+'/cancel',{})).status).toBe(200);
  expect(await quote()).toMatchObject({ pendingOrder:null, totalAmountMinor:500 });
  expect((await write(orders,{items:[{courseId},{courseId:courseId.toUpperCase()}]})).status).toBe(400);

  // The first order can settle while the second order is still awaiting the provider.
  await db`INSERT INTO app_users(id) VALUES(5012),(5013),(5014)`;
  state.userId = 5012;
  vi.stubEnv('WECHAT_MCHID','fixture-merchant');
  state.create.mockReset().mockResolvedValue({qrCodeDataUrl:'data:image/png;base64,fixture'});
  const first = await pendingOrderPayment(payload.items);
  expect((await write(orders+'/'+first.order.id+'/cancel',{})).status).toBe(200);
  const second = await (await write(orders,payload)).json();
  const pay = (key:string, id = second.id) => app.request(orders+'/'+id+'/payment-attempts', {
   method:'POST', headers:{'Content-Type':'application/json','Idempotency-Key':key},
   body:JSON.stringify({provider:'wechat',clientType:'pc'}),
  });
  const paymentKey = randomUUID();
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  state.create.mockImplementationOnce(async () => {
   await delayed;
   return {qrCodeDataUrl:'data:image/png;base64,second'};
  });
  const opening = pay(paymentKey);
  state.notify.mockResolvedValue(first.event);
  try {
   await vi.waitFor(() => expect(state.create).toHaveBeenCalledTimes(2));
   expect((await write('/v1/platform/payments/wechat/notify',{})).status).toBe(200);
  } finally { release(); }
  const blockedAttempt = await opening;
  expect(blockedAttempt.status).toBe(409);
  expect(await blockedAttempt.json()).toEqual({error:{code:'CONFLICT',message:'Course payment requires review'}});
  for (const id of [first.order.id, second.id]) {
   expect(await (await app.request(orders+'/'+id)).json()).toMatchObject({
    paymentReviewRequired:true, paymentAttempted:true, activePayment:null,
   });
  }
  for (const path of [orders, orders+'/quote']) {
   const blocked = await write(path,payload);
   expect(blocked.status).toBe(409);
   expect(await blocked.json()).toMatchObject({error:{message:'Course payment requires review', details:{orderId:first.order.id}}});
  }
  expect((await pay(paymentKey)).status).toBe(409);
  expect((await pay(randomUUID())).status).toBe(409);
  expect(state.create).toHaveBeenCalledTimes(2);
  // Reconstruct two pre-existing orders for the same buyer. Normal settlement
  // on one must invalidate the other, including its cached payment attempt.
  state.userId = 5013;
  const legacy = await pendingOrderPayment(payload.items);
  state.userId = 5014;
  const other = await (await write(orders,payload)).json();
  await db`UPDATE platform_orders SET buyer_user_id=5013 WHERE id=${other.id}`;
  state.userId = 5013;
  const legacyKey = randomUUID();
  expect((await pay(legacyKey,other.id)).status).toBe(201);
  state.notify.mockResolvedValue(legacy.event);
  expect((await write('/v1/platform/payments/wechat/notify',{})).status).toBe(200);
  expect(await (await app.request(orders+'/'+other.id)).json()).toMatchObject({
   courseAlreadyPurchased:true, paymentReviewRequired:false, activePayment:null,
  });
  for (const key of [legacyKey, randomUUID()]) {
   expect(await (await pay(key,other.id)).json()).toMatchObject({error:{message:'Course already purchased'}});
  }
  state.userId = 1;
  await db`UPDATE platform_courses SET currency='USD', base_amount_minor=0 WHERE id=${courseId}`;
  const free = {items:payload.items, expectedTotalAmountMinor:0, expectedCurrency:'USD'};
  const granted = await (await write(orders,free)).json();
  expect(granted.status).toBe('fulfilled');
  expect(await (await app.request(orders+'/'+granted.id)).json()).toMatchObject({ items:[{learningLessonId:lessonId}] });
  expect(await (await write(orders,free)).json()).toMatchObject({error:{message:'Course already purchased'}});
 });

 it.each(['published', 'unlisted'])('enforces %s course enrollment mode before quoting or granting access', async status => {
  state.userId = 1;
  await db`INSERT INTO app_users(id) VALUES(5000) ON CONFLICT DO NOTHING`;
  await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(5000,'Publisher') ON CONFLICT DO NOTHING`;
  for (const mode of ['invite', 'admin_grant', 'free', 'purchase']) {
   const courseId = randomUUID();
   await db.begin(async tx => {
    await tx.unsafe(`INSERT INTO platform_courses(id,slug,status,current_revision,enrollment_mode,base_amount_minor,currency,published_at)
      VALUES($1,$2,$3,1,$4,0,'CNY',NOW())`, [courseId, `mode-${mode}-${courseId}`, status, mode]);
    await tx.unsafe(`INSERT INTO platform_course_revisions(course_id,revision,title_zh,title_en,status,content_hash,published_at)
      VALUES($1,1,'课程','Course','published',decode(repeat('ab',32),'hex'),NOW())`, [courseId]);
    await tx`INSERT INTO platform_course_owners(course_id,instructor_id,role) SELECT ${courseId}, id,'owner' FROM platform_instructors WHERE user_id=5000`;
   });
   const payload = { items: [{ courseId }] };
   if (mode === 'purchase') {
    await db`UPDATE platform_courses SET base_amount_minor=1000 WHERE id=${courseId}`;
    expect((await write('/v1/platform/orders/quote', payload)).status).toBe(404);
    expect((await write('/v1/platform/orders', payload)).status).toBe(404);
    await db`UPDATE platform_courses SET base_amount_minor=0 WHERE id=${courseId}`;
   }
   const quote = await write('/v1/platform/orders/quote', payload);
   const order = await write('/v1/platform/orders', payload);
   if (mode === 'purchase') {
    expect(quote.status, JSON.stringify(await quote.json())).toBe(200);
    expect(order.status, JSON.stringify(await order.json())).toBe(201);
    expect((await db.unsafe('SELECT status FROM platform_course_entitlements WHERE user_id=1 AND course_id=$1', [courseId]))[0].status).toBe('active');
    await db`UPDATE platform_course_owners SET status='inactive' WHERE course_id=${courseId}`;
    expect((await write('/v1/platform/orders/quote', payload)).status).toBe(404);
    expect((await write('/v1/platform/orders', payload)).status).toBe(404);
   } else {
    expect(quote.status, `${mode}: ${JSON.stringify(await quote.json())}`).toBe(404);
    expect(order.status, `${mode}: ${JSON.stringify(await order.json())}`).toBe(404);
    expect(await db.unsafe('SELECT id FROM platform_order_items WHERE course_id=$1', [courseId])).toHaveLength(0);
    expect(await db.unsafe('SELECT id FROM platform_course_entitlements WHERE course_id=$1', [courseId])).toHaveLength(0);
   }
  }
 });

 it('serializes concurrent default address changes without losing either address', async () => {
  vi.stubEnv('PLATFORM_DATA_ENCRYPTION_KEY_V1', Buffer.alloc(32, 7).toString('base64'));
  await db.unsafe('INSERT INTO app_users VALUES(3)');
  state.userId = 3;
  const payload = { recipientName: 'Fixture', phone: '13800000000', countryCode: 'CN', city: 'Fixture city', addressLine1: 'Fixture address', isDefault: true };
  try {
   const responses = await Promise.all([
    write('/v1/platform/me/shipping-addresses', { ...payload, label: 'First' }),
    write('/v1/platform/me/shipping-addresses', { ...payload, label: 'Second' }),
   ]);
   const bodies = await Promise.all(responses.map(response => response.json()));
   expect(responses.map(response => response.status), JSON.stringify(bodies)).toEqual([201, 201]);
   const addresses = await db.unsafe('SELECT id,is_default FROM platform_shipping_addresses WHERE user_id=3 AND archived_at IS NULL');
   expect(addresses).toHaveLength(2);
   expect(addresses.filter(address => address.is_default)).toHaveLength(1);
   const updates = await Promise.all(addresses.map(address => app.request(`/v1/platform/me/shipping-addresses/${address.id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() }, body: JSON.stringify({ isDefault: true }),
   })));
   expect(updates.map(response => response.status)).toEqual([200, 200]);
   expect(await db.unsafe('SELECT id FROM platform_shipping_addresses WHERE user_id=3 AND is_default AND archived_at IS NULL')).toHaveLength(1);
  } finally { state.userId = 1; }
 });

 it.each(['purchase', 'invite', 'mixed'])('preserves both membership periods when first %s grants race', async source => {
  const userId = ['purchase', 'invite', 'mixed'].indexOf(source) + 4;
  await db.unsafe('INSERT INTO app_users VALUES($1)', [userId]);
  state.userId = userId;
  const plan = (await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES($1,'Concurrent membership','active','day',1,0,'CNY') RETURNING id`, [`membership-${randomUUID()}`]))[0].id;
  const codes: string[] = [];
  for (let i = 0; i < (source === 'invite' ? 2 : source === 'mixed' ? 1 : 0); i++) {
   const response = await write('/v1/platform/admin/invites', { benefit: { membershipPlanId: plan } });
   const body = await response.json(); expect(response.status, JSON.stringify(body)).toBe(201);
   codes.push(body.code);
  }
  // Hold both first inserts long enough to exercise the missing-row race deterministically.
  await db.unsafe(`CREATE FUNCTION delay_membership_insert() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN PERFORM pg_sleep(0.1); RETURN NEW; END $$;
    CREATE TRIGGER delay_membership_insert BEFORE INSERT ON platform_memberships FOR EACH ROW EXECUTE FUNCTION delay_membership_insert()`);
  try {
   const responses = await Promise.all([
    source === 'invite' ? write('/v1/platform/invites/redeem', { code: codes[0] }) : write('/v1/platform/orders', { items: [{ membershipPlanId: plan }] }),
    source === 'purchase' ? write('/v1/platform/orders', { items: [{ membershipPlanId: plan }] }) : write('/v1/platform/invites/redeem', { code: codes.at(-1) }),
   ]);
   const bodies = await Promise.all(responses.map(response => response.json()));
   expect(responses.map(response => response.status), JSON.stringify(bodies)).toEqual([201, 201]);
   const rows = await db.unsafe(`SELECT ROUND(EXTRACT(EPOCH FROM (valid_until-valid_from))/86400)::int days
     FROM platform_memberships WHERE user_id=$2 AND plan_id=$1`, [plan, userId]);
   expect(rows[0].days).toBe(2);
   const ledger = await db.unsafe(`SELECT entry_type, l.valid_from, l.valid_until FROM platform_membership_ledger l JOIN platform_memberships m ON m.id=l.membership_id WHERE m.user_id=$1 ORDER BY l.valid_from`, [userId]);
   expect(ledger).toHaveLength(2);
   expect(ledger[0].valid_until).toEqual(ledger[1].valid_from);
   if (source === 'purchase') expect(ledger.map(row => row.entry_type)).toEqual(['purchase', 'renewal']);
   else expect(ledger.filter(row => row.entry_type === 'grant')).toHaveLength(source === 'invite' ? 2 : 1);
  } finally {
   state.userId = 1;
   await db.unsafe('DROP TRIGGER delay_membership_insert ON platform_memberships; DROP FUNCTION delay_membership_insert()');
  }
 });

 it.each([
  ['purchase', 'refund'], ['purchase', 'grant'], ['invite', 'refund'], ['invite', 'grant'],
 ])('keeps membership ledger consistent when refund races %s with %s first', async (source, firstOperation) => {
  const userId = Number((await db.unsafe('SELECT COALESCE(MAX(id),0)::int + 1 id FROM app_users'))[0].id);
  await db.unsafe('INSERT INTO app_users VALUES($1)', [userId]); state.userId = userId;
  vi.stubEnv('WECHAT_MCHID', 'fixture-merchant');
  state.create.mockResolvedValue({ qrCodeDataUrl: 'data:image/png;base64,fixture' });
  const plan = (await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES($1,'Refund race','active','day',1,1000,'CNY') RETURNING id`, [`refund-race-${randomUUID()}`]))[0].id;
  const original = await pendingOrderPayment([{ membershipPlanId: plan }]); state.notify.mockResolvedValue(original.event);
  expect((await write('/v1/platform/payments/wechat/notify', {})).status).toBe(200);
  let grant: () => Promise<Response>;
  if (source === 'purchase') {
   const renewal = await pendingOrderPayment([{ membershipPlanId: plan }]); state.notify.mockResolvedValue(renewal.event);
   grant = () => write('/v1/platform/payments/wechat/notify', {});
  } else {
   const response = await write('/v1/platform/admin/invites', { benefit: { membershipPlanId: plan } });
   const invite = await response.json(); expect(response.status, JSON.stringify(invite)).toBe(201);
   grant = () => write('/v1/platform/invites/redeem', { code: invite.code });
  }
  const refund = () => write(`/v1/platform/admin/orders/${original.order.id}/refund`, {
   reasonCode: 'fixture_refund', providerRefundId: randomUUID(), evidenceReference: 'fixture-refund-evidence',
  });
  const gate = await advisoryGate(`platform-membership:${userId}`);
  try {
   const first = firstOperation === 'refund' ? refund() : grant();
   await waitForAdvisoryWaiters(gate.pid, 1);
   const second = firstOperation === 'refund' ? grant() : refund();
   await waitForAdvisoryWaiters(gate.pid, 2); gate.release(); await gate.closed;
   const responses = await Promise.all([first, second]);
   const refundResponse = responses[firstOperation === 'refund' ? 0 : 1];
   const grantResponse = responses[firstOperation === 'refund' ? 1 : 0];
   expect(grantResponse.status, await grantResponse.clone().text()).toBe(source === 'purchase' ? 200 : 201);
   const refundStatus = source === 'purchase' && firstOperation === 'grant' ? 409 : 201;
   expect(refundResponse.status, await refundResponse.clone().text()).toBe(refundStatus);
   const [membership] = await db.unsafe('SELECT id,status,valid_from,valid_until FROM platform_memberships WHERE user_id=$1 AND plan_id=$2', [userId, plan]);
   const remaining = await db.unsafe(`SELECT l.valid_from,l.valid_until FROM platform_membership_ledger l
     WHERE l.membership_id=$1 AND l.delta_access=1 AND NOT EXISTS (SELECT 1 FROM platform_membership_ledger r WHERE r.reversal_of_ledger_id=l.id)
     ORDER BY l.valid_from`, [membership.id]);
   expect(remaining).toHaveLength(refundStatus === 409 ? 2 : 1);
   // SQL NOW() is the transaction start; the ledger period uses the service clock.
   expect(Math.abs(new Date(membership.valid_from).getTime() - new Date(remaining[0].valid_from).getTime())).toBeLessThan(1000);
   expect(membership.valid_until).toEqual(remaining.at(-1)!.valid_until);
   const future = new Date(remaining[0].valid_from).getTime() > Date.now();
   expect(await membershipIsActive(membership.id)).toBe(!future);
   if (future) {
    const before = await write('/v1/platform/orders/quote', { items: [{ membershipPlanId: plan }] });
    expect((await before.json()).member).toBe(false);
    await shiftMembershipTimeline(membership.id, '-1 day');
    expect(await membershipIsActive(membership.id)).toBe(true);
    const after = await write('/v1/platform/orders/quote', { items: [{ membershipPlanId: plan }] });
    expect((await after.json()).member).toBe(true);
   }
   expect((await db.unsafe('SELECT status FROM platform_orders WHERE id=$1', [original.order.id]))[0].status).toBe(refundStatus === 409 ? 'fulfilled' : 'refunded');
   expect(await db.unsafe('SELECT id FROM platform_refunds WHERE order_id=$1', [original.order.id])).toHaveLength(refundStatus === 409 ? 0 : 1);
  } finally { gate.release(); await gate.closed; state.userId = 1; }
 });

 it.each(['callback', 'zero-total order'])('settles opposing mixed carts without deadlock against a %s', async secondSource => {
  const userId = Number((await db.unsafe('SELECT COALESCE(MAX(id),0)::int + 1 id FROM app_users'))[0].id);
  await db.unsafe('INSERT INTO app_users VALUES($1)', [userId]); state.userId = userId;
  vi.stubEnv('WECHAT_MCHID', 'fixture-merchant');
  state.create.mockResolvedValue({ qrCodeDataUrl: 'data:image/png;base64,fixture' });
  const plan = (await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES($1,'Mixed cart','active','day',1,1000,'CNY') RETURNING id`, [`mixed-${randomUUID()}`]))[0].id;
  const slug = `mixed-${randomUUID()}`;
  const response = await write('/v1/platform/admin/products', { slug, productType: 'digital', status: 'active', titleEn: 'Mixed cart',
   variants: [{ sku: slug.toUpperCase(), titleEn: 'Standard', amountMinor: 1000, currency: 'CNY', inventoryOnHand: 5, status: 'active' }] });
  const product = await response.json(); expect(response.status, JSON.stringify(product)).toBe(201);
  const variant = (await db.unsafe('SELECT id FROM platform_product_variants WHERE product_id=$1', [product.product.id]))[0].id;
  const forward = [{ membershipPlanId: plan }, { productVariantId: variant }], reverse = [...forward].reverse();
  const firstPayment = await pendingOrderPayment(forward);
  let second: () => Promise<Response>;
  if (secondSource === 'callback') {
   const secondPayment = await pendingOrderPayment(reverse);
   state.notify.mockResolvedValueOnce(firstPayment.event).mockResolvedValueOnce(secondPayment.event);
   second = () => write('/v1/platform/payments/wechat/notify', {});
  } else {
   const couponCode = `MIXED-${randomUUID()}`;
   expect((await write('/v1/platform/admin/coupons', { code: couponCode, status: 'active', discountType: 'percent', discountBps: 10000 })).status).toBe(201);
   state.notify.mockResolvedValueOnce(firstPayment.event);
   second = () => write('/v1/platform/orders', { items: reverse, couponCode });
  }
  const gateKey = `fixture-mixed:${randomUUID()}`;
  await db.unsafe(`CREATE FUNCTION gate_mixed_membership() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN PERFORM pg_advisory_xact_lock(hashtextextended(TG_ARGV[0],0)); RETURN NEW; END $$;
    CREATE TRIGGER gate_mixed_membership BEFORE INSERT ON platform_memberships FOR EACH ROW EXECUTE FUNCTION gate_mixed_membership('${gateKey}')`);
  const gate = await advisoryGate(gateKey);
  try {
   const first = write('/v1/platform/payments/wechat/notify', {});
   const [firstPid] = await waitForAdvisoryWaiters(gate.pid, 1);
   const other = second();
   await waitForAdvisoryWaiters(firstPid, 1);
   gate.release(); await gate.closed;
   const results = await Promise.all([first, other]);
   expect(results.map(result => result.status), JSON.stringify(await Promise.all(results.map(result => result.text())))).toEqual([200, secondSource === 'callback' ? 200 : 201]);
   expect((await db.unsafe('SELECT inventory_on_hand,inventory_reserved FROM platform_product_variants WHERE id=$1', [variant]))[0]).toMatchObject({ inventory_on_hand: 3, inventory_reserved: 0 });
   expect((await db.unsafe('SELECT ROUND(EXTRACT(EPOCH FROM (valid_until-valid_from))/86400)::int days FROM platform_memberships WHERE user_id=$1 AND plan_id=$2', [userId, plan]))[0].days).toBe(2);
   expect(await db.unsafe("SELECT id FROM platform_orders WHERE buyer_user_id=$1 AND status='fulfilled'", [userId])).toHaveLength(2);
  } finally {
   gate.release(); await gate.closed;
   await db.unsafe('DROP TRIGGER gate_mixed_membership ON platform_memberships; DROP FUNCTION gate_mixed_membership()');
   state.userId = 1;
  }
 });

 it('denies refunded membership gaps and activates the remaining invitation at its own start', async () => {
  const userId = Number((await db.unsafe('SELECT COALESCE(MAX(id),0)::int + 1 id FROM app_users'))[0].id);
  await db.unsafe('INSERT INTO app_users VALUES($1)', [userId]); state.userId = userId;
  vi.stubEnv('WECHAT_MCHID', 'fixture-merchant');
  state.create.mockResolvedValue({ qrCodeDataUrl: 'data:image/png;base64,fixture' });
  const plan = (await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES($1,'Refund gap','active','day',1,1000,'CNY') RETURNING id`, [`gap-${randomUUID()}`]))[0].id;
  async function redeem() {
   const created = await write('/v1/platform/admin/invites', { benefit: { membershipPlanId: plan } });
   const invite = await created.json(); expect(created.status, JSON.stringify(invite)).toBe(201);
   const response = await write('/v1/platform/invites/redeem', { code: invite.code });
   const body = await response.json(); expect(response.status, JSON.stringify(body)).toBe(201);
   return body.membershipId as string;
  }
  try {
   const membershipId = await redeem();
   await shiftMembershipTimeline(membershipId, '-2 days');
   const paid = await pendingOrderPayment([{ membershipPlanId: plan }]); state.notify.mockResolvedValue(paid.event);
   expect((await write('/v1/platform/payments/wechat/notify', {})).status).toBe(200);
   await redeem();
   const refunded = await write(`/v1/platform/admin/orders/${paid.order.id}/refund`, {
    reasonCode: 'fixture_gap', providerRefundId: randomUUID(), evidenceReference: 'fixture-refund-evidence',
   });
   expect(refunded.status, await refunded.clone().text()).toBe(201);
   const slug = `gap-product-${randomUUID()}`;
   const created = await write('/v1/platform/admin/products', { slug, productType: 'digital', status: 'active', memberOnly: true, titleEn: 'Members only',
    variants: [{ sku: slug.toUpperCase(), titleEn: 'Standard', amountMinor: 1000, memberAmountMinor: 500, currency: 'CNY', inventoryOnHand: 5, status: 'active' }] });
   const product = await created.json(); expect(created.status, JSON.stringify(product)).toBe(201);
   const variant = (await db.unsafe('SELECT id FROM platform_product_variants WHERE product_id=$1', [product.product.id]))[0].id;
   const quote = () => write('/v1/platform/orders/quote', { items: [{ productVariantId: variant }] });
   expect(await membershipIsActive(membershipId)).toBe(false);
   expect((await quote()).status).toBe(400);
   await shiftMembershipTimeline(membershipId, '-1 day');
   expect(await membershipIsActive(membershipId)).toBe(true);
   const eligible = await quote(); expect(eligible.status).toBe(200);
   expect(await eligible.json()).toMatchObject({ member: true, totalAmountMinor: 500 });
  } finally { state.userId = 1; }
 });
 it('protects online competitions in the activity list and archive route by slug and ID', async () => {
  const competition = randomUUID(), activity = randomUUID(), organization = randomUUID();
  await db`INSERT INTO organizations(id,slug,name) VALUES (${organization},'protected-org','Fixture')`;
  await db`INSERT INTO platform_events(id,slug,title_en,status,starts_at,ends_at,timezone,published_at) VALUES
    (${competition},'protected-competition','Protected competition','published',NOW()+INTERVAL '2 days',NOW()+INTERVAL '3 days','UTC',NOW()),
    (${activity},'protected-activity','Protected activity','published',NOW()+INTERVAL '2 days',NOW()+INTERVAL '3 days','UTC',NOW())`;
  await db`INSERT INTO platform_competitions(event_id,organization_id,registration_opens_at,registration_closes_at)
    VALUES (${competition},${organization},NOW(),NOW()+INTERVAL '1 day')`;
  expect(await (await app.request('/v1/platform/admin/activities?q=Protected')).json()).toMatchObject({
    events: [{ id: activity }], total: 1,
  });
  const archive = (id: string) => app.request(`/v1/platform/admin/events/${id}`, {
    method: 'DELETE', headers: { 'Idempotency-Key': randomUUID() },
  });
  for (const id of [competition, 'protected-competition']) {
    const response = await archive(id);
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toContain('competition workflow');
  }
  expect((await archive('protected-activity')).status).toBe(200);
  expect((await db`SELECT status FROM platform_events WHERE id=${competition}`)[0].status).toBe('published');
  expect((await db`SELECT status FROM platform_events WHERE id=${activity}`)[0].status).toBe('archived');
 });

 async function revenueCourse(price: number) {
  const courseId = randomUUID(), lessonId = randomUUID();
  await db.begin(async tx => {
   await tx`INSERT INTO app_users(id) VALUES(5991) ON CONFLICT DO NOTHING`;
   await tx`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(5991,'Author') ON CONFLICT DO NOTHING`;
   await tx`INSERT INTO platform_courses(id,slug,status,current_revision,base_amount_minor,currency,published_at)
     VALUES(${courseId},${'checkout-'+courseId},'published',1,${price},'CNY',NOW())`;
   await tx`INSERT INTO platform_course_revisions(course_id,revision,title_zh,title_en,status,content_hash,published_at)
     VALUES(${courseId},1,'课程','Course','published',decode(repeat('ab',32),'hex'),NOW())`;
   await tx`INSERT INTO platform_course_owners(course_id,instructor_id,role,revenue_share_bps) SELECT ${courseId},id,'owner',8000 FROM platform_instructors WHERE user_id=5991`;
   await tx`INSERT INTO platform_lessons(id,course_id,slug,ordinal,status,current_revision)
     VALUES(${lessonId},${courseId},'first',1,'published',1)`;
   await tx`INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,status,content_hash,published_at)
     VALUES(${lessonId},1,'First','published',decode(repeat('cd',32),'hex'),NOW())`;
  });

  return { courseId };
 }

 it('splits only the eligible discount cents and books instructor sales on the net price', async () => {
  state.userId = 1;
  vi.stubEnv('WECHAT_MCHID','fixture-merchant');
  state.create.mockReset().mockResolvedValue({qrCodeDataUrl:'data:image/png;base64,fixture'});
  const settle = async (items: {courseId:string}[], couponCode?: string) => {
   const {order,event} = await pendingOrderPayment(items,couponCode);
   state.notify.mockResolvedValue(event);
   const response = await write('/v1/platform/payments/wechat/notify',{});
   expect(response.status, await response.clone().text()).toBe(200);
   return db`SELECT i.discount_amount_minor::int AS discount, i.line_total_amount_minor::int AS net, l.delta_amount_minor::int AS "share"
     FROM platform_order_items i LEFT JOIN platform_instructor_revenue_ledger l ON l.order_item_id=i.id
     WHERE i.order_id=${order.id} ORDER BY line_number`;
  };
  expect(await settle([await revenueCourse(1000)])).toEqual([{discount:0,net:1000,share:800}]);
  const coupons = '/v1/platform/admin/coupons';
  expect((await write(coupons,{code:'NET50',status:'active',discountType:'percent',discountBps:5000})).status).toBe(201);
  expect(await settle([await revenueCourse(1000)],'NET50')).toEqual([{discount:500,net:500,share:400}]);
  const items = [await revenueCourse(1000),await revenueCourse(2000),await revenueCourse(3000)];
  expect((await write(coupons,{code:'NETFIX',status:'active',discountType:'fixed',discountAmountMinor:101,
   currency:'CNY',eligibility:{courseIds:items.slice(0,2).map(i => i.courseId)}})).status).toBe(201);
  expect(await settle(items,'NETFIX')).toEqual([
   {discount:34,net:966,share:772},{discount:67,net:1933,share:1546},{discount:0,net:3000,share:2400},
  ]);
 });

 async function freeCourseOrder() {
  state.userId = 1;
  const item = await revenueCourse(1000);
  const couponCode = randomUUID();
  expect((await write('/v1/platform/admin/coupons',{code:couponCode,status:'active',discountType:'percent',discountBps:10000})).status).toBe(201);
  const response = await write('/v1/platform/orders',{items:[item],couponCode});
  expect(response.status, await response.clone().text()).toBe(201);
  const order = await response.json();
  expect(order).toMatchObject({totalAmountMinor:0,status:'fulfilled'});
  return { orderId:order.id, courseId:item.courseId };
 }

 it('does not accrue instructor revenue on a fully discounted course',async () => {
  const {orderId} = await freeCourseOrder();
  expect(await db`SELECT id FROM platform_instructor_revenue_ledger WHERE order_id=${orderId}`).toHaveLength(0);
 });

 it('reverses zero-total access and historical sale once without inventing a payment or refund',async () => {
  const {courseId,orderId} = await freeCourseOrder();
  const payload = {reverseFreeCourse:true,reasonCode:'issued_in_error'};
  const path = `/v1/platform/admin/orders/${orderId}/refund`;
  const key = randomUUID();
  const reverse = () => app.request(path,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload)});
  const access = async () => (await db`SELECT status FROM platform_course_entitlements WHERE course_id=${courseId}`)[0].status;
  expect(await access()).toBe('active');
  // Reproduce an already credited course from before the net split fix.
  await db`INSERT INTO platform_instructor_revenue_ledger
    (instructor_id,order_id,order_item_id,entry_type,delta_amount_minor,currency,share_bps_snapshot)
    SELECT o.instructor_id,i.order_id,i.id,'sale',800,'CNY',8000 FROM platform_order_items i
    JOIN platform_course_owners o ON o.course_id=i.course_id WHERE i.order_id=${orderId}`;
  const response = await reverse();
  expect(response.status,await response.clone().text()).toBe(200);
  expect((await reverse()).status).toBe(200);
  expect((await write(path,payload)).status).toBe(409);
  expect(await access()).toBe('revoked');
  expect(await db`SELECT status FROM platform_orders WHERE id=${orderId}`).toEqual([{status:'refunded'}]);
  expect(await db`SELECT count(*)::int entries, sum(delta_amount_minor)::int net FROM platform_instructor_revenue_ledger
   WHERE order_id=${orderId}`).toEqual([{entries:2,net:0}]);
  expect(await db`SELECT id FROM platform_payment_attempts WHERE order_id=${orderId}`).toHaveLength(0);
  expect(await db`SELECT id FROM platform_refunds WHERE order_id=${orderId}`).toHaveLength(0);
  expect(await db`SELECT reason_code FROM platform_audit_events WHERE resource_id=${orderId}
   AND action='commerce.order.free_course_reversed'`).toEqual([{reason_code:payload.reasonCode}]);
 });

 it('rejects a free reversal on a paid course', async () => {
  state.userId = 1;
  vi.stubEnv('WECHAT_MCHID','fixture-merchant');
  state.create.mockReset().mockResolvedValue({qrCodeDataUrl:'data:image/png;base64,fixture'});
  const {order,event} = await pendingOrderPayment([await revenueCourse(1000)]);
  state.notify.mockResolvedValue(event);
  expect((await write('/v1/platform/payments/wechat/notify',{})).status).toBe(200);
  expect((await write(`/v1/platform/admin/orders/${order.id}/refund`,{reverseFreeCourse:true,reasonCode:'invalid'})).status).toBe(409);
  expect(await db`SELECT status FROM platform_orders WHERE id=${order.id}`).toEqual([{status:'fulfilled'}]);
 });

 it('distinguishes blank invitation fields from omitted fields when patching a code', async () => {
  const [plan] = await db.unsafe(`INSERT INTO platform_membership_plans(slug,name_en,status,period_unit,period_count,amount_minor,currency)
    VALUES($1,'Editable membership','active','day',1,0,'CNY') RETURNING id`, [`membership-${randomUUID()}`]);
  const endpoint = '/v1/platform/admin/invites';
  const created = await write(endpoint, {label:'Note', maxRedemptions:3, benefit:{membershipPlanId:plan.id}});
  expect(created.status).toBe(201);
  const {id} = await created.json();
  const update = (body:unknown) => write(`${endpoint}/${id}`, body, 'PATCH');
  const read = async () => (await db.unsafe('SELECT label, max_redemptions, status FROM platform_invite_codes WHERE id=$1', [id]))[0];
  expect((await update({status:'paused'})).status).toBe(200);
  expect(await read()).toEqual({label:'Note', max_redemptions:3, status:'paused'});
  expect((await update({maxRedemptions:0})).status).toBe(400);
  expect((await update({maxRedemptions:null})).status).toBe(200);
  expect(await read()).toEqual({label:'Note', max_redemptions:null, status:'paused'});
  expect((await update({label:null})).status).toBe(200);
  expect(await read()).toEqual({label:'', max_redemptions:null, status:'paused'});
 });
 it('keeps coupon schedule instants when patching only status or redemption limit', async () => {
  const endpoint = '/v1/platform/admin/coupons';
  const startsAt = '2031-01-01T00:00:00.001+08:00';
  const endsAt = '2031-01-02T12:00:00.999+08:00';
  const created = await write(endpoint, {code:'TIMED', status:'active', discountType:'percent', discountBps:5000, startsAt, endsAt});
  expect(created.status).toBe(201);
  const {id} = await created.json();
  const update = (body:unknown) => write(`${endpoint}/${id}`, body, 'PATCH');
  expect((await update({status:'paused'})).status).toBe(200);
  expect((await update({maxRedemptions:25})).status).toBe(200);
  expect((await update({endsAt:startsAt})).status).toBe(400);
  const [coupon] = await db`SELECT status, max_redemptions, starts_at, ends_at FROM platform_coupons WHERE id=${id}`;
  expect(coupon).toEqual({status:'paused', max_redemptions:25, starts_at:new Date(startsAt), ends_at:new Date(endsAt)});
 });

});
