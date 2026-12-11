import { z } from 'zod';
import { decideReportChange, isWorkDate, reportReadScope, type WorkspaceActor } from '@app-foundation/workspace-policy';
import type { QueryRunner } from '../db/connection.js';
import type { Actor } from './service.js';
import { activeRecipients } from './project-recipient.js';

const roomId = z.uuid();
const memberId = z.number().int().positive().safe();
const version = z.number().int().min(0).max(2147483646);
const body = z.string().trim().min(1).max(12000);
const weekStart = z.string().refine(value => isWorkDate(value) && new Date(value).getUTCDay() === 1);
const reportInput = z.object({week: weekStart, status:z.enum(['draft','submitted']), visibility:z.enum(['company','managers']), version, body});
const groupScope = '(p.user_id=? OR ? OR EXISTS (SELECT 1 FROM workspace_room_members a WHERE a.project_id=p.id AND a.user_id=?))';
type Room = {id:string;title:string;canManage:boolean;ownerId:number};

export function teamRooms(q: QueryRunner, access: {
  uid:number; author:WorkspaceActor; superAdmin:boolean; reportFilter:{sql:string;params:unknown[]};
  fail:(message:string,status:number)=>never; audit:(action:string,id:string)=>Promise<void>;
}) {
  const { uid, author, superAdmin, reportFilter, fail, audit } = access;
  const scope = [uid, superAdmin, uid];
  const stale = () => fail('内容已更新，请刷新后重试 / Changes conflict. Reload to continue.',409);
  async function room(id: unknown) {
    const [project] = await q<Room>(`SELECT p.id,p.title,p.user_id::int AS "ownerId",(p.user_id=? OR ?) AS "canManage"
      FROM workspace_project_tasks p WHERE p.id=? AND ${groupScope}`, [uid,superAdmin,roomId.parse(id),...scope]);
    if (!project) return fail('项目不存在或无权访问 / Project unavailable',404);
    return project;
  }
  return {
    async rooms() {
      return {rooms: await q<{id:string;title:string}>(`SELECT p.id,p.title FROM workspace_project_tasks p WHERE ${groupScope}
        ORDER BY (p.status='accepted'),p.due_date,p.title,p.id`, scope)};
    },
    async detail(search:URLSearchParams) {
      const project = await room(search.get('id'));
      const members = await q(`SELECT u.id::int AS id,m.name ${activeRecipients} AND
        (u.id=? OR EXISTS (SELECT 1 FROM workspace_room_members a WHERE a.project_id=? AND a.user_id=u.id))
        ORDER BY m.name,u.id`, [project.ownerId,project.id]);
      const candidates = project.canManage ? await q(`SELECT u.id::int AS id,m.name ${activeRecipients} AND u.id<>?
        AND NOT EXISTS (SELECT 1 FROM workspace_room_members a WHERE a.project_id=? AND a.user_id=u.id) ORDER BY m.name,u.id`,
        [project.ownerId,project.id]) : [];
      const [summary] = await q('SELECT body,version FROM workspace_room_summaries WHERE project_id=?',[project.id]);
      return {project, members, candidates, summary:summary ?? null};
    },
    async members(input:unknown) {
      const d = z.object({projectId:roomId,userId:memberId,add:z.boolean()}).parse(input);
      const project = await room(d.projectId);
      if (!project.canManage) return fail('仅项目负责人可维护成员 / Project owner access required',403);
      if (d.userId === project.ownerId) return fail('项目负责人必须留在群中 / The owner must remain a member',409);
      if (d.add) {
        const [target] = await q(`SELECT u.id ${activeRecipients} AND u.id=?`,[d.userId]);
        if (!target) return fail('成员不可用 / Member unavailable',404);
        await q('INSERT INTO workspace_room_members(project_id,user_id) VALUES(?,?) ON CONFLICT DO NOTHING',[project.id,d.userId]);
      } else {
        await q('DELETE FROM workspace_room_members WHERE project_id=? AND user_id=?',[project.id,d.userId]);
      }
      await audit(d.add ? 'room.invite' : 'room.remove',project.id+':'+d.userId);
      return {id:project.id};
    },
    async messages(search:URLSearchParams) {
      const project = await room(search.get('id'));
      const before = z.string().regex(/^[1-9]\d{0,17}$/).nullable().parse(search.get('before'));
      const records = await q<{seq:string}>(`SELECT msg.seq::text AS seq,msg.body,COALESCE(m.name,u.display_name,'—') AS name,
        msg.created_at AS "createdAt" FROM workspace_room_messages msg LEFT JOIN app_users u ON u.id=msg.user_id
        LEFT JOIN workspace_members m ON m.user_id=u.id WHERE msg.project_id=? ${before ? 'AND msg.seq<?' : ''}
        ORDER BY msg.seq DESC LIMIT 41`, before ? [project.id,before] : [project.id]);
      return {messages:records.slice(0,40).reverse(),hasMore:records.length>40};
    },
    async send(input:unknown) {
      const d = z.object({id:roomId,projectId:roomId,body:z.string().trim().min(1).max(4000)}).parse(input);
      await room(d.projectId);
      const created = await q('INSERT INTO workspace_room_messages(id,project_id,user_id,body) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id',
        [d.id,d.projectId,uid,d.body]);
      if (!created.length && !(await q('SELECT id FROM workspace_room_messages WHERE id=? AND project_id=? AND user_id=? AND body=?',
        [d.id,d.projectId,uid,d.body])).length) return stale();
      return {id:d.id};
    },
    async summarize(input:unknown) {
      const d = z.object({projectId:roomId,version,body}).parse(input);
      await room(d.projectId);
      const [old] = await q<{body:string;version:number;editor:number}>('SELECT body,version,editor::int AS editor FROM workspace_room_summaries WHERE project_id=?',[d.projectId]);
      if (old?.version === d.version+1 && old.body===d.body && old.editor===uid) return {version:old.version};
      if ((old?.version ?? 0) !== d.version) return stale();
      await q(`INSERT INTO workspace_room_summaries(project_id,body,version,editor) VALUES(?,?,?,?) ON CONFLICT(project_id)
        DO UPDATE SET body=EXCLUDED.body,version=EXCLUDED.version,editor=EXCLUDED.editor,updated_at=now()`,[d.projectId,d.body,d.version+1,uid]);
      await audit('room.summary',d.projectId);
      return {version:d.version+1};
    },
    async weekly(search:URLSearchParams) {
      const week = weekStart.parse(search.get('week'));
      const reports = await q(`SELECT r.user_id::int AS "userId",m.name,r.body,r.version,r.status,r.visibility
        FROM workspace_weekly_reports r JOIN workspace_members m ON m.user_id=r.user_id
        WHERE r.week_start=? AND ${reportFilter.sql} ORDER BY m.name,r.user_id`,[week,...reportFilter.params]);
      return {week,reports,viewer:uid};
    },
    async saveWeekly(input:unknown) {
      const d = reportInput.parse(input);
      const [old] = await q<{body:string;version:number;status:'draft'|'submitted';visibility:'company'|'managers'}>(
        'SELECT body,version,status,visibility FROM workspace_weekly_reports WHERE user_id=? AND week_start=?',[uid,d.week]);
      if (old?.version===d.version+1 && old.body===d.body && old.status===d.status && old.visibility===d.visibility) return {version:old.version};
      const decision = decideReportChange(author, old ? {...old,workDate:d.week,memberId:author.id} : null, {...d,workDate:d.week});
      if (decision!=='allow') return stale();
      await q(`INSERT INTO workspace_weekly_reports(user_id,week_start,body,version,status,visibility) VALUES(?,?,?,?,?,?)
        ON CONFLICT(user_id,week_start) DO UPDATE SET body=EXCLUDED.body,version=EXCLUDED.version,status=EXCLUDED.status,visibility=EXCLUDED.visibility`,
        [uid,d.week,d.body,d.version+1,d.status,d.visibility]);
      await audit('report.weekly',d.week);
      return {version:d.version+1};
    },
  };
}


