// Secondary source for a missing WCA mirror. Only a complete set of posted
// competitions can produce a ranking. Public results never use a web session.
import {calculatePersonalRecordStreak} from './pr_streak.ts';
import {validPersonMisc,type PersonMisc} from './person_misc.ts';

type Read=(url:string,signal:AbortSignal)=>Promise<unknown>;
type Meet={id:string;name:string;start_date:string;results_posted_at:string};
type Row={competition_id:string;event_id:string;wca_id:string;name:string;country_iso2:string;best:number;average:number};
const person=/^\d{4}[A-Z]{4}\d{2}$/;
const api='https://www.worldcubeassociation.org/api/v0/';
const incomplete=()=>new Error('Incomplete official competition data');

export function peerWindow<T extends {shared:number;wcaId:string}>(rows:T[],rank?:number){
  const sorted=rows.sort((a,b)=>b.shared-a.shared||(a.wcaId<b.wcaId?-1:a.wcaId>b.wcaId?1:0));
  const counts=new Map<number,number>();
  const places=new Map<number,number>();
  sorted.forEach(({shared},i)=>{
    if(!counts.has(shared))places.set(shared,i+1);
    counts.set(shared,(counts.get(shared)??0)+1);
  });
  const offset=(rank??1)-1;
  const top=sorted.slice(offset,offset+20).map(p=>rank?{...p,place:places.get(p.shared)!}:p);
  const distribution=Array.from(counts,([shared,cubers])=>({shared,cubers})).reverse();
  return {top,distribution};
}

export async function officialPersonMisc(wcaId:string,read:Read,signal:AbortSignal,year?:number,rank?:number):Promise<PersonMisc>{
  return collect(wcaId,read,AbortSignal.any([signal,AbortSignal.timeout(4000)]),8,year,rank);
}

// For the offline importer only. The loader must be local and never accept
// arbitrary response paths from an assistant request.
export function importedPersonMisc(wcaId:string,readFile:(filename:string)=>Promise<unknown>,year?:number,rank?:number){
  return collect(wcaId,url=>readFile(url.slice(api.length).replaceAll('/','-')+'.json'),
    AbortSignal.timeout(30000),Number.MAX_SAFE_INTEGER,year,rank);
}
async function collect(wcaId:string,read:Read,deadline:AbortSignal,limit:number,year?:number,rank?:number):Promise<PersonMisc>{
  if(!person.test(wcaId))throw incomplete();
  const base=api+'persons/'+wcaId;

  const [summary,list]=await Promise.all([read(base,deadline),read(base+'/competitions',deadline)]) as [
    {person:{wca_id:string};competition_count:number},Meet[]];
  if(summary?.person?.wca_id!==wcaId||!Array.isArray(list)||!list.length||summary.competition_count!==list.length||
    list.some(c=>!c||!/^\w[\w-]{0,119}$/.test(c.id)||!c.name||!/^\d{4}-\d\d-\d\d$/.test(c.start_date)||!c.results_posted_at)||
    new Set(list.map(c=>c.id)).size!==list.length)throw incomplete();
  const meets=list.filter(c=>!year||c.start_date.startsWith(year+'-'))
    .sort((a,b)=>a.start_date.localeCompare(b.start_date)||a.id.localeCompare(b.id));
  // Bound cold fan-out. Longer careers must use the indexed service or a
  // verified page snapshot, never an extrapolation from the first few events.
  if(meets.length>limit)throw incomplete();
  const others=new Map<string,PersonMisc['closest'][number]>();
  const results:Parameters<typeof calculatePersonalRecordStreak>[0][number][]=[];
  let myComps=0;
  for(let i=0;i<meets.length;i+=5){
    deadline.throwIfAborted();
    const group=meets.slice(i,i+5);
    const pages=await Promise.all(group.map(c=>read(api+'competitions/'+c.id+'/results',deadline))) as Row[][];
    pages.forEach((rows,offset)=>{
      const meet=group[offset]!;
      if(!Array.isArray(rows)||!rows.length)throw incomplete();
      const present=new Map<string,Row>();
      let included=false;
      for(const r of rows){
        if(!r||r.competition_id!==meet.id||!r.event_id||typeof r.name!=='string'||
          !Number.isInteger(r.best)||!Number.isInteger(r.average))throw incomplete();
        if(r.wca_id===wcaId){
          included=true;
          results.push({competitionId:meet.id,competitionDate:meet.start_date,eventId:r.event_id,single:r.best,average:r.average});
        }
        if(!person.test(r.wca_id))throw incomplete();
        if(r.best>0||r.average>0)present.set(r.wca_id,r);
      }
      if(!included)throw incomplete();
      if(!present.delete(wcaId))return;
      myComps++;
      for(const [id,row] of present){
        others.set(id,{wcaId:id,name:row.name,iso2:row.country_iso2||null,shared:(others.get(id)?.shared??0)+1});
      }
    });
  }
  const streak=calculatePersonalRecordStreak(results);
  const byId=new Map(meets.map(c=>[c.id,c]));
  const describe=(compId:string)=>{
    const c=byId.get(compId)!;
    return {compId,name:c.name,date:c.start_date};
  };
  const {top,distribution}=peerWindow([...others.values()],rank);
  const data={wcaId,year,rank,myComps,totalMet:others.size,closest:top,distribution,
    recordStreak:{current:streak.current.map(describe),longest:streak.longest.map(describe)}};
  if(!validPersonMisc(data,wcaId,year,rank))throw incomplete();
  return data;
}
