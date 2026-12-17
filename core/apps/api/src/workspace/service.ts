import { employeeProfiles } from './employee-profile.js';
import { granted, parseAccessUpdate, readGrants, type Delegation } from '@app-foundation/employee-workspace/access';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { ADMIN_WCA_IDS, isAdminWcaId } from '@cuberoot/shared/admin';
import { canReadReport, reportReadScope, decideReportChange, isWorkDate, isResultUrl, type WorkspaceActor, type ReportState } from '@app-foundation/workspace-policy';
import type { QueryRunner } from '../db/connection.js';
import { reportHoursInput } from './report-hours.js';
import { planningService } from './planning.js';
import { workCalendarService } from './work-calendar.js';
import { contractsService } from './contracts.js';
import { projectTasksService } from './project-tasks.js';
import { payrollService } from './payroll.js';
import { eligibleRecipient } from './project-recipient.js';
import { communicationService, messageImages, reportPostId } from './communication.js';
import { teamRooms, searchRoomContent } from './team-rooms.js';
import { getExpense, saveExpense } from './expense-settings.js';
import { searchHub } from './hub-search.js';
import { importMeeting, meetingInput, readMeetings, saveMeeting } from './meetings.js';
import { sharePages } from './share-pages.js';
import { myOverviewService } from './my-overview.js';

export type Actor = WorkspaceActor & Delegation & { name: string; memberId?: number; canManageReports?: boolean };
export type Identity = { uid: number; isAdmin: boolean; name: string };
export type Transaction = <T>(run: (q: QueryRunner) => Promise<T>) => Promise<T>;
export class WorkspaceError extends Error { constructor(message: string, public status = 400) { super(message); } }
function meetingError(message: string, status = 400): never { throw new WorkspaceError(message, status); }
const uuid = z.string().uuid();
const positive = z.number().int().positive().safe();
const version = z.number().int().nonnegative();
const name = z.string().trim().min(1).max(60);
const url = z.string().max(2000).refine(isResultUrl, 'HTTPS URL required');
const memberDecision = z.object({ id: uuid, decision: z.enum(['approved', 'rejected']) });
const memberInput = z.object({ userId: positive, name, active: z.boolean(), gitAuthor: z.string().trim().max(80).optional() });
const memberRoleInput = z.object({ userId: positive, role: z.literal('member') });
const reportInput = z.object({ id: uuid, memberId: positive.optional(), version, workDate: z.string().refine(isWorkDate), status: z.enum(['draft', 'submitted']), visibility: z.enum(['company', 'managers']), progress: z.string().trim().max(5000), resultUrl: url, help: z.string().trim().max(2000), next: z.string().trim().max(2000) });
const reportDeleteInput = z.object({ id: uuid, version });
const commentInput = z.object({ id: uuid, reportId: uuid, images: messageImages, body: z.string().trim().max(2000) }).refine(d => d.body || d.images.length);
const now = () => Math.floor(Date.now() / 1000);
const key = (actor: Actor) => `${actor.kind}:${actor.id}`;
// Automatic administrator identities belong to app_users; only explicitly managed
// employees own a workspace name. Resolve on read so existing records and later
// account renames agree without maintaining another copy of the account profile.
const memberSource = `(SELECT m.id,m.user_id,m.role,m.active,m.admin_access,m.git_author,m.admin_grants,
  CASE WHEN m.admin_access AND u.id IS NOT NULL
    THEN COALESCE(NULLIF(u.display_name,''),u.id::text) ELSE m.name END AS name
  FROM workspace_members m LEFT JOIN app_users u ON u.id=m.user_id)`;
export type Report = ReportState & { id: string; name: string; progress: string; resultUrl: string; help: string; next: string; startHour?: number | null; endHour?: number | null; createdAt: number; updatedAt: number };
const reportColumns = `r.id, r.member_id AS "memberId", r.work_date::text AS "workDate", r.status, r.visibility, r.version, r.payload, r.created_at AS "createdAt", r.updated_at AS "updatedAt", m.name`;
const reportFrom = `workspace_reports r JOIN ${memberSource} m ON m.id=r.member_id`;
const flatten = (row: Report & { payload: Pick<Report, 'progress'|'resultUrl'|'help'|'next'> }): Report => { const { payload, ...rest } = row; return { ...rest, ...payload }; };