type RoomMatch = {id:string;title:string;href:string;kind:'group'|'weekly'|'summary';excerpt?:string};
export async function searchRoomContent(q: QueryRunner, uid: number, actor: Actor, term: string): Promise<RoomMatch[]> {
  const key = term.trim().slice(0,160);
  if (!key) return [];
  const pattern = '%' + key.replace(/[!%_]/g, '!$&') + '%';
  const manage = actor.canManageReports === true;
  const scope = [uid,manage,uid];
  const groups = await q<{id:string;title:string;excerpt:string}>(`SELECT p.id,p.title,COALESCE(hit.body,'') AS excerpt
    FROM workspace_project_tasks p LEFT JOIN LATERAL (SELECT left(msg.body,180) AS body FROM workspace_room_messages msg
      WHERE msg.project_id=p.id AND msg.body ILIKE ? ESCAPE '!' ORDER BY msg.seq DESC LIMIT 1) hit ON TRUE
    WHERE ${groupScope} AND (p.title ILIKE ? ESCAPE '!' OR hit.body IS NOT NULL) ORDER BY p.due_date DESC,p.id LIMIT 12`,
    [pattern,...scope,pattern]);
  const summaries = await q<{id:string;title:string;excerpt:string}>(`SELECT p.id,p.title,left(s.body,180) AS excerpt
    FROM workspace_room_summaries s JOIN workspace_project_tasks p ON p.id=s.project_id WHERE ${groupScope}
    AND (p.title ILIKE ? ESCAPE '!' OR s.body ILIKE ? ESCAPE '!') ORDER BY s.updated_at DESC,p.id LIMIT 12`,[...scope,pattern,pattern]);
  const weekly = await q<{week:string;id:string;name:string;excerpt:string}>(`SELECT r.week_start::text AS week,r.user_id::text AS id,m.name,left(r.body,180) AS excerpt
    FROM workspace_weekly_reports r JOIN workspace_members m ON m.user_id=r.user_id WHERE
    (r.user_id=? OR ? OR (r.status='submitted' AND r.visibility=ANY(?::text[])))
    AND (m.name ILIKE ? ESCAPE '!' OR r.body ILIKE ? ESCAPE '!' OR r.week_start::text ILIKE ? ESCAPE '!')
    ORDER BY r.week_start DESC,m.name,r.user_id LIMIT 12`, [uid,manage,[...reportReadScope(actor).submittedVisibilities],pattern,pattern,pattern]);
  return [
    ...groups.map(row => ({...row,id:'room:'+row.id,kind:'group' as const,href:'/admin/team-room?view=chat&project='+row.id})),
    ...summaries.map(row => ({...row,id:'summary:'+row.id,kind:'summary' as const,href:'/admin/team-room?view=summary&project='+row.id})),
    ...weekly.map(row => ({id:'weekly:'+row.id+':'+row.week,title:row.name+' · '+row.week,excerpt:row.excerpt,
      kind:'weekly' as const,href:'/admin/team-room?view=weekly&week='+row.week+'#weekly-'+row.id})),
  ];
}
