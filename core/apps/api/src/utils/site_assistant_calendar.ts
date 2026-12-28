import {createHash, randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, unlink, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {mergeCompetitionIndexes} from '@cuberoot/shared/competition-index';
import {isValidIsoDate} from '@cuberoot/shared/iso-date';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {assistantDeadline} from './site_assistant_deadline.js';
import {localizeCompName,stripCompYear} from '@cuberoot/shared/comp-localize';

const base='https://static.cuberoot.me/stats/';
export const feeds={
  past:base+'all_past_comps.json',
  upcoming:base+'all_upcoming_comps.json',
  names:base+'comp_names_zh.json',
  countries:'https://www.worldcubeassociation.org/api/v0/countries',
} as const;
type Key=keyof typeof feeds;
const fields=Object.keys(feeds) as Key[];
const keys=new Map<string,Key>(fields.map(k=>[feeds[k],k]));
type Competition={id:string;name:string;country:string;start_date:string;end_date:string;events?:string[]};
type Bundle={past:Competition[];upcoming:Competition[];names:Record<string,string>;countries:{iso2:string;continent_id:string}[]};
type Snapshot={date:string;data:Bundle;index:Map<string,Competition>};
// Both arrays must belong to the same verified publication. A refresh may
// reuse one feed, so neither the date nor a single array identifies a version.
const catalogs=new WeakMap<object,WeakMap<object,readonly Competition[]>>();
export function verifiedCalendarRows(past:unknown,upcoming:unknown){
  if(!Array.isArray(past)||!Array.isArray(upcoming))return;
  return catalogs.get(past)?.get(upcoming);
}
const validText=(x:unknown):x is string=>typeof x==='string' && !!x.trim() && x.length<=300 && !/[\x00-\x1f]/.test(x);
export function validateCalendar(data:Bundle,date:string):Snapshot{
  if(!isValidIsoDate(date)||date>new Date().toISOString().slice(0,10))throw Error('calendar date');
  for(const rows of [data.past,data.upcoming]){
    if(!Array.isArray(rows)||!rows.every(c=>c && validText(c.id)&&validText(c.name)&&/^[A-Z]{2}$/.test(c.country)&&
      isValidIsoDate(c.start_date)&&isValidIsoDate(c.end_date)&&c.start_date<=c.end_date))throw Error('calendar rows');
  }
  if(!data.past.length || !data.names || typeof data.names!=='object' || Array.isArray(data.names)||!Object.keys(data.names).length||
    !Object.entries(data.names).every(([k,v])=>validText(k)&&validText(v)))throw Error('calendar names');
  if(!Array.isArray(data.countries)||!data.countries.length||!data.countries.every(c=>c&&/^[A-Z]{2}$/.test(c.iso2)&&validText(c.continent_id))||
    new Set(data.countries.map(c=>c.iso2)).size!==data.countries.length)throw Error('calendar geography');
  const hosts=new Set(data.countries.map(c=>c.iso2));
  const rows=mergeCompetitionIndexes(data.past,data.upcoming);
  if(rows.some(c=>!hosts.has(c.country)||c.events!=null&&(!Array.isArray(c.events)||!c.events.every(validText))))
    throw Error('calendar coverage');
  const versions=catalogs.get(data.past)??new WeakMap<object,readonly Competition[]>();
  versions.set(data.upcoming,Object.freeze(rows));
  catalogs.set(data.past,versions);
  calendarDataDate.set(rows,date);
  return {date,data,index:new Map(rows.map(c=>[c.id,c]))};
}
function digest(data:string){return createHash('sha256').update(data).digest('hex')}
export async function saveCalendar(dir:string,snapshot:Snapshot){
  const payload=JSON.stringify({date:snapshot.date,data:snapshot.data});
  await mkdir(dir,{recursive:true});
  const path=join(dir,'calendar.json'),temp=path+'.'+randomUUID();
  try{
    await writeFile(temp,JSON.stringify({version:1,checksum:digest(payload),payload}),{flag:'wx',mode:0o600});
    await rename(temp,path);
  }finally{await unlink(temp).catch(()=>{});}
}
export async function loadCalendar(dir:string){
  const file=JSON.parse(await readFile(join(dir,'calendar.json'),'utf8'));
  if(file.version!==1||typeof file.payload!=='string'||digest(file.payload)!==file.checksum)throw Error('calendar checksum');
  const {data,date}=JSON.parse(file.payload);
  return validateCalendar(data,date);
}
function directory(){
  return process.env.SITE_ASSISTANT_CALENDAR_DIR ||
    (process.env.NODE_ENV!=='production' && process.env.CUBEROOT_LOCAL_DB==='1'
      ? resolve(import.meta.dirname,'../../../../../.local-data/assistant-calendar'):undefined);
}
export function competitionLabel(snapshot:Snapshot,id:string,zh:boolean,date?:string){
  const c=snapshot.index.get(id);
  if(!c)return;
  return localizeCompName(id,c.name,zh && c.country==='CN',{date,resolveNameZh:n=>snapshot.data.names[n]??n});
}
// The first lookup may still be verifying the schedule and the Chinese name
// index. A warm lookup never waits, and cancelling one turn leaves the shared
// refresh available to other readers.
export async function competitionMetadata(calendar:Pick<ReturnType<typeof calendarReader>,'peek'|'get'>,
  id:string,zh:boolean,signal:AbortSignal){
  const snapshot=calendar.peek()??await assistantDeadline(()=>calendar.get(),
    AbortSignal.any([signal,AbortSignal.timeout(zh?1500:400)])).catch(()=>undefined);
  signal.throwIfAborted();
  if(snapshot)return {title:competitionLabel(snapshot,id,zh),events:snapshot.index.get(id)?.events};
}
type Reader=(url:string,signal?:AbortSignal)=>Promise<any>;
type Entry={snapshot?:Snapshot;pending?:Promise<Snapshot|undefined>;until:number;disk?:Promise<Snapshot|undefined>};
const stores=new Map<string,Entry>();
export const calendarDataDate=new WeakMap<object,string>();

// Public allowlist only. Pin a single version to the turn. A failed refresh
// cannot mix a newly downloaded half of a calendar with an older half.
export function calendarReader(raw:Reader,signal:AbortSignal,refresh:boolean,dir=directory()){
  const cacheKey=dir??'memory';
  const entry:Entry=stores.get(cacheKey)??{until:0};
  stores.set(cacheKey,entry);
  let pinned:Promise<Snapshot|undefined>|undefined;
  let schedules:Promise<Pick<Bundle,'past'|'upcoming'>>|undefined;
  async function choose(){
    if(!entry.snapshot&&dir){
      entry.disk??=loadCalendar(dir).catch(()=>undefined);
      entry.snapshot??=await entry.disk;
    }
    if(!refresh&&entry.until>Date.now())return entry.snapshot;
    if(!entry.pending){
      const previous=entry.snapshot;
      const deadline=AbortSignal.timeout(previous?2600:4100);
      entry.pending=Promise.all(fields.map(k=>assistantDeadline(()=>raw(feeds[k],deadline),deadline))).then(async values=>{
        const data=Object.fromEntries(fields.map((k,i)=>[k,values[i]])) as Bundle;
        const next=validateCalendar(data,new Date().toISOString().slice(0,10));
        if(data.past.length<10000 || !data.upcoming.length || data.countries.length<150 ||
           Object.keys(data.names).length<100 || previous && (next.index.size<previous.index.size*.98 ||
           previous.data.countries.some(c=>!data.countries.some(n=>n.iso2===c.iso2))))throw Error('incomplete calendar');
        entry.snapshot=next;
        entry.until=Date.now()+300000;
        if(dir)await saveCalendar(dir,next).catch(()=>console.warn('assistant calendar persistence failed'));
        return next;
      }).catch(error=>{
        console.warn(JSON.stringify({event:'assistant_calendar_refresh',status:previous?'snapshot':'unavailable',
          date:previous?.date,rows:previous?.index.size,upstreamStatus:error?.upstreamStatus,reason:error?.code??error?.name??'read'}));
        entry.until=Date.now()+15000;
        return entry.snapshot;
      }).finally(()=>{entry.pending=undefined;});
    }
    if(!refresh&&entry.snapshot)return entry.snapshot;
    return entry.pending;
  }
  const get=()=>pinned??=choose();
  const read:Reader=async(url,caller=signal)=>{
    const key=keys.get(url);
    if(!key)return raw(url,caller);
    caller.throwIfAborted();
    const snapshot=await assistantDeadline(get,caller);
    caller.throwIfAborted();
    if(!snapshot){
      // A malformed index must not bypass validation via the raw reader.
      if(key==='past'||key==='upcoming'){
        // A translation or geography outage alone must not disable the
        // two complete original competition feeds on a cold start.
        schedules??=Promise.all([raw(feeds.past,signal),raw(feeds.upcoming,signal)]).then(([past,upcoming])=>{
          if(!Array.isArray(past)||!Array.isArray(upcoming)||past.length<10000||!upcoming.length)
            throw Error('incomplete calendar');
          const rows=mergeCompetitionIndexes<Competition>(past,upcoming);
          if(rows.some(c=>!validText(c.name)||!isValidIsoDate(c.start_date)||!isValidIsoDate(c.end_date)||
            c.start_date>c.end_date||!/^[A-Z]{2}$/.test(c.country)))throw Error('unverified calendar');
          return {past,upcoming};
        });
        return (await assistantDeadline(()=>schedules!,caller))[key];
      }
      return raw(url,caller);
    }
    calendarDataDate.set(snapshot.data.past,snapshot.date);
    return snapshot.data[key];
  };
  return {read,peek:()=>entry.snapshot,get};
}

export function responseLanguage(question:string,lang:'zh'|'en'){
  const explicit=/(?:^|[，,。.!?！？]\s*)(?:请)?(?:用|以|使用)(中文|英文|英语)(?:来)?(?:回答|回复|作答|显示)(?=[，,。.!?！？]|$)/.exec(question);
  if(explicit)return explicit[1]==='中文'?'zh':'en';
  const ending=/(?:^|[。.!?！？]\s*)(?:please\s+)?(?:answer|reply|respond)\s+in\s+(English|Chinese)[.?!]?\s*$/i.exec(question);
  return ending?ending[1].toLowerCase()==='english'?'en':'zh':lang;
}

// Only generated captions may change. Keep IDs, citations, links, rows and
// conversation state untouched, including when replaying older saved turns.
export function competitionPresentation(result:AssistantAnswer,snapshot:Snapshot,zh:boolean){
  let answer=result.answer,artifacts=result.artifacts,podium=result.podium;
  const sources=result.sources.map(source=>{
    const id=/^(?:competition|comp|schedule|registration|organizer-registration|location|events):([A-Za-z0-9_-]+)$/.exec(source.id)?.[1];
    if(!id)return source;
    const row=snapshot.index.get(id),label=competitionLabel(snapshot,id,zh);
    if(!row||!label)return source;
    const aliases=[row.name,stripCompYear(row.name,row.start_date),'WCA '+id,id];
    const caption=(text:string)=>{
      for(const alias of aliases){
        if(text===alias||text.startsWith(alias+' ')||text.startsWith(alias+'，')||text.startsWith(alias+'的'))
          return label+text.slice(alias.length);
      }
      return text;
    };
    if(podium?.id===id)podium={...podium,title:label};
    if(source.id==='competition:'+id){
      answer=caption(answer);
      if(answer.startsWith('查看'+id+'的决赛'))answer='查看'+label+answer.slice(2+id.length);
    }
    artifacts=artifacts?.map(a=>a.kind==='table'&&a.titleHref==='/wca/comp/'+id&&a.title?{...a,title:caption(a.title)}:a);
    return {...source,title:caption(source.title)};
  });
  return {...result,answer,sources,artifacts,podium};
}
export async function displayCalendar(){
  const dir=directory();
  const entry:Entry=stores.get(dir??'memory')??{until:0};
  if(!dir||entry.snapshot)return entry.snapshot;
  stores.set(dir,entry);
  entry.disk??=loadCalendar(dir).catch(()=>undefined);
  return entry.snapshot??=await entry.disk;
}
