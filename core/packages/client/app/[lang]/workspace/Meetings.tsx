'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, ExternalLink, Users } from '@app-foundation/icons/lucide';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { parseAsInteger, parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { ErrorNotice, Field, Form, useResource, useWorkspace, type MemberDirectory } from '@app-foundation/workspace-ui';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { DateInput } from '@/components/DateInput';
import { DateRangeInput, rangeFromDays } from '@/components/DateRangeInput';
import { CompactSelect } from '@/components/CompactSelect';
import { SearchInput } from '@/components/SearchInput';
import { useT } from '@/hooks/useT';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';
import './meetings.css';

type Team = { self: number; directory: MemberDirectory };
type Attendance = { id:number; recent:number }[];
type Meeting = {
  id: string; version: number; title: string; meetingAt: number; attendees: number[];
  allHands: boolean; updatedBy: number; updatedAt: number;
};
type Detail = Meeting & { url: string; html: string; notes: string };
type Preview = { html: string; digest: string; title: string };

function localTime(ms: number) {
  const date = new Date(ms);
  return toLocalIsoDate(date) + 'T' + date.toTimeString().slice(0,5);
}

// Measure inside the opaque frame. The parent never needs same-origin access.
const archiveLayout = `<script>
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const body = document.body;
  for (const node of [root, body]) {
    node.style.setProperty('height', 'auto', 'important');
    node.style.setProperty('min-height', '0', 'important');
    node.style.setProperty('overflow-y', 'visible', 'important');
  }
  const report = () => {
    const heading = body.querySelector('h1');
    const title = heading?.getClientRects().length ? heading.textContent.trim().slice(0,200) : '';
    const height = Math.ceil(Math.max(root.offsetHeight, body.offsetTop + body.scrollHeight));
    parent.postMessage({type:'minutes-layout', height, title}, '*');
  };
  const observer = new ResizeObserver(report);
  observer.observe(body);
  observer.observe(root);
  window.addEventListener('load', report);
  report();
});
</script>`;

function Archive({ html, onTitle }: { html: string; onTitle?: (title:string)=>void }) {
  const t = useT();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height,setHeight] = useState<number>();
  useLayoutEffect(()=>{
    if (!onTitle) return;
    function receive(event: MessageEvent) {
      if (!event.source || event.source !== frame.current?.contentWindow || event.origin !== 'null') return;
      const data = event.data;
      if (data?.type !== 'minutes-layout' || !Number.isSafeInteger(data.height) || data.height <= 0) return;
      // Keep the scrollable fallback for exceptionally large or invalid layouts.
      setHeight(data.height <= 100000 ? data.height : undefined);
      if (typeof data.title === 'string' && data.title.length <= 200) onTitle?.(data.title);
    }
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[onTitle]);
  // Opaque origin, no application credentials or external subresources.
  const policy = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  return <iframe ref={frame} style={{height}} className="minutes-archive" title={t('纪要原版','Archived summary')} sandbox="allow-scripts"
    referrerPolicy="no-referrer" srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}">${onTitle ? archiveLayout : ''}${html}`} />;
}

