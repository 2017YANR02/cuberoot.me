import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';
import { z } from 'zod';
import type { QueryRunner } from '../db/connection.js';

type Fail = (message: string, status?: number) => never;
const source = z.string().trim().regex(/^https:\/\/r\.qq\.com\/wetype\/voicerecorder\?share_token=shr-[a-zA-Z0-9_-]{12,256}$/);
const maxBytes = 4 * 1024 * 1024;
const invalid = '无法读取纪要，请检查微信输入法分享链接 / Check the WeType share link';
export const meetingInput = z.object({
  id: z.string().uuid(), version: z.number().int().nonnegative(),
  title: z.string().trim().min(1).max(200),
  meetingAt: z.number().int().positive().max(253402300799999).optional(),
  attendees: z.array(z.number().int().positive().max(2147483647)).min(1).max(200),
  notes: z.string().trim().max(20000),
  import: z.object({ url: source, digest: z.string().length(64) }).optional(),
}).strict();

export function meetingText(html: string) {
  const { document } = parseHTML(html);
  const title = document.querySelector('h1')?.textContent?.trim() ?? '';
  document.querySelectorAll('h1,script,style,template,noscript').forEach(node => node.remove());
  return { title, text: document.body.innerText.replace(/\s+/g,' ').trim() };
}

export async function importMeeting(input: unknown, fail: Fail) {
  const parsed = z.object({ url: source }).safeParse(input);
  if (!parsed.success) return fail(invalid);
  const { url } = parsed.data;
  const token = new URL(url).searchParams.get('share_token')!;
  try {
    const response = await fetch('https://r.qq.com/wetype/api/getVoiceRecorderFrame?share_token=' + token, {
      redirect: 'error', signal: AbortSignal.timeout(12000), credentials: 'omit',
    });
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/html')) throw Error();
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) { await reader.cancel(); throw Error(); }
      chunks.push(value);
    }
    const html = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
    const { title, text } = meetingText(html);
    if (!title || !text || html.includes(token) || html.includes('\0')) throw Error();
    return { url, title: title.slice(0,200), html, text, digest: createHash('sha256').update(html).digest('hex') };
  } catch {
    return fail(invalid);
  }
}

type Archive = Awaited<ReturnType<typeof importMeeting>>;

// Use a single paragraph from the original archive, never the flattened search index.
export function meetingSummary(fragment: string): string {
  const { document } = parseHTML('<html><body>' + fragment + '</body></html>');
  document.querySelectorAll('script,style,template,noscript,svg,canvas,button,nav,figure,table,[hidden],[aria-hidden="true"],.tags,.roles,.chips').forEach(node => node.remove());
  const title = document.querySelector('h1')?.textContent?.trim();
  const intro = '.lede,.lead,.intro,.summary,.overview,.abstract,.subtitle,[data-summary]';
  const text = (node: Element) => {
    const value = (node.textContent ?? '').replace(/\s+/g,' ').trim();
    if (!value || value === title || /^(?:PART\s*\d+|第[一二三四五六七八九十\d]+部分|会议摘要|会议概述|摘要|概述)$/i.test(value)) return '';
    return value;
  };
  for (const node of document.querySelectorAll(intro)) {
    if (node.querySelector('section,h2,h3')) continue;
    const paragraph = node.querySelector('p') ?? node;
    if (paragraph.querySelector('div,ul,ol')) continue;
    const value = text(paragraph);
    if (value) return value;
  }
  for (const node of document.querySelectorAll('p,div')) {
    if (node.closest('aside,footer,li') || node.querySelector('p,div,section,h1,h2,h3,ul,ol')) continue;
    const value = text(node);
    if (value && (node.localName === 'p' || /[。！？.!?]/.test(value))) return value;
  }
  return '';
}
// The roster spans all pages and ignores the current search and date filters.
async function attendance(q: QueryRunner, now: number) {
  return q<{id:number;recent:number}>(`SELECT member_id AS id,
    (count(*) FILTER (WHERE meeting_at BETWEEN ? AND ?))::int AS recent
    FROM workspace_meetings CROSS JOIN LATERAL unnest(attendees) AS roster(member_id)
    GROUP BY member_id ORDER BY recent DESC, count(*) DESC, member_id`,
    [now - 90 * 86400000, now]);
}

// Merge nearby hits, but keep context for words far apart in a long transcript.
export function meetingExcerpt(text: string, words: string[]) {
  const lower = text.toLowerCase();
  const ranges: [number,number][] = [];
  for (const word of words) {
    const at = lower.indexOf(word);
    if (at >= 0) ranges.push([Math.max(0,at-25),Math.min(text.length,at+word.length+42)]);
  }
  const merged: [number,number][] = [];
  for (const range of ranges.sort((a,b)=>a[0]-b[0])) {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1],range[1]);
    else merged.push(range);
  }
  return merged.map(([start,end],i) => (start ? '…' : '') + text.slice(start,end).trim() +
    (i === merged.length-1 && end < text.length ? '…' : '')).join(' ');
}

