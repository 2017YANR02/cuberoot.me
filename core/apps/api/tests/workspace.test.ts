import { searchRoomContent } from '../src/workspace/team-rooms';
import { readFileSync } from 'node:fs';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { createWorkspaceService, type Identity } from '../src/workspace/service';
import type { QueryRunner } from '../src/db/connection';

// Explicit, disposable PostgreSQL only; never fall back to application DB settings.
const database = process.env.WORKSPACE_TEST_DATABASE_URL;
const suite = database ? describe : describe.skip;
suite('independent CubeRoot workspace',()=>{
  const sql=postgres(database!,{max:1});
  const runner=(client:typeof sql):QueryRunner=>async<T>(text:string,params:unknown[]=[])=>{
    let n=0; return await client.unsafe(text.replace(/\?/g,()=>`$${++n}`),params as never[]) as unknown as T[];
  };
  const q=runner(sql);
  const service=createWorkspaceService(q, async run=>await sql.begin(tx=>run(runner(tx as unknown as typeof sql))) as never);
  const admin:Identity={uid:1,isAdmin:true,name:'Admin'};
  const root:Identity={uid:9,isAdmin:true,name:'Root'};
  const alice:Identity={uid:2,isAdmin:false,name:'Alice'};
  const bob:Identity={uid:3,isAdmin:false,name:'Bob'};
  const unassigned:Identity={uid:4,isAdmin:false,name:'Unassigned'};
  let aliceId:number,bobId:number; let report:string;
  const input=(id:string,status='draft')=>({id,version:0,workDate:'2026-10-19',status,visibility:'company',progress:'Delivered',resultUrl:'https://example.com/result',help:'',next:''});
  beforeAll(async()=>{
    await q('CREATE SCHEMA workspace_fixture');await q('SET search_path TO workspace_fixture');
    await q('CREATE TABLE app_users(id BIGINT PRIMARY KEY,display_name TEXT,is_admin BOOLEAN,forum_banned BOOLEAN DEFAULT FALSE,merged_into_user_id BIGINT,wca_id TEXT,avatar_url TEXT,avatar_source TEXT,avatar_preset TEXT)');
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (1,'Owner',TRUE),(2,'Alice',FALSE),(3,'Bob',FALSE),(4,'Unassigned',FALSE)");
    await q('INSERT INTO app_users(id,display_name,is_admin,wca_id) VALUES (9,?,FALSE,?)',[root.name,ADMIN_WCA_IDS[0]]);
    await sql.unsafe(readFileSync(new URL('../migrations/0217_role_preview.sql',import.meta.url),'utf8'));
    await sql.unsafe(readFileSync(new URL('../migrations/0273_dev_preview_requests.sql',import.meta.url),'utf8'));
    await sql.unsafe(readFileSync(new URL('../migrations/0281_workspace.sql',import.meta.url),'utf8'));
    await sql.unsafe(readFileSync(new URL('../migrations/0282_workspace_account_deletion.sql',import.meta.url),'utf8'));
    await sql.unsafe(readFileSync(new URL('../migrations/0284_workspace_admin_access.sql',import.meta.url),'utf8'));
    for (const file of ['0291_workspace_checklists','0292_workspace_schedules','0293_workspace_remove_checklist_categories','0332_workspace_remove_projects','0337_workspace_checklist_sections','0338_workspace_announcement', '0340_workspace_member_requests', '0389_workspace_communication', '0390_workspace_announcement_pins', '0392_workspace_message_images', '0393_workspace_employee_role', '0394_workspace_daily_goals', '0396_workspace_git_activity', '0405_workspace_shared_html','0407_workspace_admin_grants','0249_friend_chat','0344_workspace_project_tasks','0403_workspace_team_rooms','0404_workspace_expense_settings','0295_career_applications','0418_workspace_employee_profiles','0421_workspace_meetings']) await sql.unsafe(readFileSync(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
    // A separate application's account record is not in CubeRoot app_users.
    await q('CREATE SCHEMA other_application');await q('CREATE TABLE other_application.employees(id INT PRIMARY KEY,name TEXT)');await q("INSERT INTO other_application.employees VALUES (99,'External employee')");
    aliceId=(await service.post(root,'member',{userId:2,name:'Alice',role:'member',active:true})).id as number;
    bobId=(await service.post(root,'member',{userId:3,name:'Bob',role:'member',active:true})).id as number;
  });
  it('shares meetings with non-attending staff and preserves archives during offline edits', async () => {
    const url = 'https://r.qq.com/wetype/voicerecorder?share_token=shr-0123456789abcdef';
    const html = '<html><body><h1>Review</h1><p>Searchable diagram</p></body></html>';
    const request = vi.fn(async () => new Response(html,{headers:{'content-type':'text/html'}}));
    vi.stubGlobal('fetch',request);
    try {
      await expect(service.post(unassigned,'meeting-preview',{url})).rejects.toMatchObject({status:403});
      expect(request).not.toHaveBeenCalled();
      const {digest} = await service.post(alice,'meeting-preview',{url}) as {digest:string};
      const id = randomUUID();
      const data = {id,title:'Review',attendees:[aliceId],meetingAt:1700000000000,notes:'',version:0};
      await service.post(alice,'meetings',{...data,import:{url,digest}});
      const detail = new URLSearchParams({id});
      await expect(service.get(unassigned,'meetings',detail)).rejects.toMatchObject({status:403});
      await expect(service.get(bob,'meetings',new URLSearchParams({q:'diagram',member:String(aliceId)}))).resolves.toMatchObject({meetings:[{id}]});
      await expect(service.get(bob,'meetings',new URLSearchParams({member:String(bobId)}))).resolves.toMatchObject({meetings:[]});
      const edit = {...data,version:1,notes:'Updated'};
      await service.post(bob,'meetings',edit);
      await expect(service.post(alice,'meetings',edit)).rejects.toMatchObject({status:409});
      await expect(service.get(alice,'meetings',detail)).resolves.toMatchObject({meeting:{html,notes:'Updated',updatedBy:bobId}});
      expect(request).toHaveBeenCalledTimes(2);
    } finally { vi.unstubAllGlobals(); }
  });
  it('delegates only selected actions and clears access on disable', async () => {
    const read = (action:string) => service.get(alice,action,new URLSearchParams());
    const change = {id:aliceId,previous:[],grants:['overview','tasks']};
    await expect(service.post(admin,'member-grants',change)).rejects.toMatchObject({status:403});
    await expect(service.post(root,'member-grants',{...change,grants:['root']})).rejects.toMatchObject({status:400});
    await service.post(root,'member-grants',change);
    await expect(read('session')).resolves.toMatchObject({actor:{kind:'staff',grants:change.grants}});
    await expect(read('project-tasks')).resolves.toMatchObject({canManage:true});
    await expect(read('members')).rejects.toMatchObject({status:403});
    await expect(service.post(alice,'expense-settings',{})).rejects.toMatchObject({status:403});
    await expect(service.post(root,'member-grants',change)).rejects.toMatchObject({status:409});
    for (const active of [false,true]) await service.post(root,'member',{userId:2,name:'Alice',active});
    await expect(read('project-tasks')).resolves.toMatchObject({canManage:false});
  });
  it('keeps delegated managers from setting or approving their own pay', async () => {
    const grant = (previous:string[], grants:string[]) => service.post(root,'member-grants',{id:aliceId,previous,grants});
    await grant([], ['tasks']);
    const own = {id:randomUUID(),userId:alice.uid,title:'Delivery',criteria:'Done',dueDate:'2026-12-11',amountCents:100,bonusCents:50,version:0};
    const other = {...own,id:randomUUID(),userId:bob.uid};
    const decide = (who:Identity,id:string,version:number,decision:string) => service.post(who,'project-task-status',{id,version,decision});
    try {
      const list = await service.get(alice,'project-tasks',new URLSearchParams()) as {assignees:{userId:number}[]};
      expect(list.assignees.map(row=>row.userId)).not.toContain(alice.uid);
      expect(list.assignees.map(row=>row.userId)).toContain(bob.uid);
      await expect(service.post(alice,'project-task',own)).rejects.toMatchObject({status:403});
      await service.post(root,'project-task',own);
      await expect(service.post(alice,'project-task',{...own,version:1,amountCents:999})).rejects.toMatchObject({status:403});
      await decide(alice,own.id,1,'submit');
      for (const decision of ['accept','return']) await expect(decide(alice,own.id,2,decision)).rejects.toMatchObject({status:403});
      await expect(service.get(alice,'hub-overview',new URLSearchParams())).resolves.toMatchObject({outstandingTasks:0});
      await decide(root,own.id,2,'accept');
      await service.post(alice,'project-task',other);
      await decide(bob,other.id,1,'submit');
      await decide(alice,other.id,2,'accept');
    } finally {
      await grant(['tasks'], []);
      await q('DELETE FROM workspace_project_tasks WHERE id IN (?,?)',[own.id,other.id]);
    }
  });
  it('limits employee expense settings to staff and rejects stale edits', async () => {
    const get = (as: Identity) => service.get(as,'expense-settings',new URLSearchParams());
    await expect(get(unassigned)).rejects.toMatchObject({status:403});
    const edit = { version:0, config:{title:'Test company',taxId:'TEST',desktopUrl:'https://applink.feishu.cn/test'} };
    await expect(service.post(alice,'expense-settings',edit)).rejects.toMatchObject({status:403});
    await service.post(admin,'expense-settings',edit);
    expect(await get(alice)).toEqual({version:1,config:edit.config});
    await expect(service.post(admin,'expense-settings',edit)).rejects.toMatchObject({status:409});
    await expect(service.post(admin,'expense-settings',{version:1,config:{mobileUrl:'https://example.org/'}})).rejects.toThrow();
  });
  it('searches only the current account’s private messages, tasks, and HTML pages', async () => {
    const term = 'test-search-acl';
    const chat = randomUUID();
    await q('INSERT INTO friend_chat_conversations(id,user_low_id,user_high_id,last_sequence) VALUES(?,1,2,1)',[chat]);
    await q('INSERT INTO friend_chat_messages(conversation_id,sequence,sender_user_id,client_message_id,body) VALUES(?,1,2,?,?)',[chat,randomUUID(),term]);
    const taskId = randomUUID();
    await q("INSERT INTO workspace_project_tasks(id,user_id,title,due_date,criteria,amount_cents,bonus_cents) VALUES(?,2,?,'2026-12-11','delivery',100,0)",[taskId,term]);
    const overview = (as:Identity) => service.get(as,'hub-overview',new URLSearchParams());
    expect(await overview(alice)).toMatchObject({outstandingTasks:1,pendingRequests:0});
    expect(await overview(bob)).toMatchObject({outstandingTasks:0});
    expect(await service.get(alice,'project-tasks',new URLSearchParams({id:taskId}))).toMatchObject({tasks:[{id:taskId}]});
    expect(await service.get(bob,'project-tasks',new URLSearchParams({id:taskId}))).toMatchObject({tasks:[]});
    await service.post(alice,'share-pages',{id:randomUUID(),version:0,title:term,html:'<p>Test</p>'});
    const search = (as:Identity) => service.get(as,'hub-search',new URLSearchParams({q:term}));
    const rows = await search(alice) as {kind:string}[];
    expect(rows.map(row=>row.kind)).toEqual(expect.arrayContaining(['message','task','group','html']));
    expect(await search(bob)).toEqual([]);
    expect(await search(root)).not.toEqual(expect.arrayContaining([expect.objectContaining({kind:'message'})]));
    await expect(search(unassigned)).rejects.toMatchObject({status:403});
    await q('DELETE FROM workspace_shared_html WHERE owner=2 AND title=?',[term]);
  });
  it('scopes project discussions, summaries and weekly reports to the employee and project membership', async () => {
    const projectId = randomUUID();
    await q("INSERT INTO workspace_project_tasks(id,user_id,title,due_date,criteria,amount_cents,bonus_cents) VALUES(?,?,?,current_date,'Private terms',10000,10)", [projectId,alice.uid,'Launch']);
    const project = new URLSearchParams({id:projectId});
    const members = (userId:number,add:boolean) => ({projectId,userId,add});
    const search = (identity:Identity,term:string) => searchRoomContent(q,identity.uid,{kind:'staff',role:'member',id:identity.uid===alice.uid ? aliceId : bobId,name:identity.name},term);
    expect(await service.get(bob,'team-rooms',new URLSearchParams())).toEqual({rooms:[]});
    await expect(service.get(bob,'room-messages',project)).rejects.toMatchObject({status:404});
    await expect(service.post(bob,'room-member',members(bob.uid,true))).rejects.toMatchObject({status:404});
    await service.post(alice,'room-member',members(bob.uid,true));
    const room = await service.get(bob,'team-room',project) as {project:object;candidates:unknown[]};
    expect(Object.keys(room.project).sort()).toEqual(['canManage','id','ownerId','title']);
    expect(room.candidates).toEqual([]);
    await expect(service.post(bob,'room-member',members(admin.uid,true))).rejects.toMatchObject({status:403});
    const message = {id:randomUUID(),projectId,body:'Launch discussion'};
    await service.post(bob,'room-message',message);
    await service.post(bob,'room-message',message);
    expect(await service.get(alice,'room-messages',project)).toMatchObject({messages:[{name:'Bob',body:message.body}],hasMore:false});
    await service.post(bob,'room-summary',{projectId,version:0,body:'Launch recap'});
    await expect(service.post(alice,'room-summary',{projectId,version:0,body:'Conflicting version'})).rejects.toMatchObject({status:409});
    expect((await search(bob,'Launch')).map(row=>row.kind).sort()).toEqual(['group','summary']);
    await service.post(alice,'room-member',members(bob.uid,false));
    await expect(service.post(bob,'room-message',{...message,id:randomUUID()})).rejects.toMatchObject({status:404});
    await expect(service.get(bob,'team-room',project)).rejects.toMatchObject({status:404});
    expect(await search(bob,'Launch')).toEqual([]);
    const report={week:'2026-10-19',body:'Weekly outcome',version:0,visibility:'managers',status:'draft'};
    const week=new URLSearchParams({week:report.week});
    await service.post(alice,'weekly-report',report);
    expect(await service.get(bob,'weekly-reports',week)).toMatchObject({reports:[]});
    expect(await search(bob,'Weekly outcome')).toEqual([]);
    await service.post(alice,'weekly-report',{...report,status:'submitted',version:1});
    expect(await service.get(admin,'weekly-reports',week)).toMatchObject({reports:[{body:report.body}]});
    expect(await service.get(bob,'weekly-reports',week)).toMatchObject({reports:[]});
    await expect(service.post(alice,'weekly-report',{...report,status:'submitted',visibility:'company',version:2})).rejects.toMatchObject({status:409});
    await service.post(bob,'weekly-report',{...report,body:'Company outcome',status:'submitted',visibility:'company'});
    expect((await search(alice,'Company outcome')).map(row=>row.kind)).toEqual(['weekly']);
    expect(await search(bob,'Weekly outcome')).toEqual([]);
  });
  it('publishes one owned revision and makes retries and withdrawal safe', async () => {
    const draft = { id: randomUUID(), version: 0, title: 'Review', html: '<p>One</p>' };
    await expect(service.post(unassigned, 'share-pages', draft)).rejects.toMatchObject({status:403});
    const first = await service.post(alice, 'share-pages', draft);
    expect(await service.post(alice, 'share-pages', draft)).toEqual(first);
    expect(await service.get(alice, 'share-pages', new URLSearchParams())).toEqual({pages:[first]});
    expect(await service.get(bob, 'share-pages', new URLSearchParams())).toEqual({pages:[]});
    await expect(service.post(bob, 'share-pages', {...draft,version:1})).rejects.toMatchObject({status:404});
    await service.post(alice, 'share-pages', {...draft,html:'<p>Two</p>',version:1});
    await expect(service.post(alice, 'share-pages', {...draft,html:'stale',version:1})).rejects.toMatchObject({status:409});
    const revoke = { id:draft.id,version:2,revoke:true };
    await service.post(alice, 'share-pages', revoke);
    await service.post(alice, 'share-pages', revoke);
    expect(await service.get(alice, 'share-pages', new URLSearchParams())).toEqual({pages:[]});
    expect(await q('SELECT html FROM workspace_shared_html WHERE id=? AND html IS NOT NULL',[draft.id])).toEqual([]);
  });
  it('keeps role-test administrators out of the employee roster and orders enabled members first', async () => {
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (88004,'Role test: admin',TRUE),(88005,'Disabled employee',FALSE)");
    await q("INSERT INTO role_preview_profiles(actor_user_id,role,user_id) VALUES (1,'admin',88004)");
    await q("INSERT INTO workspace_members(user_id,name,role,active,admin_access) VALUES (88004,'Role test: admin','member',FALSE,TRUE),(88005,'Disabled employee','member',FALSE,FALSE)");
    const result = await service.get(root, 'members', new URLSearchParams()) as {members: {userId: number; active: boolean}[]};
    expect(result.members.map(member => member.userId)).not.toContain(88004);
    expect(result.members.at(-1)).toMatchObject({userId:88005, active:false});
    expect(await q('SELECT admin_access FROM workspace_members WHERE user_id=88004')).toEqual([{admin_access:false}]);
    const session = await service.get(admin, 'session', new URLSearchParams()) as {directory: {name: string}[]};
    expect(session.directory.map(member => member.name)).not.toContain('Role test: admin');
    await expect(service.post(root, 'member', {userId:88004,name:'Test',role:'member',active:true})).rejects.toMatchObject({status:404});
    await q('DELETE FROM workspace_members WHERE user_id IN (88004,88005)');
    await q('DELETE FROM app_users WHERE id IN (88004,88005)');
  });
  afterAll(async()=>{await q('DROP SCHEMA workspace_fixture CASCADE');await q('DROP SCHEMA other_application CASCADE');await sql.end();});
  it('lets signed-in applicants request access and only super administrators review it', async () => {
    const applicant: Identity = {uid: 88002, isAdmin: false, name: 'Untrusted token name'};
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (88002,'New colleague',FALSE)");
    const get = (identity: Identity, action: string) => service.get(identity, action, new URLSearchParams());
    const pending = async () => (await get(root, 'member-requests') as {requests: {id: string; userId: string; name: string}[]}).requests;
    expect(await get(applicant, 'member-request')).toEqual({status:'none'});
    await expect(get({...applicant, uid:99}, 'member-request')).rejects.toMatchObject({status:401});
    await expect(get(applicant, 'session')).rejects.toMatchObject({status:403});
    expect(await service.post(applicant, 'member-request', {userId: unassigned.uid, role:'manager'})).toEqual({status:'pending'});
    expect(await get(unassigned, 'member-request')).toEqual({status:'none'});
    const [request] = await pending();
    expect(request).toMatchObject({userId:String(applicant.uid), name:'New colleague'});
    await service.post(applicant, 'member-request', {});
    expect(await pending()).toEqual([request]);
    await expect(get(applicant, 'session')).rejects.toMatchObject({status:403});
    await expect(get(alice, 'member-requests')).rejects.toMatchObject({status:403});
    await expect(get(admin, 'member-requests')).rejects.toMatchObject({status:403});
    await expect(service.post(admin, 'member-request-decision', {id:request.id, decision:'approved'})).rejects.toMatchObject({status:403});
    await expect(service.post(alice, 'member-request-decision', {id:request.id, decision:'approved'})).rejects.toMatchObject({status:403});
    await service.post(root, 'member-request-decision', {id:request.id, decision:'rejected'});
    expect(await get(applicant, 'member-request')).toEqual({status:'rejected'});
    await service.post(applicant, 'member-request', {});
    const [retry] = await pending();
    expect(retry.id).not.toBe(request.id);
    await expect(service.post(root, 'member-request-decision', {id:request.id, decision:'approved'})).rejects.toMatchObject({status:409});
    await service.post(root, 'member-request-decision', {id:retry.id, decision:'approved', role:'manager'});
    expect(await get(applicant, 'session')).toMatchObject({actor:{kind:'staff', role:'member', name:'New colleague'}});
    expect(await get(applicant, 'member-request')).toEqual({status:'enabled'});
    expect(await pending()).toEqual([]);
    expect(await q('SELECT action FROM workspace_audit WHERE target=?', [retry.id])).toEqual([{action:'member-request.approved'}]);
    await q('DELETE FROM app_users WHERE id=?', [applicant.uid]);
    expect(await q('SELECT id FROM workspace_member_requests WHERE user_id=?', [applicant.uid])).toEqual([]);
  });
  it('shares announcements between administrators and rejects other readers, stale writes and invalid input', async () => {
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (88001,'Second admin',TRUE)");
    const second = { uid: 88001, isAdmin: true, name: 'Second admin' };
    expect(await service.get(admin, 'announcement', new URLSearchParams())).toMatchObject({ lines: [], version: 0, canEdit: true });
    await expect(service.get(alice, 'announcement', new URLSearchParams())).rejects.toMatchObject({ status: 403 });
    await expect(service.post(alice, 'announcement', { lines: ['not allowed'], version: 0 })).rejects.toMatchObject({ status: 403 });
    const first = await service.post(admin, 'announcement', { lines: ['First reminder', 'Second reminder'], version: 0 });
    expect(first).toMatchObject({ lines: ['First reminder', 'Second reminder'], version: 1 });
    expect(await service.get(second, 'announcement', new URLSearchParams())).toMatchObject(first);
    await service.post(second, 'announcement', { lines: ['Updated by another admin'], version: 1 });
    await expect(service.post(admin, 'announcement', { lines: ['Stale draft'], version: 1 })).rejects.toMatchObject({ status: 409 });
    expect(await service.get(admin, 'announcement', new URLSearchParams())).toMatchObject({ lines: ['Updated by another admin'], version: 2 });
    await expect(service.post(admin, 'announcement', { lines: ['x'.repeat(501)], version: 2 })).rejects.toThrow();
    const writes = await Promise.allSettled([service.post(admin, 'announcement', { lines: ['A'], version: 2 }), service.post(second, 'announcement', { lines: ['B'], version: 2 })]);
    expect(writes.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(writes.filter(result => result.status === 'rejected')).toHaveLength(1);
    expect(await service.post(admin, 'announcement', { lines: [], version: 3 })).toMatchObject({ lines: [], version: 4 });
    expect(await q("SELECT action FROM workspace_audit WHERE action='announcement.save'")).toHaveLength(4);
    await q('DELETE FROM workspace_members WHERE user_id=88001');
    await q('DELETE FROM app_users WHERE id=88001');
  });
  it('keeps team communication private and applies post, reply and resolution permissions', async () => {
    const post = { id: randomUUID(), kind: 'help', title: 'Verify preview', body: 'Please check the timer.', link: 'https://example.com/preview' };
    const announcement = { ...post, id: randomUUID(), kind: 'announcement' };
    const search = new URLSearchParams({ id: post.id });
    await expect(service.get(unassigned, 'posts', new URLSearchParams())).rejects.toMatchObject({ status: 403 });
    await expect(service.get(unassigned, 'post', search)).rejects.toMatchObject({ status: 403 });
    await expect(service.post(unassigned, 'post', post)).rejects.toMatchObject({ status: 403 });
    await expect(service.post(alice, 'post', announcement)).rejects.toMatchObject({ status: 403 });
    await expect(service.post(alice, 'post', { ...post, link: 'javascript:alert(1)' })).rejects.toThrow();
    await service.post(admin, 'post', announcement);
    await service.post(alice, 'post', post);
    await service.post(alice, 'post', post);
    await expect(service.post(bob, 'post', post)).rejects.toMatchObject({ status: 409 });
    const reply = { id: randomUUID(), postId: post.id, body: 'I can check.' };
    await expect(service.post(unassigned, 'post-reply', reply)).rejects.toMatchObject({ status: 403 });
    await service.post(bob, 'post-reply', reply);
    await service.post(bob, 'post-reply', reply);
    expect(await service.get(bob, 'post', search)).toMatchObject({
      post: { id: post.id, name: 'Alice', resolved: false }, replies: [{ id: reply.id, name: 'Bob' }], canResolve: false,
    });
    expect(await service.get(alice, 'posts', new URLSearchParams({ kind: 'help' }))).toMatchObject({
      posts: [{ id: post.id, replyCount: 1 }], hasMore: false,
    });
    expect(await service.get(bob, 'posts', new URLSearchParams({ kind: 'announcement' }))).toMatchObject({ posts: [{ id: announcement.id }] });
    const shared = randomUUID(), restricted = randomUUID(), draft = randomUUID();
    await service.post(alice, 'report', { ...input(shared, 'submitted'), startHour: 9, endHour: 10 });
    await service.post(alice, 'report', { ...input(restricted, 'submitted'), visibility: 'managers', startHour: 9, endHour: 10 });
    await service.post(alice, 'report', input(draft));
    expect(await service.get(alice, 'posts', new URLSearchParams({ kind: 'update' }))).toMatchObject({
      posts: [{ id: `report:${shared}`, body: 'Delivered', startHour: 9 }],
      pinned: [],
    });
    for (const privateId of [restricted, draft]) {
      await expect(service.get(alice, 'post', new URLSearchParams({ id: `report:${privateId}` }))).rejects.toMatchObject({ status: 404 });
    }
    const progressReply = { id: randomUUID(), postId: `report:${shared}`, body: 'Seen' };
    await service.post(bob, 'post-reply', progressReply);
    expect(await service.get(alice, 'detail', new URLSearchParams({ id: shared }))).toMatchObject({
      comments: [{ id: progressReply.id, body: 'Seen' }],
    });

    await expect(service.post(bob, 'post-resolution', { id: post.id, resolved: true })).rejects.toMatchObject({ status: 403 });
    await service.post(alice, 'post-resolution', { id: post.id, resolved: true });
    expect(await service.get(bob, 'post', search)).toMatchObject({ post: { resolved: true } });
    await service.post(admin, 'post-resolution', { id: post.id, resolved: false });
    expect(await service.get(alice, 'post', search)).toMatchObject({ post: { resolved: false } });
    expect(await q("SELECT action FROM workspace_audit WHERE target=? AND action='post.publish'", [post.id])).toHaveLength(1);
    expect(await q("SELECT action FROM workspace_audit WHERE target=? AND action='post.reply'", [reply.id])).toHaveLength(1);
  });
  it('accepts titleless plain-text daily goals and retires the old feedback composer', async () => {
    const goal = { id: randomUUID(), kind: 'goal', body: 'Finish the lesson' };
    await service.post(alice, 'post', goal);
    expect(await service.get(bob, 'posts', new URLSearchParams({ kind: 'goal' }))).toMatchObject({
      posts: [{ id: goal.id, kind: 'goal', body: goal.body, title: '' }],
    });
    for (const invalid of [{ title: 'Extra' }, { body: ' ' }, { link: 'https://example.com' }, { kind: 'feedback', title: 'Legacy' }]) {
      await expect(service.post(alice, 'post', { ...goal, ...invalid, id: randomUUID() })).rejects.toThrow();
    }
  });
  it('stores one ordered image album per message or reply and checks membership on reads', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZkAAAAASUVORK5CYII=';
    const second = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR42mP4DwABAQEAG7buVgAAAABJRU5ErkJggg==';
    const images = [png, second];
    const post = { id: randomUUID(), kind: 'text', body: '', images };
    await service.post(alice, 'post', post);
    await service.post(alice, 'post', post);
    await expect(service.post(alice, 'post', { ...post, images: [second, png] })).rejects.toMatchObject({ status: 409 });
    const read = (source: string, id: string, index: number) => new URLSearchParams({ source, id, index: String(index) });
    expect(await service.get(bob, 'post', new URLSearchParams({ id: post.id }))).toMatchObject({ post: { imageCount: 2 } });
    expect(await service.get(bob, 'post-image', read('post', post.id, 1))).toEqual({ src: second });
    await expect(service.get(unassigned, 'post-image', read('post', post.id, 0))).rejects.toMatchObject({ status: 403 });
    const reply = { id: randomUUID(), postId: post.id, body: '', images };
    await service.post(bob, 'post-reply', reply);
    expect(await service.get(alice, 'post-image', read('reply', reply.id, 0))).toEqual({ src: png });
    const shared = randomUUID();
    await service.post(alice, 'report', { ...input(shared, 'submitted'), startHour: 8, endHour: 9 });
    const comment = { ...reply, id: randomUUID(), postId: `report:${shared}` };
    await service.post(bob, 'post-reply', comment);
    expect(await service.get(alice, 'post-image', read('comment', comment.id, 1))).toEqual({ src: second });
    await q("UPDATE workspace_reports SET visibility='managers' WHERE id=?", [shared]);
    await expect(service.get(bob, 'post-image', read('comment', comment.id, 1))).rejects.toMatchObject({status: 404});
    await expect(service.post(alice, 'post', { ...post, id: randomUUID(), images: ['https://example.com/image'] })).rejects.toThrow();
  });
  it('edits an authored template in place, preserving its pin and replies and rejecting stale or foreign edits', async () => {
    const id = randomUUID();
    await service.post(admin, 'post', { id, kind: 'announcement', title: 'Original', body: 'First' });
    await service.post(admin, 'post-pin', { id, pinned: true });
    await service.post(bob, 'post-reply', { id: randomUUID(), postId: id, body: 'Reply' });
    const search = new URLSearchParams({ id });
    const draft = await service.get(admin, 'post-edit', search);
    const changes = { ...draft, title: 'Revised', body: 'Second' };
    await expect(service.get(bob, 'post-edit', search)).rejects.toMatchObject({ status: 404 });
    await expect(service.post(root, 'post-edit', changes)).rejects.toMatchObject({ status: 404 });
    await expect(service.post(admin, 'post-edit', changes)).resolves.toMatchObject({ id, title: 'Revised', pinned: true });
    await expect(service.post(admin, 'post-edit', { ...changes, body: 'Stale' })).rejects.toMatchObject({ status: 409 });
    expect(await service.get(bob, 'post', search)).toMatchObject({ post: { id, body: 'Second' }, replies: [{ body: 'Reply' }] });
    await service.post(admin, 'post-pin', { id, pinned: false });
  });
  it('pins announcements explicitly and unpins them independently', async () => {
    const first = { id: randomUUID(), kind: 'announcement', title: 'First note', body: 'First' };
    const second = { ...first, id: randomUUID(), title: 'Second note' };
    const ordinaryPost = { id: randomUUID(), kind: 'text', body: 'Chat message' };
    for (const post of [first, second, ordinaryPost]) await service.post(admin, 'post', post);
    const pin = (identity: Identity, id: string, pinned: boolean) => service.post(identity, 'post-pin', { id, pinned });
    const list = () => service.get(alice, 'posts', new URLSearchParams({ page: '2' }));
    await expect(list()).resolves.toMatchObject({ pinned: [] });
    await expect(pin(alice, first.id, true)).rejects.toMatchObject({ status: 403 });
    await expect(pin(admin, ordinaryPost.id, true)).rejects.toMatchObject({ status: 404 });
    await pin(admin, first.id, true);
    await pin(admin, second.id, true);
    await pin(admin, first.id, true);
    const pins = [first, second].map(({ id, title }) => ({ id, title }));
    await expect(list()).resolves.toMatchObject({ pinned: expect.arrayContaining(pins) });
    await expect(service.get(alice, 'post', new URLSearchParams({ id: first.id }))).resolves.toMatchObject({ post: { pinned: true } });
    await expect(pin(alice, second.id, false)).rejects.toMatchObject({ status: 403 });
    await pin(admin, first.id, false);
    await pin(admin, first.id, false);
    await expect(list()).resolves.toMatchObject({ pinned: [pins[1]] });
    await expect(service.get(alice, 'post', new URLSearchParams({ id: first.id }))).resolves.toMatchObject({ post: { pinned: false } });
    await expect(q("SELECT action FROM workspace_audit WHERE target=? AND action IN ('post.pin', 'post.unpin') ORDER BY action", [first.id]))
      .resolves.toEqual([{ action: 'post.pin' }, { action: 'post.unpin' }]);
  });
  it('shares approved development addresses with workspace members only', async () => {
    await q(`INSERT INTO dev_preview_requests (id,user_id,user_name,owner_slug,device_slug,os,status,ticket_hash)
      SELECT gen_random_uuid(), uid, 'Application name', owner, device, 'mac', status, device
      FROM (VALUES (2,'alice','mac','ready'), (3,'bob','mini','approved'), (3,'bob','pro','provisioning'),
        (2,'alice','pending','pending'), (3,'bob','rejected','rejected'), (4,'other','offline','ready'))
        AS devices(uid,owner,device,status)`);
    const get = (identity: Identity) => service.get(identity, 'development-urls', new URLSearchParams());
    const urls = [
      {name:'Alice', host:'dev-alice-mac.cuberoot.me'},
      {name:'Bob', host:'dev-bob-mini.cuberoot.me'},
      {name:'Bob', host:'dev-bob-pro.cuberoot.me'},
    ];
    for (const reader of [admin, alice, bob]) expect(await get(reader)).toEqual({urls});
    await expect(get(unassigned)).rejects.toMatchObject({status:403});
  });
  it('keeps existing WCA administrator access without a duplicate employee grant',async()=>{
    expect(await service.get(root,'session',new URLSearchParams())).toHaveProperty('actor.kind','admin');
    expect(await q('SELECT active,admin_access FROM workspace_members WHERE user_id=9')).toEqual([{active:false,admin_access:true}]);
  });
  it('automatically grants all admins a stable employee identity while retaining management',async()=>{
    await q("INSERT INTO app_users(id,display_name,is_admin,wca_id) VALUES (5,'Temporary admin',TRUE,NULL),(6,'DB admin',TRUE,NULL)");
    const session=await service.get(admin,'session',new URLSearchParams()) as {actor:{kind:string};employee:{id:number}};
    const again=await service.get(admin,'session',new URLSearchParams()) as typeof session;
    expect(again.employee.id).toBe(session.employee.id);
    expect(await q('SELECT user_id::int AS uid FROM workspace_members WHERE admin_access ORDER BY user_id')).toEqual([{uid:1},{uid:5},{uid:6},{uid:9}]);
    const id=randomUUID();await service.post(admin,'report',{...input(id),progress:'Admin work'});
    expect(await service.get(admin,'detail',new URLSearchParams({id}))).toMatchObject({report:{memberId:session.employee.id},revisions:[{version:1}]});
    await expect(service.get({uid:6,isAdmin:true,name:'DB admin'},'detail',new URLSearchParams({id}))).rejects.toMatchObject({status:404});
    await service.post(admin,'report',{...input(id,'submitted'),version:1,progress:'Admin work'});
    expect(await service.get(admin,'reports',new URLSearchParams({mine:'true'}))).toMatchObject({reports:[{id}]});
    await expect(service.post({uid:6,isAdmin:true,name:'DB admin'},'report',{...input(id,'submitted'),version:2})).rejects.toMatchObject({status:403});
    const employeeGrant = {userId:5,name:'Explicit',role:'member',active:true};
    await expect(service.get(admin, 'members', new URLSearchParams())).rejects.toMatchObject({status:403});
    await expect(service.post(admin,'member',{...employeeGrant,userId:alice.uid})).rejects.toMatchObject({status:403});
    expect(await service.get(root, 'members', new URLSearchParams())).toMatchObject({canManageAdmins:true, members:expect.arrayContaining([
      expect.objectContaining({userId:9,isRootAdmin:true,adminAccess:true,employeeAccess:false}),
      expect.objectContaining({userId:6,isRootAdmin:false,adminAccess:true,employeeAccess:false}),
    ])});
    await expect(service.post(admin,'member',employeeGrant)).rejects.toMatchObject({status:403});
    await expect(service.post(admin,'member',{...employeeGrant,userId:6})).rejects.toMatchObject({status:403});
    // Derived access disappears with administrator status; explicit grants survive.
    await service.post(root,'member',employeeGrant);
    await q('UPDATE app_users SET is_admin=FALSE,wca_id=NULL WHERE id IN (5,6)');
    await expect(service.get({uid:6,isAdmin:true,name:'Former'},'session',new URLSearchParams())).rejects.toMatchObject({status:403});
    expect(await service.get({uid:5,isAdmin:true,name:'Former'},'session',new URLSearchParams())).toHaveProperty('actor.kind','staff');
    await expect(service.post({uid:5,isAdmin:true,name:'Former'},'member',{userId:4,name:'Other',role:'manager',active:true})).rejects.toMatchObject({status:403});
  });
  it('requires CubeRoot identity and an explicit employee grant',async()=>{
    await expect(service.get(unassigned,'session',new URLSearchParams())).rejects.toMatchObject({status:403});
    await expect(service.get({uid:99,isAdmin:true,name:'External'},'session',new URLSearchParams())).rejects.toMatchObject({status:401});
    await expect(service.post(alice,'member',{userId:4,name:'Other',role:'manager',active:true})).rejects.toMatchObject({status:403});
    expect(await q('SELECT * FROM other_application.employees')).toEqual([{id:99,name:'External employee'}]);
  });
  it('switches a site administrator to active employee without losing workspace history', async () => {
    const formerAdmin: Identity = { uid: 88006, isAdmin: true, name: 'Site administrator' };
    await q('INSERT INTO app_users(id,display_name,is_admin) VALUES (?,?,TRUE)', [formerAdmin.uid, formerAdmin.name]);
    const session = await service.get(formerAdmin, 'session', new URLSearchParams()) as { employee: { id: number } };
    const memberId = session.employee.id;
    const reportId = randomUUID();
    await service.post(formerAdmin, 'report', input(reportId));
    const change = { userId: formerAdmin.uid, role: 'member' };
    await expect(service.post(admin, 'member-role', change)).rejects.toMatchObject({ status: 403 });
    await expect(service.post(root, 'member-role', { ...change, userId: root.uid })).rejects.toMatchObject({ status: 409 });
    expect(await service.post(root, 'member-role', change)).toEqual({ id: memberId });
    expect(await service.post(root, 'member-role', change)).toEqual({ id: memberId });
    expect(await q('SELECT is_admin FROM app_users WHERE id=?', [formerAdmin.uid])).toEqual([{ is_admin: false }]);
    expect(await service.get(formerAdmin, 'session', new URLSearchParams())).toMatchObject({ actor: { id: memberId, kind: 'staff', role: 'member' } });
    expect(await service.get(formerAdmin, 'detail', new URLSearchParams({ id: reportId }))).toMatchObject({ report: { id: reportId, memberId } });
    await expect(service.get(formerAdmin, 'members', new URLSearchParams())).rejects.toMatchObject({ status: 403 });
    expect(await q("SELECT actor FROM workspace_audit WHERE action='member.admin-to-employee' AND target=?", [String(memberId)])).toEqual([{actor: 'admin:9'}]);
  });
  it('resolves existing admin reports, directories and both comment identities from the current account',async()=>{
    const user:Identity={uid:7,isAdmin:true,name:'尾号5007'};
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (7,'尾号5007',TRUE)");
    const session=await service.get(user,'session',new URLSearchParams()) as {employee:{id:number}};
    const id=randomUUID();
    await service.post(user,'report',{...input(id,'submitted'),progress:'Admin identity regression'});
    const adminComment=randomUUID(),staffComment=randomUUID();
    await service.post(user,'comment',{id:adminComment,reportId:id,body:'Admin comment'});
    await service.post({...user,isAdmin:false},'comment',{id:staffComment,reportId:id,body:'Staff comment'});
    for(const currentName of ['Lang Yuan (袁朗)','Updated account name']) {
      await q('UPDATE app_users SET display_name=? WHERE id=7',[currentName]);
      // The author does not have to log in again; an unrelated reader sees the new name.
      for(const reader of [admin,alice]) {
        expect(await service.get(reader,'session',new URLSearchParams())).toMatchObject({directory:expect.arrayContaining([{id:session.employee.id,name:currentName,active:true}])});
        expect(await service.get(reader,'reports',new URLSearchParams({memberId:String(session.employee.id)}))).toMatchObject({reports:[{id,name:currentName}]});
        expect(await service.get(reader,'detail',new URLSearchParams({id}))).toMatchObject({report:{name:currentName},comments:expect.arrayContaining([{id:adminComment,name:currentName,body:'Admin comment',createdAt:expect.any(Number)},{id:staffComment,name:currentName,body:'Staff comment',createdAt:expect.any(Number)}])});
      }
      expect(await service.get(user,'session',new URLSearchParams())).toMatchObject({actor:{name:currentName},employee:{id:session.employee.id,name:currentName}});
      expect(await service.get(root,'members',new URLSearchParams())).toMatchObject({members:expect.arrayContaining([expect.objectContaining({userId:7,name:currentName})])});
    }
    // No profile copying or history rewriting is required to repair old records.
    expect(await q('SELECT name FROM workspace_members WHERE user_id=7')).toEqual([{name:'尾号5007'}]);
    expect(await q('SELECT name FROM workspace_comments WHERE report_id=?',[id])).toEqual([{name:'尾号5007'},{name:'尾号5007'}]);
    await q('UPDATE app_users SET display_name=? WHERE id=7',['']);
    expect(await service.get(user,'session',new URLSearchParams())).toMatchObject({actor:{name:'7'},employee:{name:'7'}});
    await q('DELETE FROM app_users WHERE id=7');
    expect(await service.get(admin,'detail',new URLSearchParams({id}))).toMatchObject({report:{name:'—'},comments:[{name:'—'},{name:'—'}]});
  });
  it('retains explicit employee names through account renames and temporary admin access',async()=>{
    const user:Identity={uid:8,isAdmin:false,name:'Account nickname'};
    await q("INSERT INTO app_users(id,display_name,is_admin) VALUES (8,'Account nickname',FALSE)");
    const member=await service.post(root,'member',{userId:8,name:'Work name',role:'member',active:true});
    const id=randomUUID();await service.post(user,'report',{...input(id,'submitted'),progress:'Employee identity regression'});
    await service.post(user,'comment',{id:randomUUID(),reportId:id,body:'Employee comment'});
    await q("UPDATE app_users SET display_name='New account name' WHERE id=8");
    expect(await service.get(user,'session',new URLSearchParams())).toMatchObject({actor:{name:'Work name'}});
    expect(await service.get(admin,'detail',new URLSearchParams({id}))).toMatchObject({report:{name:'Work name'},comments:[{name:'Work name'}]});
    await q('UPDATE app_users SET is_admin=TRUE WHERE id=8');
    expect(await service.get({...user,isAdmin:true},'session',new URLSearchParams())).toMatchObject({employee:{id:member.id,name:'New account name'}});
    await q('UPDATE app_users SET is_admin=FALSE WHERE id=8');
    expect(await service.get(user,'session',new URLSearchParams())).toMatchObject({actor:{name:'Work name'}});
    expect(await q('SELECT name FROM workspace_members WHERE user_id=8')).toEqual([{name:'Work name'}]);
    await q('DELETE FROM app_users WHERE id=8');
  });
  it('keeps drafts and revision history private, then exposes only submitted records',async()=>{
    report=randomUUID();await service.post(alice,'report',input(report));
    await expect(service.get(bob,'detail',new URLSearchParams({id:report}))).rejects.toMatchObject({status:404});
    await expect(service.get(admin,'detail',new URLSearchParams({id:report}))).rejects.toMatchObject({status:404});
    await service.post(alice,'report',{...input(report,'submitted'),version:1});
    const detail=await service.get(bob,'detail',new URLSearchParams({id:report}));expect(detail).toMatchObject({report:{status:'submitted'},revisions:[]});
    await expect(service.post(bob,'report',{...input(report,'submitted'),version:2})).rejects.toMatchObject({status:403});
    await expect(service.post(alice,'report',{...input(report),version:2})).rejects.toMatchObject({status:409});
    await expect(service.post(alice,'report',{...input(report,'submitted'),version:1})).rejects.toMatchObject({status:409});
  });
  it('allows only the database-verified super administrator to manage other authors, drafts and submitted records',async()=>{
    expect(await service.get(root,'session',new URLSearchParams())).toMatchObject({actor:{canManageReports:true},employee:{canManageReports:true}});
    expect(await service.get(admin,'session',new URLSearchParams())).toMatchObject({actor:{canManageReports:false}});
    const id=randomUUID();const draft={...input(id),memberId:bobId,workDate:'2026-10-18',progress:'Delegated draft'};
    await expect(service.post(admin,'report',{...draft,canManageReports:true})).rejects.toMatchObject({status:403});
    await expect(service.post({...alice,isAdmin:true},'report',{...draft,canManageReports:true})).rejects.toMatchObject({status:403});
    await service.post(root,'report',draft);
    expect(await service.get(root,'reports',new URLSearchParams({memberId:String(bobId)}))).toMatchObject({reports:expect.arrayContaining([expect.objectContaining({id,status:'draft',canEdit:true,canDelete:true})])});
    await expect(service.get(admin,'detail',new URLSearchParams({id}))).rejects.toMatchObject({status:404});
    await expect(service.post(admin,'report-delete',{id,version:1})).rejects.toMatchObject({status:404});
    expect(await service.get(bob,'detail',new URLSearchParams({id}))).toMatchObject({report:{memberId:bobId,canEdit:true},revisions:[{version:1}]});
    expect(await q("SELECT actor FROM workspace_audit WHERE target=? AND action='report.save'",[id])).toEqual([{actor:'admin:9'}]);
    await service.post(root,'report',{...draft,status:'submitted',version:1});
    await service.post(bob,'comment',{id:randomUUID(),reportId:id,body:'My report'});
    expect(await service.get(admin,'detail',new URLSearchParams({id}))).toMatchObject({report:{canEdit:false,canDelete:false},revisions:[]});
    await expect(service.post(admin,'report',{...draft,status:'submitted',version:2})).rejects.toMatchObject({status:403});
    await expect(service.post(admin,'report-delete',{id,version:2})).rejects.toMatchObject({status:403});
    await expect(service.post(root,'report',{...draft,memberId:aliceId,status:'submitted',version:2})).rejects.toMatchObject({status:409});
    const revised={...draft,workDate:'2026-10-17',status:'submitted',visibility:'managers',version:2,progress:'Root correction'};
    await service.post(root,'report',revised);
    expect(await service.get(root,'detail',new URLSearchParams({id}))).toMatchObject({report:{memberId:bobId,name:'Bob',workDate:'2026-10-17',version:3,canEdit:true,canDelete:true},revisions:[{version:3},{version:2},{version:1}]});
    expect(await service.get(bob,'detail',new URLSearchParams({id}))).toMatchObject({report:{canEdit:true,canDelete:true}});
    await expect(service.post(root,'report',revised)).rejects.toMatchObject({status:409});
    await expect(service.post(root,'report-delete',{id,version:2})).rejects.toMatchObject({status:409});
    // Revocation takes effect without trusting the caller's stale admin flag.
    await q('UPDATE app_users SET wca_id=NULL,is_admin=TRUE WHERE id=9');
    await expect(service.post(root,'report-delete',{id,version:3})).rejects.toMatchObject({status:403});
    await q('UPDATE app_users SET wca_id=? WHERE id=9',[ADMIN_WCA_IDS[0]]);
    await service.post(root,'report-delete',{id,version:3});
    for(const table of ['workspace_reports','workspace_comments','workspace_revisions'])expect(await q(`SELECT * FROM ${table} WHERE ${table==='workspace_reports'?'id':'report_id'}=?`,[id])).toEqual([]);
    expect(await q("SELECT actor,action FROM workspace_audit WHERE target=? AND action='report.delete'",[id])).toEqual([{actor:'admin:9',action:'report.delete'}]);
    await expect(service.post(root,'report',revised)).rejects.toMatchObject({status:409});
    await expect(service.get(root,'detail',new URLSearchParams({id}))).rejects.toMatchObject({status:404});
  });
  it('allows authors to edit and delete their own submitted records with version checks',async()=>{
    const id=randomUUID();const draft={...input(id,'submitted'),workDate:'2026-10-16',progress:'Author work'};
    await service.post(alice,'report',draft);
    expect(await service.get(alice,'reports',new URLSearchParams({memberId:String(aliceId)}))).toMatchObject({reports:expect.arrayContaining([expect.objectContaining({id,canEdit:true,canDelete:true})])});
    await service.post(alice,'report',{...draft,version:1,progress:'Author correction'});
    await expect(service.post(bob,'report-delete',{id,version:2})).rejects.toMatchObject({status:403});
    await expect(service.post(alice,'report-delete',{id,version:1})).rejects.toMatchObject({status:409});
    await service.post(alice,'report-delete',{id,version:2});
    await expect(service.get(alice,'detail',new URLSearchParams({id}))).rejects.toMatchObject({status:404});
  });
  it('makes comment retries idempotent and rejects collisions',async()=>{
    const c={id:randomUUID(),reportId:report,body:'Reviewed'};await service.post(bob,'comment',c);await service.post(bob,'comment',c);
    await expect(service.post(alice,'comment',c)).rejects.toMatchObject({status:409});
    const detail=await service.get(alice,'detail',new URLSearchParams({id:report}));expect(detail).toHaveProperty('comments.length',1);
  });
  it('checks current employee access before searches and rejects removed project endpoints',async()=>{
    await expect(service.get(admin,'projects',new URLSearchParams())).rejects.toMatchObject({status:404});
    await expect(service.post(admin,'project',{})).rejects.toMatchObject({status:404});
    expect(await service.get(bob,'reports',new URLSearchParams({search:'Delivered'}))).toMatchObject({reports:expect.arrayContaining([expect.objectContaining({id:report})])});
    await service.post(root,'member',{userId:2,name:'Alice',role:'member',active:false});
    await expect(service.get(alice,'session',new URLSearchParams())).rejects.toMatchObject({status:403});
  });
  it('deletes private drafts and credentials while retaining anonymous submitted team history',async()=>{
    await service.post(root,'member',{userId:2,name:'Alice',role:'member',active:true});
    const draft=randomUUID();await service.post(alice,'report',{...input(draft),});
    await q('DELETE FROM app_users WHERE id=2');
    expect(await q('SELECT id FROM workspace_reports WHERE id=?',[draft])).toEqual([]);
    expect(await q('SELECT report_id FROM workspace_revisions WHERE report_id=?',[report])).toEqual([]);
    expect(await q('SELECT user_id,name,active FROM workspace_members WHERE id=?',[aliceId])).toEqual([{user_id:null,name:'—',active:false}]);
    expect(await service.get(admin,'detail',new URLSearchParams({id:report}))).toHaveProperty('report.name','—');
    await expect(service.get(alice,'session',new URLSearchParams())).rejects.toMatchObject({status:401});
    expect(await q('SELECT * FROM other_application.employees')).toEqual([{id:99,name:'External employee'}]);
  });

});
