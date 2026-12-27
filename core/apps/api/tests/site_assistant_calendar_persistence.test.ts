import {mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe,it,expect} from 'vitest';
import {calendarReader,calendarDataDate,competitionLabel,feeds,loadCalendar,saveCalendar,validateCalendar,verifiedCalendarRows} from '../src/utils/site_assistant_calendar.js';

const cn={id:'Example2024',name:'Example 2024',country:'CN',start_date:'2024-01-01',end_date:'2024-01-01',events:['3']};
const next={...cn,id:'Example2025',name:'Example 2025',start_date:'2025-01-01',end_date:'2025-01-01'};
const snapshot=validateCalendar({
  past:[cn],upcoming:[next],countries:[{iso2:'CN',continent_id:'_Asia'}],
  names:{[cn.name]:'2024WCA示例魔方赛',[next.name]:'2025WCA示例魔方赛'},
},'2024-12-31');

async function withCalendar(run:(dir:string)=>Promise<void>){
  const root=fileURLToPath(new URL('../../../../.tmp/scratch/',import.meta.url));
  await mkdir(root,{recursive:true});
  const dir=await mkdtemp(join(root,'assistant-calendar-'));
  try{
    await saveCalendar(dir,snapshot);
    await run(dir);
  }finally{await rm(dir,{recursive:true,force:true});}
}

describe('dated competition feeds',()=>{
  it('reuses only the exact pair of validated feeds and keeps its date',()=>{
    const {past,upcoming}=snapshot.data;
    const rows=verifiedCalendarRows(past,upcoming)!;
    expect(rows).toEqual([cn,next]);
    expect(Object.isFrozen(rows)).toBe(true);
    expect(calendarDataDate.get(rows)).toBe(snapshot.date);
    expect(verifiedCalendarRows(past,[...upcoming])).toBeUndefined();
    expect(verifiedCalendarRows([...past],upcoming)).toBeUndefined();
    const changed=[{...next,name:'Updated'}];
    validateCalendar({...snapshot.data,upcoming:changed},'2025-01-01');
    expect(verifiedCalendarRows(past,changed)?.at(-1)?.name).toBe('Updated');
    expect(verifiedCalendarRows(past,upcoming)).toBe(rows);
  });
  it('retains the last complete version if refreshing only one index succeeds',()=>withCalendar(async dir=>{
    const controller=new AbortController();
    let requests=0;
    const raw=async(url:string)=>{
      requests++;
      if(url===feeds.past)return [{...cn,name:'Unconfirmed'}];
      throw Error('upstream unavailable');
    };
    const reader=calendarReader(raw,controller.signal,true,dir);
    const [past,upcoming,names]=await Promise.all([feeds.past,feeds.upcoming,feeds.names].map(url=>reader.read(url)));
    expect(requests).toBe(4);
    expect(past).toEqual([cn]);
    expect(upcoming).toEqual([next]);
    expect(names).toEqual(snapshot.data.names);
    expect(calendarDataDate.get(past)).toBe(snapshot.date);
    expect(competitionLabel(await loadCalendar(dir),next.id,true)).toBe('示例赛2025');
    expect(await readdir(dir)).toEqual(['calendar.json']);
  }));

  it('rejects modified payloads and repairs the disk with a complete replacement',()=>withCalendar(async dir=>{
    const path=join(dir,'calendar.json');
    const previous=await readFile(path,'utf8');
    await writeFile(path,previous.replace('Example 2024','Changed 2024'));
    await expect(loadCalendar(dir)).rejects.toThrow('calendar checksum');
    await saveCalendar(dir,snapshot);
    expect((await loadCalendar(dir)).index.size).toBe(2);
  }));

  it('does not serve a damaged cold cache as an empty competition list',()=>withCalendar(async dir=>{
    await writeFile(join(dir,'calendar.json'),'{');
    const reader=calendarReader(async()=>{throw Error('offline');},new AbortController().signal,false,dir);
    await expect(reader.read(feeds.past)).rejects.toThrow();
    expect(reader.peek()).toBeUndefined();
  }));
});