export async function readMeetings(q: QueryRunner, search: URLSearchParams, fail: Fail) {
  const columns = 'id,title,meeting_at::float8 AS "meetingAt",attendees,all_hands AS "allHands",updated_by AS "updatedBy",updated_at::float8 AS "updatedAt",version';
  if (search.has('id')) {
    const id = z.string().uuid().parse(search.get('id'));
    const [meeting] = await q('SELECT ' + columns + ',notes,share_url AS url,archive_html AS html FROM workspace_meetings WHERE id=?', [id]);
    if (!meeting) return fail('纪要不存在 / Meeting unavailable',404);
    return { meeting, attendance: await attendance(q,Date.now()) };
  }
  const page = z.coerce.number().int().min(1).max(100000).parse(search.get('page') ?? 1);
  const term = z.string().trim().max(200).parse(search.get('q') ?? '');
  const words = [...new Set(term.toLowerCase().split(/\s+/).filter(Boolean))];
  const filters: string[] = [];
  const params: unknown[] = [];
  if (search.has('member')) {
    filters.push('?::int=ANY(attendees)');
    params.push(z.coerce.number().int().positive().max(2147483647).parse(search.get('member')));
  }
  for (const [key, op] of [['from','>='],['until','<']]) {
    if (!search.has(key)) continue;
    filters.push('meeting_at' + op + '?');
    params.push(z.coerce.number().int().safe().parse(search.get(key)));
  }
  if (words.length) {
    // Rank before pagination. Each word must match, possibly in different fields.
    filters.push(`NOT EXISTS (SELECT 1 FROM unnest(?::text[]) AS w(word)
      WHERE strpos(lower(title || ' ' || notes || ' ' || search_text),word)=0)`);
    params.push(words);
    const rank = `CASE
      WHEN EXISTS (SELECT 1 FROM unnest(?::text[]) AS w(word) WHERE strpos(lower(title),word)>0) THEN 0
      WHEN EXISTS (SELECT 1 FROM unnest(?::text[]) AS w(word) WHERE strpos(lower(notes),word)>0) THEN 1
      ELSE 2 END,`;
    params.push(words,words);
    const rows = await q<{id:string;notes:string;body:string}>(`SELECT ${columns},notes,search_text AS body
      FROM workspace_meetings WHERE ${filters.join(' AND ')}
      ORDER BY ${rank} meeting_at DESC,id LIMIT 21 OFFSET ?`, [...params,(page-1)*20]);
    const meetings = rows.slice(0,20).map(({notes,body,...row}) => ({
      ...row, summary:'',
      notesMatch: meetingExcerpt(notes,words),
      bodyMatch: meetingExcerpt(body,words),
    }));
    return { meetings, hasMore: rows.length>20, attendance: await attendance(q,Date.now()) };
  }
  const where = filters.length ? ' WHERE ' + filters.join(' AND ') : '';
  // Bound the HTML read per row, including archives created before paragraph previews.
  const rows = await q<{intro:string;id:string}>('SELECT ' + columns +
    ",substring(archive_html FROM greatest(1,strpos(archive_html,'<h1')) FOR 16384) AS intro FROM workspace_meetings" + where +
    ' ORDER BY meeting_at DESC,id LIMIT 21 OFFSET ?', [...params,(page-1)*20]);
  const meetings = rows.slice(0,20).map(({intro,...row}) => ({...row,summary:meetingSummary(intro)}));
  return { meetings, hasMore: rows.length>20, attendance: await attendance(q,Date.now()) };
}

export async function saveMeeting(q: QueryRunner, data: z.infer<typeof meetingInput>, archive: Archive | undefined,
  editor: number, active: number[], fail: Fail) {
  const { id, version, title, notes } = data;
  const attendees = [...new Set(data.attendees)].sort((a,b) => a-b);
  const previous = version ? (await q<{attendees:number[];all_hands:boolean}>(
    'SELECT attendees,all_hands FROM workspace_meetings WHERE id=? AND version=? FOR UPDATE',[id,version]))[0] : undefined;
  if (version && !previous) return fail('纪要已更新，请刷新后合并修改 / Meeting changed. Reload to merge edits.',409);
  if (attendees.some(n => !active.includes(n) && !previous?.attendees.includes(n))) return fail('参会人员已变更 / Check attendees');
  const now = Date.now();
  let all = previous?.all_hands ?? false;
  if (!previous || previous.attendees.join() !== attendees.join()) {
    const regulars = (await attendance(q,now)).filter(m => m.recent && active.includes(m.id));
    const roster = regulars.length ? regulars.map(m => m.id) : active;
    all = attendees.length > 2 && roster.length > 0 && roster.every(n => attendees.includes(n));
  }
  const fields = [title,data.meetingAt ?? now,attendees,all,notes,editor,now];
  if (!version) {
    if (!archive) return fail(invalid);
    await q('INSERT INTO workspace_meetings(title,meeting_at,attendees,all_hands,notes,updated_by,updated_at,id,created_by,share_url,archive_html,search_text) VALUES (?,?,?::int[],?,?,?,?,?,?,?,?,?)',
      [...fields,id,editor,archive.url,archive.html,archive.text]);
  } else {
    if (!data.meetingAt) return fail('请选择会议时间 / Choose a meeting time');
    const replacement = archive ? ',share_url=?,archive_html=?,search_text=?' : '';
    await q('UPDATE workspace_meetings SET title=?,meeting_at=?,attendees=?::int[],all_hands=?,notes=?,updated_by=?,updated_at=?,version=version+1' + replacement + ' WHERE id=?',
      [...fields,...(archive ? [archive.url,archive.html,archive.text] : []),id]);
  }
  return { id };
}