export function createWorkspaceService(query: QueryRunner, transact: Transaction) {
  // Serializes membership changes and writes so revocation cannot race a write.
  async function write<T>(identity: Identity, fn: (q: QueryRunner, actor: Actor) => Promise<T>) {
    return transact(async q => { await q("SELECT pg_advisory_xact_lock(2812026)"); return fn(q, await actor(q, identity)); });
  }
  async function syncAdminMembers(q: QueryRunner) {
    const admins = await q<{id:number}>(`INSERT INTO workspace_members(user_id,name,role,active,admin_access)
      SELECT u.id,LEFT(COALESCE(NULLIF(u.display_name,''),u.id::text),60),'member',FALSE,TRUE
      FROM app_users u WHERE (u.is_admin OR u.wca_id=ANY(?::text[])) AND ${eligibleRecipient}
      ON CONFLICT(user_id) DO UPDATE SET admin_access=TRUE WHERE NOT workspace_members.admin_access RETURNING id`,[[...ADMIN_WCA_IDS]]);
    const revoked = await q<{id:number}>(`UPDATE workspace_members m SET admin_access=FALSE WHERE admin_access AND NOT EXISTS (
      SELECT 1 FROM app_users u WHERE u.id=m.user_id AND (u.is_admin OR u.wca_id=ANY(?::text[]))
      AND ${eligibleRecipient}) RETURNING m.id`,[[...ADMIN_WCA_IDS]]);
    for (const [action,rows] of [['member.admin-grant',admins],['member.admin-revoke',revoked]] as const)
      for (const row of rows) await q('INSERT INTO workspace_audit(actor,action,target,created_at) VALUES (?,?,?,?)',['system',action,String(row.id),now()]);
  }
  function employee(a: Actor): Actor & {kind:'staff'} {
    if (a.kind==='staff') return a;
    if (!a.memberId) throw new WorkspaceError('员工权限暂不可用 / Employee access unavailable',403);
    return {kind:'staff',id:a.memberId,role:'member',name:a.name,canManageReports:a.canManageReports};
  }
  async function activeAccount(q: QueryRunner, uid: number) {
    const [user] = await q<{ is_admin: boolean; wca_id: string | null }>('SELECT is_admin, wca_id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned', [uid]);
    if (!user) throw new WorkspaceError('登录已失效 / Sign in again', 401);
    return user;
  }
  async function actor(q: QueryRunner, identity: Identity): Promise<Actor> {
    const user = await activeAccount(q, identity.uid);
    await syncAdminMembers(q);
    const [member] = await q<{id: number; name: string; admin_grants:string}>(`SELECT id,name,admin_grants FROM ${memberSource} m WHERE user_id=? AND (active OR admin_access)`, [identity.uid]);
    if (!member) throw new WorkspaceError('请在入职页申请员工权限 / Request employee access on the onboarding page', 403);
    if (identity.isAdmin && (user.is_admin || isAdminWcaId(user.wca_id))) return { kind: 'admin', role: 'admin', id: identity.uid, name: member.name, memberId:member.id, canManageReports:isAdminWcaId(user.wca_id) || (process.env.NODE_ENV === 'development' &&
      process.env.CUBEROOT_LOCAL_WORKSPACE === '1' && process.env.DB_NAME === 'employee_workspace_local' &&
      process.env.DB_HOST?.startsWith('/') === true && user.is_admin) };
    const grants = readGrants('cuberoot', member.admin_grants);
    return { id:member.id, name:member.name, kind:'staff', role:'member', ...(grants.length ? { grants } : {}) };
  }
  function admin(a: Actor) { if (a.kind !== 'admin') throw new WorkspaceError('需要管理员权限 / Administrator required', 403); }
  function superAdmin(a: Actor) {
    if (a.kind !== 'admin' || !a.canManageReports) {
      throw new WorkspaceError('需要超级管理员权限 / Super administrator required', 403);
    }
  }
  async function audit(q: QueryRunner, a: Actor, action: string, target: string) { await q('INSERT INTO workspace_audit(actor,action,target,created_at) VALUES (?,?,?,?)', [key(a),action,target,now()]); }
  async function memberRequestStatus(q: QueryRunner, uid: number) {
    const user = await activeAccount(q, uid);
    const [member] = await q('SELECT id FROM workspace_members WHERE user_id=? AND active', [uid]);
    if (member || user.is_admin || isAdminWcaId(user.wca_id)) return {status: 'enabled'} as const;
    const [request] = await q<{status: 'pending' | 'approved' | 'rejected'}>('SELECT status FROM workspace_member_requests WHERE user_id=?', [uid]);
    return {status: request?.status === 'approved' ? 'none' : request?.status ?? 'none'} as const;
  }
  async function requestMemberAccess(q: QueryRunner, uid: number) {
    const state = await memberRequestStatus(q, uid);
    if (state.status === 'enabled' || state.status === 'pending') return state;
    await q(`INSERT INTO workspace_member_requests(user_id,id,status) VALUES (?,?,'pending')
      ON CONFLICT(user_id) DO UPDATE SET id=EXCLUDED.id,status=EXCLUDED.status,requested_at=NOW()`, [uid, randomUUID()]);
    return {status: 'pending'} as const;
  }
  async function pendingMemberRequests(q: QueryRunner) {
    return q(`SELECT r.id, u.id::text AS "userId", COALESCE(NULLIF(BTRIM(u.display_name),''),u.id::text) AS name
      FROM workspace_member_requests r JOIN app_users u ON u.id=r.user_id
      WHERE r.status='pending' AND u.merged_into_user_id IS NULL AND NOT u.forum_banned
        AND NOT u.is_admin AND NOT (COALESCE(u.wca_id,'')=ANY(?::text[]))
      ORDER BY r.requested_at,r.id`, [[...ADMIN_WCA_IDS]]);
  }
  async function reviewMemberRequest(q: QueryRunner, a: Actor, input: unknown) {
    const {id, decision} = memberDecision.parse(input);
    const [request] = await q<{userId: string; name: string}>(`UPDATE workspace_member_requests r SET status=? FROM app_users u
      WHERE r.id=? AND r.status='pending' AND u.id=r.user_id AND u.merged_into_user_id IS NULL AND NOT u.forum_banned
        AND NOT u.is_admin AND NOT (COALESCE(u.wca_id,'')=ANY(?::text[]))
      RETURNING u.id::text AS "userId", LEFT(COALESCE(NULLIF(BTRIM(u.display_name),''),u.id::text),60) AS name`, [decision, id, [...ADMIN_WCA_IDS]]);
    if (!request) throw new WorkspaceError('申请已处理或不可用 / Request already reviewed or unavailable',409);
    if (decision === 'approved') {
      await q(`INSERT INTO workspace_members(user_id,name,role,active) VALUES (?,?,'member',TRUE)
        ON CONFLICT(user_id) DO UPDATE SET role='member',active=TRUE WHERE NOT workspace_members.active`, [request.userId, request.name]);
    }
    await audit(q, a, `member-request.${decision}`, id);
    return {status: decision};
  }
  function scope(a: Actor) {
    return {...reportReadScope(a),ownMemberId:employee(a).id};
  }
  function readFilter(a: Actor, memberColumn = 'r.member_id') {
    if (a.canManageReports) return {sql:'TRUE',params:[] as unknown[]};
    const s = scope(a); const params: unknown[] = [];
    const own = s.ownMemberId === null ? '' : (params.push(s.ownMemberId), memberColumn + '=? OR ');
    params.push([...s.submittedVisibilities]);
    const sql = `(${own}(r.status='submitted' AND r.visibility=ANY(?::text[])))`;
    return {sql,params};
  }
  function reportPermissions(a: Actor, report: Report) {
    const writable = !!a.canManageReports || report.memberId===employee(a).id;
    return {...report,canEdit:writable,canDelete:writable};
  }
  async function detail(q: QueryRunner, a: Actor, id: string) {
    uuid.parse(id);
    const filter = readFilter(a);
    const [raw] = await q<Report & {payload: Pick<Report,'progress'|'resultUrl'|'help'|'next'>}>(`SELECT ${reportColumns} FROM ${reportFrom} WHERE r.id=? AND ${filter.sql}`, [id,...filter.params]);
    if (!raw) throw new WorkspaceError('记录不存在或无权访问 / Report unavailable',404);
    const report = flatten(raw);
    if (!a.canManageReports && !canReadReport(scope(a),report)) throw new WorkspaceError('无权访问 / Access denied',404);
    const comments = await q(`SELECT c.id,
      COALESCE(NULLIF(u.display_name,''),u.id::text,m.name,c.name) AS name,
      c.body,c.created_at AS "createdAt" FROM workspace_comments c
      LEFT JOIN app_users u ON c.actor='admin:' || u.id::text
      LEFT JOIN ${memberSource} m ON c.actor='staff:' || m.id::text
      WHERE c.report_id=? ORDER BY c.created_at,c.id`,[id]);
    const revisions = a.canManageReports || report.memberId===employee(a).id ? await q('SELECT version,created_at AS "createdAt",snapshot FROM workspace_revisions WHERE report_id=? ORDER BY version DESC',[id]) : [];
    return {report:reportPermissions(a,report),comments,revisions};
  }
  async function directory(q: QueryRunner) {
    return q<{id:number;name:string;active:boolean}>(`SELECT m.id,m.name,(m.active OR m.admin_access) AS active
      FROM ${memberSource} m JOIN app_users u ON u.id=m.user_id WHERE ${eligibleRecipient} ORDER BY m.id`);
  }
  function planning(q: QueryRunner, a: Actor) {
    return planningService(q, { administrator: a.kind === 'admin' || granted(a, 'planning'),
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); } });
  }
  function workCalendar(q: QueryRunner, a: Actor, identity: Identity) {
    return workCalendarService(q, { userId: identity.uid, admin: a.kind === 'admin',
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); } });
  }
  function profiles(q: QueryRunner, identity: Identity) {
    return employeeProfiles(q, identity.uid, (message, status) => { throw new WorkspaceError(message, status); });
  }
  function contracts(q: QueryRunner, identity: Identity) {
    return contractsService(q, identity.uid, (message, status) => { throw new WorkspaceError(message, status); });
  }
  function rooms(q: QueryRunner, a: Actor, identity: Identity) {
    return teamRooms(q, { uid: identity.uid, author: employee(a), superAdmin: a.canManageReports === true,
      reportFilter: readFilter(a,'m.id'), audit: (action,id) => audit(q,a,action,id),
      fail: (message,status) => { throw new WorkspaceError(message,status); } });
  }
  function projectTasks(q: QueryRunner, a: Actor, identity: Identity) {
    return projectTasksService(q, { userId: identity.uid, canManage: a.canManageReports === true || granted(a, 'tasks'),
      canManageOwn: a.canManageReports === true,
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); } });
  }
  function payroll(q: QueryRunner, a: Actor, identity: Identity) {
    return payrollService(q, { userId: identity.uid, canManage: a.canManageReports === true,
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); } });
  }
  function myOverview(q: QueryRunner, a: Actor, identity: Identity) {
    const emp = employee(a);
    return myOverviewService(q, {
      memberId: emp.id,
      userId: identity.uid,
      name: emp.name,
      canManageAll: a.canManageReports === true,
      now,
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); },
    });
  }
  async function saveReportComment(q: QueryRunner, a: Actor, input: unknown, companyOnly = false) {
    const d=commentInput.parse(input);const report=(await detail(q,a,d.reportId)).report;
    if(companyOnly && report.visibility!=='company')throw new WorkspaceError('记录不存在或无权访问 / Report unavailable',404);
    if(report.status!=='submitted')throw new WorkspaceError('草稿不能评论 / Drafts cannot receive comments');
    const [old]=await q<{report_id:string;actor:string;body:string;images:string[]}>('SELECT report_id,actor,body,images FROM workspace_comments WHERE id=?',[d.id]);
    if(old){if(old.report_id===d.reportId&&old.actor===key(a)&&old.body===d.body&&JSON.stringify(old.images)===JSON.stringify(d.images))return{id:d.id};throw new WorkspaceError('评论编号冲突 / Comment conflict',409);}
    const [count]=await q<{n:number}>('SELECT count(*)::int AS n FROM workspace_comments WHERE report_id=?',[d.reportId]);if(count.n>=500)throw new WorkspaceError('评论已达上限 / Comment limit');
    await q('INSERT INTO workspace_comments(id,report_id,actor,name,body,images,created_at) VALUES (?,?,?,?,?,?::jsonb,?)',[d.id,d.reportId,key(a),a.name,d.body,d.images,now()]);await audit(q,a,'comment.create',d.id);return{id:d.id};
  }
  function communication(q: QueryRunner, a: Actor) {
    return communicationService(q, {
      memberId: employee(a).id, administrator: a.kind === 'admin', memberSource, now: Date.now,
      audit: (action, id) => audit(q, a, action, id),
      fail: (message, status) => { throw new WorkspaceError(message, status); },
    });
  }
  return {
    async contractFile(identity: Identity, search: URLSearchParams) {
      return transact(async q => {
        await q("SELECT pg_advisory_xact_lock(2812026)");
        await actor(q, identity);
        return contracts(q, identity).file(search);
      });
    },
    async get(identity: Identity, action: string, search: URLSearchParams) {
      return transact(async query => {
      await query("SELECT pg_advisory_xact_lock(2812026)");
      if (action === 'member-request') return memberRequestStatus(query, identity.uid);
      const a = await actor(query,identity);
      switch(action) {
        case 'team-rooms': return rooms(query,a,identity).rooms();
        case 'team-room': return rooms(query,a,identity).detail(search);
        case 'room-messages': return rooms(query,a,identity).messages(search);
        case 'weekly-reports': return rooms(query,a,identity).weekly(search);
        case 'hub-overview': {
          const [tasks] = await query<{count:number}>(`SELECT count(*)::int AS count FROM workspace_project_tasks
            WHERE (user_id=? AND status IN ('proposed','in_progress')) OR (status='submitted' AND (? OR (? AND user_id<>?)))`,
            [identity.uid, !!a.canManageReports, granted(a, 'tasks'), identity.uid]);
          const pendingRequests = a.canManageReports ? (await pendingMemberRequests(query)).length : 0;
          const siteOverview = granted(a, 'overview') ? (await query(`SELECT count(*)::int AS accounts,
            count(*) FILTER (WHERE forum_banned)::int AS disabled FROM app_users WHERE merged_into_user_id IS NULL`))[0] : undefined;
          return { ...await getExpense(query), siteOverview, outstandingTasks:tasks.count, pendingRequests };
        }
        case 'expense-settings': return getExpense(query);
        case 'hub-search': {
          const term = z.string().trim().min(1).max(100).parse(search.get('q'));
          const rows = await searchHub(query, term, { uid: identity.uid, manageTasks: !!a.canManageReports || granted(a, 'tasks'), reports: readFilter(a) });
          return [...rows, ...await searchRoomContent(query, identity.uid, a, term)];
        }
        case 'meetings': return readMeetings(query, search, meetingError);
        case 'share-pages': return sharePages(query, identity.uid).list();
        case 'my-overview': return myOverview(query, a, identity).overview(search);
        case 'employee-profile': return profiles(query,identity).mine();
        case 'application-link': superAdmin(a); return profiles(query,identity).applications(search);
        case 'payout-review': return contracts(query,identity).payoutReview(search);
        case 'contracts': return contracts(query, identity).list();
        case 'contract-drafts': return contracts(query, identity).drafts();
        case 'contract-draft': return contracts(query, identity).draft(search);
        case 'contract-versions': return contracts(query, identity).versions(search);
        case 'project-tasks': return projectTasks(query, a, identity).list(search);
        case 'post-edit': return communication(query, a).editDraft(search);
        case 'post-image': return communication(query, a).image(search);
        case 'posts': return communication(query, a).list(search);
        case 'post': return communication(query, a).detail(search);
        case 'payroll': return payroll(query, a, identity).list(search);
        case 'work-calendar': return workCalendar(query, a, identity).list(search);
        case 'development-urls': return { urls: await query(`
          SELECT m.name, 'dev-' || r.owner_slug || '-' || r.device_slug || '.cuberoot.me' AS host
          FROM dev_preview_requests r
          JOIN ${memberSource} m ON m.user_id=r.user_id
          JOIN app_users u ON u.id=r.user_id
          WHERE (m.active OR m.admin_access) AND ${eligibleRecipient}
            AND r.status IN ('approved','provisioning','ready')
          ORDER BY m.name, host`) };
        case 'announcement': {
          admin(a);
          const [notice] = await query<{ lines: string[]; version: number; updatedAt: number }>('SELECT lines,version,updated_at AS "updatedAt" FROM workspace_announcement WHERE id=1');
          return { ...notice, canEdit: true };
        }
        case 'session': return {actor:a,employee:employee(a),directory:await directory(query)};
        case 'member-requests': superAdmin(a); return {requests: await pendingMemberRequests(query)};
        case 'members': {
          superAdmin(a);
          const members = await query(`SELECT m.id,m.user_id::int AS "userId",m.name,m.role,m.admin_grants::json AS grants,
            EXISTS(SELECT 1 FROM workspace_application_links l WHERE l.user_id=m.user_id) AS "applicationLinked",m.git_author AS "gitAuthor",
            (m.active OR m.admin_access) AS active,m.active AS "employeeAccess",m.admin_access AS "adminAccess",
            COALESCE(u.wca_id=ANY(?::text[]),FALSE) AS "isRootAdmin"
            FROM ${memberSource} m JOIN app_users u ON u.id=m.user_id WHERE ${eligibleRecipient}
            ORDER BY active DESC,m.id`, [[...ADMIN_WCA_IDS]]);
          return { members, canManageAdmins: true };
        }
        case 'detail': return detail(query,a,search.get('id')??'');
        case 'checklists': return planning(query, a).checklists(search);
        case 'schedules': return planning(query, a).schedules(search);
        case 'reports': {
          const filter=readFilter(a);let clause=filter.sql;const params=filter.params;
          if(search.get('mine')==='true') {clause+=' AND r.member_id=?';params.push(employee(a).id);} else if(!a.canManageReports) clause+=" AND r.status='submitted'";
          const member=search.get('memberId');if(member){clause+=' AND r.member_id=?';params.push(positive.parse(Number(member)));}
          const date=search.get('date');if(date){clause+=' AND r.work_date=?';params.push(z.string().refine(isWorkDate).parse(date));}
          const text=search.get('search');if(text){z.string().max(100).parse(text);clause+=" AND (r.payload->>'progress' ILIKE ? ESCAPE '!' OR r.payload->>'help' ILIKE ? ESCAPE '!' OR r.payload->>'next' ILIKE ? ESCAPE '!')";const escaped='%'+text.replace(/[!%_]/g,'!$&')+'%';params.push(escaped,escaped,escaped);}
          const page=z.number().int().min(1).max(10000).parse(Number(search.get('page')||1));
          const rows=await query<Report & {payload:Pick<Report,'progress'|'resultUrl'|'help'|'next'>}>(`SELECT ${reportColumns} FROM ${reportFrom} WHERE ${clause} ORDER BY r.work_date DESC,r.id DESC LIMIT 21 OFFSET ?`,[...params,(page-1)*20]);
          return {reports:rows.slice(0,20).map(row=>reportPermissions(a,flatten(row))),hasMore:rows.length>20,page};
        }
        default: throw new WorkspaceError('接口不存在 / Not found',404);
      }
      });
    },
    async post(identity: Identity, action: string, input: unknown) {
      // Fetch outside the membership write lock. Recheck access inside write before committing.
      if (action === 'meeting-preview' || action === 'meetings') {
        await actor(query, identity);
        if (action === 'meeting-preview') {
          const { title, html, digest } = await importMeeting(input, meetingError);
          return { title, html, digest };
        }
        const data = meetingInput.parse(input);
        const archive = data.import ? await importMeeting(data.import, meetingError) : undefined;
        if (archive && archive.digest !== data.import?.digest) meetingError('原版已变化，请重新导入 / Summary changed. Import again.',409);
        return write(identity, async (q,a) => {
          const members = (await directory(q)).filter(m => m.active).map(m => m.id);
          const result = await saveMeeting(q,data,archive,employee(a).id,members,meetingError);
          await audit(q,a,data.version ? 'meeting.update' : 'meeting.create',data.id);
          return result;
        });
      }
      if (action === 'member-request') {
        return transact(async q => {
          await q('SELECT pg_advisory_xact_lock(2812026)');
          return requestMemberAccess(q, identity.uid);
        });
      }
      return write(identity,async(q,a)=>{
        switch(action){
          case 'room-member': return rooms(q,a,identity).members(input);
          case 'room-message': return rooms(q,a,identity).send(input);
          case 'room-summary': return rooms(q,a,identity).summarize(input);
          case 'weekly-report': return rooms(q,a,identity).saveWeekly(input);
          case 'expense-settings': {
            if (!granted(a, 'expense')) admin(a);
            const saved = await saveExpense(q, input);
            await audit(q,a,'expense-settings.update','company');
            return saved;
          }
          case 'share-pages': return sharePages(q, identity.uid).change(input);
          case 'git-author': return myOverview(q, a, identity).setGitAuthor(input);
          case 'git-activity-sync': return myOverview(q, a, identity).syncGitActivity(input);
          case 'contract-draft-create': return contracts(q, identity).createDraft(input);
          case 'contract-draft-save': return contracts(q, identity).saveDraft(input);
          case 'contract-draft-delete': return contracts(q, identity).deleteDraft(input);
          case 'contract-draft-publish': return contracts(q, identity).publishDraft(input);
          case 'application-link': superAdmin(a); return profiles(q,identity).bind(input);
          case 'employee-profile': return profiles(q,identity).save(input);
          case 'payout-review': return contracts(q,identity).decidePayout(input);
          case 'contract-upload': return contracts(q, identity).upload(input);
          case 'project-task': return projectTasks(q, a, identity).save(input);
          case 'project-task-status': return projectTasks(q, a, identity).changeStatus(input);
          case 'post': return communication(q, a).publish(input);
          case 'post-reply': {
            const reply = input as { id?: unknown; postId?: unknown; images?: unknown; body?: unknown } | null;
            const reportId = reportPostId(reply?.postId);
            return reportId === null ? communication(q, a).reply(input)
              : saveReportComment(q, a, { id:reply?.id, reportId, body:reply?.body, images:reply?.images }, true);
          }
          case 'post-edit': return communication(q, a).edit(input);
          case 'post-resolution': return communication(q, a).setResolution(input);
          case 'post-pin': return communication(q, a).setPin(input);
          case 'payroll-rate': return payroll(q, a, identity).saveRate(input);
          case 'payroll-attendance': return payroll(q, a, identity).saveAttendance(input);
          case 'payroll-attendance-approve': return payroll(q, a, identity).approveAttendance(input);
          case 'payroll-paid': return payroll(q, a, identity).markPaid(input);
          case 'work-pattern': return workCalendar(q, a, identity).savePattern(input);
          case 'work-exception': return workCalendar(q, a, identity).saveException(input);
          case 'checklist': return planning(q, a).saveChecklist(input);
          case 'checklist-move': return planning(q, a).moveChecklistItems(input);
          case 'checklist-delete': return planning(q, a).deleteChecklist(input);
          case 'schedule': return planning(q, a).saveSchedule(input);
          case 'schedule-delete': return planning(q, a).deleteSchedule(input);
          case 'announcement': {
            admin(a);
            const data = z.object({ lines: z.array(z.string().trim().min(1).max(500)).max(100), version }).parse(input);
            const [saved] = await q<{ lines: string[]; version: number; updatedAt: number }>('UPDATE workspace_announcement SET lines=?,version=version+1,updated_at=? WHERE id=1 AND version=? RETURNING lines,version,updated_at AS "updatedAt"', [data.lines, now(), data.version]);
            if (!saved) throw new WorkspaceError('公告已被其他管理员更新；请保留草稿，刷新后合并 / Another administrator updated this announcement. Keep your draft and reload to merge.', 409);
            await audit(q, a, 'announcement.save', '1');
            return { ...saved, canEdit: true };
          }
          case 'member-request-decision': superAdmin(a); return reviewMemberRequest(q, a, input);
          case 'member-grants': {
            superAdmin(a);
            const data = parseAccessUpdate('cuberoot', input);
            if (!data) throw new WorkspaceError('权限无效 / Invalid permissions');
            const [saved] = await q(`UPDATE workspace_members m SET admin_grants=? FROM app_users u
              WHERE m.id=? AND m.active AND NOT m.admin_access AND m.user_id=u.id AND u.id<>?
              AND NOT u.is_admin AND NOT (COALESCE(u.wca_id,'')=ANY(?::text[]))
              AND m.admin_grants=? AND ${eligibleRecipient} RETURNING m.id`,
              [JSON.stringify(data.grants),data.id,identity.uid,[...ADMIN_WCA_IDS],JSON.stringify(data.previous)]);
            if (!saved) throw new WorkspaceError('成员或权限已变更，请刷新 / Reload member permissions',409);
            await audit(q,a,'member.grants',[data.id,...data.grants].join(':'));
            return {id:data.id};
          }
          case 'member': {
            superAdmin(a);const data=memberInput.parse(input);
            const [user] = await q(`SELECT u.id FROM app_users u WHERE u.id=? AND ${eligibleRecipient}`, [data.userId]);
            if (!user) throw new WorkspaceError('CubeRoot 用户不存在 / User unavailable',404);
            const [saved]=await q<{id:number}>(`INSERT INTO workspace_members(user_id,name,role,active,git_author) VALUES (?,?,'member',?,?) ON CONFLICT(user_id) DO UPDATE SET name=EXCLUDED.name,role=EXCLUDED.role,active=EXCLUDED.active,git_author=COALESCE(?::text,workspace_members.git_author) RETURNING id`,[data.userId,data.name,data.active,data.gitAuthor ?? '',data.gitAuthor ?? null]);
            if(data.active) await q("UPDATE workspace_member_requests SET status='approved' WHERE user_id=? AND status='pending'", [data.userId]);
            await audit(q,a,'member.save',String(saved.id));return {id:saved.id};
          }
          case 'member-role': {
            superAdmin(a);
            const { userId } = memberRoleInput.parse(input);
            const [target] = await q<{ id: number; active: boolean; is_admin: boolean; wca_id: string | null }>(
              `SELECT m.id, m.active, u.is_admin, u.wca_id FROM app_users u
                JOIN workspace_members m ON m.user_id=u.id WHERE u.id=? AND ${eligibleRecipient}
                FOR UPDATE OF u`, [userId],
            );
            if (!target) throw new WorkspaceError('成员不存在 / Member unavailable', 404);
            if (isAdminWcaId(target.wca_id)) throw new WorkspaceError('超级管理员身份不可更改 / Super administrator role cannot be changed', 409);
            if (!target.is_admin) {
              if (target.active) return { id: target.id };
              throw new WorkspaceError('成员身份已变更，请刷新 / Member role has changed. Refresh and try again.', 409);
            }
            await q('UPDATE app_users SET is_admin=FALSE WHERE id=?', [userId]);
            await q('UPDATE workspace_members SET active=TRUE,admin_access=FALSE WHERE id=?', [target.id]);
            await q("UPDATE workspace_member_requests SET status='approved' WHERE user_id=? AND status='pending'", [userId]);
            await audit(q, a, 'member.admin-to-employee', String(target.id));
            return { id: target.id };
          }
          case 'report': {
            const author=employee(a);
            const d=reportInput.parse(input);if(d.status==='submitted'&&!d.progress)throw new WorkspaceError('请填写进展 / Progress required');
            if(d.workDate>new Date(Date.now()+14*3600000).toISOString().slice(0,10))throw new WorkspaceError('日期不能在未来 / Future date');
            const [previous]=await q<ReportState>('SELECT member_id AS "memberId", work_date::text AS "workDate",status,visibility,version FROM workspace_reports WHERE id=?',[d.id]);
            const memberId=previous?.memberId ?? d.memberId ?? author.id;
            if(d.memberId!==undefined && d.memberId!==memberId)throw new WorkspaceError('记录作者不可变更 / Report author cannot change',409);
            if(!a.canManageReports && memberId!==author.id)throw new WorkspaceError('无权修改他人记录 / Cannot manage another member’s report',403);
            const decision=a.canManageReports ? ((previous?.version??0)===d.version ? 'allow' : 'stale-version') : decideReportChange(author,previous??null,d);
            if(decision!=='allow')throw new WorkspaceError(decision,decision==='not-author'?403:409);
            if(!previous && memberId!==author.id) {
              const [member]=await q('SELECT m.id FROM workspace_members m JOIN app_users u ON u.id=m.user_id WHERE m.id=? AND u.merged_into_user_id IS NULL AND NOT u.forum_banned',[memberId]);
              if(!member)throw new WorkspaceError('成员不存在 / Member unavailable',404);
            }
            const hours=reportHoursInput.parse(input);
            const [existing]=await q<{payload:{startHour?:number|null;endHour?:number|null}}>('SELECT payload FROM workspace_reports WHERE id=?',[d.id]);
            const payload={progress:d.progress,resultUrl:d.resultUrl,help:d.help,next:d.next,
              startHour:hours.startHour===undefined ? existing?.payload.startHour??null : hours.startHour,
              endHour:hours.endHour===undefined ? existing?.payload.endHour??null : hours.endHour};const time=now();
            reportHoursInput.parse(payload);
            await q('INSERT INTO workspace_reports(id,member_id,work_date,status,visibility,version,payload,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET work_date=EXCLUDED.work_date,status=EXCLUDED.status,visibility=EXCLUDED.visibility,version=EXCLUDED.version,payload=EXCLUDED.payload,updated_at=EXCLUDED.updated_at',[d.id,memberId,d.workDate,d.status,d.visibility,d.version+1,payload,time,time]);
            const saved=(await detail(q,a,d.id)).report;
            const {canEdit,canDelete,...snapshot}=saved;
            await q('INSERT INTO workspace_revisions(report_id,version,snapshot,created_at) VALUES (?,?,?,?)',[d.id,saved.version,snapshot,time]);await audit(q,a,'report.save',d.id);return {id:d.id,version:saved.version};
          }
          case 'report-delete': {
            const d=reportDeleteInput.parse(input);
            const {report}=await detail(q,a,d.id);
            if(!report.canDelete)throw new WorkspaceError('无权删除记录 / Cannot delete this report',403);
            if(report.version!==d.version)throw new WorkspaceError('版本已更新 / Reload report',409);
            await q('DELETE FROM workspace_comments WHERE report_id=?',[d.id]);
            await q('DELETE FROM workspace_revisions WHERE report_id=?',[d.id]);
            await q('DELETE FROM workspace_reports WHERE id=?',[d.id]);
            await audit(q,a,'report.delete',d.id);return {id:d.id};
          }
          case 'comment': return saveReportComment(q,a,input);
          default: throw new WorkspaceError('接口不存在 / Not found',404);
        }
      });
    },
  };
}
