'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { ErrorNotice, useResource, useWorkspace, type StaffActor } from '@app-foundation/workspace-ui';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import dynamic from 'next/dynamic';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import PageBackLink from '@/components/PageBackLink';
import { DateInput } from '@/components/DateInput';
import { useT } from '@/hooks/useT';
import { authActions, useAuthUser } from '@/lib/auth-store';
import WorkspaceHost from '../../workspace/WorkspaceHost';
import './team-room.css';

const ProjectTasks = dynamic(() => import('../../workspace/ProjectTasks'));

type Project = {id:string;title:string};
type Member = {id:number;name:string};
type Summary = {version:number;body:string};
type Room = {project:Project & {ownerId:number;canManage:boolean};members:Member[];candidates:Member[];summary:Summary|null};
type Weekly = Summary & {userId:number;name:string;status:'draft'|'submitted';visibility:'company'|'managers'};
type Message = {seq:string;name:string;body:string;createdAt:string};
type Messages = {messages:Message[];hasMore:boolean};
const query = parseAsString.withDefault('');
function monday(value:string) {
  const [year,month,day] = value.split('-').map(Number);
  const date = new Date(year,month-1,day,12);
  if (!/^20\d\d-\d\d-\d\d$/.test(value) || toLocalIsoDate(date)!==value) return '';
  date.setDate(date.getDate() - (date.getDay()+6)%7);
  return toLocalIsoDate(date);
}
function useMutation() {
  const {api} = useWorkspace();
  const [error,setError] = useState<Error>();
  const [busy,setBusy] = useState(false);
  const pending = useRef(false);
  async function run(path:string, data:unknown, success:()=>void) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true); setError(undefined);
    try { await api(path,data); success(); }
    catch (failure) { setError(failure instanceof Error ? failure : Error(String(failure))); }
    finally { pending.current=false;setBusy(false); }
  }
  return {run,busy,error};
}
function Empty({children}:{children:ReactNode}) { return <p className="tr-muted">{children}</p>; }