function MeetingEditor({ self, directory, meeting, close, saved, attendance, openedAt }: Team & {
  openedAt: number;
  attendance: Attendance;
  meeting?: Detail; close: () => void; saved: (id: string) => void;
}) {
  const t = useT();
  const { api, formatName = name => name } = useWorkspace();
  const [url,setUrl] = useState(meeting?.url ?? '');
  const [preview,setPreview] = useState<Preview>();
  const [previewOpen,setPreviewOpen] = useState(false);
  const [title,setTitle] = useState(meeting?.title ?? '');
  const initialTime = localTime(meeting?.meetingAt ?? openedAt);
  const [date,setDate] = useState(initialTime.slice(0,10));
  const [time,setTime] = useState(initialTime.slice(11));
  const [attendees,setAttendees] = useState(meeting?.attendees ?? [self]);
  const [error,setError] = useState<Error>();
  const [busy,setBusy] = useState(false);
  const regulars = attendance.flatMap(({id,recent}) =>
    recent ? directory.filter(m => m.id === id && m.active) : []);
  const [expanded,setExpanded] = useState(!regulars.length);
  const regularIds = regulars.map(m => m.id);
  const allRegularsSelected = regularIds.every(id => attendees.includes(id));
  const pinned = meeting?.attendees ?? [self];
  const additional = directory.filter(m => !regularIds.includes(m.id) && !pinned.includes(m.id) && m.active);
  const visible = [...regulars, ...directory.filter(m => !regularIds.includes(m.id) &&
    (pinned.includes(m.id) || (!expanded && attendees.includes(m.id))))];
  function checkbox(m: MemberDirectory[number]) {
    return <label key={m.id}>
      {/* allow-checkbox: 会议参会人多选 */}
      <input className="minutes-attendee-check" type="checkbox" checked={attendees.includes(m.id)}
        onChange={e=>setAttendees(e.target.checked ? [...attendees,m.id] : attendees.filter(n=>n!==m.id))} />
      {formatName(m.name)}
    </label>;
  }
  const canSave = date && time && attendees.length > 0 && title.trim() && (preview || (meeting && url === meeting.url));

  async function load(link: string) {
    if (busy) return;
    setPreviewOpen(false);
    setPreview(undefined);
    setBusy(true);
    setError(undefined);
    try {
      const result = await api<Preview>('meeting-preview',{url:link});
      setPreview(result);
      if (!meeting || link !== meeting.url) setTitle(result.title);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(t('导入失败','Import failed')));
    } finally {
      setBusy(false);
    }
  }

  return <WorkspaceDialog wide solid title={meeting ? t('编辑纪要','Edit minutes') : t('新建会议纪要','New meeting minutes')} onClose={close}>
    <Form submit={async data => {
      if (busy || !canSave) return;
      const selectedTime = date + 'T' + time;
      const result = await api<{id:string}>('meetings',{
        id: meeting?.id ?? crypto.randomUUID(), version: meeting?.version ?? 0, title, attendees,
        notes: data.get('notes'),
        meetingAt: selectedTime === initialTime ? meeting?.meetingAt : new Date(selectedTime).getTime(),
        import: preview ? {url,digest:preview.digest} : undefined,
      });
      saved(result.id);
    }}>
      <fieldset className="staff-form minutes-fields" disabled={busy} aria-busy={busy}>
        <div>
          <div className="staff-form-row minutes-import">
            <Field label={t('微信输入法分享链接','WeType share link')}>
              <input type="url" required autoComplete="off" value={url} name="url" placeholder={t('粘贴分享链接，自动导入 AI 总结','Paste a share link to import the AI summary')}
                onChange={e => { setUrl(e.target.value.trim()); setPreview(undefined); setError(undefined); }}
                onPaste={e => {
                  const link = e.clipboardData.getData('text').trim();
                  if (!link.startsWith('https://r.qq.com/wetype/voicerecorder?')) return;
                  e.preventDefault(); setUrl(link); void load(link);
                }} />
            </Field>
            <Button variant="secondary" disabled={!url} onClick={() => void load(url)}>{busy ? t('导入中…','Importing…') : meeting || preview ? t('重新导入','Reimport') : t('导入','Import')}</Button>
          </div>
          <ErrorNotice error={error} />
          {preview && <>
            <div className="minutes-row minutes-import-status">
              <span role="status"><Check size={16} aria-hidden />{t('已导入','Imported')}</span>
              <MoreToggle expanded={previewOpen} onClick={()=>setPreviewOpen(open=>!open)}>
                {previewOpen ? t('收起纪要预览','Hide preview') : t('查看纪要预览','Preview minutes')}
              </MoreToggle>
            </div>
            <MoreTogglePanel expanded={previewOpen}><Archive html={preview.html} /></MoreTogglePanel>
          </>}
        </div>
        <div className="staff-form-row">
          <Field label={t('会议主题','Title')}><input name="title" required maxLength={200} placeholder={t('导入后自动填写，可修改','Filled on import, editable')} value={title} onChange={e=>setTitle(e.target.value)} /></Field>
          <Field label={t('会议日期','Meeting date')} width="date">
            <DateInput name="date" required clearable={false} value={date} onChange={setDate} disabled={busy} />
          </Field>
          <Field label={t('会议时间','Meeting time')} width="short">
            <input name="time" type="time" required value={time} onChange={e=>setTime(e.target.value)} />
          </Field>
        </div>
        <fieldset className="minutes-attendees">
          <legend className="sr-only">{t('参会人员','Attendees')}</legend>
          <div className="minutes-row minutes-people-heading">
            <span aria-live="polite">{t(`参会人员（${attendees.length}）`,`Attendees (${attendees.length})`)}</span>
            {regulars.length > 0 && <Button className="workspace-text-action" variant="secondary" size="sm"
              onClick={()=>setAttendees(allRegularsSelected
                ? attendees.filter(id=>!regularIds.includes(id))
                : [...new Set([...attendees,...regularIds])])}>
              {allRegularsSelected ? t('取消全选常用成员','Deselect all regulars') : t('全选常用成员','Select all regulars')}
            </Button>}
            {additional.length > 0 && <MoreToggle expanded={expanded} onClick={()=>setExpanded(open=>!open)}>
              {t('更多成员','More members')}
            </MoreToggle>}
          </div>
          <div className="minutes-people">{visible.map(checkbox)}</div>
          {additional.length > 0 && <MoreTogglePanel expanded={expanded}>
            <div className="minutes-people">{additional.filter(m=>expanded || !attendees.includes(m.id)).map(checkbox)}</div>
          </MoreTogglePanel>}
        </fieldset>
        <Field label={t('补充备注（选填）','Notes (optional)')}><textarea name="notes" rows={2} maxLength={20000} defaultValue={meeting?.notes} /></Field>
        <div className="minutes-row minutes-save">
          <Button type="submit" action="save" iconOnly={false} disabled={!canSave || busy}>{t('保存纪要','Save minutes')}</Button>
        </div>
      </fieldset>
    </Form>
  </WorkspaceDialog>;
}

