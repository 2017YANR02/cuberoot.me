import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { Hono } from 'hono';
import { COMPETITION_WRITE_HEADER, signCompetitionWrite } from '@cuberoot/shared/competition-write';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { forbidden, PlatformApiError } from '../src/platform/errors.js';

const state=vi.hoisted(()=>{
  const url=new URL(process.env.COMPETITION_TEST_DATABASE_URL??'postgres://fixture@127.0.0.1:1/fixture');
  if(!['localhost','127.0.0.1'].includes(url.hostname))throw new Error('Loopback PostgreSQL required');
  const schema=`competition_order_${process.pid}_${Math.random().toString(36).slice(2)}`;
  return {schema,settings:{host:url.hostname,port:Number(url.port)||5432,user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database:url.pathname.slice(1),connection:{search_path:schema}},rooms:vi.fn(),participants:vi.fn(),retired:vi.fn()};
});
// Only the connection address changes: production query rewriting and transaction
// handling run against this suite's private schema.
vi.mock('../src/db/settings.js',()=>({databaseSettings:()=>state.settings}));
vi.mock('../src/utils/recon_helpers.js',()=>({checkRateLimit:vi.fn(),requireAuth:vi.fn()}));
vi.mock('livekit-server-sdk',async importOriginal=>({
  ...await importOriginal<typeof import('livekit-server-sdk')>(),
  RoomServiceClient:class {
    listRooms(){return state.rooms();}
    listParticipants(){return state.participants();}
    deleteRoom(room: string){state.retired(room);return Promise.resolve();}
  },
}));
vi.mock('../src/platform/payment.js', async importOriginal => ({
  ...await importOriginal<typeof import('../src/platform/payment.js')>(),
  paymentAvailability: () => ({ alipay: false, wechat: true }),
}));
vi.mock('../src/platform/auth.js',()=>({
  requirePlatformActor:async(c:{req:{header:(name:string)=>string|undefined}})=>{
    if (c.req.header('Test-Guest')) throw new PlatformApiError('UNAUTHENTICATED',401,'Login required');
    return {userId:Number(c.req.header('Test-User')??3),ownerKey:`user:${c.req.header('Test-User')??3}`,displayName:'Test entrant',isAdmin:c.req.header('Test-Admin')==='1',viaApiKey:false,wcaId:null};
  },
  requirePlatformAdmin:async(c:{req:{header:(name:string)=>string|undefined}})=>{
    if(c.req.header('Test-Admin')!=='1')forbidden('Admin access required');
    const userId = Number(c.req.header('Test-User') ?? 1);
    return {userId,ownerKey:`user:${userId}`,displayName:'Test administrator',isAdmin:true,viaApiKey:false,wcaId:null};
  },
}));
import { sql as db } from '../src/db/connection.js';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { TokenVerifier, TrackSource } from 'livekit-server-sdk';
import { ParticipantInfo_State } from '@livekit/protocol';
const app=new Hono();
const databaseUrl=process.env.COMPETITION_TEST_DATABASE_URL;
const cameraCheckIn = { cameraReady: true };
const liveCamera = (id: number) => ({ identity: `u${id}`, state: ParticipantInfo_State.ACTIVE,
  tracks: [{ source: TrackSource.CAMERA, muted: false }] });
const smartCheckIn = { deviceBrand: 'GAN', deviceName: 'GAN 16 test', facelets: SOLVED_SMART_CUBE_FACELETS };


