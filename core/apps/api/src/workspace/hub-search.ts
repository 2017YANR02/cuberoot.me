import { z } from 'zod';
import type { QueryRunner } from '../db/connection.js';

type Row = { id: string; title: string; excerpt?: string; peer?: string };
type Options = { uid: number; manageTasks: boolean; reports: { sql: string; params: unknown[] } };

export async function searchHub(q: QueryRunner, query: string, { uid, manageTasks, reports }: Options) {
  const term = z.string().trim().min(1).max(100).parse(query);
  async function collect(kind: string, sql: string, params: unknown[], link: (row: Row) => string) {
    return (await q<Row>(sql, params)).map(row => ({ id: row.id, title: row.title, excerpt: row.excerpt, kind, href: link(row) }));
  }
  const team = '/admin/team?section=';
  const groups = await Promise.all([
    collect('message', `SELECT concat(c.id,':',m.sequence) AS id, coalesce(nullif(u.display_name,''),u.id::text) AS title,
      left(m.body,160) AS excerpt,u.id::text AS peer FROM friend_chat_conversations c
      JOIN friend_chat_messages m ON m.conversation_id=c.id
      JOIN app_users u ON u.id=CASE WHEN c.user_low_id=? THEN c.user_high_id ELSE c.user_low_id END AND u.merged_into_user_id IS NULL
      WHERE (c.user_low_id=? OR c.user_high_id=?) AND strpos(lower(m.body),lower(?))>0 ORDER BY m.created_at DESC LIMIT 10`,
      [uid,uid,uid,term], row => '/friends?view=chats&peer=' + row.peer),
    collect('task', `SELECT id,title,left(criteria,160) AS excerpt FROM workspace_project_tasks
      WHERE (user_id=? OR ?::boolean) AND strpos(lower(concat_ws(' ',title,criteria)),lower(?))>0 ORDER BY due_date DESC,id LIMIT 10`,
      [uid,manageTasks,term], row => team + 'tasks&id=' + row.id),
    collect('schedule', `SELECT id,name AS title FROM workspace_schedules WHERE active AND
      strpos(lower(name || ' ' || tasks::text),lower(?))>0 ORDER BY updated_at DESC,id LIMIT 10`, [term], row => team + 'schedule&schedule=' + row.id),
    collect('report', `SELECT r.id,r.work_date::text AS title,left(r.payload->>'progress',160) AS excerpt FROM workspace_reports r
      WHERE ${reports.sql} AND strpos(lower(concat_ws(' ',r.work_date::text,r.payload->>'progress',r.payload->>'help',r.payload->>'next')),lower(?))>0
      ORDER BY r.work_date DESC,r.id LIMIT 10`, [...reports.params,term], row => team + 'detail&id=' + row.id),
    collect('post', `SELECT id,coalesce(nullif(title,''),left(body,80)) AS title,left(body,160) AS excerpt FROM workspace_posts
      WHERE strpos(lower(concat_ws(' ',title,body)),lower(?))>0 ORDER BY created_at DESC,id LIMIT 10`, [term], row => team + 'communication&post=' + row.id),
    collect('html', `SELECT id,title FROM workspace_shared_html WHERE owner=? AND html IS NOT NULL AND strpos(lower(title),lower(?))>0
      ORDER BY updated_at DESC,id LIMIT 10`, [uid,term], row => '/admin/share-pages#' + row.id),
  ]);
  return groups.flat();
}