function Conversation({projectId}:{projectId:string}) {
  const t = useT();
  const path = 'room-messages?id='+projectId;
  const latest = useResource<Messages>(path);
  const {api} = useWorkspace();
  const [history,setHistory] = useState<{messages:Message[];hasMore:boolean}>({messages:[],hasMore:false});
  const [historyError,setHistoryError] = useState<Error>();
  const [loadingHistory,setLoadingHistory] = useState(false);
  const [body,setBody] = useState('');
  const draftId = useRef('');
  const send = useMutation();
  const reload = latest.reload;
  // Keep messages already seen as new messages move the latest page forward.
  useEffect(() => {
    if (!latest.data) return;
    const page=latest.data;
    setHistory(previous => {
      const seen=new Set(previous.messages.map(msg=>msg.seq));
      // After a long pause, start at the latest contiguous page and offer its history.
      if (!page.messages.some(msg=>seen.has(msg.seq))) return page;
      const merged = new Map(previous.messages.map(msg=>[msg.seq,msg]));
      for (const msg of page.messages) merged.set(msg.seq,msg);
      return {messages:[...merged.values()].sort((a,b)=>BigInt(a.seq)<BigInt(b.seq)?-1:1),hasMore:previous.hasMore};
    });
  },[latest.data]);
  useEffect(() => {
    const refresh = () => { if (!document.hidden && navigator.onLine) reload(); };
    const timer=window.setInterval(refresh,6000);
    window.addEventListener('focus',refresh);
    return () => {clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[reload]);
  async function previous() {
    if (loadingHistory || !history.messages.length) return;
    setLoadingHistory(true);setHistoryError(undefined);
    try {
      const data = await api<Messages>(path+'&before='+history.messages[0].seq);
      const first=history.messages[0].seq;
      setHistory(current => current.messages[0]?.seq!==first ? current : {
        messages:[...data.messages,...current.messages],hasMore:data.hasMore,
      });
    } catch (failure) { setHistoryError(failure as Error); }
    finally { setLoadingHistory(false); }
  }
  if (latest.error) return <ErrorNotice error={latest.error} retry={reload}/>;
  if (!latest.data) return <Empty>{t('正在加载…','Loading…')}</Empty>;
  const rows = history.messages.length ? history.messages : latest.data.messages;
  return <>
    {history.hasMore && <button className="tr-button" type="button" disabled={loadingHistory} onClick={previous}>{t('更早的消息','Earlier messages')}</button>}
    <ErrorNotice error={historyError}/>
    {rows.length ? <ol className="tr-messages">{rows.map(row=><li key={row.seq}>
      <header><strong>{row.name}</strong><time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time></header>
      <p>{row.body}</p></li>)}</ol> : <Empty>{t('还没有人发言。','No messages yet.')}</Empty>}
    <form onSubmit={event=>{
      event.preventDefault();
      if (!draftId.current) draftId.current=crypto.randomUUID();
      void send.run('room-message',{id:draftId.current,projectId,body},()=>{setBody('');draftId.current='';reload();});
    }}><label>{t('发送到项目群','Message the project group')}<textarea className="tr-textarea" required maxLength={4000} rows={3} disabled={send.busy} value={body}
      onChange={e=>{setBody(e.target.value);draftId.current='';}}/></label>
      <button className="tr-button tr-primary" disabled={send.busy||!body.trim()}>{t('发消息','Send message')}</button>
      <ErrorNotice error={send.error}/>
    </form>
  </>;
}
function Members({room,reload}:{room:Room;reload:()=>void}) {
  const t = useT();
  const mutation = useMutation();
  const [target,setTarget] = useState('');
  function change(userId:number,add:boolean) {
    void mutation.run('room-member',{projectId:room.project.id,userId,add},()=>{setTarget('');reload();});
  }
  return <details className="tr-members"><MoreToggle as="summary">{t('群成员','Members')}&ensp;{room.members.length}</MoreToggle>
    <ul>{room.members.map(m=><li key={m.id}>{m.name}
      {m.id===room.project.ownerId ? <small>{t('项目负责人','Owner')}</small> : room.project.canManage &&
        <button className="tr-button" disabled={mutation.busy} onClick={()=>change(m.id,false)}>{t('移出群聊','Remove')}</button>}</li>)}</ul>
    {room.project.canManage && room.candidates.length>0 && <div className="tr-row">
      <select className="tr-select" aria-label={t('邀请成员','Invite member')} value={target} onChange={e=>setTarget(e.target.value)}>
        <option value="">{t('选择在职成员','Choose an employee')}</option>{room.candidates.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
      <button className="tr-button" disabled={!target||mutation.busy} onClick={()=>change(Number(target),true)}>{t('加入项目群','Add member')}</button></div>}
    <ErrorNotice error={mutation.error}/>
  </details>;
}
function SummaryEditor({projectId,summary,reload}:{projectId:string;summary:Summary|null;reload:()=>void}) {
  const t=useT();const save=useMutation();
  const [body,setBody]=useState(summary?.body??'');
  return <form onSubmit={event=>{event.preventDefault();void save.run('room-summary',{projectId,version:summary?.version??0,body},reload);}}>
    <label>{t('项目总结','Project summary')}<textarea className="tr-textarea" rows={9} required maxLength={12000} value={body} disabled={save.busy} onChange={e=>setBody(e.target.value)}/></label>
    <button className="tr-button tr-primary" disabled={save.busy||!body.trim()||body===summary?.body}>{t('保存总结','Save summary')}</button>
    {summary && <span className="tr-muted">{t('已保存版本','Saved revision')} {summary.version}</span>}
    <ErrorNotice error={save.error} retry={reload}/>
  </form>;
}
function ProjectPanel({id,view}:{id:string;view:string}) {
  const t=useT();const room=useResource<Room>('team-room?id='+id);
  if (room.error) return <ErrorNotice error={room.error} retry={room.reload}/>;
  if (!room.data) return <Empty>{t('正在加载…','Loading…')}</Empty>;
  return <section><h2>{room.data.project.title}</h2><Members room={room.data} reload={room.reload}/>
    {view==='summary' ? <SummaryEditor key={room.data.summary?.version??0} projectId={id} summary={room.data.summary} reload={room.reload}/>
      : <Conversation projectId={id}/>}</section>;
}
function Projects({view}:{view:string}) {
  const t=useT();const [selected,setSelected]=useQueryState('project',query);
  const result=useResource<{rooms:Project[]}>('team-rooms');
  if (result.error) return <ErrorNotice error={result.error} retry={result.reload}/>;
  if (!result.data) return <Empty>{t('正在加载…','Loading…')}</Empty>;
  if (!result.data.rooms.length) return <Empty>{t('加入项目群后，就可以在这里讨论和写总结。','Join a project to start a discussion or write a summary.')}</Empty>;
  const id=selected||result.data.rooms[0].id;
  return <>{result.data.rooms.length>1 && <label>{t('项目','Project')}<select className="tr-select" value={id} onChange={e=>void setSelected(e.target.value)}>
    {result.data.rooms.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>}
    <ProjectPanel key={id} id={id} view={view}/></>;
}
function WeeklyEditor({week,own,reload}:{week:string;own?:Weekly;reload:()=>void}) {
  const t=useT();const save=useMutation();
  const [body,setBody]=useState(own?.body??'');
  const [visibility,setVisibility]=useState(own?.visibility??'company');
  function persist(status:'draft'|'submitted') {
    void save.run('weekly-report',{week,body,visibility,status,version:own?.version??0},reload);
  }
  return <form onSubmit={e=>{e.preventDefault();persist('submitted');}}>
    <label>{t('我的周报','My weekly report')}<textarea className="tr-textarea" rows={6} required maxLength={12000} disabled={save.busy} value={body} onChange={e=>setBody(e.target.value)}/></label>
    <div className="tr-row"><label>{t('可见范围','Audience')}<select className="tr-select" value={visibility} disabled={save.busy||own?.status==='submitted'} onChange={e=>setVisibility(e.target.value as Weekly['visibility'])}>
      <option value="company">{t('全体员工','All employees')}</option><option value="managers">{t('本人及管理员','Author and administrators')}</option></select></label>
      {own?.status!=='submitted' && <button className="tr-button" type="button" disabled={!body.trim()||save.busy} onClick={()=>persist('draft')}>{t('保存草稿','Save draft')}</button>}
      <button className="tr-button tr-primary" disabled={!body.trim()||save.busy}>{own?.status==='submitted'?t('更新周报','Update report'):t('提交周报','Submit report')}</button>
    </div>
    {own && <span className="tr-muted">{own.status==='draft'?t('已存草稿','Draft saved'):t('已提交','Submitted')}&ensp;{t('版本','Revision')} {own.version}</span>}
    <ErrorNotice error={save.error} retry={reload}/>
  </form>;
}
function WeeklyPage() {
  const t=useT();const [date,setDate]=useQueryState('week',query);
  const week=monday(date)||monday(toLocalIsoDate());
  const result=useResource<{reports:Weekly[];viewer:number}>('weekly-reports?week='+week);
  const own=result.data?.reports.find(row=>row.userId===result.data?.viewer);
  return <><label>{t('选择周','Choose week')}<DateInput name="week" value={week} onChange={v=>void setDate(monday(v)||monday(toLocalIsoDate()))}/></label>
    {result.error?<ErrorNotice error={result.error} retry={result.reload}/>:result.data?<>
      <div id={'weekly-'+result.data.viewer}><WeeklyEditor key={week+':'+(own?.version??0)} week={week} own={own} reload={result.reload}/></div>
      <h2>{t('团队周报','Team reports')}</h2>{result.data.reports.filter(row=>row.userId!==result.data?.viewer).map(row=>
        <article key={row.userId} id={'weekly-'+row.userId}><header><strong>{row.name}</strong>{row.status==='draft' && <small>{t('草稿','Draft')}</small>}</header><p>{row.body}</p></article>)}
      {result.data.reports.every(row=>row.userId===result.data?.viewer)&&<Empty>{t('本周还没有其他可见的周报。','No other reports are visible this week.')}</Empty>}
    </>:<Empty>{t('正在加载…','Loading…')}</Empty>}</>;
}
function TeamTasks() {
  const { data } = useResource<{ actor: StaffActor }>('session');
  return <ProjectTasks embedded canManageOwn={data?.actor.kind === 'admin' && data.actor.canManageReports === true} />;
}

function TeamContent() {
  const t=useT();const [selected,setView]=useQueryState('view',query);
  const tabs=[
    ['tasks',t('项目任务','Project tasks')],
    ['chat',t('项目群聊','Project chats')],
    ['weekly',t('团队周报','Weekly reports')],
    ['summary',t('项目总结','Project summaries')],
  ];
  const view=tabs.some(([key])=>key===selected)?selected:'tasks';
  return <main className="team-room"><header className="tr-heading page-back-heading"><PageBackLink contextOnly /><h1>{t('项目管理','Project management')}</h1></header>
    <div className="tr-views"><LiquidGlassChips role="tablist" ariaLabel={t('项目管理','Project management')}
      value={view} items={tabs.map(([value,label])=>({value,label}))} onChange={value=>void setView(value)}/></div>
    {view==='tasks'?<TeamTasks/>:view==='weekly'?<WeeklyPage/>:<Projects view={view}/>}</main>;
}
export default function TeamRoom() {
  const t=useT();const user=useAuthUser();
  if (!user) return <main className="team-room"><h1>{t('项目管理','Project management')}</h1>
    <button className="tr-button" onClick={()=>authActions.login()}>{t('登录工作台','Sign in to the workspace')}</button></main>;
  return <WorkspaceHost key={user.uid??user.wcaId}><TeamContent/></WorkspaceHost>;
}