function highlighted(text: string, pattern?: RegExp) {
  if (!pattern) return text;
  return text.split(pattern).map((part,i) => i % 2 ? <mark key={i}>{part}</mark> : part);
}

function MeetingHeading({ row, directory, detail = false, pattern }: { row: Meeting; directory: MemberDirectory; detail?: boolean; pattern?: RegExp }) {
  const t = useT();
  const { formatName = name => name } = useWorkspace();
  const count = row.attendees.length;
  return <>
    {!detail && <strong>{highlighted(row.title,pattern)}</strong>}
    <time dateTime={new Date(row.meetingAt).toISOString()}>{detail && <CalendarDays size={17} aria-hidden />}{localTime(row.meetingAt).replace('T',' ')}</time>
    <span className="minutes-meta">
      <span className="minutes-count"><Users size={17} aria-hidden />{t(`${count} 人参会`,count === 1 ? '1 attendee' : `${count} attendees`)}</span>
      {row.attendees.map(id=><span key={id}>{formatName(directory.find(m=>m.id===id)?.name ?? '—')}</span>)}
    </span>
  </>;
}

function MeetingArticle({ detail, directory }: { detail: Detail; directory: MemberDirectory }) {
  const t = useT();
  const { formatName = name => name } = useWorkspace();
  const [originalTitle,setOriginalTitle] = useState('');
  return <>
    <header className="minutes-heading">
      <h2 className={originalTitle === detail.title.trim() ? 'sr-only' : undefined}>{detail.title}</h2>
      <MeetingHeading detail row={detail} directory={directory}/>
    </header>
    {detail.notes?.trim() && <div><strong>{t('补充备注','Notes')}</strong><p className="minutes-notes">{detail.notes}</p></div>}
    <Archive html={detail.html} onTitle={setOriginalTitle}/>
    <footer className="minutes-row">
      <small>{t('最后编辑','Last edited by')} {formatName(directory.find(m=>m.id===detail.updatedBy)?.name ?? '—')} {localTime(detail.updatedAt).replace('T',' ')}</small>
    </footer>
  </>;
}

const filters = { person: parseAsString.withDefault(''), from: parseAsString, to: parseAsString,
  q: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1) };