describe.skipIf(!databaseUrl)('real competition order HTTP and PostgreSQL transaction',()=>{
  const schema=state.schema;
  const org=randomUUID(),event=randomUUID(),ticket=randomUUID(),session=randomUUID();
  let admin:ReturnType<typeof postgres>;
  const migration=(name:string)=>readFileSync(new URL(`../migrations/${name}`,import.meta.url),'utf8');
  beforeAll(async()=>{
    if(!['localhost','127.0.0.1'].includes(new URL(databaseUrl!).hostname))throw new Error('Loopback PostgreSQL required');
    admin=postgres(databaseUrl!,{max:1,onnotice:()=>{}});await admin.unsafe(`CREATE SCHEMA "${schema}"`);
    state.rooms.mockResolvedValue([]);state.participants.mockResolvedValue([]);
    vi.stubEnv('LIVEKIT_URL','wss://competition-fixture.invalid');
    vi.stubEnv('LIVEKIT_API_KEY','competition-fixture');
    vi.stubEnv('LIVEKIT_API_SECRET','competition-fixture-secret-do-not-use-in-production');
    const {platformCommerceRoutes}=await import('../src/routes/platform_commerce.js');
    const {platformCompetitionRoutes}=await import('../src/routes/platform_competitions.js');
    const {platformOrganizerApplicationRoutes}=await import('../src/routes/platform_organizer_applications.js');
    const {platformCompetitionAttemptRoutes}=await import('../src/routes/platform_competition_attempts.js');
    const {platformCompetitionBracketRoutes}=await import('../src/routes/platform_competition_brackets.js');
    const {platformCompetitionDeviceReportRoutes}=await import('../src/routes/platform_competition_device_reports.js');
    const {platformCompetitionEvidenceRoutes}=await import('../src/routes/platform_competition_evidence.js');
    const {platformContentRoutes}=await import('../src/routes/platform_content.js');
    const {videoRoomsRoutes}=await import('../src/routes/video_rooms.js');
    app.route('/v1/platform',platformCommerceRoutes).route('/v1',platformCompetitionRoutes).route('/v1',platformCompetitionAttemptRoutes).route('/v1',platformCompetitionBracketRoutes).route('/v1',platformCompetitionDeviceReportRoutes).route('/v1',platformCompetitionEvidenceRoutes).route('/v1',videoRoomsRoutes).route('/v1',platformContentRoutes);
    app.route('/v1', platformOrganizerApplicationRoutes);
    await db.unsafe(`CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at=NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users(id BIGINT PRIMARY KEY, display_name TEXT NOT NULL DEFAULT '', is_admin BOOLEAN NOT NULL DEFAULT false, wca_id TEXT, country_iso2 TEXT, merged_into_user_id BIGINT);
      CREATE TABLE notifications(user_key TEXT,kind TEXT,actor_name TEXT,title TEXT,excerpt TEXT,link TEXT);
      CREATE TABLE teacher_directory_entries(id BIGINT PRIMARY KEY);`);
    await db.unsafe(migration('0142_teaching_foundation.sql').split('CREATE TABLE student_profiles')[0]);
    await db.unsafe(migration('0167_platform_core.sql'));
    await db.unsafe(migration('0219_platform_lesson_grants.sql'));
    await db.unsafe(migration('0224_online_competitions.sql'));
    await db.unsafe(migration('0225_competition_evidence.sql'));
    await db.unsafe(migration('0227_competition_device_reports.sql'));
    await db.unsafe(migration('0228_platform_provider_refunds.sql'));
    await db.unsafe(migration('0229_organizer_applications.sql'));
    await db.unsafe(migration('0260_platform_commerce_completion.sql'));
    await db.unsafe(migration('0354_competition_draft_setup.sql'));
    await db.unsafe(migration('0355_competition_draft_project_fee.sql'));
    await db.unsafe(migration('0356_competition_unified_workflow.sql'));
    await db.unsafe(migration('0357_competition_double_elimination.sql'));
    await db.unsafe(migration('0358_competition_timing_and_review.sql'));
    await db.unsafe(migration('0363_competition_arena.sql'));
    await db.unsafe(migration('0365_competition_test_mode.sql'));
    await db.unsafe(migration('0368_competition_checkin_gate.sql'));
    await db.unsafe(migration('0369_competition_duel_seats.sql'));
    await db.unsafe(migration('0377_competition_abandoned_attempt.sql'));
    await db.unsafe(migration('0378_competition_completion.sql'));
    await db.unsafe(migration('0379_competition_late_cube_connection.sql'));
    await db.unsafe(migration('0381_competition_result_verification.sql'));
    await db.unsafe(migration('0383_competition_supervisor_pool.sql'));
    await db.unsafe(migration('0414_competition_base_fee.sql'));
    await db.unsafe(migration('0401_platform_course_visibility.sql'));
    await db.unsafe(`CREATE TABLE legacy_bracket_fixture(event_id UUID PRIMARY KEY);
      CREATE FUNCTION preserve_legacy_game_fixture() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF EXISTS (SELECT 1 FROM legacy_bracket_fixture f JOIN platform_competition_matches m
          ON m.event_id=f.event_id WHERE m.id=NEW.match_id) THEN
          NEW.judge_verification=FALSE;
        END IF;
        RETURN NEW;
      END $$;
      CREATE TRIGGER preserve_legacy_game_fixture BEFORE INSERT ON platform_competition_match_games
        FOR EACH ROW EXECUTE FUNCTION preserve_legacy_game_fixture();`);
    await db.unsafe(`INSERT INTO app_users(id) VALUES(1),(2),(3),(4),(5);
      UPDATE app_users SET is_admin=true WHERE id=1;
      INSERT INTO organizations(id,slug,name,created_by_user_id,competition_organizer_approved_at) VALUES('${org}','order-test','Order test',1,NOW());
      INSERT INTO organization_members(organization_id,user_id,role,joined_at) VALUES('${org}',1,'owner',NOW()),('${org}',2,'teacher',NOW());
      INSERT INTO platform_events(id,slug,title_zh,title_en,status,starts_at,ends_at,timezone,published_at) VALUES('${event}','order-test','订单测试','Order test','published',NOW()+INTERVAL '1 hour',NOW()+INTERVAL '3 hours','Asia/Shanghai',NOW());
      INSERT INTO platform_competitions(event_id,organization_id,registration_opens_at,registration_closes_at,commission_bps,settlement_days,settlement_anchor) VALUES('${event}','${org}',NOW()-INTERVAL '1 day',NOW()+INTERVAL '30 minutes',0,0,'finalized');
      INSERT INTO platform_event_ticket_types(id,event_id,code,title_zh,title_en,amount_minor,currency,capacity,competition_project,competition_device) VALUES('${ticket}','${event}','333','三阶','3x3',0,'CNY',1,'333','ordinary');
      INSERT INTO platform_competition_sessions(id,event_id,starts_at,ends_at,capacity,supervisor_user_id) VALUES('${session}','${event}',NOW()+INTERVAL '1 hour',NOW()+INTERVAL '2 hours',1,2);`);
  },60_000);
  afterAll(async()=>{await db.end();if(admin){await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`);await admin.end();}vi.unstubAllEnvs();});
  const request=(user:number,key:string,clientOrderKey:string)=>app.request('/v1/platform/orders',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key,'Test-User':String(user)},body:JSON.stringify({clientOrderKey,items:[{sellableType:'event_ticket',eventTicketTypeId:ticket,quantity:1,competitionSessionId:session,device:'ordinary'}]})});
  const myEntries = (user: number) => app.request('/v1/platform/competitions/me/entries?v=2&userId=3', {
    headers: { 'Test-User': String(user) },
  });
  it('returns project arrays, registration dates and numeric zero prices in both lists',async()=>{
    for(const path of ['/v1/platform/competitions','/v1/platform/competitions/manage']){
      const response=await app.request(path,{headers:{'Test-User':'1'}});expect(response.status).toBe(200);
      const data=await response.json();expect(data.competitions).toHaveLength(1);
      expect(data.competitions[0]).toMatchObject({id:event,projects:[{id:ticket,project:'333',device:'ordinary',amountMinor:0,currency:'CNY',capacity:1}]});
      expect(Date.parse(data.competitions[0].registrationClosesAt)).toBeGreaterThan(Date.parse(data.competitions[0].registrationOpensAt));
    }
  });
  it('restricts the registration and receipts overview to competitions the caller manages', async () => {
    const overview = (headers: Record<string, string>) => app.request('/v1/platform/competitions/host/overview', { headers });
    const owner = await overview({ 'Test-User': '1' });
    expect(owner.status).toBe(200);
    expect(owner.headers.get('cache-control')).toContain('no-store');
    expect(await owner.json()).toMatchObject({
      currency: 'CNY',
      competitionCount: 1,
      totals: { registered: 0, netCollectedMinor: '0', refundedMinor: '0', organizerAmountMinor: '0' },
      competitions: [{ id: event, registered: 0 }],
    });
    const unrelated = await overview({ 'Test-User': '3' });
    expect(await unrelated.json()).toMatchObject({ competitionCount: 0, competitions: [] });
    const administrator = await overview({ 'Test-User': '3', 'Test-Admin': '1' });
    expect(await administrator.json()).toMatchObject({ competitionCount: 1, competitions: [{ id: event }] });
  });
  it('lists and edits ordinary activities without exposing competitions in the activity collection', async () => {
    const list = '/v1/platform/admin/activities';
    const adminHeaders = { 'Test-Admin': '1' };
    const writeHeaders = () => ({ ...adminHeaders, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() });
    const details = {
      slug: 'activity-fixture', titleZh: '周末线下活动', titleEn: 'Weekend event',
      startsAt: '2030-04-04T04:00:00.000Z', endsAt: '2030-04-04T07:00:00.000Z', timezone: 'Asia/Shanghai',
      venue: {}, tickets: null,
    };
    expect((await app.request(list, { headers: { 'Test-User': '1' } })).status).toBe(403);
    const created = await app.request('/v1/platform/admin/events', { method: 'POST', headers: writeHeaders(), body: JSON.stringify(details) });
    const result = await created.json();
    expect(created.status, JSON.stringify(result)).toBe(201);
    const activityId = result.event.id;
    const listing = await app.request(list + '?pageSize=1', { headers: adminHeaders });
    expect(await listing.json()).toMatchObject({ total: 1, events: [{ id: activityId }] });
    expect((await app.request(list + '/' + event, { headers: adminHeaders })).status).toBe(404);
    const patched = await app.request('/v1/platform/admin/events/' + activityId, {
      method: 'PATCH', headers: writeHeaders(), body: JSON.stringify({ ...details, titleZh: '更新后的线下活动' }),
    });
    expect(patched.status, await patched.text()).toBe(200);
    const response = await app.request(list + '/' + activityId, { headers: adminHeaders });
    expect(await response.json()).toMatchObject({ event: { id: activityId, titleZh: '更新后的线下活动' } });
  });
  it('saves multiple divisions, returns a rejection note, and publishes a draft using the host referee pool', async () => {
    const base = '/v1/platform/competitions';
    const now = Date.now();
    const time = (hours: number) => new Date(now + hours * 3600000).toISOString();
    const fields = {
      titleZh: '监督赛', organizationId: org, slug: 'reviewed-draft', format: 'average',
      supervisionMode: 'supervised', registrationOpensAt: time(1), registrationClosesAt: time(2),
      startsAt: time(4), endsAt: time(6), refundPolicy: 'Before start', recordingPolicy: 'Local evidence',
      projects: [{ project: '333', device: 'smart', amountMinor: 0, capacity: 16 },
        { project: 'minx', device: 'ordinary', amountMinor: 900, capacity: 8 }],
      sessions: [{ startsAt: time(4), endsAt: time(6), capacity: 24, assistanceRequested: true }],
    };
    const mutate = (path: string, body: unknown, options: { method?: string; admin?: boolean; user?: number } = {}) => app.request(base + path, {
      method: options.method ?? 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), 'Test-User': String(options.user ?? 1),
        ...(options.admin ? { 'Test-Admin': '1' } : {}) },
      body: JSON.stringify(body),
    });
    expect((await mutate('/drafts', fields, { user: 2 })).status).toBe(403);
    expect((await mutate('/drafts', { ...fields, projects: [fields.projects[0], fields.projects[0]] })).status).toBe(400);
    const created = await mutate('/drafts', fields);
    const input = await created.json();
    expect(created.status, JSON.stringify(input)).toBe(201);
    const draftId = input.id;
    expect(await (await mutate('/' + draftId + '/submit', { commissionBps: 9999 })).json()).toMatchObject({ status: 'pending_approval' });
    expect((await app.request(base + '/review-queue')).status).toBe(403);
    expect(await (await app.request(base + '/review-queue', { headers: { 'Test-Admin': '1' } })).json()).toMatchObject({ competitions: [{ id: draftId }] });
    expect((await mutate('/' + draftId + '/review', { decision: 'reject' }, { admin: true })).status).toBe(400);
    expect((await mutate('/' + draftId + '/review', { decision: 'reject', note: 'Add judging details' }, { admin: true })).status).toBe(200);
    expect((await db.unsafe('SELECT review_status,review_note,commission_bps FROM platform_competitions WHERE event_id=$1', [draftId]))[0])
      .toMatchObject({ review_status: 'rejected', review_note: 'Add judging details', commission_bps: null });
    expect((await mutate('/drafts/' + draftId, fields, { method: 'PUT' })).status).toBe(200);
    expect((await mutate('/' + draftId + '/submit', {})).status).toBe(200);
    const [slot] = await db.unsafe('SELECT id FROM platform_competition_sessions WHERE event_id=$1', [draftId]);
    expect((await mutate('/' + draftId + '/review', { decision: 'approve' }, { admin: true })).status).toBe(409);
    const settings = { decision: 'approve' };
    expect((await mutate('/' + draftId + '/review', { ...settings, supervisorAssignments: [{ sessionId: slot.id, supervisorUserId: 1 }] }, { admin: true })).status).toBe(400);
    expect((await db.unsafe('SELECT supervisor_user_id FROM platform_competition_sessions WHERE id=$1', [slot.id]))[0].supervisor_user_id).toBeNull();
    const queue = await (await app.request(base + '/review-queue', { headers: { 'Test-Admin': '1' } })).json();
    expect(queue.competitions[0]).toMatchObject({ supervisorPool: true, sessions: [{ assistanceRequested: false, staffed: false }], projects: expect.arrayContaining(fields.projects.map(project => expect.objectContaining(project))) });
    expect((await mutate('/' + draftId + '/review', { ...settings, submittedAt: time(-20) }, { admin: true })).status).toBe(409);
    const approved = await mutate('/' + draftId + '/review', {
      ...settings, submittedAt: queue.competitions[0].submittedAt, commissionBps: 1250, settlementDays: 7, settlementAnchor: 'finalized',
    }, { admin: true });
    expect(approved.status, await approved.text()).toBe(200);
    expect(await (await app.request(base + '/' + draftId)).json()).toMatchObject({
      competition: { status: 'published', reviewStatus: 'approved', reviewNote: '', supervisionMode: 'supervised', commissionBps: 1250, settlementDays: 7, settlementAnchor: 'finalized',
        supervisorPool: true, sessions: [{ staffed: true, supervisorUserId: null }], projects: expect.arrayContaining(fields.projects.map(project => expect.objectContaining(project))) },
    });
    expect(await db.unsafe("SELECT kind FROM notifications WHERE user_key='u1' ORDER BY kind"))
      .toEqual([{ kind: 'competition_approved' }, { kind: 'competition_rejected' }]);
  });


  it('sends organizer review notifications once per submission and decision', async () => {
    const path = '/v1/platform/organizer-applications';
    const send = (suffix: string, body: object, user: number, key = randomUUID()) => app.request(path + suffix, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, 'Test-User': String(user),
        ...(user === 1 ? { 'Test-Admin': '1' } : {}) }, body: JSON.stringify(body),
    });
    const fields = { name: 'Notification fixture', slug: 'notification-organizer', contact: 'fixture@example.invalid', description: 'Organizer review fixture' };
    const key = randomUUID();
    const pending = await send('', fields, 4, key);
    expect(pending.status).toBe(201);
    const { application } = await pending.json();
    expect((await send('', fields, 4, key)).status).toBe(201);
    expect((await send('', fields, 4)).status).toBe(409);
    expect((await send('/' + application.id + '/review', { decision: 'reject', note: 'Add a plan' }, 3)).status).toBe(403);
    const decision = { decision: 'reject', note: 'Add a plan' };
    const decisionKey = randomUUID();
    expect((await send('/' + application.id + '/review', decision, 1, decisionKey)).status).toBe(200);
    expect((await send('/' + application.id + '/review', decision, 1, decisionKey)).status).toBe(200);
    expect((await send('/' + application.id + '/review', decision, 1)).status).toBe(409);
    expect(await db.unsafe('SELECT user_key,kind,excerpt,link FROM notifications WHERE title=$1 ORDER BY kind', [fields.name])).toEqual([
      { user_key: 'u1', kind: 'competition_organizer_pending', excerpt: null, link: '/competitions/workspace/review?tab=organizers' },
      { user_key: 'u4', kind: 'competition_organizer_rejected', excerpt: 'Add a plan', link: '/competitions/apply' },
    ]);
  });

  it('fulfills a free entry with object snapshots and replays exactly once',async()=>{
    const key=randomUUID(),clientKey=randomUUID();
    const response=await request(3,key,clientKey);
    const body=await response.json();expect(response.status,JSON.stringify(body)).toBe(201);expect(body.status).toBe('fulfilled');
    const orderNumber=(await db.unsafe(`SELECT order_number FROM platform_orders WHERE id=$1`,[body.id]))[0].order_number;
    for(const identifier of [body.id,orderNumber]) {
      const detail=await app.request(`/v1/platform/orders/${identifier}`,{headers:{'Test-User':'3'}});
      expect(detail.status).toBe(200);expect(await detail.json()).toMatchObject({id:body.id,status:'fulfilled',items:[{sellableType:'event_ticket'}]});
      expect((await app.request(`/v1/platform/orders/${identifier}`,{headers:{'Test-User':'4'}})).status).toBe(404);
    }
    const replay=await request(3,key,clientKey);expect(replay.status).toBe(201);expect(await replay.json()).toEqual(body);expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    const rows=await db.unsafe(`SELECT o.status,jsonb_typeof(o.pricing_snapshot) pricing_type,jsonb_typeof(i.sellable_snapshot) item_type,jsonb_typeof(i.revenue_share_snapshot) share_type,r.status registration_status FROM platform_orders o JOIN platform_order_items i ON i.order_id=o.id JOIN platform_event_registrations r ON r.order_item_id=i.id WHERE o.id=$1`,[body.id]);
    expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({status:'fulfilled',pricing_type:'object',item_type:'object',share_type:'array',registration_status:'confirmed'});
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_orders`))[0].n).toBe(1);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_fulfillment_ledger WHERE entry_type='grant'`))[0].n).toBe(1);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_outbox_events WHERE jsonb_typeof(payload)<>'object'`))[0].n).toBe(0);
    expect(await (await app.request(`/v1/platform/competitions/${event}`)).json())
      .toMatchObject({ competition: { projects: [{ id: ticket, available: 0 }], sessions: [{ id: session, available: 0 }] } });
    const entries = await myEntries(3);
    expect(entries.status).toBe(200);
    expect(entries.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await entries.json()).toMatchObject({ entries: [{ competitionId: event, orderId: body.id, action: 'upcoming' }] });
    expect(await (await myEntries(4)).json()).toEqual({ entries: [] });
  },30_000);
  it('rejects duplicate project and last-seat oversell through the actual order endpoint',async()=>{
    const duplicate=await request(3,randomUUID(),randomUUID());expect(duplicate.status).toBe(409);
    const full=await request(4,randomUUID(),randomUUID());expect(full.status).toBe(409);
    expect((await db.unsafe(`SELECT COUNT(*)::integer n FROM platform_orders`))[0].n).toBe(1);
  },30_000);
  it('admits the entrant and assigned supervisor for camera check-in and signs restricted credentials',async()=>{
    const registration=(await db.unsafe(`SELECT id,competition_video_generation generation FROM platform_event_registrations WHERE user_id=3`))[0];
    const token=(user:number)=>app.request('/v1/video/competition/token',{method:'POST',headers:{'Content-Type':'application/json','Test-User':String(user)},body:JSON.stringify({registrationId:registration.id})});
    // Before the session and before check-in neither party may obtain credentials.
    expect((await token(3)).status).toBe(403);
    await db.unsafe(`UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '1 minute' WHERE id=$1`,[session]);
    expect(await (await myEntries(3)).json()).toMatchObject({ entries: [{ registrationId: registration.id, device: 'ordinary', action: 'check_in' }] });
    expect((await token(3)).status).toBe(200);
    await db.unsafe(`UPDATE platform_event_registrations SET checked_in_at=NOW() WHERE id=$1`,[registration.id]);
    expect(await (await myEntries(3)).json()).toMatchObject({ entries: [{ registrationId: registration.id, action: 'enter' }] });
    expect((await token(1)).status).toBe(403);
    expect((await token(4)).status).toBe(403);
    const verifier=new TokenVerifier('competition-fixture','competition-fixture-secret-do-not-use-in-production');
    for(const user of [2,3]){
      const response=await token(user);expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toBe('no-store');
      const body=await response.json();const room=`competition-${registration.id}-${registration.generation}`;
      expect(body).toMatchObject({identity:`u${user}`,room,maxParticipants:2,url:'wss://competition-fixture.invalid'});
      const claims=await verifier.verify(body.token);
      expect(claims).toMatchObject({sub:`u${user}`,video:{roomJoin:true,room,canPublish:true,canSubscribe:true,canPublishData:false,canPublishSources:user === 3 ? ['camera','microphone'] : ['microphone']},roomConfig:{maxParticipants:2}});
    }
    // Simulate a committed reassignment/refund while the external capacity lookup is in flight.
    state.rooms.mockImplementationOnce(async()=>{await db.unsafe(`UPDATE platform_event_registrations SET competition_video_generation=gen_random_uuid() WHERE id=$1`,[registration.id]);return [];});
    expect((await token(3)).status).toBe(409);
    state.rooms.mockImplementationOnce(async()=>{await db.unsafe(`UPDATE platform_event_registrations SET status='refunded',cancelled_at=NOW() WHERE id=$1`,[registration.id]);return [];});
    expect((await token(3)).status).toBe(403);
    await db.unsafe(`UPDATE platform_event_registrations SET status='confirmed',cancelled_at=NULL WHERE id=$1`,[registration.id]);
  },30_000);
  it('stores only authoritative five-attempt results as JSON arrays and ranks the round',async()=>{
    const registration=(await db.unsafe(`SELECT id,competition_video_generation generation FROM platform_event_registrations WHERE user_id=3`))[0];
    await db.unsafe(`UPDATE platform_events SET starts_at=NOW()-INTERVAL '1 minute' WHERE id=$1`,[event]);
    await db.unsafe(`UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '1 minute' WHERE id=$1`,[session]);
    await db.unsafe(`UPDATE platform_event_registrations SET checked_in_at=NOW() WHERE id=$1`,[registration.id]);
    const finish=(user:number)=>app.request(`/v1/platform/competitions/registrations/${registration.id}/result`,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':randomUUID(),'Test-User':String(user)},body:'{}'});
    expect((await finish(3)).status).toBe(403);
    expect((await finish(2)).status).toBe(400);
    await db.unsafe(`INSERT INTO platform_competition_attempts(registration_id,attempt_number,scramble,centiseconds,penalty,recorded_by,recorded_at) SELECT $1,n,'R U',900+n*100,'none',2,NOW() FROM generate_series(1,5) AS n`,[registration.id]);
    const desk = await app.request(`/v1/platform/competitions/${event}/registrations`, { headers: { 'Test-User': '2' } });
    expect(await desk.json()).toMatchObject({ registrations: [{ id: registration.id, attemptNumber: 5 }] });
    expect((await finish(2)).status).toBe(200);
    const recorded=(await db.unsafe(`SELECT status,competition_video_generation generation,jsonb_typeof(competition_attempts) json_type FROM platform_event_registrations WHERE id=$1`,[registration.id]))[0];
    expect(recorded.status).toBe('attended');expect(recorded.json_type).toBe('array');expect(recorded.generation).not.toBe(registration.generation);
    const videoAfterResult=await app.request('/v1/video/competition/token',{method:'POST',headers:{'Content-Type':'application/json','Test-User':'3'},body:JSON.stringify({registrationId:registration.id})});
    expect(videoAfterResult.status).toBe(403);
    const results=await (await app.request(`/v1/platform/competitions/${event}/results`)).json();
    expect(results.results).toHaveLength(1);expect(results.results[0]).toMatchObject({averageCentiseconds:1200,bestCentiseconds:1000,rank:1});
  },30_000);
  it.each(['complete', 'abandon'])('auto-binds self-service and offline orders, accepts five self attempts and validates offline results (%s)', async action => {
    const base = '/v1/platform/competitions';
    const now = Date.now();
    const time = (hours: number) => new Date(now + hours * 3600000).toISOString();
    const post = (url: string, body: unknown, user = 3, admin = false) => app.request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), 'Test-User': String(user),
        ...(admin ? { 'Test-Admin': '1' } : {}) }, body: JSON.stringify(body),
    });
    const scores = Array.from({ length: 5 }, (_, index) => ({ centiseconds: index === 0 ? 200 : 1200 + index * 100, penalty: 'none' }));
    for (const mode of ['self_service', 'offline'] as const) {
      const fields = {
        titleZh: mode, organizationId: org, slug: action === 'abandon' ? 'ao5-abandon' : mode, format: 'average', supervisionMode: mode,
        registrationOpensAt: time(-2), registrationClosesAt: time(1), startsAt: time(2), endsAt: time(4),
        refundPolicy: 'Refund policy', recordingPolicy: 'Recording policy',
        offlineVenue: { city: 'Shanghai', address: 'Venue' },
        projects: [{ project: '333', device: 'ordinary', amountMinor: 0, capacity: 8 },
          { project: '333', device: 'smart', amountMinor: 0, capacity: 8 }],
      };
      if (mode === 'offline') {
        expect((await post(base + '/drafts', fields, 1, true)).status).toBe(400);
        fields.projects.pop();
      }
      const created = await post(base + '/drafts', fields, 1, true);
      const draft = await created.json();
      expect(created.status, JSON.stringify(draft)).toBe(201);
      if (mode === 'offline') {
        // Simulate an older unsupported draft, then fix it before publication.
        await db.unsafe("UPDATE platform_event_ticket_types SET competition_device='smart' WHERE event_id=$1", [draft.id]);
        expect((await post(base + '/' + draft.id + '/submit', {}, 1, true)).status).toBe(409);
        await db.unsafe("UPDATE platform_event_ticket_types SET competition_device='ordinary' WHERE event_id=$1", [draft.id]);
      }
      const publish = await post(base + '/' + draft.id + '/submit', {}, 1, true);
      expect(publish.status, await publish.text()).toBe(200);
      const detail = await (await app.request(base + '/' + draft.id)).json();
      expect(detail.competition.sessions).toMatchObject([{ kind: mode, capacity: fields.projects.length * 8 }]);
      const orderFor = (p: { id: string; device: string }) => post('/v1/platform/orders', {
        clientOrderKey: randomUUID(), items: [{ sellableType: 'event_ticket', eventTicketTypeId: p.id, quantity: 1, device: p.device }],
      });
      if (mode === 'offline') {
        await db.unsafe("UPDATE platform_event_ticket_types SET competition_device='smart' WHERE event_id=$1", [draft.id]);
        expect((await orderFor({ id: detail.competition.projects[0].id, device: 'smart' })).status).toBe(409);
        await db.unsafe("UPDATE platform_event_ticket_types SET competition_device='ordinary' WHERE event_id=$1", [draft.id]);
      }
      for (const p of detail.competition.projects) {
        const order = await orderFor(p);
        expect(order.status, await order.text()).toBe(201);
      }
      expect((await orderFor(detail.competition.projects[0])).status).toBe(409);
      if (mode === 'self_service') {
        const division = detail.competition.projects.find((p: { device: string }) => p.device === 'smart');
        for (const user of [2, 4]) {
          expect((await post('/v1/platform/orders', { items: [{ eventTicketTypeId: division.id, quantity: 1, device: 'smart' }] }, user)).status).toBe(201);
        }
      }
      const [entry] = await db.unsafe(`SELECT r.id FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
        WHERE r.event_id=$1 AND t.competition_device='ordinary'`, [draft.id]);
      await db.unsafe("UPDATE platform_events SET starts_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [draft.id]);
      await db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '1 minute' WHERE event_id=$1", [draft.id]);
      const registration = base + '/registrations/' + entry.id;
      const watchPath = `${base}/${draft.id}/solo-watch`;
      const guest = { headers: { 'Test-Guest': '1' } };
      const watchSeat = () => app.request(`${watchPath}?entry=${entry.id}`, guest);
      expect(await (await app.request(watchPath, guest)).json()).toEqual({ serverNow: expect.any(String), seats: [] });
      expect((await watchSeat()).status).toBe(404);
      if (mode === 'offline') {
        expect((await post(registration + '/check-in', {})).status).toBe(409);
        expect((await post(base + '/' + draft.id + '/offline-results', { results: [{ registrationId: entry.id, attempts: scores }] })).status).toBe(403);
        const result = await post(base + '/' + draft.id + '/offline-results', { results: [{ registrationId: entry.id, attempts: scores }] }, 1);
        expect(result.status, await result.text()).toBe(200);
        expect((await watchSeat()).status).toBe(404);
      } else {
        const pendingArena = await app.request(registration + '/arena');
        expect(pendingArena.status).toBe(200);
        expect(await pendingArena.json()).toMatchObject({ checkedIn: false, seated: false, startsAt: null, scramble: null, roomId: null });
        expect(await db.unsafe(`SELECT ar.id FROM platform_competition_arena_rounds ar
          JOIN platform_competition_sessions s ON s.id=ar.session_id WHERE s.event_id=$1 AND ar.device='ordinary'`, [draft.id])).toEqual([]);
        expect((await post(registration + '/self-attempts/next', {})).status).toBe(409);
        expect((await post(registration + '/check-in', {})).status).toBe(409);
        expect((await post(registration + '/check-in', cameraCheckIn)).status).toBe(200);
        expect((await post(registration + '/self-attempts/next', {}, 4)).status).toBe(403);
        expect((await post(registration + '/arena', {})).status).toBe(200);
        const arena = (id: string, user = 3) => app.request(id + '/arena', { headers: { 'Test-User': String(user) } });
        for (const [index, score] of scores.entries()) {
          const next = await arena(registration);
          const body = await next.json();
          expect(next.status, JSON.stringify(body)).toBe(200);
          expect(body.roundNumber).toBe(index + 1);
          expect(body.scramble).toBeNull();
          await db.unsafe("UPDATE platform_competition_arena_rounds SET starts_at=clock_timestamp()-INTERVAL '1 minute' WHERE id=$1", [body.roomId]);
          await db.unsafe("UPDATE platform_competition_attempts SET issued_at=clock_timestamp()-INTERVAL '1 minute' WHERE registration_id=$1 AND attempt_number=$2", [entry.id, index + 1]);
          expect(await (await arena(registration)).json()).toMatchObject({ roundNumber: index + 1, scramble: expect.any(String) });
          const complete = registration + '/self-attempts/' + (index + 1) + '/complete';
          if (index === 0) {
            expect((await watchSeat()).status).toBe(404);
            expect(await (await app.request(watchPath, guest)).json()).toMatchObject({ seats: [] });
            const phase = (phase: string) => post(registration + '/arena/phase', { attemptNumber: 1, phase });
            // The start signal arrives just before the two-second result.
            await db.unsafe("UPDATE platform_competition_attempts SET issued_at=clock_timestamp()-INTERVAL '2 seconds' WHERE registration_id=$1 AND attempt_number=1", [entry.id]);
            expect((await phase('abandoned')).status).toBe(409);
            expect((await phase('solving')).status).toBe(200);
            if (action === 'abandon') {
              expect(await (await phase('abandoned')).json()).toEqual({ dnfReason: 'abandoned' });
              expect(await db.unsafe('SELECT penalty,dnf_reason FROM platform_competition_attempts WHERE registration_id=$1 AND attempt_number=1', [entry.id]))
                .toEqual([{ penalty: 'DNF', dnf_reason: 'abandoned' }]);
              return;
            }
            const tooLong = await post(complete, { centiseconds: 6000, penalty: 'none' });
            expect(tooLong.status).toBe(400);
            expect(await tooLong.text()).toContain('The result exceeds the time since the attempt was issued');
            const clipId = randomUUID();
            await db.unsafe(`INSERT INTO platform_competition_evidence(id,registration_id,uploaded_by,mime,size_bytes,attempt_number)
              VALUES($1,$2,3,'video/mp4',100,1)`, [clipId, entry.id]);
            expect((await post(complete, { ...score, recordingEvidenceId: randomUUID() })).status).toBe(400);
            const attached = await post(complete, score);
            expect(attached.status, await attached.clone().text()).toBe(200);
            const listEvidence = (user: string) => app.request(registration + '/evidence', { headers: { 'Test-User': user } });
            expect(await (await listEvidence('1')).json()).toMatchObject({ evidence: [{ id: clipId, attemptNumber: 1 }] });
            expect((await listEvidence('4')).status).toBe(403);
            const review = registration + '/review-clear';
            expect((await post(review, { attemptNumber: 1, decision: 'approve' }, 4)).status).toBe(403);
            expect((await post(review, { attemptNumber: 1, decision: 'approve' }, 1)).status).toBe(400);
            const cleared = await post(review, { attemptNumber: 1, decision: 'approve', evidenceId: clipId }, 1);
            expect(cleared.status, await cleared.clone().text()).toBe(200);
            expect(await cleared.json()).toMatchObject({ reviewRequired: false, centiseconds: score.centiseconds, penalty: 'none' });
            continue;
          }
          const response = await post(complete, score);
          expect(response.status, JSON.stringify(await response.clone().json())).toBe(200);
          expect(await response.json()).toEqual({ finished: index === 4 });
        }
        expect((await watchSeat()).status).toBe(404);
      }
      let replayEndpoint: string | undefined;
      if (mode === 'self_service') {
        const [late, entry, peer] = await db.unsafe(`SELECT r.id FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
          WHERE r.event_id=$1 AND t.competition_device='smart' ORDER BY r.user_id`, [draft.id]);
        const smart = base + '/registrations/' + entry.id;
        const opponent = base + '/registrations/' + peer.id;
        const snapshot = (entry: string, user: number) => app.request(entry + '/arena', { headers: { 'Test-User': String(user) } }).then(res => res.json());
        expect(await snapshot(smart, 3)).toMatchObject({ checkedIn: false, roomId: expect.any(String), seated: true, scramble: expect.any(String), credentials: null });
        expect((await post(smart + '/arena', {})).status).toBe(409);
        for (const invalid of [{}, { ...smartCheckIn, deviceBrand: ' ' }, { ...smartCheckIn, deviceName: 'x'.repeat(101) },
          { ...smartCheckIn, facelets: 'U'.repeat(54) }, { ...smartCheckIn, facelets: 'X' + smartCheckIn.facelets.slice(1) },
          { ...smartCheckIn, facelets: smartCheckIn.facelets.slice(1) }, { ...smartCheckIn, facelets: smartCheckIn.facelets + ' ' }]) {
          expect((await post(smart + '/check-in', invalid)).status).toBe(400);
        }
        expect((await db.unsafe('SELECT checked_in_at FROM platform_event_registrations WHERE id=$1', [entry.id]))[0].checked_in_at).toBeNull();
        expect((await post(smart + '/check-in', smartCheckIn)).status).toBe(200);
        const ready = await post(smart + '/arena', {});
        expect(ready.status, await ready.clone().text()).toBe(200);
        const initial = await snapshot(smart, 3);
        expect(initial).toMatchObject({ roundNumber: 1, seated: true, scramble: expect.any(String) });
        const [scheduled] = await db.unsafe('SELECT starts_at FROM platform_competition_sessions WHERE event_id=$1', [draft.id]);
        expect(Date.parse(initial.startsAt)).toBe(+scheduled.starts_at);
        expect(await db.unsafe('SELECT registration_id FROM platform_competition_attempts WHERE registration_id=$1', [late.id]))
          .toEqual([{ registration_id: late.id }]);
        await db.unsafe("UPDATE platform_competition_arena_rounds SET starts_at=clock_timestamp()-INTERVAL '30 seconds' WHERE id=$1", [initial.roomId]);
        await db.unsafe('UPDATE platform_competition_attempts SET issued_at=(SELECT starts_at FROM platform_competition_arena_rounds WHERE id=$1) WHERE arena_round_id=$1', [initial.roomId]);
        const first = await snapshot(smart, 3);
        const liveApi = await import('../src/platform/competition_live.js');
        const liveResponse = await app.request(`${watchPath}?entry=${entry.id}`, guest);
        expect(liveResponse.status, await liveResponse.clone().text()).toBe(200);
        const watched = (await liveResponse.json()).seats[0];
        expect(watched).toMatchObject({ id: entry.id, device: 'smart', attemptNumber: 1, status: 'active',
          live: { roomId: first.roomId, playerId: expect.stringMatching(/^[a-f0-9]{16}$/), round: 1 } });
        expect(watched).not.toHaveProperty('liveUser');
        expect(watched).not.toHaveProperty('scramble');
        expect(await liveApi.authorizeCompetitionPublisher(first.roomId, first.credentials)).toBe('publish-only');
        const scope = await liveApi.authorizeCompetitionWatch(watched.live.roomId, watched.live.credentials);
        expect(scope && Array.from(scope.players.entries())).toEqual([[first.credentials.playerId, watched.live.playerId]]);
        expect(await liveApi.authorizeCompetitionWatch(first.roomId, first.credentials)).toBe(false);
        expect(await liveApi.authorizeCompetitionPublisher(first.roomId, watched.live.credentials)).toBe(false);
        expect(await liveApi.authorizeCompetitionWatch(randomUUID(), watched.live.credentials)).toBe(false);
        expect(first.scramble).toEqual(expect.any(String));
        expect(first.players.map((player: { id: string }) => player.id).sort()).toEqual([late.id, entry.id, peer.id].sort());
        expect(await (await myEntries(4)).json()).toMatchObject({
          entries: [expect.objectContaining({ registrationId: peer.id, device: 'smart', action: 'check_in' })],
        });
        expect(await snapshot(opponent, 4)).toMatchObject({ checkedIn: false, roomId: first.roomId, seated: true, scramble: first.scramble, credentials: null });
        expect((await post(opponent + '/check-in', smartCheckIn, 4)).status).toBe(200);
        expect(await snapshot(opponent, 4)).toMatchObject({ checkedIn: true, roomId: first.roomId, seated: true, scramble: first.scramble, credentials: expect.any(Object) });
        expect((await post(opponent + '/arena', {}, 4)).status).toBe(200);
        expect(await snapshot(opponent, 4)).toMatchObject({ checkedIn: true, seated: true, roundNumber: 1, startsAt: first.startsAt, scramble: first.scramble });
        const { authorizeCompetitionLive } = await import('../src/platform/competition_live.js');
        expect(await authorizeCompetitionLive(first.roomId, first.credentials)).toBe(true);
        expect(await authorizeCompetitionLive(first.roomId, { ...first.credentials, playerId: '000004' })).toBe(false);
        const endpoint = smart + '/attempts/1/telemetry';
        replayEndpoint = endpoint;
        const bind = { serverIssuedAt: first.startsAt, scramble: first.scramble, startFacelets: smartCubeTargetFacelets(first.scramble), lateConnection: true };
        const start = await post(endpoint + '/start', bind);
        expect(start.status, await start.clone().text()).toBe(201);
        const { runId } = await start.json();
        expect((await db.unsafe('SELECT late_device_connection FROM platform_competition_attempts WHERE registration_id=$1', [entry.id]))[0])
          .toEqual({ late_device_connection: true });
        await db.unsafe("UPDATE platform_competition_device_reports SET started_at=clock_timestamp()-INTERVAL '25 seconds' WHERE registration_id=$1", [entry.id]);
        await db.unsafe("UPDATE platform_competition_attempts SET inspect_at=clock_timestamp()-INTERVAL '25 seconds' WHERE registration_id=$1", [entry.id]);
        const autoStarted = await snapshot(smart, 3);
        expect(Date.parse(autoStarted.solveAt) - Date.parse(autoStarted.inspectAt)).toBe(16_300);
        const inverse = (first.scramble as string).split(/\s+/).reverse();
        const moves = inverse.map((move, index) => ({
          move: move.endsWith("'") ? move.slice(0, -1) : move.endsWith('2') ? move : move + "'", elapsedMs: Math.round((index + 1) * 4500 / inverse.length),
        }));
        const report = { ...bind, runId, durationMs: 4500, inspectionMs: 16300, moves, endFacelets: SOLVED_SMART_CUBE_FACELETS,
          deviceBrand: 'fixture', disconnected: false };
        expect((await post(smart + '/self-attempts/1/complete', scores[0])).status).toBe(409);
        expect((await post(endpoint, { ...report, moves: [{ move: 'R', elapsedMs: 0 }] })).status).toBe(400);
        const telemetry = await post(endpoint, report);
        expect(telemetry.status, await telemetry.text()).toBe(201);
        expect(await snapshot(smart, 3)).toMatchObject({ roundNumber: 1, scramble: first.scramble });
        expect((await db.unsafe("SELECT centiseconds,penalty,review_required FROM platform_competition_attempts WHERE registration_id=$1", [entry.id]))[0])
          .toMatchObject({ centiseconds: 450, penalty: 'none', review_required: false });
        const earlyAbandon = await post(opponent + '/arena/phase', { attemptNumber: 1, phase: 'abandoned' }, 4);
        expect(earlyAbandon.status).toBe(409);
        expect((await post(smart + '/arena/phase', { attemptNumber: 1, phase: 'abandoned' }, 4)).status).toBe(403);
        expect(await (await app.request(replayEndpoint, { headers: { 'Test-User': '3' } })).json())
          .toMatchObject({ report: { durationMs: 4500, moves: expect.any(Array) } });
        await db.unsafe("UPDATE platform_competition_arena_rounds SET starts_at=clock_timestamp()-INTERVAL '120 seconds' WHERE id=$1", [first.roomId]);
        await db.unsafe('UPDATE platform_competition_attempts SET issued_at=(SELECT starts_at FROM platform_competition_arena_rounds WHERE id=$1) WHERE arena_round_id=$1 AND attempt_number=1', [first.roomId]);
        const countdown = await snapshot(smart, 3);
        expect(countdown).toMatchObject({ roundNumber: 2, scramble: null, players: expect.arrayContaining([
          expect.objectContaining({ id: peer.id, attempts: [expect.objectContaining({ penalty: 'DNF', dnfReason: 'scramble_timeout' })] }),
        ]) });
        expect(Date.parse(countdown.startsAt) - Date.parse(countdown.serverNow)).toBeGreaterThan(6000);
        expect(Date.parse(countdown.startsAt) - Date.parse(countdown.serverNow)).toBeLessThanOrEqual(7000);
        const list = await app.request(smart + '/attempts', { headers: { 'Test-User': '3' } }).then(res => res.json());
        expect(list.attempts).toEqual([expect.objectContaining({ attemptNumber: 1, synchronized: true })]);
        expect((await post(opponent + '/arena/phase', { attemptNumber: 2, phase: 'disconnected' }, 4)).status).toBe(409);
        await db.unsafe("UPDATE platform_competition_arena_rounds SET starts_at=clock_timestamp()-INTERVAL '140 seconds' WHERE id=$1", [first.roomId]);
        await db.unsafe("UPDATE platform_competition_attempts SET issued_at=clock_timestamp()-INTERVAL '90 seconds' WHERE arena_round_id=$1 AND attempt_number=2", [first.roomId]);
        await db.unsafe("UPDATE platform_competition_arena_rounds SET starts_at=clock_timestamp()-INTERVAL '90 seconds' WHERE id=$1", [first.roomId]);
        const second = await snapshot(smart, 3);
        expect(await snapshot(opponent, 4)).toMatchObject({ roundNumber: 2, scramble: second.scramble });
        const lateSeat = base + '/registrations/' + late.id;
        expect((await post(lateSeat + '/check-in', smartCheckIn, 2)).status).toBe(200);
        const joins = await Promise.all([post(lateSeat + '/arena', {}, 2), post(lateSeat + '/arena', {}, 2)]);
        for (const join of joins) expect(join.status, await join.clone().text()).toBe(200);
        const lateSnapshots = await Promise.all([snapshot(lateSeat, 2), snapshot(lateSeat, 2)]);
        for (const joined of lateSnapshots) expect(joined).toMatchObject({
          roomId: first.roomId, roundNumber: 2, seated: true, scramble: second.scramble,
          players: expect.arrayContaining([{ id: late.id, name: expect.any(String), wcaId: null, countryCode: null, attempts: [
            expect.objectContaining({ attemptNumber: 1, penalty: 'DNF', replay: false }),
            expect.objectContaining({ attemptNumber: 2, penalty: null }),
          ] }]),
        });
        expect(await db.unsafe('SELECT attempt_number,scramble FROM platform_competition_attempts WHERE registration_id=$1 ORDER BY attempt_number', [late.id]))
          .toEqual([{ attempt_number: 1, scramble: first.scramble }, { attempt_number: 2, scramble: second.scramble }]);
        expect(await (await post(lateSeat + '/arena/phase', { attemptNumber: 2, phase: 'disconnected' }, 2)).json()).toEqual({ dnfReason: 'disconnected' });
        const lost = await post(opponent + '/arena/phase', { attemptNumber: 2, phase: 'disconnected' }, 4);
        expect(await lost.json()).toEqual({ dnfReason: 'disconnected' });
        await db.unsafe("UPDATE platform_competition_attempts SET inspect_at=clock_timestamp()-INTERVAL '137 seconds' WHERE registration_id=$1 AND attempt_number=2", [entry.id]);
        const { sweepCompetitionArenas } = await import('../src/platform/competition_arena.js');
        const { platformTransaction } = await import('../src/platform/db.js');
        await platformTransaction(sweepCompetitionArenas);
        expect(await snapshot(smart, 3)).toMatchObject({ roundNumber: 3, scramble: null, players: expect.arrayContaining([
          expect.objectContaining({ id: entry.id, attempts: [expect.anything(), expect.objectContaining({ penalty: 'DNF', dnfReason: 'solve_timeout' })] }),
        ]) });
        await db.unsafe(`UPDATE platform_competition_attempts SET issued_at=NOW()-INTERVAL '5 seconds',
          inspect_at=NOW()-INTERVAL '4 seconds',solve_at=NOW()-INTERVAL '2 seconds'
          WHERE registration_id=$1 AND attempt_number=3`, [entry.id]);
        const abandonKey = randomUUID();
        const abandon = () => app.request(smart + '/arena/phase', { method: 'POST', headers: {
          'Content-Type': 'application/json', 'Idempotency-Key': abandonKey, 'Test-User': '3',
        }, body: JSON.stringify({ attemptNumber: 3, phase: 'abandoned' }) });
        const result = await abandon();
        expect(result.status, await result.clone().text()).toBe(200);
        expect(await result.json()).toEqual({ dnfReason: 'abandoned' });
        expect((await abandon()).headers.get('Idempotency-Replayed')).toBe('true');
        expect(await db.unsafe("SELECT penalty,dnf_reason FROM platform_competition_attempts WHERE registration_id=$1 AND attempt_number=3", [entry.id]))
          .toEqual([{ penalty: 'DNF', dnf_reason: 'abandoned' }]);
      }
      expect(await (await app.request(base + '/' + draft.id + '/results')).json()).toMatchObject({
        results: [{ id: entry.id, device: 'ordinary', rank: mode === 'self_service' ? null : 1, averageCentiseconds: 1400, attempts: scores }],
      });
      if (replayEndpoint) {
        const changed = await post(registration + '/review-clear', { attemptNumber: 5, decision: 'DNF', note: 'Fixture footage shows an unsolved cube' }, 1, true);
        expect(changed.status, await changed.clone().text()).toBe(200);
        expect(await changed.json()).toMatchObject({ reviewRequired: false, centiseconds: null, penalty: 'DNF' });
        expect(await db.unsafe(`SELECT metadata FROM platform_audit_events WHERE resource_id=$1 AND action='competition.self_attempt_review' ORDER BY occurred_at`, [entry.id]))
          .toMatchObject([{ metadata: { attemptNumber: 1, decision: 'approve' } }, { metadata: { attemptNumber: 5, decision: 'DNF', previous: scores[4] } }]);
        expect(await (await app.request(base + '/' + draft.id + '/results')).json()).toMatchObject({
          results: [{ id: entry.id, rank: null, reviewRequired: true, averageCentiseconds: 1400, attempts: [...scores.slice(0,4), { centiseconds: null, penalty: 'DNF' }] }],
        });
        const fullRecording = randomUUID();
        await db.unsafe(`INSERT INTO platform_competition_evidence(id,registration_id,uploaded_by,mime,size_bytes)
          VALUES($1,$2,3,'video/mp4',100)`, [fullRecording, entry.id]);
        for (const attemptNumber of [2, 3, 4]) {
          expect((await post(registration + '/review-clear', { attemptNumber, decision: 'approve', evidenceId: fullRecording }, 1)).status).toBe(200);
        }
        expect(await (await app.request(base + '/' + draft.id + '/results')).json()).toMatchObject({
          results: [{ id: entry.id, rank: 1, reviewRequired: false }],
        });
        const guest = { headers: { 'Test-Guest': '1' } };
        expect((await app.request(replayEndpoint, guest)).status).toBe(401);
        expect((await app.request(replayEndpoint, { headers: { 'Test-User': '1' } })).status).toBe(403);
        expect(await (await app.request(replayEndpoint, { headers: { 'Test-User': '3' } })).json()).toMatchObject({ report: { deviceBrand: 'fixture' } });
        await db.unsafe("UPDATE platform_events SET ends_at=NOW()-INTERVAL '1 second' WHERE id=$1", [draft.id]);
        await db.unsafe("UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '2 minutes' WHERE event_id=$1", [draft.id]);
        await db.unsafe("UPDATE platform_competition_sessions SET ends_at=NOW()-INTERVAL '1 second' WHERE event_id=$1", [draft.id]);
        expect((await post(base + '/' + draft.id + '/close-sessions', {}, 1, true)).status).toBe(200);
        expect((await post(base + '/' + draft.id + '/finalize', {}, 1, true)).status).toBe(200);
        const replay = await app.request(replayEndpoint, guest);
        expect(replay.status, await replay.clone().text()).toBe(200);
        expect(await replay.json()).toMatchObject({ report: { scramble: expect.any(String), durationMs: 4500, moves: expect.any(Array), inspectionMs: 16300 } });
        const scoreboard = await (await app.request(base + '/' + draft.id + '/results')).json();
        expect(scoreboard.results.find((row: { replayAttempts?: number[] }) => row.replayAttempts?.length).replayAttempts).toEqual([1]);
        expect((await post(registration + '/review-clear', { attemptNumber: 2, decision: 'approve' }, 1, true)).status).toBe(409);
      }
    }
  }, 30000);

  async function createBracket(slug: string, users: number[], device: 'ordinary' | 'smart' = 'ordinary', lobby = false) {
    const base = '/v1/platform/competitions';
    const time = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();
    const post = (path: string, body: unknown, user: number, admin = false) => app.request(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(),
        'Test-User': String(user), ...(admin ? { 'Test-Admin': '1' } : {}) }, body: JSON.stringify(body),
    });
    const create = await post(base + '/drafts', {
      titleEn: 'Bracket test', organizationId: org, slug, format: 'advancement',
      supervisionMode: device === 'smart' ? 'self_service' : 'offline',
      ...(device === 'ordinary' ? { offlineVenue: { city: 'Shanghai', address: 'Venue' } } : {}),
      registrationOpensAt: time(-2), registrationClosesAt: time(1), startsAt: time(2), endsAt: time(4),
      refundPolicy: 'Refund policy', recordingPolicy: 'Recording policy',
      projects: [{ project: '333', device, amountMinor: 0, capacity: 16 }],
    }, 1, true);
    const draft = await create.json();
    expect(create.status, JSON.stringify(draft)).toBe(201);
    const path = base + '/' + draft.id;
    const published = await post(path + '/submit', {}, 1, true);
    expect(published.status, await published.clone().text()).toBe(200);
    expect(await published.json()).toMatchObject({ status: 'published' });
    expect((await post(path + '/brackets/generate', {}, 1)).status).toBe(409);
    const detail = (await (await app.request(path)).json()).competition;
    for (const user of users) {
      const order = await post('/v1/platform/orders', { clientOrderKey: randomUUID(),
        items: [{ sellableType: 'event_ticket', eventTicketTypeId: detail.projects[0].id, quantity: 1, device }],
      }, user);
      expect(order.status, await order.text()).toBe(201);
    }
    if (device === 'ordinary') {
      // Restore historical ordinary self-service seats only after registration.
      // New smart self-service games always use production verification defaults.
      await db.unsafe("UPDATE platform_competitions SET supervision_mode='self_service', offline_venue=NULL WHERE event_id=$1", [draft.id]);
      await db.unsafe("UPDATE platform_competition_sessions SET session_kind='self_service' WHERE event_id=$1", [draft.id]);
      await db.unsafe('INSERT INTO legacy_bracket_fixture VALUES($1)', [draft.id]);
    }
    await db.unsafe(`UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '2 minutes' WHERE event_id=$1`, [draft.id]);
    const startOffset = lobby ? '3 minutes' : '-1 minute';
    await db.unsafe("UPDATE platform_events SET starts_at=NOW()+$2::interval WHERE id=$1", [draft.id, startOffset]);
    await db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()+$2::interval WHERE event_id=$1", [draft.id, startOffset]);
    if (!lobby && device === 'ordinary') {
      const entrants = await db.unsafe('SELECT id,user_id FROM platform_event_registrations WHERE event_id=$1', [draft.id]);
      for (const { id, user_id } of entrants) {
        expect((await post(base + '/registrations/' + id + '/check-in', cameraCheckIn, Number(user_id))).status).toBe(200);
      }
    }
    const generations = await Promise.all([post(path + '/brackets/generate', {}, 1), post(path + '/brackets/generate', {}, 1)]);
    for (const response of generations) expect(response.status, await response.text()).toBe(200);
    const read = async () => {
      const response = await app.request(path + '/brackets');
      expect(response.status, await response.clone().text()).toBe(200);
      return response.json();
    };
    return { base, eventId: draft.id, path, post, read };
  }

  it('serves a read-only watch snapshot to guests and keeps test competitions restricted', async () => {
    const ordinary = await createBracket('watch-ordinary-bracket', [2, 3]);
    const ordinaryMatch = (await ordinary.read()).matches.find((row: { status: string }) => row.status === 'ready');
    expect((await app.request(`${ordinary.path}/matches/${ordinaryMatch.id}/watch`)).status).toBe(404);
    const { base, eventId, path, post, read } = await createBracket('watch-smart-bracket', [2, 3], 'smart');
    const match = (await read()).matches.find((row: { status: string }) => row.status === 'ready');
    const watch = `${path}/matches/${match.id}/watch`;
    const seat = `${base}/matches/${match.id}`;
    const guest = { headers: { 'Test-Guest': '1' } };
    const ready = await app.request(watch, guest);
    expect(ready.status, await ready.clone().text()).toBe(200);
    expect(ready.headers.get('Cache-Control')).toContain('no-store');
    expect(await ready.json()).toMatchObject({ status: 'ready', history: [] });
    expect((await app.request(seat, guest)).status).toBe(401);
    expect((await post(`${seat}/ready`, { gameNumber: 1 }, 5)).status).toBe(403);
    expect((await app.request(`${base}/${event}/matches/${match.id}/watch`, guest)).status).toBe(404);

    const [a, b] = await Promise.all([match.playerA, match.playerB].map(async (id: string) =>
      Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id)));
    for (const [registration, user] of [[match.playerA, a], [match.playerB, b]]) {
      expect((await post(`${base}/registrations/${registration}/check-in`, smartCheckIn, user)).status).toBe(200);
    }
    for (const player of [a, b]) expect((await post(`${seat}/ready`, { gameNumber: 1 }, player)).status).toBe(200);
    const running = await app.request(watch, guest);
    const payload = await running.json();
    expect(payload).toEqual({
      serverNow: expect.any(String), project: '333', device: 'smart', status: 'in_progress',
      side: match.side, round: match.round, number: match.number, bestOf: 3, gameNumber: 1, startsAt: expect.any(String),
      winner: null, live: null, history: [], players: ['a', 'b'].map(side => ({ side, score: 0, ready: true,
        name: expect.any(String), countryCode: null, wcaId: null, inspectAt: null, solveAt: null, result: null })),
    });
    await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '30 seconds',
      inspect_a_at=NOW()-INTERVAL '20 seconds',solve_a_at=NOW()-INTERVAL '15 seconds',
      result_b='{"centiseconds":null,"penalty":"DNF","dnfReason":"abandoned"}'::jsonb WHERE match_id=$1`, [match.id]);
    const active = await (await app.request(watch, guest)).json();
    expect(active).toMatchObject({ players: [
      { inspectAt: expect.any(String), solveAt: expect.any(String), result: null },
      { result: { centiseconds: null, penalty: 'DNF' } },
    ], live: { roomId: match.id, round: 1, playerA: expect.stringMatching(/^[a-f0-9]{16}$/), playerB: expect.stringMatching(/^[a-f0-9]{16}$/) } });
    expect(active).not.toHaveProperty('scramble');
    const liveApi = await import('../src/platform/competition_live.js');
    const scope = await liveApi.authorizeCompetitionWatch(match.id, active.live.credentials);
    expect(scope && [...scope.players.values()].sort()).toEqual([active.live.playerA, active.live.playerB].sort());
    expect(await liveApi.authorizeCompetitionPublisher(match.id, active.live.credentials)).toBe(false);
    await db.unsafe(`UPDATE platform_competition_match_games SET resolved_at=NOW(),winner_registration_id=$2,
      result_a='{"centiseconds":1110,"penalty":"none"}'::jsonb WHERE match_id=$1`, [match.id, match.playerA]);
    await db.unsafe(`UPDATE platform_competition_matches SET status='completed',score_a=2,winner_registration_id=$2 WHERE id=$1`, [match.id, match.playerA]);
    expect(await (await app.request(watch, guest)).json()).toMatchObject({ status: 'completed', winner: 'a',
      history: [{ gameNumber: 1, winner: 'a', resultA: { centiseconds: 1110, penalty: 'none' }, resultB: { centiseconds: null, penalty: 'DNF' } }] });

    expect(await liveApi.authorizeCompetitionWatch(match.id, active.live.credentials)).toBe(false);

    await db.unsafe(`UPDATE platform_competitions SET is_test=true WHERE event_id=$1`, [eventId]);
    expect((await app.request(watch, guest)).status).toBe(404);
    expect((await app.request(watch, { headers: { Authorization: 'Bearer test', 'Test-User': '5' } })).status).toBe(404);
    expect((await app.request(watch, { headers: { Authorization: 'Bearer test', 'Test-User': String(b) } })).status).toBe(200);
    await db.unsafe(`UPDATE platform_events SET status='cancelled' WHERE id=$1`, [eventId]);
    expect((await app.request(watch, { headers: { Authorization: 'Bearer test', 'Test-User': String(b) } })).status).toBe(404);
  });

  it('opens the first duel after both players check in while the rest of the division is absent', async () => {
    const { base, eventId, post, read } = await createBracket(
      'check-in-bracket-early', [2, 3, 4, 5], 'smart', true,
    );
    const { matches } = await read();
    const tables = matches.filter((match: { round: number; side: string }) => match.side === 'winners' && match.round === 1);
    expect(tables).toHaveLength(2);
    const registrations = await db.unsafe('SELECT id,user_id FROM platform_event_registrations WHERE event_id=$1', [eventId]);
    const userFor = (id: string) => Number(registrations.find(row => row.id === id)?.user_id);
    const checkIn = (id: string) => post(base + '/registrations/' + id + '/check-in', smartCheckIn, userFor(id));
    const { id, playerA, playerB } = tables[0];
    const seat = base + '/matches/' + id;
    const get = () => app.request(seat, { headers: { 'Test-User': String(userFor(playerA)) } }).then(response => response.json());
    expect(await get()).toMatchObject({ canPlay: true, checkedIn: false, credentials: null, scramble: null });
    expect((await checkIn(playerA)).status).toBe(200);
    const checked = await get();
    expect(checked).toMatchObject({ checkedIn: true, credentials: expect.any(Object), scramble: null });
    const { authorizeCompetitionLive } = await import('../src/platform/competition_live.js');
    expect(await authorizeCompetitionLive(id, checked.credentials)).toBe(true);
    expect((await checkIn(playerB)).status).toBe(200);
    for (const player of [playerA, playerB]) {
      expect((await post(seat + '/ready', { gameNumber: 1 }, userFor(player))).status).toBe(200);
    }
    expect((await get()).opponentReady).toBe(true);
    expect((await db.unsafe('SELECT COUNT(*)::int AS checked FROM platform_event_registrations WHERE event_id=$1 AND checked_in_at IS NOT NULL', [eventId]))[0].checked).toBe(2);
    expect(await get()).toMatchObject({ status: 'in_progress', startAt: expect.any(String), scramble: null });
    expect((await db.unsafe('SELECT scramble FROM platform_competition_match_games WHERE match_id=$1', [id]))[0].scramble).toEqual(expect.any(String));
  });

  it('runs a three-player double-elimination bracket through a bye, loser drop, draw and BO5 final', async () => {
    const { base, eventId, path, post, read } = await createBracket('bracket-test', [2, 3, 4]);
    expect(await (await myEntries(2)).json()).toMatchObject({ entries: expect.arrayContaining([
      expect.objectContaining({ competitionId: eventId, action: 'enter_bracket' }),
    ]) });
    const { matches } = await read();
    expect(matches.filter((match: { side: string; round: number }) => match.side === 'winners' && match.round === 1)).toEqual([
      expect.objectContaining({ status: 'bye', playerB: null, winner: expect.any(String) }),
      expect.objectContaining({ status: 'ready', playerA: expect.any(String), playerB: expect.any(String) }),
    ]);
    const userFor = async (id: string) => Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id);
    const play = async (match: { id: string; playerA: string; playerB: string }, outcomes: Array<'a' | 'b' | 'tie'>) => {
      const seat = base + '/matches/' + match.id;
      const a = await userFor(match.playerA), b = await userFor(match.playerB);
      const get = (user: number) => app.request(seat, { headers: { 'Test-User': String(user) } });
      expect((await get(1)).status).toBe(403);
      for (const [index, outcome] of outcomes.entries()) {
        const gameNumber = index + 1;
        for (const ready of index === 0 ? await Promise.all([post(seat + '/ready', { gameNumber }, a), post(seat + '/ready', { gameNumber }, b)]) : []) {
          expect(ready.status, await ready.text()).toBe(200);
        }
        const [[game], before] = await Promise.all([
          db.unsafe(`SELECT start_at,GREATEST(ready_a_at,ready_b_at) AS ready_at FROM platform_competition_match_games WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber]),
          get(a),
        ]);
        const delay = +new Date(game.start_at as Date) - +new Date(game.ready_at as Date);
        const buffer = gameNumber === 1 ? 5000 : 7000;
        expect(delay).toBeGreaterThanOrEqual(buffer);
        expect(delay).toBeLessThan(buffer + 1000);
        expect((await read()).matches.find((row: { id: string }) => row.id === match.id))
          .toMatchObject({ status: 'in_progress', gameNumber });
        expect(await before.json()).toMatchObject({ gameNumber, scramble: null, ownReady: true, opponentReady: true });
        expect((await post(seat + '/result', { gameNumber, centiseconds: 1300, penalty: 'none' }, a)).status).toBe(409);
        await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '30 seconds' WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber]);
        const sides = await Promise.all([get(a).then(res => res.json()), get(b).then(res => res.json())]);
        expect(sides[0].scramble).toBe(sides[1].scramble);
        expect(sides[0].scramble).toEqual(expect.any(String));
        for (const user of [a, b]) {
          expect((await post(seat + '/phase', { gameNumber, phase: 'inspecting' }, user)).status).toBe(200);
          const phase = await post(seat + '/phase', { gameNumber, phase: 'solving' }, user);
          expect(phase.status, await phase.text()).toBe(200);
        }
        await db.unsafe(`UPDATE platform_competition_match_games SET
          inspect_a_at=inspect_a_at-INTERVAL '20 seconds',inspect_b_at=inspect_b_at-INTERVAL '20 seconds',
          solve_a_at=solve_a_at-INTERVAL '20 seconds',solve_b_at=solve_b_at-INTERVAL '20 seconds'
          WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber]);
        expect(await (await get(b)).json()).toMatchObject({ opponentPhase: 'solving' });
        const first = await post(seat + '/result', { gameNumber, centiseconds: outcome === 'b' ? 1400 : 1300, penalty: 'none' }, a);
        expect(first.status, await first.text()).toBe(200);
        const waiting = await (await get(b)).json();
        expect(waiting).toMatchObject({ ownResult: null, opponentFinished: true });
        expect(waiting).not.toHaveProperty('opponentResult');
        const second = await post(seat + '/result', { gameNumber, centiseconds: outcome === 'a' ? 1400 : 1300, penalty: 'none' }, b);
        expect(second.status, await second.text()).toBe(200);
        expect(await (await get(a)).json()).toMatchObject({
          scramble: null,
          lastGame: { gameNumber, winner: outcome === 'a' ? 'own' : outcome === 'b' ? 'opponent' : 'draw',
            ownResult: { centiseconds: outcome === 'b' ? 1400 : 1300, penalty: 'none' },
            opponentResult: { centiseconds: outcome === 'a' ? 1400 : 1300, penalty: 'none' } },
        });
      }
    };
    const opener = matches.find((match: { side: string; round: number; status: string }) => match.side === 'winners' && match.round === 1 && match.status === 'ready');
    await play(opener, ['a', 'a']);
    let bracket = await read();
    const upper = bracket.matches.find((match: { side: string; round: number }) => match.side === 'winners' && match.round === 2);
    expect(upper).toMatchObject({ status: 'ready', playerB: opener.playerA });
    await play(upper, ['a', 'a']);
    bracket = await read();
    const lower = bracket.matches.find((match: { side: string; round: number }) => match.side === 'losers' && match.round === 2);
    expect(lower).toMatchObject({ status: 'ready', playerA: opener.playerB, playerB: opener.playerA });
    await play(lower, ['b', 'b']);
    bracket = await read();
    const final = bracket.matches.find((match: { side: string }) => match.side === 'grand_final');
    expect(final).toMatchObject({ bestOf: 5, status: 'ready', playerA: upper.playerA, playerB: opener.playerA });
    await play(final, ['a', 'b', 'tie', 'a', 'b', 'b']);
    bracket = await read();
    expect(bracket.matches.find((match: { id: string }) => match.id === final.id)).toMatchObject({
      bestOf: 5, status: 'completed', winner: final.playerB, scoreA: 2, scoreB: 3,
    });
    const reset = bracket.matches.find((match: { side: string; round: number }) => match.side === 'grand_final' && match.round === 2);
    expect(reset).toMatchObject({ bestOf: 5, status: 'ready', playerA: final.playerA, playerB: final.playerB });
    expect((await post(path + '/finalize', {}, 1, true)).status).toBe(409);
    const priorFinal = await app.request(base + '/matches/' + final.id, { headers: { 'Test-User': String(await userFor(final.playerA)) } });
    expect(await priorFinal.json()).toMatchObject({ nextStep: { outcome: 'pending_reset', nextMatchId: reset.id, nextMatchRound: 2, nextMatchStatus: 'ready' } });
    await play(reset, ['a', 'a', 'a']);
    bracket = await read();
    expect(bracket.standings.sort((a: { rank: number }, b: { rank: number }) => a.rank - b.rank)).toMatchObject([
      { id: final.playerA, rank: 1, wins: 7, matchWins: 2 },
      { id: final.playerB, rank: 2, wins: 7, matchWins: 3 },
      { id: opener.playerB, rank: 3, wins: 0, eliminationSide: 'losers', eliminationRound: 2 },
    ]);
    expect((await post(path + '/finalize', {}, 1, true)).status).toBe(200);
    expect((await db.unsafe(`SELECT e.status,c.finished_at<=NOW() AS ended,e.ends_at>NOW() AS cutoff_in_future
      FROM platform_events e JOIN platform_competitions c ON c.event_id=e.id WHERE e.id=$1`, [eventId]))[0])
      .toMatchObject({ status: 'completed', ended: true, cutoff_in_future: true });
  }, 30000);

  it('keeps the first inspection timestamp, applies the official +2 and forces both timeout paths', async () => {
    const { base, post, read } = await createBracket('timed-bracket', [2, 3]);
    const first = (await read()).matches.find((match: { status: string }) => match.status === 'ready');
    const seat = base + '/matches/' + first.id;
    const user = async (id: string) => Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id);
    const a = await user(first.playerA), b = await user(first.playerB);
    const get = (entrant: number) => app.request(seat, { headers: { 'Test-User': String(entrant) } });
    const phase = (entrant: number, gameNumber: number, action: string) => post(seat + '/phase', { gameNumber, phase: action }, entrant);
    async function begin(gameNumber: number, age: number) {
      if (gameNumber === 1) {
        expect((await post(seat + '/ready', { gameNumber }, a)).status).toBe(200);
        expect((await post(seat + '/ready', { gameNumber }, b)).status).toBe(200);
      }
      await db.unsafe('UPDATE platform_competition_match_games SET start_at=NOW()-make_interval(secs=>$3) WHERE match_id=$1 AND game_number=$2',
        [first.id, gameNumber, age]);
    }
    await begin(1, 30);
    expect(await (await phase(a, 1, 'timeout')).json()).toEqual({ inspectAt: null, solveAt: null });
    expect((await post(seat + '/result', { gameNumber: 1, centiseconds: 40, penalty: 'none' }, a)).status).toBe(409);
    const inside = await phase(a, 1, 'inspecting');
    expect(inside.status, await inside.clone().text()).toBe(200);
    const { inspectAt } = await inside.json();
    expect(await (await get(a)).json()).toMatchObject({ activeGame: { authoritativeTiming: true, gameNumber: 1, inspectAt } });
    expect(await (await phase(a, 1, 'inspecting')).json()).toMatchObject({ inspectAt });
    await db.unsafe("UPDATE platform_competition_match_games SET inspect_a_at=NOW()-INTERVAL '16 seconds' WHERE match_id=$1 AND game_number=1", [first.id]);
    expect((await phase(a, 1, 'solving')).status).toBe(200);
    const plusTwo = await post(seat + '/result', { gameNumber: 1, centiseconds: 40, penalty: 'none' }, a);
    expect(plusTwo.status, await plusTwo.clone().text()).toBe(200);
    expect(await plusTwo.json()).toMatchObject({ result: { centiseconds: 40, penalty: '+2' } });
    expect((await phase(b, 1, 'inspecting')).status).toBe(200);
    await db.unsafe("UPDATE platform_competition_match_games SET inspect_b_at=NOW()-INTERVAL '18 seconds' WHERE match_id=$1 AND game_number=1", [first.id]);
    const late = await phase(b, 1, 'solving');
    expect(await late.json()).toMatchObject({ result: { centiseconds: null, penalty: 'DNF' } });
    expect(await (await get(b)).json()).toMatchObject({ lastGame: { winner: 'opponent', ownResult: { penalty: 'DNF' }, opponentResult: { penalty: '+2' } } });
    await begin(2, 121);
    const expiredScramble = await phase(a, 2, 'timeout');
    expect(await expiredScramble.json()).toMatchObject({ inspectAt: null, result: { penalty: 'DNF' } });
    const { closeExpiredCompetitionGames } = await import('../src/routes/platform_competition_brackets.js');
    const { platformTransaction } = await import('../src/platform/db.js');
    await platformTransaction(closeExpiredCompetitionGames);
    expect(await (await get(a)).json()).toMatchObject({ activeGame: { gameNumber: 3, scramble: null }, lastGame: { gameNumber: 2, winner: 'draw', opponentResult: { penalty: 'DNF' } } });
  }, 30_000);

  it('allows time to confirm a stopped ordinary duel without extending the two-minute solve limit', async () => {
    const { base, post, read } = await createBracket('duel-confirmation', [2, 3]);
    const match = (await read()).matches.find((row: { status: string }) => row.status === 'ready');
    const [a, b] = await Promise.all([match.playerA, match.playerB].map(async (id: string) =>
      Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id)));
    const seat = base + '/matches/' + match.id;
    for (const player of [a, b]) expect((await post(seat + '/ready', { gameNumber: 1 }, player)).status).toBe(200);
    async function solve(gameNumber: number, age: number) {
      await db.unsafe("UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '3 seconds' WHERE match_id=$1 AND game_number=$2",
        [match.id, gameNumber]);
      for (const player of [a, b]) expect((await post(seat + '/phase', { gameNumber, phase: 'solving' }, player)).status).toBe(200);
      await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-make_interval(secs=>$3::double precision+3),
        inspect_a_at=NOW()-make_interval(secs=>$3),solve_a_at=NOW()-make_interval(secs=>$3),
        inspect_b_at=NOW()-make_interval(secs=>$3),solve_b_at=NOW()-make_interval(secs=>$3)
        WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber, age]);
    }
    await solve(1, 121);
    const { closeExpiredCompetitionGames } = await import('../src/routes/platform_competition_brackets.js');
    const { platformTransaction } = await import('../src/platform/db.js');
    await platformTransaction(closeExpiredCompetitionGames);
    const poll = await app.request(seat, { headers: { 'Test-User': String(b) } });
    expect(await poll.json()).toMatchObject({ gameNumber: 1, ownResult: null, opponentFinished: false });
    const result = async (player: number, gameNumber: number, centiseconds: number) =>
      (await post(seat + '/result', { gameNumber, centiseconds, penalty: 'none' }, player)).json();
    expect(await result(a, 1, 11800)).toMatchObject({ result: { centiseconds: 11800, penalty: 'none' } });
    expect(await result(b, 1, 12000)).toMatchObject({ result: { centiseconds: null, penalty: 'DNF' } });
    await solve(2, 126);
    expect(await result(a, 2, 11800)).toMatchObject({ result: { centiseconds: null, penalty: 'DNF' } });
    await platformTransaction(closeExpiredCompetitionGames);
    const settled = await app.request(seat, { headers: { 'Test-User': String(b) } });
    expect(await settled.json()).toMatchObject({ lastGame: { gameNumber: 2, ownResult: { penalty: 'DNF' } } });
  }, 30_000);

  it('records a voluntary duel DNF on the current game only', async () => {
    const { base, post, read } = await createBracket('abandoned-duel', [2, 3]);
    const match = (await read()).matches.find((row: { status: string }) => row.status === 'ready');
    const [a, b] = await Promise.all([match.playerA, match.playerB].map(async (id: string) =>
      Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id)));
    const seat = base + '/matches/' + match.id;
    for (const player of [a, b]) expect((await post(seat + '/ready', { gameNumber: 1 }, player)).status).toBe(200);
    await db.unsafe("UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '3 seconds' WHERE match_id=$1", [match.id]);
    const phase = (phase: string) => post(seat + '/phase', { gameNumber: 1, phase }, a);
    expect((await phase('abandoned')).status).toBe(409);
    const directStart = await phase('solving');
    expect(directStart.status).toBe(200);
    const direct = await directStart.json();
    expect(direct.solveAt).toBeTruthy();
    expect(direct.inspectAt).toBe(direct.solveAt);
    const result = { result: { centiseconds: null, penalty: 'DNF', dnfReason: 'abandoned' } };
    expect(await (await phase('abandoned')).json()).toMatchObject(result);
    expect(await (await phase('abandoned')).json()).toMatchObject(result);
    expect(await db.unsafe("SELECT result_a,result_b FROM platform_competition_match_games WHERE match_id=$1", [match.id]))
      .toEqual([{ result_a: result.result, result_b: null }]);
  }, 30_000);

  it('shares a smart duel scramble, scores automatic observation and advances after a Bluetooth loss', async () => {
    const { base, eventId, post, read } = await createBracket('arena-smart-duel', [2, 3], 'smart');
    const match = (await read()).matches.find((row: { status: string }) => row.status === 'ready');
    const [a, b] = await Promise.all([match.playerA, match.playerB].map(async (id: string) =>
      Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [id]))[0].user_id)));
    const seat = base + '/matches/' + match.id;
    const get = (user: number) => app.request(seat, { headers: { 'Test-User': String(user) } }).then(res => res.json());
    expect((await post(seat + '/ready', { gameNumber: 1 }, a)).status).toBe(409);
    await db.unsafe("UPDATE platform_competition_sessions SET starts_at=clock_timestamp()-INTERVAL '1 minute' WHERE event_id=$1", [eventId]);
    expect((await post(base + '/registrations/' + match.playerA + '/check-in', smartCheckIn, a)).status).toBe(200);
    expect((await post(base + '/registrations/' + match.playerB + '/check-in', smartCheckIn, b)).status).toBe(200);
    expect((await post(seat + '/ready', { gameNumber: 1 }, a)).status).toBe(200);
    expect(await get(b)).toMatchObject({ ownReady: false, opponentReady: true, scramble: null });
    expect((await post(seat + '/ready', { gameNumber: 1 }, b)).status).toBe(200);
    expect(await get(a)).toMatchObject({ ownReady: true, opponentReady: true, scramble: null });
    const shift = (gameNumber: number, seconds: number) => db.unsafe(`UPDATE platform_competition_match_games
      SET start_at=clock_timestamp()-$3*INTERVAL '1 second' WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber, seconds]);
    await shift(1, 40);
    const game = await get(a);
    expect(await get(b)).toMatchObject({ scramble: game.scramble, startAt: game.startAt });
    const telemetry = seat + '/games/1/telemetry';
    const bind = { serverIssuedAt: game.startAt, scramble: game.scramble, startFacelets: smartCubeTargetFacelets(game.scramble), lateConnection: true };
    const started = await post(telemetry + '/start', bind, a);
    expect(started.status, await started.clone().text()).toBe(201);
    const { runId } = await started.json();
    await db.unsafe(`UPDATE platform_competition_match_games SET run_a_at=CASE WHEN run_a=$2 THEN clock_timestamp()-INTERVAL '25 seconds' END,
      run_b_at=CASE WHEN run_b=$2 THEN clock_timestamp()-INTERVAL '25 seconds' END,
      inspect_a_at=CASE WHEN run_a=$2 THEN clock_timestamp()-INTERVAL '25 seconds' END,
      inspect_b_at=CASE WHEN run_b=$2 THEN clock_timestamp()-INTERVAL '25 seconds' END WHERE match_id=$1`, [match.id, runId]);
    const inverse = (game.scramble as string).split(/\s+/).reverse();
    const moves = inverse.map((move, index) => ({
      move: move.endsWith("'") ? move.slice(0, -1) : move.endsWith('2') ? move : move + "'", elapsedMs: Math.round((index + 1) * 4000 / inverse.length),
    }));
    const valid = await post(telemetry, { ...bind, runId, inspectionMs: 16300, durationMs: 4000, moves,
      endFacelets: SOLVED_SMART_CUBE_FACELETS, deviceBrand: 'fixture', disconnected: false }, a);
    expect(valid.status, await valid.clone().text()).toBe(201);
    expect(await get(a)).toMatchObject({ gameNumber: 1, ownResult: { centiseconds: 400, penalty: 'none' }, opponentFinished: false });
    const metrics = { moveCount: moves.length, durationMs: 4000 };
    expect(await get(b)).toMatchObject({ activeGame: {
      opponentResult: { centiseconds: 400, penalty: 'none' }, opponentMetrics: metrics, ownMetrics: null,
    } });
    // Legacy supervised game with a direct judge ruling while the other player is still solving.
    await db.unsafe('UPDATE platform_competition_match_games SET judge_verification=false WHERE match_id=$1 AND game_number=1', [match.id]);
    await db.unsafe("UPDATE platform_competitions SET supervision_mode='supervised' WHERE event_id=$1", [eventId]);
    await db.unsafe("UPDATE platform_competition_sessions SET session_kind='supervised',supervisor_user_id=1 WHERE event_id=$1", [eventId]);
    const ruling = await post(seat + '/supervision', { gameNumber: 1, side: 'a', action: '+2' }, 1);
    expect(ruling.status, await ruling.clone().text()).toBe(200);
    await db.unsafe("UPDATE platform_competition_sessions SET session_kind='self_service',supervisor_user_id=NULL WHERE event_id=$1", [eventId]);
    await db.unsafe("UPDATE platform_competitions SET supervision_mode='self_service' WHERE event_id=$1", [eventId]);
    const lost = await post(seat + '/phase', { gameNumber: 1, phase: 'disconnected', disconnected: true }, b);
    expect(lost.status, await lost.clone().text()).toBe(200);
    expect(await get(a)).toMatchObject({ gameNumber: 2, scramble: null, ownScore: 1,
      lastGame: { winner: 'own', ownMetrics: metrics, opponentMetrics: null,
        opponentResult: { penalty: 'DNF', dnfReason: 'disconnected' } } });
    expect(await get(b)).toMatchObject({ lastGame: { gameNumber: 1, ownMetrics: null, opponentMetrics: metrics } });
    const replays = await app.request(telemetry, { headers: { 'Test-User': String(b) } }).then(res => res.json());
    expect(replays).toMatchObject({ own: null, opponent: { inspectionMs: 16300, durationMs: 4000, penalty: '+2' } });
    expect((await get(a)).history).toMatchObject([{ ownReplay: true, opponentReplay: false }]);
    expect((await get(b)).history).toMatchObject([{ ownReplay: false, opponentReplay: true }]);
    await shift(2, 110);
    const second = await get(a);
    const secondRun = await post(seat + '/games/2/telemetry/start', {
      serverIssuedAt: second.startAt, scramble: second.scramble,
      startFacelets: smartCubeTargetFacelets(second.scramble), lateConnection: true,
    }, a);
    expect(secondRun.status, await secondRun.clone().text()).toBe(201);
    expect((await get(a)).activeGame.inspectAt).toEqual(expect.any(String));
    await shift(2, 121);
    expect(await get(a)).toMatchObject({ gameNumber: 3, scramble: null, lastGame: { winner: 'draw',
      ownResult: { dnfReason: 'solve_timeout' }, opponentResult: { dnfReason: 'scramble_timeout' } } });
  }, 30_000);

  it('settles single and double no-shows, propagates byes and finalizes before the scheduled end', async () => {
    const { base, eventId, path, post, read } = await createBracket('walkover-bracket', [2, 3, 4, 5]);
    const { matches } = await read();
    const [first, second] = matches.filter((match: { status: string }) => match.status === 'ready');
    const user = Number((await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [first.playerA]))[0].user_id);
    const seat = base + '/matches/' + first.id;
    const readSeat = () => app.request(seat, { headers: { 'Test-User': String(user) } }).then(res => res.json());
    expect((await post(seat + '/ready', { gameNumber: 1 }, user)).status).toBe(200);
    const ageReady = () => db.unsafe("UPDATE platform_competition_matches SET ready_at=NOW()-INTERVAL '6 minutes' WHERE event_id=$1 AND status='ready'", [eventId]);
    await ageReady();
    expect(await readSeat()).toMatchObject({ status: 'ready', noShowDeadlineAt: expect.any(String), ownReady: true });
    await db.unsafe("UPDATE platform_events SET starts_at=NOW()-INTERVAL '6 minutes' WHERE id=$1", [eventId]);
    expect(await readSeat()).toMatchObject({ status: 'completed', forfeitReason: 'no_show',
      nextStep: { outcome: 'advanced', nextMatchId: first.nextWin, nextMatchStatus: 'pending' } });
    const { closeExpiredCompetitionGames } = await import('../src/routes/platform_competition_brackets.js');
    const { platformTransaction } = await import('../src/platform/db.js');
    await platformTransaction(closeExpiredCompetitionGames);
    expect((await read()).matches.find((match: { id: string }) => match.id === second.id))
      .toMatchObject({ status: 'completed', winner: null, forfeitReason: 'double_no_show' });
    const current = (await read()).matches.filter((match: { status: string }) => match.status === 'ready');
    const grand = current.find((match: { side: string }) => match.side === 'grand_final');
    expect(grand).toMatchObject({ playerA: first.playerA, playerB: first.playerB });
    expect((await post(base + '/matches/' + grand.id + '/ready', { gameNumber: 1 }, user)).status).toBe(200);
    await ageReady();
    await platformTransaction(closeExpiredCompetitionGames);
    expect((await read()).matches.find((match: { id: string }) => match.id === grand.id))
      .toMatchObject({ status: 'completed', winner: first.playerA });
    expect((await post(path + '/finalize', {}, 1, true)).status).toBe(200);
  });

  it('keeps ordinary polling and timer phases responsive while the competition row is locked', async () => {
    const { base, eventId, post, read } = await createBracket('duel-lock-scope', [2, 3]);
    const { matches } = await read();
    const table = matches.find((match: { status: string }) => match.status === 'ready');
    const seat = base + '/matches/' + table.id;
    for (const user of [2, 3]) {
      expect((await post(seat + '/ready', { gameNumber: 1 }, user)).status).toBe(200);
    }
    await db.unsafe("UPDATE platform_competition_match_games SET start_at=clock_timestamp()-INTERVAL '1 second' WHERE match_id=$1", [table.id]);
    const { platformQuery, platformTransaction } = await import('../src/platform/db.js');
    await platformTransaction(async lock => {
      await platformQuery(lock, 'SELECT event_id FROM platform_competitions WHERE event_id=$1 FOR UPDATE', [eventId]);
      const requests = Promise.all([
        app.request(seat, { headers: { 'Test-User': '2' } }),
        post(seat + '/phase', { gameNumber: 1, phase: 'inspecting' }, 2),
      ]);
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const responses = await Promise.race([requests, new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Polling or a local phase waited on the competition lock')), 1000);
        })]);
        expect(responses.map(response => response.status)).toEqual([200, 200]);
      } finally {
        clearTimeout(timeout);
      }
    });
  });

  it.each([
    { label: 'best-single', results: [[1200, 1500], [1400, 1000]], expectSlot: 'b' },
    // A wins game 1 in 9 + 2 = 11 seconds. B's 10 seconds in game 2 beats the adjusted best.
    { label: 'penalized-best', results: [[900, 1500], [1400, 1000]], expectSlot: 'b', firstPlusTwo: true },
    { label: 'original-seed', results: [[1200, 1500], [1400, 1200]], expectSlot: 'a' },
    { label: 'no-valid-times', results: [[null, null]], expectSlot: null },
    { label: 'sole-checked-in-entrant', results: [[null, null]], expectSlot: 'a', absent: 'b' },
  ])('resolves a tied bracket at event close by $label', async ({ label, results, expectSlot, absent, firstPlusTwo }) => {
    const { eventId, path, post, read } = await createBracket('cutoff-' + label, [2, 3]);
    const match = (await read()).matches.find((row: { status: string }) => row.status === 'ready');
    for (const [index, [a, b]] of results.entries()) {
      await db.unsafe(`INSERT INTO platform_competition_match_games(match_id,game_number,result_a,result_b,winner_registration_id,resolved_at)
        VALUES($1,$2,$3::jsonb,$4::jsonb,$5::uuid,NOW())`, [match.id, index + 1,
        { centiseconds: a, penalty: a === null ? 'DNF' : firstPlusTwo && index === 0 ? '+2' : 'none' }, { centiseconds: b, penalty: b === null ? 'DNF' : 'none' },
        a === null || b === null ? null : a < b ? match.playerA : match.playerB]);
    }
    if (absent === 'b') await db.unsafe('UPDATE platform_event_registrations SET checked_in_at=NULL WHERE id=$1', [match.playerB]);
    const score = results.length === 1 ? 0 : 1;
    await db.unsafe('UPDATE platform_competition_matches SET score_a=$2,score_b=$2 WHERE id=$1', [match.id, score]);
    await db.unsafe("UPDATE platform_events SET ends_at=NOW()-INTERVAL '1 second' WHERE id=$1", [eventId]);
    const closed = await post(path + '/close-sessions', {}, 1);
    expect(closed.status, await closed.clone().text()).toBe(200);
    const actual = (await read()).matches.find((row: { id: string }) => row.id === match.id);
    expect(actual.winner).toBe(expectSlot === 'a' ? match.playerA : expectSlot === 'b' ? match.playerB : null);
  });


  const competitionBase = '/v1/platform/competitions';
  const testAdminHeaders = { Authorization: 'Bearer fixture', 'Test-Admin': '1', 'Test-User': '1' };
  const testMemberHeaders = { Authorization: 'Bearer fixture', 'Test-User': '3' };
  function postTest(path: string, body: unknown = {}, headers: Record<string, string> = testAdminHeaders, key = randomUUID()) {
    return app.request(path, { method: 'POST', headers: {
      ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': key,
    }, body: JSON.stringify(body) });
  }

  it('creates a 32-seat test competition with one shared table video room and low-bitrate admission', async () => {
    const created = await (await postTest(competitionBase + '/test', {
      format: 'advancement', device: 'ordinary', supervisionMode: 'supervised', capacity: 32, supervisorUserId: 2,
    })).json();
    const path = competitionBase + '/' + created.id;
    const { competition } = await (await app.request(path, { headers: testAdminHeaders })).json();
    expect(competition.projects[0].capacity).toBe(32);
    expect(competition.sessions[0].capacity).toBe(32);
    expect((await db.unsafe('SELECT participant_limit FROM platform_competitions WHERE event_id=$1', [created.id]))[0].participant_limit).toBe(32);
    const headers = (id: number) => ({ ...testMemberHeaders, 'Test-User': String(id) });
    for (const id of [3, 4]) {
      const ordered = await postTest('/v1/platform/orders', { items: [{
        sellableType: 'event_ticket', eventTicketTypeId: competition.projects[0].id, quantity: 1,
        competitionSessionId: competition.sessions[0].id, device: 'ordinary',
      }] }, headers(id));
      expect(ordered.status, await ordered.clone().text()).toBe(201);
    }
    expect((await postTest(path + '/test/start-now')).status).toBe(200);
    const { matches } = await (await app.request(path + '/brackets', { headers: testAdminHeaders })).json();
    const table = matches.find((match: { status: string }) => match.status === 'ready');
    const token = (id: number, body: object = { matchId: table.id }) => postTest('/v1/video/competition/token', body, headers(id));
    expect((await token(2)).status).toBe(200);
    const registrations = await db.unsafe('SELECT id,user_id FROM platform_event_registrations WHERE event_id=$1', [created.id]);
    expect((await token(5)).status).toBe(403);
    expect((await token(3, { registrationId: registrations[0].id })).status).toBe(403);
    state.rooms.mockResolvedValueOnce(Array.from({ length: 15 }, (_, i) => ({ name: 'competition-match-test-' + i, numParticipants: 3 })));
    const room = await token(2);
    expect(room.status, await room.clone().text()).toBe(200);
    const credentials = await room.json();
    expect(credentials).toMatchObject({ room: expect.stringMatching('^competition-match-' + table.id), maxParticipants: 4, maxBitrateMbps: 0.75 });
    const verifier = new TokenVerifier('competition-fixture', 'competition-fixture-secret-do-not-use-in-production');
    expect((await verifier.verify(credentials.token)).video?.canPublishSources).toEqual(['microphone']);
    expect(await (await token(2, { matchId: table.id.toUpperCase() })).json()).toMatchObject({ room: credentials.room });
    const readStatus = async () => (await db.unsafe('SELECT status FROM platform_competition_matches WHERE id=$1', [table.id]))[0].status;
    for (const id of [3, 4]) {
      const reg = registrations.find(row => Number(row.user_id) === id);
      const check = (body: object, user = id) => postTest(competitionBase + '/registrations/' + reg.id + '/check-in', body, headers(user));
      expect(await (await token(id)).json()).toMatchObject({ room: credentials.room });
      expect((await check({}, 5)).status).toBe(403);
      const proof = { ...cameraCheckIn, matchId: table.id };
      expect((await check(proof)).status).toBe(409);
      state.participants.mockResolvedValueOnce([liveCamera(id)]);
      expect((await check(proof)).status).toBe(200);
      expect((await check(proof)).status).toBe(200);
      if (id === 4) state.participants.mockResolvedValueOnce([liveCamera(2), liveCamera(3), liveCamera(4)]);
      expect((await postTest(competitionBase + '/matches/' + table.id + '/ready', { gameNumber: 1 }, headers(id))).status).toBe(200);
      expect(await readStatus()).toBe(id === 3 ? 'ready' : 'in_progress');
    }
    const matchPath = competitionBase + '/matches/' + table.id;
    await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '10 seconds',
      inspect_a_at=NOW()-INTERVAL '9 seconds',inspect_b_at=NOW()-INTERVAL '9 seconds',
      solve_a_at=NOW()-INTERVAL '8 seconds',solve_b_at=NOW()-INTERVAL '8 seconds'
      WHERE match_id=$1 AND game_number=1`, [table.id]);
    for (const user of [3, 4]) {
      const response = await postTest(matchPath + '/result', { gameNumber: 1, centiseconds: 400 + user, penalty: 'none' }, headers(user));
      expect(response.status, await response.clone().text()).toBe(200);
      expect(await response.json()).toMatchObject({ awaitingJudge: true });
    }
    const [pending] = await db.unsafe('SELECT result_a,result_b,claim_a,claim_b,resolved_at FROM platform_competition_match_games WHERE match_id=$1 AND game_number=1', [table.id]);
    expect(pending).toMatchObject({ result_a: null, result_b: null, resolved_at: null });
    expect(await (await app.request(matchPath, { headers: headers(3) })).json()).toMatchObject({
      ownScore: 0, opponentScore: 0, activeGame: { ownReviewStatus: 'submitted', opponentResult: null },
    });
    const firstRuling = { gameNumber: 1, side: 'a', action: '+2', note: 'Fixture penalty', revision: pending.claim_a.revision };
    expect((await postTest(matchPath + '/ruling', firstRuling, headers(3))).status).toBe(403);
    expect((await postTest(matchPath + '/ruling', { ...firstRuling, revision: pending.claim_b.revision }, headers(2))).status).toBe(409);
    expect((await postTest(matchPath + '/ruling', firstRuling, headers(2))).status).toBe(409);
    state.participants.mockResolvedValueOnce([liveCamera(2), liveCamera(3), liveCamera(4)]);
    expect((await postTest(matchPath + '/ruling', firstRuling, headers(2))).status).toBe(200);
    expect((await db.unsafe('SELECT resolved_at FROM platform_competition_match_games WHERE match_id=$1 AND game_number=1', [table.id]))[0].resolved_at).toBeNull();
    state.participants.mockResolvedValueOnce([liveCamera(2), liveCamera(3), liveCamera(4)]);
    const finalRuling = await postTest(matchPath + '/ruling', { gameNumber: 1, side: 'b', action: 'confirm', revision: pending.claim_b.revision }, headers(2));
    expect(finalRuling.status, await finalRuling.clone().text()).toBe(200);
    expect((await db.unsafe('SELECT score_a,score_b,status FROM platform_competition_matches WHERE id=$1', [table.id]))[0])
      .toEqual({ score_a: 0, score_b: 1, status: 'ready' });
    const [secondSession] = await db.unsafe(`INSERT INTO platform_competition_sessions(event_id,starts_at,ends_at,capacity,session_kind,supervisor_user_id)
      SELECT event_id,starts_at,ends_at,capacity,session_kind,5 FROM platform_competition_sessions
      WHERE event_id=$1 RETURNING id`, [created.id]);
    await db.unsafe('UPDATE platform_event_registrations SET competition_session_id=$2 WHERE id=$1', [table.playerB, secondSession.id]);
    expect(await (await token(5)).json()).toMatchObject({ room: credentials.room, maxParticipants: 4 });
    await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '5 seconds',scramble='R U'
      WHERE match_id=$1 AND game_number=2`, [table.id]);
    await db.unsafe("UPDATE platform_competition_matches SET status='in_progress' WHERE id=$1", [table.id]);
    const suspicion = await postTest(matchPath + '/ruling', { gameNumber: 2, side: 'a', action: 'suspected', note: 'Fixture recording needs chief review' }, headers(2));
    expect(suspicion.status, await suspicion.clone().text()).toBe(200);
    const chiefQueue = await (await app.request(path + '/supervision-reviews', { headers: testAdminHeaders })).json();
    expect(chiefQueue.reviews).toMatchObject([{ matchId: table.id, gameNumber: 2, side: 'a', registrationId: table.playerA }]);
    const disqualification = { gameNumber: 2, side: 'a', action: 'disqualify', revision: chiefQueue.reviews[0].claim.revision, note: 'Fixture chief ruling' };
    expect((await postTest(matchPath + '/ruling', disqualification, headers(2))).status).toBe(403);
    expect((await postTest(matchPath + '/ruling', disqualification)).status).toBe(400);
    const ownClip = randomUUID();
    const otherClip = randomUUID();
    await db.unsafe(`INSERT INTO platform_competition_evidence(id,registration_id,uploaded_by,mime,size_bytes,match_id,game_number)
      VALUES($1,$2,2,'video/mp4',100,$3,2),($4,$5,5,'video/mp4',100,$3,2)`, [ownClip, table.playerA, table.id, otherClip, table.playerB]);
    expect((await postTest(matchPath + '/ruling', { ...disqualification, evidenceId: otherClip })).status).toBe(400);
    const verdict = await postTest(matchPath + '/ruling', { ...disqualification, evidenceId: ownClip });
    expect(verdict.status, await verdict.clone().text()).toBe(200);
    const [record] = await db.unsafe('SELECT winner_registration_id,forfeit_reason FROM platform_competition_matches WHERE id=$1', [table.id]);
    expect(record).toEqual({ winner_registration_id: table.playerB, forfeit_reason: 'disqualification' });
    const afterVerdict = await (await app.request(path + '/brackets', { headers: testAdminHeaders })).json();
    expect(afterVerdict.standings.some((row: { id: string }) => row.id === table.playerA)).toBe(false);
    expect(afterVerdict.matches.filter((row: { id: string }) => row.id !== table.id)
      .some((row: { playerA: string; playerB: string }) => row.playerA === table.playerA || row.playerB === table.playerA)).toBe(false);
    expect((await postTest(path + '/test/cleanup')).status).toBe(200);
    expect(state.retired).toHaveBeenCalledWith(credentials.room);
  });

  it.each([
    { entrants: [3], checked: [] },
    { entrants: [3, 4], checked: [3] },
    { entrants: [3, 4], checked: [3, 4] },
  ])('gates ordinary self-service Ao5 with $checked checked in out of $entrants', async ({ entrants, checked }) => {
    const created = await postTest(competitionBase + '/test', { device: 'ordinary', project: '222' });
    expect(created.status).toBe(201);
    const { id, slug } = await created.json();
    const detailPath = competitionBase + '/' + slug;
    const { competition } = await (await app.request(detailPath, { headers: testMemberHeaders })).json();
    const [{ id: sessionId }] = competition.sessions;
    const [{ id: ticketId }] = competition.projects;
    expect(Date.parse(competition.startsAt) - Date.parse(competition.registrationClosesAt)).toBe(5 * 60_000);
    const headers = (user: number) => ({ ...testMemberHeaders, 'Test-User': String(user) });
    for (const user of entrants) {
      const order = await postTest('/v1/platform/orders', { items: [{
        sellableType: 'event_ticket', eventTicketTypeId: ticketId, competitionSessionId: sessionId, quantity: 1, device: 'ordinary',
      }] }, headers(user));
      expect(order.status, await order.clone().text()).toBe(201);
    }
    const seats = await db.unsafe('SELECT id,user_id FROM platform_event_registrations WHERE event_id=$1', [id]);
    const seatPath = (user: number) => competitionBase + '/registrations/' + seats.find(seat => Number(seat.user_id) === user)?.id;
    const snapshot = (user: number) => app.request(seatPath(user) + '/arena', { headers: headers(user) }).then(response => response.json());
    const checkIn = (user: number) => postTest(seatPath(user) + '/check-in', cameraCheckIn, headers(user));
    const setStart = (offset: string) => db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()+$2::interval WHERE id=$1", [sessionId, offset]);
    const rounds = () => db.unsafe('SELECT id FROM platform_competition_arena_rounds WHERE session_id=$1', [sessionId]);
    await setStart('6 minutes');
    expect((await checkIn(3)).status).toBe(409);
    await setStart('4 minutes');
    await db.unsafe("UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '1 minute' WHERE event_id=$1", [id]);
    expect(await (await myEntries(3)).json()).toMatchObject({ entries: expect.arrayContaining([
      expect.objectContaining({ competitionId: id, action: 'check_in' }),
    ]) });
    for (const user of checked) expect((await checkIn(user)).status).toBe(200);
    expect((await postTest(seatPath(3) + '/self-attempts/next', {}, headers(3))).status).toBe(409);
    expect(await snapshot(3)).toMatchObject({ waitingForStart: true, startsAt: null, scramble: null, totalEntrants: entrants.length,
      sessionStartsAt: expect.any(String), checkedInCount: checked.length, readyCount: checked.length });
    expect(await rounds()).toHaveLength(0);
    await setStart('-1 second');
    const { sweepCompetitionArenas } = await import('../src/platform/competition_arena.js');
    const { platformTransaction } = await import('../src/platform/db.js');
    await platformTransaction(sweepCompetitionArenas);
    if (checked.length < entrants.length) {
      expect(await rounds()).toHaveLength(0);
      expect(await snapshot(3)).toMatchObject({ startsAt: null, scramble: null, seated: false });
      if (!checked.length) {
        expect((await checkIn(3)).status).toBe(200);
      } else {
        await setStart('-45 seconds');
        await db.unsafe(`UPDATE platform_event_registrations SET checked_in_at=NOW()-INTERVAL '40 seconds'
          WHERE event_id=$1 AND checked_in_at IS NOT NULL`, [id]);
      }
      await platformTransaction(sweepCompetitionArenas);
    }
    const [round] = await rounds();
    expect(round?.id).toBeDefined();
    expect(await snapshot(3)).toMatchObject({ roundNumber: 1, waitingForStart: false, startsAt: expect.any(String),
      checkedIn: true, scramble: null });
    if (checked.length && checked.length < entrants.length) {
      await db.unsafe(`UPDATE platform_competition_arena_rounds SET starts_at=NOW()-INTERVAL '1 second' WHERE id=$1`, [round.id]);
      expect(await snapshot(3)).toMatchObject({ scramble: expect.any(String) });
      expect(await snapshot(4)).toMatchObject({ checkedIn: false, startsAt: null, scramble: null, seated: false });
    }
    const attempts = await db.unsafe(`SELECT r.user_id FROM platform_competition_attempts a
      JOIN platform_event_registrations r ON r.id=a.registration_id WHERE a.arena_round_id=$1 ORDER BY r.user_id`, [round.id]);
    expect(attempts.map(row => Number(row.user_id))).toEqual(entrants);
  });

  it('rechecks organizer authority for the original host on every test action and replay', async () => {
    const host = randomUUID(), alternate = randomUUID();
    const headers = { ...testMemberHeaders, 'Test-User': '5' };
    const create = competitionBase + '/test';
    const options = (id: string) => app.request(create + '/options?organizationId=' + id, { headers });
    await db.unsafe(`INSERT INTO organizations(id,slug,name,created_by_user_id,competition_organizer_approved_at)
      VALUES($1,'quick-host','Test host',5,NOW()),($2,'other-quick-host','Other host',5,NULL)`, [host, alternate]);
    await db.unsafe(`INSERT INTO organization_members(organization_id,user_id,role,joined_at)
      VALUES($1,5,'admin',NOW()),($2,5,'owner',NOW())`, [host, alternate]);
    for (const denied of [org, alternate]) {
      expect((await options(denied)).status).toBe(403);
      expect((await postTest(create, { organizationId: denied }, headers)).status).toBe(403);
    }
    expect(await (await options(host)).json()).toMatchObject({ organizationId: host, supervisors: [{ id: 5 }] });
    expect((await postTest(create, { supervisionMode: 'supervised', supervisorUserId: 1 }, headers)).status).toBe(400);
    const createKey = randomUUID(), startKey = randomUUID(), cleanupKey = randomUUID();
    const body = { device: 'ordinary', supervisionMode: 'self_service' };
    const response = await postTest(create, body, headers, createKey);
    expect(response.status, await response.clone().text()).toBe(201);
    const created = await response.json();
    const path = competitionBase + '/' + created.id;
    const detail = () => app.request(competitionBase + '/' + created.slug, { headers }).then(r => r.json());
    expect(await detail()).toMatchObject({ competition: { organizationId: host, canManage: true } });
    expect((await postTest(path + '/test/start-now', {}, headers, startKey)).status).toBe(409);
    const ticket = (await detail()).competition.projects[0].id;
    expect((await postTest('/v1/platform/orders', { items: [{ eventTicketTypeId: ticket, quantity: 1, device: 'ordinary' }] }, testMemberHeaders)).status).toBe(201);
    expect((await postTest(path + '/test/start-now', {}, headers, startKey)).status).toBe(200);
    await db.unsafe('UPDATE organizations SET competition_organizer_approved_at=NOW() WHERE id=$1', [alternate]);
    await db.unsafe("UPDATE organization_members SET role='teacher' WHERE organization_id=$1", [host]);
    expect((await options(host)).status).toBe(403);
    expect((await options(alternate)).status).toBe(200);
    expect((await postTest(create, body, headers, createKey)).status).toBe(403);
    expect(await detail()).toMatchObject({ competition: { canManage: false } });
    expect(await (await app.request(competitionBase + '/manage', { headers })).json()).toMatchObject({ competitions: [] });
    expect((await postTest(path + '/test/start-now', {}, headers, startKey)).status).toBe(403);
    expect((await postTest(path + '/test/cleanup', {}, headers)).status).toBe(403);
    expect((await postTest(path + '/close-sessions', {}, headers)).status).toBe(403);
    await db.unsafe("UPDATE organization_members SET role='admin' WHERE organization_id=$1", [host]);
    expect((await postTest(path + '/test/cleanup', {}, headers, cleanupKey)).status).toBe(200);
    await db.unsafe('UPDATE organizations SET competition_organizer_approved_at=NULL WHERE id=$1', [host]);
    expect((await postTest(path + '/test/cleanup', {}, headers, cleanupKey)).status).toBe(403);
  });

  it('assigns an external site administrator to supervise their test without entering it', async () => {
    const headers = { ...testAdminHeaders, 'Test-User': '4' };
    const created = await (await postTest(competitionBase + '/test', {
      organizationId: org, supervisionMode: 'supervised', device: 'ordinary',
    }, headers)).json();
    const path = competitionBase + '/' + created.id;
    const { competition } = await (await app.request(path, { headers })).json();
    expect(competition).toMatchObject({ canManage: true, canSupervise: true, supervisorPool: false,
      sessions: [{ supervisorUserId: 4, staffed: true }] });
    expect((await postTest('/v1/platform/orders', { items: [{ sellableType: 'event_ticket',
      eventTicketTypeId: competition.projects[0].id, device: 'ordinary' }] }, headers)).status).toBe(409);
    expect((await postTest(path + '/test/cleanup', {}, headers)).status).toBe(200);
  });

  it.each([
    ['average', 'ordinary'], ['advancement', 'ordinary'], ['advancement', 'smart'],
  ])('runs a free in-person %s test with a %s cube for invited competitors', async (format, device) => {
    const owner = { ...testMemberHeaders, 'Test-User': '1' };
    const response = await postTest(competitionBase + '/test', { format, device, supervisionMode: 'offline', organizationId: org }, owner);
    expect(response.status, await response.clone().text()).toBe(201);
    const created = await response.json();
    const path = competitionBase + '/' + created.id;
    const { competition } = await (await app.request(competitionBase + '/' + created.slug, { headers: testMemberHeaders })).json();
    expect(competition).toMatchObject({ format, isTest: true, canManage: false, supervisionMode: 'offline',
      offlineVenue: { city: expect.any(String), address: expect.any(String) }, sessions: [{ kind: 'offline' }],
      projects: [{ project: '333', amountMinor: 0, device }] });
    for (const user of [3, 4]) {
      const order = await postTest('/v1/platform/orders', { items: [{ sellableType: 'event_ticket',
        eventTicketTypeId: competition.projects[0].id, device }] }, { ...testMemberHeaders, 'Test-User': String(user) });
      expect(order.status, await order.clone().text()).toBe(201);
    }
    const start = await postTest(path + '/test/start-now', {}, owner);
    expect(start.status, await start.clone().text()).toBe(200);
    if (format === 'advancement') expect(await start.json()).toMatchObject({ bracketsGenerated: true });
    expect((await postTest(path + '/test/cleanup', {}, owner)).status).toBe(200);
  });

  it('guards test competition mutations and keeps formal competitions outside the workflow', async () => {
    expect((await app.request(competitionBase + '/test/options', { headers: testMemberHeaders })).status).toBe(403);
    expect((await postTest(competitionBase + '/test', { supervisionMode: 'offline', format: 'average', device: 'smart' })).status).toBe(400);
    expect((await postTest(competitionBase + '/test', { supervisionMode: 'offline', format: 'advancement', device: 'smart', project: '222' })).status).toBe(400);
    for (const path of ['/test', `/${event}/test/start-now`, `/${event}/test/cleanup`]) {
      expect((await postTest(competitionBase + path, {}, testMemberHeaders)).status).toBe(403);
    }
    for (const action of ['start-now', 'cleanup']) {
      expect((await postTest(`${competitionBase}/${event}/test/${action}`)).status).toBe(409);
    }
  });

  it.each(['test', 'formal'] as const)('denies management to admin and creator entrants in a %s competition', async kind => {
    const creator = testAdminHeaders;
    const otherAdmin = { ...testAdminHeaders, 'Test-User': '4' };
    const get = (route: string, headers = creator) => app.request(competitionBase + route, { headers });
    const date = (ms: number) => new Date(Date.now() + ms).toISOString();
    const create = kind === 'test'
      ? await postTest(competitionBase + '/test', { device: 'ordinary' }, creator)
      : await postTest(competitionBase + '/drafts', {
        organizationId: org, slug: 'entrant-role-regression', titleEn: 'Entrant role regression',
        registrationOpensAt: date(-60_000), registrationClosesAt: date(600_000),
        startsAt: date(900_000), endsAt: date(7_200_000), format: 'average', supervisionMode: 'self_service',
        refundPolicy: 'Fixture refund policy', recordingPolicy: 'Fixture recording policy',
        projects: [{ project: '333', device: 'ordinary', amountMinor: 0, capacity: 8 }],
      }, creator);
    expect(create.status, await create.clone().text()).toBe(201);
    const created = await create.json();
    const path = '/' + created.id;
    if (kind === 'formal') expect((await postTest(competitionBase + path + '/submit', {}, creator)).status).toBe(200);
    const { competition } = await (await get(path)).json();
    await db.unsafe("UPDATE platform_competitions SET review_note='Private organizer note' WHERE event_id=$1", [created.id]);
    expect(await (await get(path)).json()).toMatchObject({ competition: { canManage: true, isEntrant: false, reviewNote: 'Private organizer note' } });
    if (kind === 'test') {
      expect((await get(path, otherAdmin)).status).toBe(404);
      expect(await (await get('/' + created.slug, otherAdmin)).json()).toMatchObject({
        competition: { canManage: false, canSupervise: false, reviewNote: '' },
      });
      expect((await postTest(competitionBase + path + '/test/start-now', {}, otherAdmin)).status).toBe(403);
      expect((await postTest(competitionBase + path + '/test/cleanup', {}, otherAdmin)).status).toBe(403);
      expect(await (await get('/manage', otherAdmin)).json()).toMatchObject({
        competitions: expect.not.arrayContaining([expect.objectContaining({ id: created.id })]),
      });
    }
    const closePath = competitionBase + path + '/close-sessions';
    const closeKey = randomUUID();
    expect((await postTest(closePath, {}, creator, closeKey)).status).toBe(200);
    for (const headers of [otherAdmin, creator]) {
      const order = await postTest('/v1/platform/orders', {
        items: [{ sellableType: 'event_ticket', eventTicketTypeId: competition.projects[0].id, device: 'ordinary', quantity: 1 }],
      }, headers);
      expect(order.status, await order.clone().text()).toBe(201);
    }

    expect((await postTest(closePath, {}, creator, closeKey)).status).toBe(403);
    const seats = await db.unsafe('SELECT id::text,user_id FROM platform_event_registrations WHERE event_id=$1', [created.id]);
    for (const [headers, userId] of [[otherAdmin, 4], [creator, 1]] as const) {
      const seat = seats.find(row => Number(row.user_id) === userId)!;
      const entry = '/registrations/' + seat.id;
      // An old or conflicting assignment must not restore judging access.
      await db.unsafe("UPDATE platform_competition_sessions SET session_kind='supervised',supervisor_user_id=$2 WHERE event_id=$1", [created.id, userId]);
      expect(await (await get(path, headers)).json()).toMatchObject({
        competition: { isEntrant: true, canManage: false, canSupervise: false, canPublish: false, reviewNote: '' },
      });
      for (const route of ['/manage', '/host/overview', '/me/supervised']) {
        const response = await get(route, headers);
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({ competitions: expect.not.arrayContaining([expect.objectContaining({ id: created.id })]) });
      }
      expect(await (await get(path + '/registrations', headers)).json()).toMatchObject({ registrations: [expect.objectContaining({ id: seat.id })] });
      const dispute = await postTest(competitionBase + entry + '/disputes', { reason: 'Fixture dispute' }, headers);
      expect(dispute.status).toBe(201);
      const issue = await dispute.json();
      for (const [route, body] of [
        [path + '/test/start-now', {}], [path + '/test/cleanup', {}],
        [entry + '/review-clear', { attemptNumber: 1, decision: 'approve' }],
        [path + '/brackets/generate', {}], [path + '/close-sessions', {}], [path + '/finalize', {}],
        ['/disputes/' + issue.id + '/resolve', { resolution: 'Fixture resolution' }],
        [path + '/offline-results', { results: [{ registrationId: seat.id, attempts: Array(5).fill({ centiseconds: 1000, penalty: 'none' }) }] }],
      ] as const) {
        const response = await postTest(competitionBase + route, body, headers);
        expect(response.status, await response.clone().text()).toBe(403);
      }
      const otherSeat = seats.find(row => Number(row.user_id) !== userId)!;
      for (const route of ['/attempts/next', '/result']) {
        const response = await postTest(competitionBase + '/registrations/' + otherSeat.id + route, {}, headers);
        expect(response.status, await response.clone().text()).toBe(403);
      }
    }
  });

  it('blocks management during an active reservation and restores it after expiry', async () => {
    const created = await (await postTest(competitionBase + '/test', { device: 'ordinary' })).json();
    const detail = () => app.request(competitionBase + '/' + created.id, { headers: testAdminHeaders }).then(res => res.json());
    const { competition } = await detail();
    await postTest('/v1/platform/orders', {
      items: [{ sellableType: 'event_ticket', eventTicketTypeId: competition.projects[0].id, device: 'ordinary', quantity: 1 }],
    });
    const setHold = (offset: string) => db.unsafe(`UPDATE platform_event_registrations
      SET status='reserved',reservation_expires_at=clock_timestamp()+$2::interval WHERE event_id=$1`, [created.id, offset]);
    await setHold('2 minutes');
    expect(await detail()).toMatchObject({ competition: { isEntrant: true, canManage: false } });
    expect((await postTest(competitionBase + '/' + created.id + '/test/start-now')).status).toBe(403);
    await setHold('-1 second');
    expect(await detail()).toMatchObject({ competition: { isEntrant: false, canManage: true } });
  });

  it('allows only cleanup for the creator of a free solo direct-entry test', async () => {
    const created = await (await postTest(competitionBase + '/test', { autoEnter: true })).json();
    const path = competitionBase + '/' + created.id;
    expect(await (await app.request(path, { headers: testAdminHeaders })).json())
      .toMatchObject({ competition: { canManage: false, canCleanupSoloTest: true } });
    expect(await (await app.request(competitionBase + '/' + created.slug, { headers: testMemberHeaders })).json())
      .toMatchObject({ competition: { canManage: false, canCleanupSoloTest: false } });
    expect((await postTest(path + '/test/start-now')).status).toBe(403);
    expect((await postTest(path + '/test/cleanup', {}, { ...testAdminHeaders, 'Test-User': '4' })).status).toBe(403);
    expect((await postTest(path + '/test/cleanup')).status).toBe(200);
  });

  it('fulfills free direct entry using the real order graph and isolates test events from public and host statistics', async () => {
    const readOverview = async () => (await app.request(competitionBase + '/host/overview', { headers: testAdminHeaders })).json();
    const before = await readOverview();
    const creationKey = randomUUID();
    const response = await postTest(competitionBase + '/test', { autoEnter: true }, testAdminHeaders, creationKey);
    const created = await response.json();
    expect(response.status, JSON.stringify(created)).toBe(201);
    expect(await (await postTest(competitionBase + '/test', { autoEnter: true }, testAdminHeaders, creationKey)).json()).toEqual(created);
    expect(created).toMatchObject({ id: expect.any(String), slug: expect.stringMatching(/^test-/), registrationId: expect.any(String) });
    expect(await readOverview()).toEqual(before);
    const lobby = await (await app.request(competitionBase)).json();
    expect(lobby.competitions.some((item: { id: string }) => item.id === created.id)).toBe(false);
    for (const candidate of ['/v1/platform/events', '/v1/platform/search?q=测试赛']) {
      const listed = await (await app.request(candidate)).json();
      expect((listed.events ?? listed.results).some((item: { id: string }) => item.id === created.id)).toBe(false);
    }
    expect((await app.request(competitionBase + '/' + created.slug)).status).toBe(404);
    const direct = await app.request(competitionBase + '/' + created.slug, { headers: testMemberHeaders });
    expect(direct.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(await direct.json()).toMatchObject({ competition: { id: created.id, isTest: true, canManage: false, projects: [{ amountMinor: 0 }] } });
    const graph = await db.unsafe(`
      SELECT r.status,o.status AS order_status,o.total_amount_minor::int AS total,r.checked_in_at
      FROM platform_event_registrations r JOIN platform_order_items i ON i.id=r.order_item_id
      JOIN platform_orders o ON o.id=i.order_id WHERE r.id=$1`, [created.registrationId]);
    expect(graph).toEqual([{ status: 'confirmed', order_status: 'fulfilled', total: 0, checked_in_at: null }]);
    const arena = await app.request(`${competitionBase}/registrations/${created.registrationId}/arena`, { headers: testAdminHeaders });
    expect(arena.status).toBe(200);
    expect(await arena.json()).toMatchObject({ checkedIn: false });

    const ordinary = await (await postTest(competitionBase + '/test', { autoEnter: true, device: 'ordinary', project: '222' })).json();
    const ordinaryArena = await app.request(`${competitionBase}/registrations/${ordinary.registrationId}/arena`, { headers: testAdminHeaders });
    expect(await ordinaryArena.json()).toMatchObject({ checkedIn: false, scramble: null, startsAt: null });
  });

  it('starts a supervised test bracket when ready and retires its rooms on cleanup', async () => {
    const options = await (await app.request(competitionBase + '/test/options', { headers: testAdminHeaders })).json();
    expect(options.supervisors.map((user: { id: number }) => user.id).sort()).toEqual([1, 2]);
    const response = await postTest(competitionBase + '/test', { format: 'advancement', supervisionMode: 'supervised', device: 'ordinary' });
    const created = await response.json();
    expect(response.status, JSON.stringify(created)).toBe(201);
    expect(created.registrationId).toBeNull();
    const path = competitionBase + '/' + created.id;
    const detail = await (await app.request(competitionBase + '/' + created.slug, { headers: testMemberHeaders })).json();
    const register = (user: number) => postTest('/v1/platform/orders', { items: [{
      sellableType: 'event_ticket', eventTicketTypeId: detail.competition.projects[0].id,
      competitionSessionId: detail.competition.sessions[0].id, device: 'ordinary',
    }] }, { 'Test-User': String(user) });
    expect((await register(1)).status).toBe(409);
    expect((await register(3)).status).toBe(201);
    const tooSoon = await postTest(path + '/test/start-now');
    expect(tooSoon.status).toBe(409);
    expect(await tooSoon.json()).toMatchObject({ error: { message: expect.stringContaining('two confirmed') } });
    expect((await register(4)).status).toBe(201);
    const start = await postTest(path + '/test/start-now');
    const started = await start.json();
    expect(start.status, JSON.stringify(started)).toBe(200);
    expect(started).toMatchObject({ started: true, bracketsGenerated: true });
    const [sales] = await db.unsafe(`SELECT t.sales_end_at=c.registration_closes_at AS same_deadline,
      t.sales_end_at<=NOW() AS sales_closed FROM platform_event_ticket_types t
      JOIN platform_competitions c ON c.event_id=t.event_id WHERE t.id=$1`, [detail.competition.projects[0].id]);
    expect(sales).toEqual({ same_deadline: true, sales_closed: true });
    expect((await app.request(path + '/brackets')).status).toBe(404);
    const brackets = await (await app.request(path + '/brackets', { headers: testMemberHeaders })).json();
    expect(brackets.generated).toBe(true);
    expect(brackets.matches).toEqual(expect.arrayContaining([expect.objectContaining({ status: 'ready' })]));
    const registrations = await (await app.request(path + '/registrations', { headers: testMemberHeaders })).json();
    expect(registrations.registrations).toEqual([expect.objectContaining({ canCheckIn: true })]);
    const table = brackets.matches.find((match: { status: string }) => match.status === 'ready');
    state.participants.mockResolvedValueOnce([liveCamera(3)]);
    expect((await postTest(`${competitionBase}/registrations/${registrations.registrations[0].id}/check-in`,
      { ...cameraCheckIn, matchId: table.id }, testMemberHeaders)).status).toBe(200);
    expect((await postTest(`${competitionBase}/registrations/${registrations.registrations[0].id}/disputes`, {
      reason: 'Fixture dispute',
    }, testMemberHeaders)).status).toBe(201);
    await db.unsafe("UPDATE organization_members SET role='admin' WHERE organization_id=$1 AND user_id=2", [options.organizationId]);
    const organizerHeaders = { 'Test-User': '2' };
    const supervisorRegistrations = await (await app.request(path + '/registrations', { headers: testAdminHeaders })).json();
    expect(supervisorRegistrations.registrations).toHaveLength(2);
    expect(await (await app.request(path + '/registrations', { headers: organizerHeaders })).json()).toEqual({ registrations: [] });
    expect(await (await app.request(path + '/disputes', { headers: organizerHeaders })).json()).toEqual({ disputes: [] });
    const ownDisputes = await (await app.request(path + '/disputes', { headers: testMemberHeaders })).json();
    expect(ownDisputes.disputes).toEqual([expect.objectContaining({ reason: 'Fixture dispute' })]);
    const before = await db.unsafe('SELECT id::text,competition_video_generation::text AS generation FROM platform_event_registrations WHERE event_id=$1', [created.id]);
    state.retired.mockClear();
    const cleanup = await postTest(path + '/test/cleanup');
    expect(cleanup.status, await cleanup.clone().text()).toBe(200);
    expect(await cleanup.json()).toEqual({ id: created.id, status: 'cancelled' });
    for (const row of before) expect(state.retired).toHaveBeenCalledWith(`competition-${row.id}-${row.generation}`);
    expect(await db.unsafe('SELECT status FROM platform_events WHERE id=$1', [created.id])).toEqual([{ status: 'cancelled' }]);
    const after = await db.unsafe('SELECT id::text,status,cancelled_at,competition_video_generation::text AS generation FROM platform_event_registrations WHERE event_id=$1', [created.id]);
    expect(after.every(row => row.status === 'cancelled' && row.cancelled_at && before.find(old => old.id === row.id)?.generation !== row.generation)).toBe(true);
    for (const [endpoint, headers, field, key] of [
      ['/manage', testAdminHeaders, 'competitions', 'id'],
      ['/me/supervised', testAdminHeaders, 'competitions', 'id'],
      ['/me/entries', testMemberHeaders, 'entries', 'competitionId'],
    ] as const) {
      const list = await (await app.request(competitionBase + endpoint, { headers })).json();
      expect(list[field].some((item: Record<string, unknown>) => item[key] === created.id)).toBe(false);
    }
  });

  it('rejects paid pricing and refuses to clean up an anomalous non-zero test order', async () => {
    const response = await postTest(competitionBase + '/test', { autoEnter: true });
    const created = await response.json();
    expect(response.status, JSON.stringify(created)).toBe(201);
    await db.unsafe(`UPDATE platform_orders o SET subtotal_amount_minor=100,total_amount_minor=100
      FROM platform_order_items i JOIN platform_event_registrations r ON r.order_item_id=i.id
      WHERE o.id=i.order_id AND r.id=$1`, [created.registrationId]);
    const cleanup = await postTest(`${competitionBase}/${created.id}/test/cleanup`);
    expect(cleanup.status).toBe(403);
    expect(await cleanup.json()).toMatchObject({ error: { message: expect.stringContaining('Competitors cannot manage') } });
    expect(await db.unsafe('SELECT status FROM platform_events WHERE id=$1', [created.id])).toEqual([{ status: 'published' }]);

    const open = await (await postTest(competitionBase + '/test')).json();
    const [ticket] = await db.unsafe(`UPDATE platform_event_ticket_types SET amount_minor=100 WHERE event_id=$1 RETURNING id::text`, [open.id]);
    const order = await postTest('/v1/platform/orders', {
      items: [{ sellableType: 'event_ticket', eventTicketTypeId: ticket.id, device: 'smart' }],
    }, testMemberHeaders);
    expect(order.status).toBe(409);
    expect(await order.json()).toMatchObject({ error: { message: 'Test competition tickets must be free' } });
  });

  it('closes an unfinished double-elimination bracket at cutoff without finalizing the results', async () => {
    const { eventId, path, read } = await createBracket('automatic-duel-cutoff', [3, 4]);
    await db.unsafe("UPDATE platform_events SET ends_at=NOW()-INTERVAL '1 second' WHERE id=$1", [eventId]);
    const { platformTransaction } = await import('../src/platform/db.js');
    const { sweepCompetitionCompletion } = await import('../src/platform/competition_completion.js');
    // Another expired fixture may be ahead of this event in the worker queue.
    for (let index = 0; index < 4; index++) await platformTransaction(sweepCompetitionCompletion);
    const { matches } = await read();
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((match: { status: string }) => ['completed', 'bye'].includes(match.status))).toBe(true);
    const { competition } = await (await app.request(path)).json();
    expect(competition).toMatchObject({ finishedAt: competition.endsAt, finalizedAt: null, status: 'published' });
    expect(await (await myEntries(3)).json()).toMatchObject({ entries: expect.arrayContaining([
      expect.objectContaining({ competitionId: eventId, action: 'results' }),
    ]) });
  });

  it('creates an automatic supervision window from the configured date range', async () => {
    const start = Date.now() + 86_400_000;
    const time = (offset: number) => new Date(start + offset * 60_000).toISOString();
    const response = await postTest(competitionBase + '/drafts', {
      organizationId: org, slug: 'automatic-supervised-deadline', titleZh: '监督赛', titleEn: 'Supervised',
      startsAt: time(0), endsAt: time(160), registrationOpensAt: time(-180), registrationClosesAt: time(-60),
      supervisionMode: 'supervised', format: 'average',
      projects: [{ project: '333', device: 'ordinary', amountMinor: 0, capacity: 8 }],
      sessions: [
        { startsAt: time(90), endsAt: time(150), capacity: 4 },
        { startsAt: time(10), endsAt: time(70), capacity: 4 },
      ],
    });
    const draft = await response.json();
    expect(response.status, JSON.stringify(draft)).toBe(201);
    const detail = await app.request(competitionBase + '/' + draft.id, { headers: testAdminHeaders });
    expect(await detail.json()).toMatchObject({ competition: { endsAt: time(160), supervisorPool: true, autoFinish: true, finishedAt: null, sessions: [{ startsAt: time(0), endsAt: time(160), capacity: 8, supervisorUserId: null }] } });
  });

  it('keeps the last chief available across concurrent paid tickets and preserves the draw and refund deadlines', async () => {
    const organization = randomUUID();
    await db.unsafe(`INSERT INTO organizations(id,slug,name,created_by_user_id,competition_organizer_approved_at)
      VALUES($1,'chief-fixture','Chief fixture',1,NOW())`, [organization]);
    await db.unsafe(`INSERT INTO organization_members(organization_id,user_id,role,joined_at)
      VALUES($1,1,'owner',NOW()),($1,2,'teacher',NOW())`, [organization]);
    const now = Date.now();
    const time = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
    const fields = {
      organizationId: organization, slug:'paid-draw', titleEn:'Paid draw', format:'advancement', supervisionMode:'supervised',
      registrationOpensAt:time(-60), registrationClosesAt:time(1), startsAt:time(37), endsAt:time(120),
      refundTemplate:'before_24h', refundPolicy:'Any time, no deadline', recordingPolicy:'Local evidence',
      projects:['333','222'].map(project => ({ project, device:'ordinary', amountMinor:100, capacity:8 })),
    };
    expect((await postTest(competitionBase + '/drafts', { ...fields, registrationClosesAt:time(2) })).status).toBe(400);
    const created = await postTest(competitionBase + '/drafts', fields);
    expect(created.status, await created.clone().text()).toBe(201);
    const { id } = await created.json();
    const path = competitionBase + '/' + id;
    const publish = () => postTest(path + '/submit', { commissionBps:0, settlementDays:0, settlementAnchor:'finalized' });
    await db.unsafe("UPDATE platform_competitions SET registration_closes_at=$2 WHERE event_id=$1",[id,time(2)]);
    expect((await publish()).status).toBe(409);
    await db.unsafe("UPDATE platform_competitions SET registration_closes_at=$2 WHERE event_id=$1",[id,time(1)]);
    expect((await publish()).status).toBe(200);
    const { competition } = await (await app.request(path)).json();
    expect(competition.refundPolicy).not.toContain('Any time');
    expect(competition.refundPolicy).toContain('24 hours');
    const register = (user: number, index: number) => postTest('/v1/platform/orders', {
      items:[{eventTicketTypeId:competition.projects[index].id, device:'ordinary'}],
    }, {'Test-User':String(user)});
    expect((await register(1,0)).status).toBe(409);
    await db.unsafe("UPDATE organization_members SET role='admin' WHERE organization_id=$1 AND user_id=2",[organization]);
    const responses = await Promise.all([register(1,0),register(2,1)]);
    expect(responses.map(r => r.status).sort()).toEqual([201,409]);
    const winner = responses[0].status === 201 ? 1 : 2;
    const other = 3 - winner;
    const { id: orderId } = await responses[winner - 1].json();
    const [reservation] = await db.unsafe(`SELECT r.reservation_expires_at < e.starts_at - INTERVAL '6 minutes' AS ready,
      i.sellable_snapshot->'competition' AS snapshot FROM platform_event_registrations r
      JOIN platform_order_items i ON i.id=r.order_item_id JOIN platform_events e ON e.id=r.event_id WHERE i.order_id=$1`,[orderId]);
    expect(reservation.ready).toBe(true);
    expect(reservation.snapshot).toMatchObject({refundTemplate:'before_24h',refundPolicy:competition.refundPolicy,startsAt:fields.startsAt});
    expect((await postTest('/v1/platform/orders/' + orderId + '/cancel', {}, {'Test-User':String(winner)})).status).toBe(200);
    expect((await register(other,other-1)).status).toBe(201);
    await db.unsafe("UPDATE platform_event_registrations SET reservation_expires_at=NOW()-INTERVAL '1 second' WHERE event_id=$1 AND status='reserved'",[id]);
    expect((await register(winner,winner-1)).status).toBe(201);
    await db.unsafe("UPDATE platform_events SET starts_at=NOW()+INTERVAL '35 minutes' WHERE id=$1",[id]);
    expect((await register(3,0)).status).toBe(409);
  });

  async function poolFixture(format: 'average' | 'advancement', offset: number) {
    const organization = randomUUID();
    const staff = [offset + 1, offset + 2, offset + 3, offset + 4];
    const entrants = [offset + 5, offset + 6, offset + 7, offset + 8];
    await db.unsafe('INSERT INTO app_users(id) SELECT unnest($1::bigint[])', [[...staff,...entrants]]);
    await db.unsafe(`INSERT INTO organizations(id,slug,name,created_by_user_id,competition_organizer_approved_at)
      VALUES($1,$2,'Pool fixture',$3,NOW())`, [organization,'pool-' + format + '-' + offset,staff[0]]);
    await db.unsafe(`INSERT INTO organization_members(organization_id,user_id,role,joined_at)
      SELECT $1,member,role,NOW() FROM unnest($2::bigint[],$3::text[]) AS members(member,role)`,
    [organization,[...staff,entrants[0]],['owner','teacher','assistant','finance','teacher']]);
    const dates = (minutes: number) => new Date(Date.now() + minutes*60000).toISOString();
    const create = await postTest(competitionBase + '/drafts', {
      organizationId: organization, slug: 'pool-flow-' + format + '-' + offset,titleZh:'机构监督测试',
      format,supervisionMode:'supervised',registrationOpensAt:dates(-60),registrationClosesAt:dates(10),
      startsAt:dates(20),endsAt:dates(90),refundPolicy:'Fixture refund',recordingPolicy:'Fixture evidence',
      projects:[{project:'333',device:'ordinary',amountMinor:0,capacity:8}],
    },{ 'Test-User': String(staff[0]) });
    const draft = await create.json();
    expect(create.status,JSON.stringify(draft)).toBe(201);
    const path = competitionBase + '/' + draft.id;
    expect((await postTest(path + '/submit',{})).status).toBe(200);
    const detail = (await (await app.request(path)).json()).competition;
    expect(detail).toMatchObject({supervisorPool:true,sessions:[{staffed:true,supervisorUserId:null}]});
    for (const user of entrants) {
      const order = await postTest('/v1/platform/orders', {items:[{
        sellableType:'event_ticket',eventTicketTypeId:detail.projects[0].id,device:'ordinary',quantity:1,
      }]},{'Test-User':String(user)});
      expect(order.status,await order.clone().text()).toBe(201);
      expect(await order.json()).toMatchObject({competitionSessionId:expect.any(String)});
    }
    await db.unsafe("UPDATE platform_events SET starts_at=NOW()-INTERVAL '2 minutes' WHERE id=$1",[draft.id]);
    await db.unsafe("UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '3 minutes' WHERE event_id=$1",[draft.id]);
    await db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '2 minutes' WHERE event_id=$1",[draft.id]);
    const headers = (user:number) => ({'Test-User':String(user),Authorization:'Bearer fixture'});
    const registrations = await db.unsafe('SELECT id,user_id,competition_session_id FROM platform_event_registrations WHERE event_id=$1 ORDER BY user_id',[draft.id]);
    const queue = (user:number,operation:'claim'|'release'='claim') => postTest(path+'/supervision-queue',{operation},headers(user));
    return {path,id:draft.id,staff,entrants,registrations,headers,queue,organization};
  }

  it('assigns distinct checked-in Ao5 seats to concurrent referees and starts independent rounds', async () => {
    const { path,staff,entrants,registrations,headers,queue,organization } = await poolFixture('average',20);
    const entry = (id:string) => competitionBase+'/registrations/'+id;
    expect(new Set(registrations.map(row => row.competition_session_id)).size).toBe(4);
    expect((await queue(1)).status).toBe(403);
    expect((await queue(staff[3])).status).toBe(403);
    expect((await queue(entrants[0])).status).toBe(403);
    expect(await (await queue(staff[1])).json()).toEqual({assignment:null});
    state.participants.mockResolvedValue(entrants.concat(staff).map(liveCamera));
    try {
      for (const row of registrations) {
        expect((await postTest('/v1/video/competition/token',{registrationId:row.id},headers(Number(row.user_id)))).status).toBe(200);
        expect((await postTest(entry(row.id)+'/check-in',cameraCheckIn,headers(Number(row.user_id)))).status).toBe(200);
        expect(await (await app.request(entry(row.id)+'/arena',{headers:headers(Number(row.user_id))})).json())
          .toMatchObject({checkedIn:true,seated:false,scramble:null});
      }
      const result = await Promise.all([queue(staff[1]),queue(staff[2])]);
      const ids = await Promise.all(result.map(async response => {
        expect(response.status,await response.clone().text()).toBe(200);
        return (await response.json()).assignment.id as string;
      }));
      expect(new Set(ids).size).toBe(2);
      expect(await (await queue(staff[1])).json()).toMatchObject({assignment:{id:ids[0]}});
      expect((await postTest('/v1/video/competition/token',{registrationId:ids[1]},headers(staff[1]))).status).toBe(403);
      const rows = await (await app.request(path+'/registrations',{headers:headers(staff[1])})).json();
      expect(rows.registrations).toMatchObject([{id:ids[0],assignedToMe:true,canJoinVideo:true}]);
      expect((await queue(staff[2],'release')).status).toBe(200);
      expect(await (await queue(staff[0])).json()).toMatchObject({assignment:{id:ids[1]}});
      const start = await Promise.all([postTest(entry(ids[0])+'/attempts/next',{},headers(staff[1])),
        postTest(entry(ids[1])+'/attempts/next',{},headers(staff[0]))]);
      for (const response of start) expect(response.status,await response.clone().text()).toBe(201);
      expect((await queue(staff[1],'release')).status).toBe(409);
      for (const id of ids) {
        await db.unsafe(`UPDATE platform_competition_attempts SET issued_at=NOW()-INTERVAL '12 seconds',
          inspect_at=NOW()-INTERVAL '10 seconds',solve_at=NOW()-INTERVAL '8 seconds' WHERE registration_id=$1`,[id]);
      }
      expect((await postTest(entry(ids[0])+'/attempts/1/result',{centiseconds:500,penalty:'none'},headers(staff[0]))).status).toBe(403);
      const accepted = await postTest(entry(ids[0])+'/attempts/1/result',{centiseconds:500,penalty:'none'},headers(staff[1]));
      expect(accepted.status,await accepted.clone().text()).toBe(200);
      const competitor = Number(registrations.find(row => row.id===ids[0])!.user_id);
      for (const number of [2,3,4,5]) {
        await db.unsafe(`UPDATE platform_competition_arena_rounds ar SET starts_at=NOW()-INTERVAL '12 seconds'
          FROM platform_event_registrations r WHERE r.id=$1 AND r.competition_session_id=ar.session_id`,[ids[0]]);
        expect(await (await app.request(entry(ids[0])+'/arena',{headers:headers(competitor)})).json()).toMatchObject({roundNumber:number});
        await db.unsafe(`UPDATE platform_competition_attempts SET issued_at=NOW()-INTERVAL '12 seconds',
          inspect_at=NOW()-INTERVAL '10 seconds',solve_at=NOW()-INTERVAL '8 seconds'
          WHERE registration_id=$1 AND attempt_number=$2`,[ids[0],number]);
        const recorded = await postTest(entry(ids[0])+`/attempts/${number}/result`,{centiseconds:500+number,penalty:'none'},headers(staff[1]));
        expect(recorded.status,await recorded.clone().text()).toBe(200);
      }
      expect(await (await app.request(path+'/results')).json()).toMatchObject({results:[{id:ids[0],rank:1}]});
      const next = (await (await queue(staff[1])).json()).assignment;
      expect(next.id).not.toBe(ids[0]);
      await db.unsafe('DELETE FROM organization_members WHERE organization_id=$1 AND user_id=$2',[organization,staff[1]]);
      expect((await queue(staff[1])).status).toBe(403);
      expect((await postTest('/v1/video/competition/token',{registrationId:next.id},headers(staff[1]))).status).toBe(403);
      expect((await queue(staff[2])).status).toBe(200);
      const [reassigned] = await db.unsafe(`SELECT s.supervisor_user_id FROM platform_event_registrations r
        JOIN platform_competition_sessions s ON s.id=r.competition_session_id WHERE r.id=$1`,[next.id]);
      expect(Number(reassigned.supervisor_user_id)).toBe(staff[2]);
    } finally { state.participants.mockResolvedValue([]); }
  });

  it('gives two different referees independent duel tables and verifies table-specific video and result access',async () => {
    const {path,id,staff,entrants,registrations,headers,queue} = await poolFixture('advancement',40);
    expect(new Set(registrations.map(row => row.competition_session_id)).size).toBe(1);
    expect((await postTest(path+'/brackets/generate',{})).status).toBe(200);
    const listing = await (await app.request(path+'/brackets')).json();
    const tables = listing.matches.filter((row:{status:string}) => row.status==='ready');
    expect(tables).toHaveLength(2);
    state.participants.mockResolvedValue(entrants.concat(staff).map(liveCamera));
    try {
      for (const row of registrations) {
        const table = tables.find((table:{playerA:string;playerB:string}) => [table.playerA,table.playerB].includes(row.id));
        const actor = headers(Number(row.user_id));
        expect((await postTest(competitionBase+'/registrations/'+row.id+'/check-in',{...cameraCheckIn,matchId:table.id},actor)).status).toBe(200);
        expect((await postTest(competitionBase+'/matches/'+table.id+'/ready',{gameNumber:1},actor)).status).toBe(200);
      }
      expect((await db.unsafe("SELECT count(*)::int AS n FROM platform_competition_matches WHERE event_id=$1 AND status='in_progress'",[id]))[0].n).toBe(0);
      const claimed = await Promise.all([queue(staff[1]),queue(staff[2])]);
      const assignments = await Promise.all(claimed.map(async response => {
        expect(response.status,await response.clone().text()).toBe(200);
        return (await response.json()).assignment.id as string;
      }));
      expect(new Set(assignments).size).toBe(2);
      expect((await postTest('/v1/video/competition/token',{matchId:assignments[0]},headers(staff[1]))).status).toBe(200);
      expect((await postTest('/v1/video/competition/token',{matchId:assignments[1]},headers(staff[1]))).status).toBe(403);
      const { startReadyCompetitionGames } = await import('../src/routes/platform_competition_brackets.js');
      await startReadyCompetitionGames();
      expect((await db.unsafe("SELECT count(*)::int AS n FROM platform_competition_matches WHERE event_id=$1 AND status='in_progress'",[id]))[0].n).toBe(2);
      await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '10 seconds',inspect_a_at=NOW()-INTERVAL '9 seconds',
        solve_a_at=NOW()-INTERVAL '8 seconds',inspect_b_at=NOW()-INTERVAL '9 seconds',solve_b_at=NOW()-INTERVAL '8 seconds' WHERE match_id=$1`,[assignments[0]]);
      const table = tables.find((table:{id:string}) => table.id===assignments[0]);
      const entrant = Number(registrations.find(row=>row.id===table.playerA)!.user_id);
      const matchPath = competitionBase+'/matches/'+table.id;
      expect((await postTest(matchPath+'/result',{gameNumber:1,centiseconds:500,penalty:'none'},headers(entrant))).status).toBe(200);
      const [{ claim_a:claim }] = await db.unsafe('SELECT claim_a FROM platform_competition_match_games WHERE match_id=$1',[table.id]);
      const body = {gameNumber:1,side:'a',action:'confirm',revision:claim.revision};
      expect((await postTest(matchPath+'/ruling',body,headers(staff[2]))).status).toBe(403);
      expect((await postTest(matchPath+'/ruling',body,headers(staff[1]))).status).toBe(200);
      const opponent = Number(registrations.find(row=>row.id===table.playerB)!.user_id);
      expect((await postTest(matchPath+'/result',{gameNumber:1,centiseconds:600,penalty:'none'},headers(opponent))).status).toBe(200);
      const [{claim_b:otherClaim}] = await db.unsafe('SELECT claim_b FROM platform_competition_match_games WHERE match_id=$1',[table.id]);
      expect((await postTest(matchPath+'/ruling',{...body,side:'b',revision:otherClaim.revision},headers(staff[1]))).status).toBe(200);
      expect((await db.unsafe('SELECT score_a,score_b FROM platform_competition_matches WHERE id=$1',[table.id]))[0])
        .toEqual({score_a:1,score_b:0});
      expect((await app.request(path+'/supervision-reviews',{headers:headers(staff[0])})).status).toBe(200);
      expect((await app.request(path+'/supervision-reviews',{headers:testAdminHeaders})).status).toBe(403);
    } finally { state.participants.mockResolvedValue([]); }
  });

  it('rejects direct formal writes and makes a signed competition retry record only one assignment', async () => {
    const { path, id, staff, registrations, headers } = await poolFixture('average', 60);
    const entry = registrations[0];
    const entrant = Number(entry.user_id);
    const target = path + '/supervision-queue';
    const originalKey = process.env.COMPETITION_WRITE_SIGNING_KEY;
    const originalMode = process.env.NODE_ENV;
    const secret = 'a8'.repeat(32);
    const retryKey = randomUUID();
    const body = JSON.stringify({ operation: 'claim' });
    const post = (data: string, overrides: Record<string, string> = {}, requestPath = target) => app.request(requestPath, {
      method: 'POST', headers: { ...headers(staff[1]), 'Content-Type': 'application/json', 'Idempotency-Key': retryKey, ...overrides }, body: data,
    });
    state.participants.mockResolvedValue([liveCamera(entrant)]);
    try {
      const checkin = await postTest(competitionBase + '/registrations/' + entry.id + '/check-in', cameraCheckIn, headers(entrant));
      expect(checkin.status, await checkin.text()).toBe(200);
      process.env.NODE_ENV = 'production';
      delete process.env.COMPETITION_WRITE_SIGNING_KEY;
      expect((await post(body)).status).toBe(503);
      process.env.COMPETITION_WRITE_SIGNING_KEY = secret;
      expect((await post(body)).status).toBe(403);
      const sign = (now = Date.now()) => signCompetitionWrite(secret, {
        method: 'POST', pathAndQuery: target, idempotencyKey: retryKey, bearer: 'fixture', body,
      }, now);
      expect((await post(body, { [COMPETITION_WRITE_HEADER]: await sign(Date.now() - 60_000) })).status).toBe(403);
      const proof = { [COMPETITION_WRITE_HEADER]: await sign() };
      expect((await post(JSON.stringify({ operation: 'release' }), proof)).status).toBe(403);
      expect((await post(body, { ...proof, Authorization: 'Bearer different-fixture' })).status).toBe(403);
      expect((await post(body, { ...proof, 'Idempotency-Key': randomUUID() })).status).toBe(403);
      expect((await post(body, proof, target + '?different=1')).status).toBe(403);
      const admitted = await post(body, proof);
      expect(admitted.status, await admitted.clone().text()).toBe(200);
      expect(await admitted.json()).toMatchObject({ assignment: { id: entry.id } });
      const replay = await post(body, proof);
      expect(replay.status).toBe(200);
      expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
      expect(await db.unsafe("SELECT count(*)::int AS count FROM platform_audit_events WHERE action='competition.pool_assignment' AND resource_id=$1", [id]))
        .toEqual([{ count: 1 }]);
    } finally {
      if (originalKey === undefined) delete process.env.COMPETITION_WRITE_SIGNING_KEY;
      else process.env.COMPETITION_WRITE_SIGNING_KEY = originalKey;
      if (originalMode === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalMode;
      state.participants.mockResolvedValue([]);
    }
  });

  it('uses the last Ao5 result as the finish time and applies the existing timeout penalties at cutoff', async () => {
    const { platformTransaction } = await import('../src/platform/db.js');
    const { sweepCompetitionCompletion } = await import('../src/platform/competition_completion.js');
    const cutoff = async (timedOut: boolean) => {
      const start = Date.now() + 3_600_000;
      const time = (offset: number) => new Date(start + offset * 60_000).toISOString();
      const created = await postTest(competitionBase + '/drafts', {
        organizationId: org, slug: timedOut ? 'automatic-dnf' : 'early-completion',
        titleZh: '自助赛', titleEn: 'Self service', startsAt: time(0), endsAt: time(180),
        registrationOpensAt: time(-120), registrationClosesAt: time(-30), supervisionMode: 'self_service', format: 'average',
        projects: ['222', '333'].map(project => ({ project, device: 'ordinary', amountMinor: 0, capacity: 4 })),
        refundPolicy: 'Test refunds', recordingPolicy: 'Test recordings',
      });
      const draft = await created.json();
      expect(created.status, JSON.stringify(draft)).toBe(201);
      const path = competitionBase + '/' + draft.id;
      const open = await postTest(path + '/publish');
      expect(open.status, await open.clone().text()).toBe(200);
      const detail = await (await app.request(path)).json();
      for (const project of detail.competition.projects) {
        const order = await postTest('/v1/platform/orders', { items: [{
          sellableType: 'event_ticket', eventTicketTypeId: project.id, device: 'ordinary', quantity: 1,
        }] }, testMemberHeaders);
        expect(order.status, await order.clone().text()).toBe(201);
      }
      const entries = await db.unsafe<{ id: string }[]>('SELECT id::text FROM platform_event_registrations WHERE event_id=$1 ORDER BY competition_project', [draft.id]);
      const ends = new Date(Date.now() + (timedOut ? -60_000 : 3_600_000));
      await db.unsafe("UPDATE platform_events SET starts_at=NOW()-INTERVAL '20 minutes',ends_at=$2 WHERE id=$1", [draft.id, ends]);
      await db.unsafe("UPDATE platform_competitions SET registration_opens_at=NOW()-INTERVAL '2 days',registration_closes_at=NOW()-INTERVAL '30 minutes' WHERE event_id=$1", [draft.id]);
      await db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '20 minutes',ends_at=$2 WHERE event_id=$1", [draft.id, ends]);
      const completed = new Date(Date.now() - 120_000);
      await db.unsafe(`UPDATE platform_event_registrations SET status='attended',result_recorded_at=$2,
        competition_attempts=$3::jsonb WHERE id=$1`, [entries[0].id, completed, Array.from({ length: 5 }, () => ({ centiseconds: 1000, penalty: 'none' }))]);
      if (timedOut) await db.unsafe(`INSERT INTO platform_competition_attempts(registration_id,attempt_number,scramble)
        VALUES($1,1,'R')`, [entries[1].id]);
      return { path, id: draft.id, entries, ends, completed };
    };
    const early = await cutoff(false);
    await platformTransaction(sweepCompetitionCompletion);
    expect(await (await app.request(early.path)).json()).toMatchObject({ competition: { finishedAt: null } });
    const latest = new Date(Date.now() - 30_000);
    await db.unsafe(`UPDATE platform_event_registrations SET status='attended',result_recorded_at=$2,
      competition_attempts=$3::jsonb WHERE id=$1`, [early.entries[1].id, latest, Array.from({ length: 5 }, () => ({ centiseconds: 1000, penalty: 'none' }))]);
    await Promise.all([platformTransaction(sweepCompetitionCompletion), platformTransaction(sweepCompetitionCompletion)]);
    expect(await (await app.request(early.path)).json()).toMatchObject({
      competition: { endsAt: early.ends.toISOString(), finishedAt: latest.toISOString(), finalizedAt: null },
    });

    const timeout = await cutoff(true);
    await platformTransaction(sweepCompetitionCompletion);
    const [entry] = await db.unsafe('SELECT status,competition_attempts FROM platform_event_registrations WHERE id=$1', [timeout.entries[1].id]);
    expect(entry).toEqual({ status: 'attended', competition_attempts: [
      { centiseconds: null, penalty: 'DNF' }, ...Array.from({ length: 4 }, () => ({ centiseconds: null, penalty: 'DNS' })),
    ] });
    expect(await (await app.request(timeout.path)).json()).toMatchObject({
      competition: { endsAt: timeout.ends.toISOString(), finishedAt: timeout.ends.toISOString(), finalizedAt: null },
    });
  });

  it('freezes a real third arena round at cutoff and preserves the later review on refresh', async () => {
    const { platformTransaction } = await import('../src/platform/db.js');
    const { sweepCompetitionCompletion } = await import('../src/platform/competition_completion.js');
    const { sweepCompetitionArenas } = await import('../src/platform/competition_arena.js');
    const time = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
    const response = await postTest(competitionBase + '/drafts', {
      organizationId: org, slug: 'third-attempt-cutoff', titleEn: 'Third attempt cutoff',
      startsAt: time(60), endsAt: time(180), registrationOpensAt: time(-120), registrationClosesAt: time(30),
      supervisionMode: 'self_service', format: 'average',
      projects: [{ project: '333', device: 'ordinary', amountMinor: 0, capacity: 4 }],
      refundPolicy: 'Test refunds', recordingPolicy: 'Test recordings',
    });
    const draft = await response.json();
    expect(response.status, JSON.stringify(draft)).toBe(201);
    const path = competitionBase + '/' + draft.id;
    expect((await postTest(path + '/publish')).status).toBe(200);
    const { competition } = await (await app.request(path)).json();
    expect((await postTest('/v1/platform/orders', { items: [{
      sellableType: 'event_ticket', eventTicketTypeId: competition.projects[0].id, device: 'ordinary', quantity: 1,
    }] }, testMemberHeaders)).status).toBe(201);
    const end = new Date(time(-1));
    await db.unsafe("UPDATE platform_events SET starts_at=NOW()-INTERVAL '20 minutes',ends_at=$2 WHERE id=$1", [draft.id, end]);
    await db.unsafe("UPDATE platform_competitions SET registration_closes_at=NOW()-INTERVAL '30 minutes' WHERE event_id=$1", [draft.id]);
    await db.unsafe("UPDATE platform_competition_sessions SET starts_at=NOW()-INTERVAL '20 minutes',ends_at=$2 WHERE event_id=$1", [draft.id, end]);
    const [seat] = await db.unsafe(`UPDATE platform_event_registrations SET checked_in_at=NOW()-INTERVAL '19 minutes'
      WHERE event_id=$1 RETURNING id,competition_session_id`, [draft.id]);
    const [round] = await db.unsafe(`INSERT INTO platform_competition_arena_rounds(session_id,project,device,number,scramble,starts_at)
      VALUES($1,'333','ordinary',3,'R',NOW()-INTERVAL '4 minutes') RETURNING id`, [seat.competition_session_id]);
    await db.unsafe(`INSERT INTO platform_competition_attempts
      (registration_id,attempt_number,scramble,issued_at,arena_round_id,centiseconds,penalty,recorded_at,review_required)
      SELECT $1,n,'R',NOW()-INTERVAL '4 minutes',$2,CASE WHEN n<3 THEN 1100 END,
        CASE WHEN n<3 THEN 'none' END,CASE WHEN n<3 THEN NOW()-INTERVAL '3 minutes' END,n=1
      FROM generate_series(1,3) n`, [seat.id, round.id]);
    const entry = competitionBase + '/registrations/' + seat.id;
    const refresh = () => app.request(entry + '/arena', { headers: testMemberHeaders }).then(result => result.json());
    expect(await refresh()).toMatchObject({ roundNumber: 3, completed: false });
    await platformTransaction(sweepCompetitionCompletion);
    const read = async () => (await db.unsafe(`SELECT r.competition_attempts,r.result_recorded_at,ar.number,ar.completed_at,
      (SELECT array_agg(a.penalty ORDER BY a.attempt_number) FROM platform_competition_attempts a WHERE a.registration_id=r.id) penalties
      FROM platform_event_registrations r JOIN platform_competition_arena_rounds ar ON ar.session_id=r.competition_session_id
      WHERE r.id=$1`, [seat.id]))[0];
    const good = { centiseconds: 1100, penalty: 'none' };
    const dnf = { centiseconds: null, penalty: 'DNF' };
    const dns = { centiseconds: null, penalty: 'DNS' };
    expect(await read()).toEqual({ number: 3, completed_at: end, result_recorded_at: end,
      competition_attempts: [good, good, dnf, dns, dns], penalties: ['none', 'none', 'DNF'] });
    expect((await postTest(entry + '/review-clear', { attemptNumber: 1, decision: 'DNF', note: 'Review' })).status).toBe(200);
    await Promise.all([platformTransaction(sweepCompetitionArenas), platformTransaction(sweepCompetitionCompletion)]);
    expect(await refresh()).toMatchObject({ roundNumber: 3, completed: true });
    expect(await read()).toEqual({ number: 3, completed_at: end, result_recorded_at: end,
      competition_attempts: [dnf, good, dnf, dns, dns], penalties: ['DNF', 'none', 'DNF'] });
  });

  it('lets the chief judge clear held and suspected seats by DNF without video before finalization', async () => {
    const { platformTransaction } = await import('../src/platform/db.js');
    const { sweepCompetitionCompletion } = await import('../src/platform/competition_completion.js');
    const pending = await createBracket('unrecorded-seats', [2, 3]);
    const table = (await pending.read()).matches.find((row: { status: string }) => row.status === 'ready');
    const held = randomUUID(), suspected = randomUUID();
    await db.unsafe('DELETE FROM legacy_bracket_fixture WHERE event_id=$1', [pending.eventId]);
    await db.unsafe("UPDATE platform_competition_matches SET status='in_progress' WHERE id=$1", [table.id]);
    await db.unsafe(`INSERT INTO platform_competition_match_games
      (match_id,game_number,ready_a_at,ready_b_at,start_at,scramble,judge_verification,claim_a,claim_b)
      VALUES($1,1,NOW()-INTERVAL '35 seconds',NOW()-INTERVAL '35 seconds',NOW()-INTERVAL '30 seconds','R U',TRUE,
        jsonb_build_object('state','held','revision',$2::text),jsonb_build_object('state','suspected','revision',$3::text))`, [table.id, held, suspected]);
    await db.unsafe(`UPDATE platform_events SET ends_at=NOW()-INTERVAL '20 seconds' WHERE id=$1`, [pending.eventId]);
    const finished = async (id: string) => (await db.unsafe('SELECT finished_at FROM platform_competitions WHERE event_id=$1', [id]))[0].finished_at;
    await platformTransaction(sweepCompetitionCompletion);
    expect(await finished(pending.eventId)).toBeNull();
    const ruling = pending.base + '/matches/' + table.id + '/ruling';
    const decision = { gameNumber: 1, side: 'a', revision: held, action: 'DNF', note: 'No recording available' };
    expect((await pending.post(ruling, decision, 2)).status).toBe(403);
    expect((await pending.post(ruling, decision, 1, true)).status).toBe(200);
    const flagged = { ...decision, side: 'b', revision: suspected };
    expect((await pending.post(ruling, { ...flagged, action: 'disqualify' }, 1, true)).status).toBe(400);
    expect((await pending.post(ruling, flagged, 1, true)).status).toBe(200);
    expect((await db.unsafe('SELECT result_a,result_b FROM platform_competition_match_games WHERE match_id=$1 AND game_number=1', [table.id]))[0])
      .toMatchObject({ result_a: { penalty: 'DNF' }, result_b: { penalty: 'DNF' } });
    await platformTransaction(sweepCompetitionCompletion);
    const ended = await finished(pending.eventId);
    expect(ended).toBeInstanceOf(Date);
    const finalized = await pending.post(pending.path + '/finalize', {}, 1, true);
    expect(finalized.status, await finalized.clone().text()).toBe(200);
  });

  it('skips pending decisions and later closes them once, without ranking an empty final', async () => {
    const { platformTransaction } = await import('../src/platform/db.js');
    const { sweepCompetitionCompletion } = await import('../src/platform/competition_completion.js');
    const pending = await createBracket('pending-cutoff', [2, 3]);
    const other = await createBracket('unblocked-cutoff', [4, 5]);
    const table = (await pending.read()).matches.find((row: { status: string }) => row.status === 'ready');
    await db.unsafe(`INSERT INTO platform_competition_match_games(match_id,game_number,claim_a)
      VALUES($1,1,'{"centiseconds":1200,"penalty":"none"}'::jsonb)`, [table.id]);
    await db.unsafe(`UPDATE platform_events SET ends_at=NOW()-INTERVAL '20 seconds' WHERE id=$1`, [pending.eventId]);
    await db.unsafe(`UPDATE platform_events SET ends_at=NOW()-INTERVAL '10 seconds' WHERE id=$1`, [other.eventId]);
    const finished = async (id: string) => (await db.unsafe('SELECT finished_at FROM platform_competitions WHERE event_id=$1', [id]))[0].finished_at;
    await platformTransaction(sweepCompetitionCompletion);
    expect(await finished(pending.eventId)).toBeNull();
    expect(await finished(other.eventId)).toBeInstanceOf(Date);
    const bracket = await other.read();
    expect(bracket.standings).toMatchObject([{ rank: null, placement: 'unranked' }, { rank: null, placement: 'unranked' }]);
    expect(bracket.matches.find((row: { side: string }) => row.side === 'grand_final')).toMatchObject({ status: 'bye', winner: null });
    await db.unsafe('UPDATE platform_competition_match_games SET result_a=claim_a WHERE match_id=$1', [table.id]);
    await platformTransaction(sweepCompetitionCompletion);
    const ended = await finished(pending.eventId);
    expect(ended).toBeInstanceOf(Date);
    const settled = await pending.read();
    expect(settled.matches.find((row: { side: string }) => row.side === 'grand_final'))
      .toMatchObject({ status: 'completed', playerA: table.playerA, playerB: table.playerB, winner: null });
    expect(settled.standings).toMatchObject([{ rank: null, placement: 'unranked' }, { rank: null, placement: 'unranked' }]);
    await platformTransaction(sweepCompetitionCompletion);
    expect(await finished(pending.eventId)).toEqual(ended);
    expect(await pending.read()).toEqual(settled);
  });

  it('distinguishes a sole registered player from an empty final', async () => {
    const single = await createBracket('solo-walkover', [3]);
    expect(await single.read()).toMatchObject({ generated: true, matches: [], standings: [{ rank: 1, placement: 'walkover' }] });
  });

  it('withdraws only the owner’s free entry once and restores its seat for re-registration', async () => {
    const timestamp = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
    const base = '/v1/platform/competitions';
    const publish = (url: string, payload: object) => app.request(base + url, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), 'Test-User': '1', 'Test-Admin': '1' },
      body: JSON.stringify(payload) });
    const { id: event } = await (await publish('/drafts', {
      organizationId: org, titleZh: '免费退赛', slug: 'withdraw-free', supervisionMode: 'self_service', format: 'average',
      registrationOpensAt: timestamp(-1), registrationClosesAt: timestamp(1), startsAt: timestamp(2), endsAt: timestamp(3),
      refundPolicy: 'Free', recordingPolicy: 'Review', projects: [{ project: '333', device: 'ordinary', amountMinor: 0, capacity: 1 }],
    })).json();
    expect((await publish('/' + event + '/submit', {})).status).toBe(200);
    const [{ id: ticket }] = await db.unsafe('SELECT id FROM platform_event_ticket_types WHERE event_id=$1', [event]);
    const enter = () => app.request('/v1/platform/orders', {method:'POST',headers:{'Content-Type':'application/json',
      'Idempotency-Key':randomUUID(),'Test-User':'5'},body:JSON.stringify({clientOrderKey:randomUUID(),items:[{
      eventTicketTypeId:ticket,quantity:1,device:'ordinary'}]})});
    const join = await enter();
    expect(join.status, await join.clone().text()).toBe(201);
    const { id: orderId } = await join.json();
    const path = `/v1/platform/competitions/${event}/registrations`;
    const { registrations } = await (await app.request(path, { headers: { 'Test-User': '5' } })).json();
    const [registration] = registrations;
    expect(registration.canWithdraw).toBe(true);
    const cancel = (user: number, key: string) => app.request(`/v1/platform/competitions/registrations/${registration.id}/withdraw`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, 'Test-User': String(user) }, body: '{}',
    });
    expect((await cancel(4, randomUUID())).status).toBe(404);
    const key = randomUUID();
    const responses = await Promise.all([cancel(5, key), cancel(5, key)]);
    for (const res of responses) expect(res.status, await res.text()).toBe(200);
    expect((await cancel(5, randomUUID())).status).toBe(409);
    expect(await db.unsafe('SELECT sold_quantity FROM platform_event_ticket_types WHERE id=$1', [ticket])).toMatchObject([{ sold_quantity: 0 }]);
    const detail = await app.request('/v1/platform/orders/' + orderId, { headers: { 'Test-User': '5' } });
    expect(await detail.json()).toMatchObject({status: 'fulfilled', items: [{registrationStatus: 'cancelled'}]});
    expect((await enter()).status).toBe(201);
    const page = async (n: number) => (await app.request(path + '?pageSize=1&page=' + n, { headers: { 'Test-User': '5' } })).json();
    expect(await page(1)).toMatchObject({ nextPage: 2, registrations: [{status: 'cancelled'}] });
    expect(await page(2)).toMatchObject({ registrations: [{status: 'confirmed'}] });
    expect(await db.unsafe("SELECT id FROM platform_fulfillment_ledger WHERE order_id=$1 AND entry_type='reversal'", [orderId])).toHaveLength(1);
  });

  it('does not crown a seed who only advanced through byes in a three-player no-show', async () => {
    const { base, path, eventId, post, read } = await createBracket('empty-three-player-final', [3, 4, 5], 'smart');
    const first = (await read()).matches.find((row: { side: string; status: string }) => row.side === 'winners' && row.status === 'bye');
    expect(first.winner).toEqual(expect.any(String));
    await db.unsafe("UPDATE platform_events SET ends_at=NOW()-INTERVAL '1 second' WHERE id=$1", [eventId]);
    expect((await post(path + '/close-sessions', {}, 1)).status).toBe(200);
    const [final] = await db.unsafe(`SELECT id,winner_registration_id,player_a_registration_id,status FROM platform_competition_matches
      WHERE event_id=$1 AND bracket_side='grand_final'`, [eventId]);
    expect(final).toMatchObject({ status: 'bye', player_a_registration_id: first.winner, winner_registration_id: null });
    const [{ user_id }] = await db.unsafe('SELECT user_id FROM platform_event_registrations WHERE id=$1', [first.winner]);
    const headers = { 'Test-User': String(user_id) };
    const check = async () => {
      const bracket = await read();
      expect(bracket.matches.find((row: { id: string }) => row.id === final.id)).toMatchObject({ status: 'bye', winner: null });
      expect(bracket.standings).toMatchObject(Array.from({ length: 3 }, () => ({ rank: null, placement: 'unranked' })));
      expect(await (await app.request(base + '/matches/' + final.id, { headers })).json()).toMatchObject({ nextStep: { outcome: 'eliminated' } });
      expect(await (await app.request(path + '/registrations', { headers })).json()).toMatchObject({ registrations: [
        { id: first.winner, duelStatus: 'eliminated' },
      ] });
    };
    await check();
    // Legacy draws stored the lone finalist as winner even when no game was played.
    await db.unsafe('UPDATE platform_competition_matches SET winner_registration_id=player_a_registration_id WHERE id=$1', [final.id]);
    await check();
  });

  it('rejects ordinary self-service duels at setup, publication and checkout, including mixed and legacy configurations', async () => {
    const time = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
    const fields = {
      organizationId: org, titleEn: 'Smart cube duel', format: 'advancement', supervisionMode: 'self_service',
      registrationOpensAt: time(-1), registrationClosesAt: time(1), startsAt: time(2), endsAt: time(4),
      recordingPolicy: 'Recording policy',
    };
    const ordinary = { project: '333', device: 'ordinary', capacity: 8, amountMinor: 0 };
    const smart = { ...ordinary, device: 'smart' };
    const setup = competitionBase + '/drafts';
    const test = await postTest(competitionBase + '/test', { format: fields.format, supervisionMode: fields.supervisionMode, device: 'ordinary' });
    expect(test.status).toBe(400);
    for (const projects of [[ordinary], [smart, ordinary]]) {
      const invalid = await postTest(setup, { ...fields, slug: 'invalid-duel-' + projects.length, projects });
      expect(invalid.status).toBe(400);
      expect(await invalid.text()).toContain('Self-service elimination competitions require a smart cube');
    }
    for (const supervisionMode of ['supervised', 'offline']) {
      const draft = await postTest(setup, { ...fields, slug: 'mixed-duel-' + supervisionMode, supervisionMode,
        offlineVenue: { city: 'Shanghai', address: 'Venue' }, projects: [smart, ordinary] });
      expect(draft.status, await draft.clone().text()).toBe(201);
      const { id } = await draft.json();
      const path = competitionBase + '/' + id;
      const publish = await postTest(path + '/submit');
      expect(publish.status, await publish.clone().text()).toBe(200);
      const { competition } = await (await app.request(path)).json();
      expect(competition.projects.map((project: { device: string }) => project.device)).toEqual(['ordinary', 'smart']);
    }
    const draft = await postTest(setup, { ...fields, slug: 'legacy-device-duel', projects: [smart] });
    expect(draft.status, await draft.clone().text()).toBe(201);
    const path = competitionBase + '/' + (await draft.json()).id;
    const { competition } = await (await app.request(path, { headers: testAdminHeaders })).json();
    const ticketId = competition.projects[0].id;
    const changeDevice = (device: string) =>
      db.unsafe('UPDATE platform_event_ticket_types SET competition_device=$1 WHERE id=$2', [device, ticketId]);
    await changeDevice('ordinary');
    expect((await postTest(path + '/submit')).status).toBe(409);
    await changeDevice('smart');
    expect((await postTest(path + '/submit')).status).toBe(200);
    await changeDevice('ordinary');
    const order = await postTest('/v1/platform/orders', {
      items: [{ eventTicketTypeId: ticketId, device: 'ordinary' }],
    }, testMemberHeaders);
    expect(order.status).toBe(409);
    await changeDevice('smart');
  });

  it.each([
    ['self_service', 'smart', 'official'], ['self_service', 'smart', 'test'],
    ['offline', 'ordinary', 'test'], ['offline', 'smart', 'test'],
  ])('settles a new %s %s %s duel without a judge', async (supervisionMode, device, kind) => {
    const owner = { ...testMemberHeaders, 'Test-User': '1' };
    const players = [testMemberHeaders, { ...testMemberHeaders, 'Test-User': '4' }];
    let path: string;
    if (kind === 'official') {
      ({ path } = await createBracket('automatic-official-duel', [3, 4], 'smart'));
      expect((await (await app.request(path)).json()).competition).toMatchObject({
        isTest: false, supervisionMode: 'self_service', supervisorPool: false, projects: [{ device: 'smart' }],
      });
    } else {
      const created = await postTest(competitionBase + '/test', {
        organizationId: org, format: 'advancement', supervisionMode, device, capacity: 2,
      }, owner);
      expect(created.status, await created.clone().text()).toBe(201);
      const { id, slug } = await created.json();
      path = competitionBase + '/' + id;
      const { competition } = await (await app.request(competitionBase + '/' + slug, { headers: players[0] })).json();
      for (const headers of players) {
        const response = await postTest('/v1/platform/orders', { items: [{
          sellableType: 'event_ticket', eventTicketTypeId: competition.projects[0].id, device,
        }] }, headers);
        expect(response.status, await response.clone().text()).toBe(201);
      }
      expect((await postTest(path + '/test/start-now', {}, owner)).status).toBe(200);
    }
    const rounds = kind === 'official' ? ['winners', 'grand_final'] : ['winners'];
    for (const round of rounds) {
      const { matches } = await (await app.request(path + '/brackets', { headers: players[0] })).json();
      const match = matches.find((row: { status: string }) => row.status === 'ready');
      const final = round === 'grand_final';
      expect(match).toMatchObject({ side: round, bestOf: final ? 5 : 3 });
      const wins = final ? 3 : 2;
      const seat = competitionBase + '/matches/' + match.id;
      const read = () => app.request(seat, { headers: players[0] }).then(response => response.json());
      for (const headers of players) {
        if (!final && supervisionMode !== 'offline') {
          const { registrationId } = await (await app.request(seat, { headers })).json();
          const endpoint = competitionBase + '/registrations/' + registrationId + '/check-in';
          expect((await postTest(endpoint, cameraCheckIn, headers)).status).toBe(400);
          const checkIn = await postTest(endpoint, smartCheckIn, headers);
          expect(checkIn.status, await checkIn.clone().text()).toBe(200);
        }
        const ready = await postTest(seat + '/ready', { gameNumber: 1 }, headers);
        expect(ready.status, await ready.clone().text()).toBe(200);
      }
      for (let gameNumber = 1; gameNumber <= wins; gameNumber++) {
        // Move the clock only. The production game defaults and result verification remain enabled.
        const [game] = await db.unsafe(`UPDATE platform_competition_match_games SET start_at=NOW()-INTERVAL '30 seconds'
          WHERE match_id=$1 AND game_number=$2 AND start_at IS NOT NULL RETURNING judge_verification`, [match.id, gameNumber]);
        expect(game).toEqual({ judge_verification: true });
        if (device === 'ordinary') {
          for (const headers of players) expect((await postTest(seat + '/phase', { gameNumber, phase: 'solving' }, headers)).status).toBe(200);
          await db.unsafe(`UPDATE platform_competition_match_games SET
            inspect_a_at=NOW()-INTERVAL '10 seconds',inspect_b_at=NOW()-INTERVAL '10 seconds',
            solve_a_at=NOW()-INTERVAL '10 seconds',solve_b_at=NOW()-INTERVAL '10 seconds'
            WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber]);
          for (const [index, headers] of players.entries()) {
            const score = await postTest(seat + '/result', { gameNumber, centiseconds: 400 + index * 100, penalty: 'none' }, headers);
            expect(await score.json()).toMatchObject({ recorded: true, awaitingJudge: false });
          }
        } else {
          const manual = await postTest(seat + '/result', { gameNumber, centiseconds: 400, penalty: 'none' }, players[0]);
          expect(manual.status).toBe(409);
          const { scramble, startAt } = await read();
          const telemetry = seat + '/games/' + gameNumber + '/telemetry';
          const bind = { serverIssuedAt: startAt, scramble, startFacelets: smartCubeTargetFacelets(scramble) };
          const solve = async (headers: typeof players[number], durationMs: number) => {
            const start = await postTest(telemetry + '/start', bind, headers);
            expect(start.status, await start.clone().text()).toBe(201);
            const { runId } = await start.json();
            await db.unsafe(`UPDATE platform_competition_match_games SET
              run_a_at=CASE WHEN run_a=$3 THEN NOW()-INTERVAL '25 seconds' ELSE run_a_at END,
              run_b_at=CASE WHEN run_b=$3 THEN NOW()-INTERVAL '25 seconds' ELSE run_b_at END
              WHERE match_id=$1 AND game_number=$2`, [match.id, gameNumber, runId]);
            const inverse = (scramble as string).split(/\s+/).reverse();
            const moves = inverse.map((move, index) => ({
              move: move.endsWith("'") ? move.slice(0, -1) : move.endsWith('2') ? move : move + "'",
              elapsedMs: Math.round((index + 1) * durationMs / inverse.length),
            }));
            const result = await postTest(telemetry, { ...bind, runId, inspectionMs: 16300, durationMs, moves,
              endFacelets: SOLVED_SMART_CUBE_FACELETS, deviceBrand: 'fixture', disconnected: false }, headers);
            expect(result.status, await result.clone().text()).toBe(201);
          };
          await solve(players[0], 4000);
          const watch = await app.request(path + '/matches/' + match.id + '/watch', { headers: players[1] });
          expect(await watch.json()).toMatchObject({ players: expect.arrayContaining([
            expect.objectContaining({ result: { centiseconds: 400, penalty: 'none' } }),
          ]) });
          if (final) await solve(players[1], 5000);
          else expect((await postTest(seat + '/phase', { gameNumber, phase: 'disconnected' }, players[1])).status).toBe(200);
        }
        expect(await read()).toMatchObject({ ownScore: gameNumber, opponentScore: 0,
          lastGame: { gameNumber, winner: 'own', ownResult: { centiseconds: 400 } },
          ...(gameNumber < wins ? { gameNumber: gameNumber + 1, status: 'in_progress' }
            : { status: 'completed', nextStep: { outcome: final ? 'champion' : 'advanced' } }),
        });
      }
    }
    if (kind === 'test') expect((await postTest(path + '/test/cleanup', {}, owner)).status).toBe(200);
  }, 30_000);

  it('saves a per-person base fee and books multiple events once, including concurrent first orders', async () => {
    const time = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
    const base = competitionBase;
    const draft = {
      titleZh: '基础费与分项费', slug: 'multi-project-fees', organizationId: org, format: 'average',
      supervisionMode: 'self_service', registrationOpensAt: time(-1), registrationClosesAt: time(1),
      startsAt: time(2), endsAt: time(5), refundPolicy: 'Before start', recordingPolicy: 'Review',
      baseFeeMinor: 12000,
      projects: [
        { project: '333', amountMinor: 3500, device: 'ordinary', capacity: 10 },
        { project: '333', amountMinor: 0, device: 'smart', capacity: 10 },
        { project: '222', amountMinor: 1250, device: 'ordinary', capacity: 10 },
      ],
    };
    for (const baseFeeMinor of [-1, 1.5, 10_000_001]) {
      expect((await postTest(base + '/drafts', { ...draft, baseFeeMinor })).status).toBe(400);
    }
    const created = await postTest(base + '/drafts', draft);
    expect(created.status, await created.clone().text()).toBe(201);
    const { id } = await created.json();
    const path = base + '/' + id;
    const detail = async () => (await (await app.request(path, { headers: testAdminHeaders })).json()).competition;
    expect((await detail()).baseFeeMinor).toBe(12000);
    const edited = await app.request(base + '/drafts/' + id, {
      method: 'PUT', headers: { ...testAdminHeaders, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ ...draft, baseFeeMinor: 10001 }),
    });
    expect(edited.status).toBe(200);
    expect((await postTest(path + '/submit', {})).status).toBe(409);
    const terms = { commissionBps: 100, settlementDays: 0, settlementAnchor: 'ended' };
    expect((await postTest(path + '/submit', terms)).status).toBe(200);
    const competition = await detail();
    expect(competition.baseFeeMinor).toBe(10001);
    const tickets = competition.projects.map((p: { id: string; device: string }) => ({
      eventTicketTypeId: p.id, device: p.device, quantity: 1,
    }));
    const orders = '/v1/platform/orders';
    const body = { items: tickets, expectedTotalAmountMinor: 14751 };
    const preview = await postTest(orders + '/quote', body, testMemberHeaders);
    expect(await preview.json()).toMatchObject({ baseFeeMinor: 10001, projectFeeMinor: 4750, totalAmountMinor: 14751 });
    expect((await postTest(orders, { ...body, expectedTotalAmountMinor: 4750 }, testMemberHeaders)).status).toBe(409);
    expect((await postTest(orders, { items: [tickets[0], tickets[0]] }, testMemberHeaders)).status).toBe(400);
    expect((await postTest(orders, { items: [tickets[0], { eventTicketTypeId: ticket, device: 'ordinary' }] }, testMemberHeaders)).status).toBe(400);
    const entries = () => db.unsafe('SELECT status,ticket_type_id FROM platform_event_registrations WHERE event_id=$1 AND user_id=3', [id]);
    expect(await entries()).toHaveLength(0);
    const key = randomUUID();
    const first = await postTest(orders, body, testMemberHeaders, key);
    expect(first.status, await first.clone().text()).toBe(201);
    const receipt = await first.json();
    expect(receipt).toMatchObject({ totalAmountMinor: 14751, baseFeeMinor: 10001, projectFeeMinor: 4750, status: 'pending_payment' });
    expect(receipt.competitionSessionIds).toHaveLength(3);
    expect(await (await postTest(orders, body, testMemberHeaders, key)).json()).toEqual(receipt);
    expect(await entries()).toHaveLength(3);
    const own = await (await app.request(path + '/registrations?mine=1', { headers: testMemberHeaders })).json();
    expect(own.registrations.map((r: {orderTotalMinor: number}) => r.orderTotalMinor)).toEqual([14751, 14751, 14751]);
    expect((await postTest(orders + '/' + receipt.id + '/cancel', {}, testMemberHeaders)).status).toBe(200);
    expect((await entries()).every(row => row.status === 'cancelled')).toBe(true);
    const cancelled = await (await app.request(path + '/registrations?mine=1', { headers: testMemberHeaders })).json();
    expect(cancelled.registrations).toHaveLength(3);
    expect(cancelled.registrations.map((r: { reservationExpiresAt: string | null }) => r.reservationExpiresAt))
      .toEqual([null, null, null]);
    const results = await Promise.all(tickets.slice(0, 2).map((line: unknown) => postTest(orders, { items: [line] }, testMemberHeaders)));
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await results.find(r => r.status === 201)!.json()).toMatchObject({ baseFeeMinor: 10001 });
    expect((await entries()).filter(row => row.status === 'reserved')).toHaveLength(1);

    const baseOnly = await postTest(base + '/drafts', { ...draft, slug: 'base-fee-only', projects: [draft.projects[1]] });
    const baseOnlyPath = base + '/' + (await baseOnly.json()).id;
    expect((await postTest(baseOnlyPath + '/submit', {})).status).toBe(409);
    expect((await postTest(baseOnlyPath + '/submit', terms)).status).toBe(200);
    expect((await postTest(base + '/drafts', { ...draft, slug: 'base-duel', format: 'advancement', supervisionMode: 'supervised',
      projects: [draft.projects[1]], registrationClosesAt: time(1.8) })).status).toBe(400);
  });

  it('requires a refund policy only for competitions with a base or event fee', async () => {
    const time = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
    const host = { 'Test-User': '1' };
    const create = async (slug: string, baseFeeMinor: number, amountMinor: number, recordingPolicy = 'Review') => {
      const created = await postTest(competitionBase + '/drafts', {
        slug, titleEn: slug, organizationId: org, format: 'average', supervisionMode: 'self_service',
        registrationOpensAt: time(-1), registrationClosesAt: time(1), startsAt: time(2), endsAt: time(4),
        baseFeeMinor, recordingPolicy, refundTemplate: 'custom', refundPolicy: '',
        projects: [{ project: '333', device: 'ordinary', amountMinor, capacity: 5 }],
      }, host);
      expect(created.status, await created.clone().text()).toBe(201);
      return competitionBase + '/' + (await created.json()).id;
    };
    const free = await create('free-no-refund', 0, 0);
    expect(await (await postTest(free + '/submit', {}, host)).json()).toMatchObject({ status: 'pending_approval' });
    expect(await (await postTest(free + '/review', { decision: 'approve' })).json()).toMatchObject({ status: 'published' });
    for (const draft of [
      await create('free-no-recording', 0, 0, ''),
      await create('base-no-refund', 100, 0),
      await create('event-no-refund', 0, 100),
    ]) {
      expect((await postTest(draft + '/submit', {}, host)).status).toBe(409);
    }
  });

  it('keeps free group withdrawal independent and enforces the total available session size', async () => {
    const date = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
    const draft = await postTest(competitionBase + '/drafts', {
      titleEn: 'Two free events', slug: 'two-free-events', organizationId: org, format: 'average',
      supervisionMode: 'self_service', registrationOpensAt: date(-1), registrationClosesAt: date(1),
      startsAt: date(2), endsAt: date(4), recordingPolicy: 'Review',
      projects: ['333', '222'].map(project => ({ project, device: 'ordinary', amountMinor: 0, capacity: 5 })),
    });
    const { id } = await draft.json();
    const path = competitionBase + '/' + id;
    expect((await postTest(path + '/submit')).status).toBe(200);
    const { competition } = await (await app.request(path)).json();
    expect(competition.baseFeeMinor).toBe(0);
    const items = competition.projects.map((p: {id:string}) => ({ eventTicketTypeId: p.id, device: 'ordinary', quantity: 1 }));
    const book = () => postTest('/v1/platform/orders', { items, expectedTotalAmountMinor: 0 }, testMemberHeaders);
    await db.unsafe('UPDATE platform_competition_sessions SET capacity=1 WHERE event_id=$1', [id]);
    expect((await book()).status).toBe(409);
    expect(await db.unsafe('SELECT id FROM platform_event_registrations WHERE event_id=$1', [id])).toHaveLength(0);
    await db.unsafe('UPDATE platform_competition_sessions SET capacity=2 WHERE event_id=$1', [id]);
    const res = await book();
    expect(res.status, await res.clone().text()).toBe(201);
    expect(await res.json()).toMatchObject({ status: 'fulfilled', totalAmountMinor: 0 });
    const { registrations } = await (await app.request(path + '/registrations', { headers: testMemberHeaders })).json();
    expect(registrations).toHaveLength(2);
    expect((await postTest(competitionBase + '/registrations/' + registrations[0].id + '/withdraw', {}, testMemberHeaders)).status).toBe(200);
    expect((await db.unsafe('SELECT status FROM platform_event_registrations WHERE event_id=$1 ORDER BY status',[id]))
      .map(row => row.status)).toEqual(['cancelled', 'confirmed']);
  });

});