export default function Meetings(team: Team) {
  const t = useT();
  const { formatName = name => name } = useWorkspace();
  const [id,setId] = useQueryState('meeting',parseAsString.withOptions({history:'push'}));
  const [{person,from:start,to:end,q,page},setFilters] = useQueryStates(filters);
  const today = toLocalIsoDate();
  // Missing dates use a rolling range. Explicit empty dates mean all time.
  const useDefaultRange = start === null && end === null;
  const from = useDefaultRange ? rangeFromDays(30,today) : start ?? '';
  const to = useDefaultRange ? today : end ?? '';
  const labels = {
    body:t('会议正文','Body'), notes:t('补充备注','Notes'),
  };
  const words = q.trim().slice(0,200).split(/\s+/).filter(Boolean).sort((a,b)=>b.length-a.length);
  const pattern = words.length ? new RegExp('(' + words.map(word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')','iu') : undefined;
  const [openedAt,setOpenedAt] = useState<number>();
  const openEditor = () => setOpenedAt(Date.now());
  const allMembers = t('全部成员','All members');
  const params = new URLSearchParams({page:String(Math.max(1,page))});
  if (person) params.set('member',person);
  if (q.trim()) params.set('q',q.trim());
  if (from) params.set('from',String(new Date(from+'T00:00').getTime()));
  if (to) params.set('until',String(new Date(to+'T00:00').setHours(24,0,0,0)));
  params.set('v','4');
  const {data,error,loading,reload} = useResource<{attendance:Attendance;meeting?:Detail;meetings?:(Meeting & {summary:string;notesMatch?:string;bodyMatch?:string})[];hasMore?:boolean}>(
    id ? 'meetings?v=2&id='+encodeURIComponent(id) : 'meetings?'+params);
  const memberItems = [
    { value: '', label: allMembers },
    ...(data?.attendance ?? []).map(({id}) => ({
      value: String(id), label: formatName(team.directory.find(m=>m.id===id)?.name ?? '—'),
    })),
  ];
  useEffect(()=>{
    if (!id && person && data?.attendance && !data.attendance.some(m=>String(m.id)===person)) {
      void setFilters({person:null,page:null});
    }
  },[data,id,person,setFilters]);
  const detail = data?.meeting;
  return <section className="minutes">
    {id ? <>
      <div className="minutes-row minutes-actions">
        <Button className="workspace-text-action" variant="secondary" onClick={()=>void setId(null,{history:'replace'})}>
          <ArrowLeft size={18} aria-hidden />{t('全部纪要','All minutes')}
        </Button>
        {detail && <div className="minutes-row">
          <a href={detail.url} target="_blank" rel="noreferrer">{t('打开微信原版','Open in WeType')}<ExternalLink size={16} aria-hidden /></a>
          <Button variant="secondary" action="edit" iconOnly={false} onClick={openEditor}>{t('编辑纪要','Edit minutes')}</Button>
        </div>}
      </div>
      {detail && <MeetingArticle key={detail.id+':'+detail.version} detail={detail} directory={team.directory}/>}
    </> : <>
      <div className="minutes-row minutes-toolbar">
        <SearchInput className="minutes-search" type="search" withSearchIcon debounceMs={300}
          ariaLabel={t('搜索纪要','Search minutes')} maxLength={200}
          placeholder={t('搜索主题、正文或备注','Search title, summary or notes')}
          value={q} onChange={value => void setFilters({q:value,page:null})} />
        <CompactSelect items={memberItems} value={person} ariaLabel={t('参会人员','Attendees')}
          label={memberItems.find(item => item.value === person)?.label ?? allMembers}
          onChange={value => void setFilters({person:value,page:null})} />
        <DateRangeInput presets={{today,allowAll:true}} size="compact" showPlaceholders clearable={false}
          from={from} to={to} onChange={(from,to)=>void setFilters({from,to,page:null})} />
        <Button className="minutes-new" action="add" iconOnly={false} disabled={!data} onClick={openEditor}>{t('新建纪要','New minutes')}</Button>
      </div>
      <div>{data?.meetings?.map(row=><button type="button" className="minutes-item" key={row.id} onClick={()=>void setId(row.id)}>
        <MeetingHeading row={row} directory={team.directory} pattern={pattern}/>
        {row.notesMatch && <span className="minutes-hit"><span>{labels.notes}</span>{highlighted(row.notesMatch,pattern)}</span>}
        {row.bodyMatch && <span className="minutes-hit"><span>{labels.body}</span>{highlighted(row.bodyMatch,pattern)}</span>}
        {row.summary && <span className="minutes-summary">{row.summary}</span>}
      </button>)}</div>
      {!data?.meetings?.length && !loading && !error && <p>{t('暂无符合条件的纪要','No matching minutes')}</p>}
      {(page>1 || data?.hasMore) && <div className="minutes-row">
        <Button variant="secondary" disabled={page<=1} onClick={()=>void setFilters({page:page-1})}>{t('上一页','Previous')}</Button>
        <Button variant="secondary" disabled={!data?.hasMore} onClick={()=>void setFilters({page:page+1})}>{t('下一页','Next')}</Button>
      </div>}
    </>}
    {loading && <p role="status">{t('加载中…','Loading…')}</p>}
    <ErrorNotice error={error} retry={reload}/>
    {openedAt !== undefined && (!id || detail) && <MeetingEditor key={id ?? "new"} openedAt={openedAt} {...team} attendance={data?.attendance ?? []} meeting={detail} close={()=>setOpenedAt(undefined)} saved={key=>{
      setOpenedAt(undefined);
      if (key===id) reload(); else void setId(key);
    }}/>}
  </section>;
}
